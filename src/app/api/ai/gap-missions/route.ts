import { Prisma } from "@prisma/client";
import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { buildJobAiContext, buildStudentAiContext } from "@/backend/ai/AiContext";
import { buildGapMissionsPrompts } from "@/backend/ai/AiPrompts";
import { AiUnavailableError, generateJson } from "@/backend/ai/GeminiClient";
import { requireApiUser } from "@/backend/auth/Session";
import { db } from "@/backend/database/PrismaClient";
import { ApiError, handleApi, json, readJson } from "@/backend/http/JsonApi";
import { getT } from "@/backend/i18n/getT";
import { itemSchema } from "@/backend/matching/AssessmentData";
import { aiGapMissionsSchema, type GapMissionsApiResponse } from "@/shared/ai/AiTypes";
import { validate } from "@/shared/FormValidation";
import { requirementLabel } from "@/shared/matching/JobMatchingRules";
import { canonicalSkill } from "@/shared/matching/SkillDictionary";
import { isDuplicateMilestone } from "@/shared/milestones/GoalSuggestionEngine";
import { checklist, readLevel } from "@/shared/milestones/Level";
import { addCalendarDays, calendarToday } from "@/shared/milestones/MilestoneRules";

export const dynamic = "force-dynamic";

const requestSchema = z.object({
  jobId: z.string().trim().min(1, "Thiếu mã vị trí tuyển dụng.").max(120),
  assessmentId: z.string().trim().min(1).max(120).optional(),
});

export const POST = (request: Request) =>
  handleApi(async () => {
    const [user, t] = await Promise.all([requireApiUser(), getT()]);
    const input = validate(requestSchema, await readJson(request));

    const [jobContext, student, assessment, existingForJob] = await Promise.all([
      buildJobAiContext(user.id, input.jobId),
      buildStudentAiContext(user.id),
      db.matchAssessment.findFirst({
        where: {
          userId: user.id,
          jobId: input.jobId,
          ...(input.assessmentId ? { id: input.assessmentId } : {}),
        },
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        select: { id: true, items: true },
      }),
      db.milestone.findMany({
        where: { userId: user.id, jobId: input.jobId },
        select: { title: true, type: true, targetSkill: true, status: true },
      }),
    ]);

    if (!jobContext) {
      throw new ApiError("Không tìm thấy tin tuyển dụng yêu cầu.", 404);
    }
    if (!assessment) {
      throw new ApiError("Hãy đối chiếu JD trước khi tạo nhiệm vụ.", 400);
    }

    const parsedItems = itemSchema.parse(assessment.items);
    const gaps = parsedItems.filter((item) => item.type !== "UNCLEAR" && item.outcome === "GAP");
    if (!gaps.length) {
      throw new ApiError("Không có yêu cầu chưa đáp ứng nào để tạo nhiệm vụ.", 400);
    }

    const gapsText = gaps
      .map(
        (item, index) =>
          `${index + 1}. [${item.type} / ${item.kind}] ${requirementLabel(item)}${item.explanation ? ` — ${item.explanation}` : ""}`,
      )
      .join("\n");

    const existingMissionsText = existingForJob
      .map((m) => `- [${m.status}] (${m.type}) ${m.title}${m.targetSkill ? ` [${m.targetSkill}]` : ""}`)
      .join("\n");

    const prompts = buildGapMissionsPrompts({
      locale: t.locale,
      contextText: student.contextText,
      jobText: jobContext.jobText,
      gapsText,
      existingMissionsText,
    });

    let plan;
    try {
      plan = await generateJson({
        systemPrompt: prompts.systemPrompt,
        userPrompt: prompts.userPrompt,
        schema: aiGapMissionsSchema,
        temperature: 0.3,
        useCache: false,
      });
    } catch (error) {
      if (error instanceof AiUnavailableError) {
        throw new ApiError("Trợ lý AI hiện chưa được cấu hình. Vui lòng thử lại sau.", 503);
      }
      throw new ApiError("Trợ lý AI tạm thời bận. Bạn hãy thử lại sau ít phút.", 502);
    }

    const today = calendarToday();
    const { created, skippedCount } = await db.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM "User" WHERE id = ${user.id} FOR UPDATE`;

      const existing = await tx.milestone.findMany({
        where: { userId: user.id },
        select: { title: true, type: true, targetSkill: true, jobId: true, status: true, learningDraft: true },
      });

      const parent = await tx.progressRecord.findFirst({
        where: {
          userId: user.id,
          kind: "MILESTONE",
          learningResult: { path: ["achievement", "completedAt"], not: Prisma.AnyNull },
        },
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        select: { id: true },
      });

      const acceptedAt = new Date().toISOString();
      const active = existing.find((item) => item.status === "OPEN" && readLevel(item.learningDraft));
      const stage = readLevel(active?.learningDraft)?.stage ?? randomUUID();
      const known = existing.map(({ title, type, targetSkill, jobId }) => ({ title, type, targetSkill, jobId }));

      const createdRows: GapMissionsApiResponse["created"] = [];
      let skipped = 0;

      for (const mission of plan.missions) {
        const targetSkill = mission.targetSkill ? canonicalSkill(mission.targetSkill) : "";
        const candidate = {
          title: mission.title.slice(0, 160),
          type: mission.type,
          targetSkill,
          jobId: input.jobId,
        };
        if (isDuplicateMilestone(known, candidate)) {
          skipped += 1;
          continue;
        }
        known.push(candidate);

        const dueDate = addCalendarDays(today, mission.dueInDays);
        const steps =
          mission.steps.length >= 2
            ? mission.steps
            : checklist(mission.type, targetSkill, mission.completionCriteria);

        const row = await tx.milestone.create({
          data: {
            userId: user.id,
            jobId: input.jobId,
            assessmentId: assessment.id,
            title: candidate.title,
            type: mission.type,
            description: mission.description,
            successCriteria: mission.completionCriteria,
            rationale: mission.rationale,
            targetSkill,
            dueDate,
            learned: "",
            learningDraft: {
              level: {
                stage,
                acceptedAt,
                parentAchievementId: parent?.id ?? null,
                jobTitle: jobContext.job.title,
                checked: [],
                steps,
              },
            },
          },
          select: { id: true, title: true, type: true, targetSkill: true, rationale: true, dueDate: true },
        });

        createdRows.push({
          id: row.id,
          title: row.title,
          type: row.type,
          targetSkill: row.targetSkill,
          rationale: row.rationale,
          dueDate: row.dueDate ?? dueDate,
          steps,
        });
      }

      return { created: createdRows, skippedCount: skipped };
    });

    revalidatePath(`/jobs/${input.jobId}/goals`);
    revalidatePath("/journey");
    revalidatePath("/journeys");

    const response: GapMissionsApiResponse = {
      summary: plan.summary,
      created,
      skippedCount,
    };

    return json(response, created.length > 0 ? 201 : 200);
  });
