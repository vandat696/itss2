import Link from "next/link";
import { requireUser } from "@/backend/auth/Session";
import { db } from "@/backend/database/PrismaClient";
import { getT } from "@/backend/i18n/getT";
import { visibleJobsWhere } from "@/backend/jobs/JobPostingQueries";
import { itemSchema } from "@/backend/matching/AssessmentData";
import { Back, Heading, RowLink, SectionTitle } from "@/frontend/components/SharedUi";
import "@/frontend/styles/JourneyEnhance.css";
import { generateGoalCandidates, isDuplicateMilestone } from "@/shared/milestones/GoalSuggestionEngine";
import { dueDateLabel } from "@/shared/milestones/MilestoneRules";
import { QuickStartSkillButton, SkillPlanForm } from "./SkillPlanForm";

function quickSkillsForMajor(major: string | undefined): string[] {
  const normalized = (major ?? "").toLowerCase();
  if (/dữ liệu|data|ai|phân tích|thống kê|khoa học dữ liệu/.test(normalized)) {
    return ["Python", "SQL", "Excel", "Power BI", "Git", "Statistics"];
  }
  if (/tự động|automation|điện|điện tử|cơ điện|iot|nhúng|embedded/.test(normalized)) {
    return ["PLC", "MATLAB", "Linux", "C++", "Python", "Git"];
  }
  if (/cntt|công nghệ thông tin|phần mềm|software|it|máy tính|computer|web|frontend|backend/.test(normalized)) {
    return ["Git", "TypeScript", "React", "SQL", "Docker", "REST API"];
  }
  return ["Git", "SQL", "Excel", "TypeScript", "Python", "REST API"];
}

export default async function SkillPlansPage() {
  const [t, user] = await Promise.all([getT(), requireUser("/journeys/skills")]);
  const [rawAssessments, milestones, profile] = await Promise.all([
    db.matchAssessment.findMany({
      where: { userId: user.id, job: visibleJobsWhere(user.id) },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: 100,
      select: { id: true, jobId: true, items: true, job: { select: { title: true } } },
    }),
    db.milestone.findMany({
      where: { userId: user.id },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      select: { id: true, title: true, type: true, targetSkill: true, jobId: true, status: true, dueDate: true },
    }),
    db.studentProfile.findUnique({ where: { userId: user.id }, select: { major: true } }),
  ]);

  const latestByJob = new Map<string, (typeof rawAssessments)[number]>();
  for (const assessment of rawAssessments) {
    if (!latestByJob.has(assessment.jobId)) latestByJob.set(assessment.jobId, assessment);
  }
  const assessments = [...latestByJob.values()];

  const suggestions = assessments.flatMap(({ id, jobId, items, job }) => {
    const parsed = itemSchema.safeParse(items);
    if (!parsed.success) return [];
    const { candidates } = generateGoalCandidates({ jobId, jobTitle: job.title, items: parsed.data });
    const missingSkills = candidates
      .filter((goal) => !isDuplicateMilestone(milestones, goal))
      .map((goal) => goal.targetSkill);
    return missingSkills.length ? [{ id, jobId, title: job.title, missingSkills }] : [];
  });

  const activeSkillPlans = milestones.filter((item) => item.status === "OPEN" && item.type === "SKILL");
  const quickSkills = suggestions.length ? [] : quickSkillsForMajor(profile?.major);

  return (
    <div className="reading-width stack">
      <Back href="/journeys#levels">{t("Về cây kinh nghiệm")}</Back>
      <Heading title={t("Chọn kỹ năng để học")}>
        {t("Chọn kỹ năng còn thiếu trong JD hoặc thêm kỹ năng bạn muốn học.")}
      </Heading>
      {activeSkillPlans.length > 0 && (
        <section className="card stack">
          <SectionTitle detail={t(`${activeSkillPlans.length} kỹ năng đang theo dõi`)}>
            {t("Kỹ năng đang học")}
          </SectionTitle>
          <div className="stack compact">
            {activeSkillPlans.map((plan) => (
              <RowLink
                key={plan.id}
                href={`/milestones/${plan.id}`}
                title={plan.title}
                detail={
                  plan.dueDate
                    ? t(`Dự kiến hoàn thành ${dueDateLabel(plan.dueDate, t.locale)}`)
                    : t("Chưa đặt hạn hoàn thành")
                }
                badge={<span className="tag lavender">{t("Đang học")}</span>}
              />
            ))}
          </div>
        </section>
      )}
      <section className="card stack">
        <SectionTitle>{t("Kỹ năng gợi ý từ các JD đã đối chiếu")}</SectionTitle>
        {suggestions.length ? (
          <ul className="stack compact">
            {suggestions.map(({ id, jobId, title, missingSkills }) => (
              <li className="preview-block stack compact" key={id}>
                <strong>{title}</strong>
                <div className="skill-suggestion-row">
                  {missingSkills.map((skill) => (
                    <QuickStartSkillButton key={skill} skill={skill} jobId={jobId} />
                  ))}
                </div>
                <Link className="text-link fit" href={`/jobs/${jobId}/goals?assessment=${id}`}>
                  {t("Xem lý do và chọn bài học")}
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <>
            <p className="muted">
              {t(
                assessments.length
                  ? "Chưa có gợi ý kỹ năng mới từ các JD đã đối chiếu."
                  : "Hãy đối chiếu một JD với hồ sơ để xem kỹ năng cần bổ sung.",
              )}
            </p>
            <Link className="text-link fit" href="/jobs">
              {t("Về danh sách tuyển dụng")}
            </Link>
          </>
        )}
      </section>
      <section className="card stack">
        <SectionTitle>{t("Tự thêm kỹ năng")}</SectionTitle>
        <SkillPlanForm quickSkills={quickSkills} />
      </section>
    </div>
  );
}
