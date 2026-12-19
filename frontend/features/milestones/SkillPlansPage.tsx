import Link from "next/link";
import { requireUser } from "@/backend/auth/Session";
import { db } from "@/backend/database/PrismaClient";
import { getT } from "@/backend/i18n/getT";
import { visibleJobsWhere } from "@/backend/jobs/JobPostingQueries";
import { itemSchema } from "@/backend/matching/AssessmentData";
import { Back, Heading, SectionTitle } from "@/frontend/components/SharedUi";
import { generateGoalCandidates, isDuplicateMilestone } from "@/shared/milestones/GoalSuggestionEngine";
import { SkillPlanForm } from "./SkillPlanForm";

export default async function SkillPlansPage() {
  const [t, user] = await Promise.all([getT(), requireUser("/journeys/skills")]);
  const [assessments, milestones] = await Promise.all([
    db.matchAssessment.findMany({
      where: { userId: user.id, job: visibleJobsWhere(user.id) },
      distinct: ["jobId"],
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      select: { id: true, jobId: true, items: true, job: { select: { title: true } } },
    }),
    db.milestone.findMany({ where: { userId: user.id }, select: { title: true, type: true, targetSkill: true, jobId: true } }),
  ]);
  const suggestions = assessments.flatMap(({ id, jobId, items, job }) => {
    const { candidates } = generateGoalCandidates({ jobId, jobTitle: job.title, items: itemSchema.parse(items) });
    const missingSkills = candidates.filter(goal => !isDuplicateMilestone(milestones, goal)).map(goal => goal.targetSkill);
    return missingSkills.length ? [{ id, jobId, title: job.title, missingSkills }] : [];
  });

  return <div className="reading-width stack">
    <Back href="/journeys#levels">{t("Về cây kinh nghiệm")}</Back>
    <Heading title={t("Chọn kỹ năng để học")}>
      {t("Chọn kỹ năng còn thiếu trong JD hoặc thêm kỹ năng bạn muốn học.")}
    </Heading>
    <section className="card stack">
      <SectionTitle>{t("Kỹ năng gợi ý từ các JD đã đối chiếu")}</SectionTitle>
      {suggestions.length ? <ul className="stack compact">
        {suggestions.map(({ id, jobId, title, missingSkills }) => <li className="preview-block stack compact" key={id}>
          <strong>{title}</strong>
          <div className="tags">{missingSkills.map(skill => <span className="tag lavender" key={skill}>{skill}</span>)}</div>
          <Link className="text-link fit" href={`/jobs/${jobId}/goals?assessment=${id}`}>{t("Xem lý do và chọn bài học")}</Link>
        </li>)}
      </ul> : <>
        <p className="muted">{t(assessments.length ? "Chưa có gợi ý kỹ năng mới từ các JD đã đối chiếu." : "Hãy đối chiếu một JD với hồ sơ để xem kỹ năng cần bổ sung.")}</p>
        <Link className="text-link fit" href="/jobs">{t("Về danh sách tuyển dụng")}</Link>
      </>}
    </section>
    <section className="card stack">
      <SectionTitle>{t("Tự thêm kỹ năng")}</SectionTitle>
      <SkillPlanForm />
    </section>
  </div>;
}
