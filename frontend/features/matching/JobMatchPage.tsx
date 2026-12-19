import { getT } from "@/backend/i18n/getT";
import Link from "next/link";
import { redirect } from "next/navigation";
import { requireUser } from "@/backend/auth/Session";
import { readAssessment, readAssessmentHistory, recordAssessment } from "@/backend/matching/AssessmentData";
import { singleValues, type SearchParams } from "@/frontend/routing/SearchParams";
import { Back, Heading } from "@/frontend/components/SharedUi";
import { AssessmentForm } from "./AssessmentForm";
import { AssessmentHistoryCompare } from "./AssessmentHistoryCompare";
import { JobMatchNextSteps } from "./JobMatchNextSteps";
import { JobMatchScoreSummary } from "./JobMatchScoreSummary";
import { ScheduleConflictBanner } from "./ScheduleConflictBanner";
import { ExternalSkillComparison } from "./ExternalSkillComparison";
import { JobAiAdvicePanel } from "@/frontend/features/ai/JobAiAdvicePanel";
import { skillMatches } from "@/shared/matching/SkillNormalizer";

type Props = { params: Promise<{ id: string }>; searchParams: Promise<SearchParams> };

export default async function MatchPage({ params, searchParams }: Props) {
  const t = await getT();
  const [{ id }, rawQuery] = await Promise.all([params, searchParams]);
  const user = await requireUser(`/jobs/${id}/match`);
  const query = singleValues(rawQuery, ["assessment", "saved", "updated"]);
  const result = query.assessment
    ? await readAssessment(user.id, id, query.assessment)
    : await recordAssessment(user.id, id);
  if (!result?.job) redirect("/jobs");
  if (!result.assessment) redirect(`/jobs?${result.job.confirmedAt || result.job.sample ? "view" : "job"}=${encodeURIComponent(id)}`);

  const { job, profile, assessment } = result;
  const history = await readAssessmentHistory(user.id, id);
  const revisionChanged =
    assessment.jobRevision !== job.revision ||
    assessment.profileRevision.getTime() !== (profile?.updatedAt.getTime() ?? 0);
  const historical = Boolean(query.assessment && revisionChanged);
  const saved = Boolean(job.saved);
  const externalSkills = historical ? [] : job.externalSkills.filter(skill => !assessment.items.some(
    item => item.kind === "SKILL" && skillMatches(item.value, skill),
  ));

  return (
    <>
      <Back href="/jobs">{t("Về danh sách tuyển dụng")}</Back>
      <Heading
        title={t("Kết quả đối chiếu JD")}
        action={
          history.length > 1 && (
            <a href="#match-history" className="button secondary">{t("So sánh lịch sử (")}{history.length})
            </a>
          )
        }
      >
        {job.title} · {job.company}
        {t(job.sample && " · Tin mẫu")}
      </Heading>
      {!historical && ((query.saved && saved) || query.updated) && (
        <p className="notice green" role="status">
          {t(query.saved && saved ? "Đã lưu cơ hội và kết quả đối chiếu." : "Đã cập nhật kết quả đối chiếu.")}
        </p>
      )}
      {historical && (
        <div className="notice amber">
          <strong>{t("Bạn đang xem kết quả đã lưu trước đó")}</strong>
          <p>{t("Hồ sơ hoặc yêu cầu tuyển dụng đã thay đổi sau lần đối chiếu này.")}{" "}
            <Link className="text-link" href={`/jobs/${id}/match`}>{t("Xem kết quả hiện tại")}</Link>
          </p>
        </div>
      )}
      <div className="layout-side match-layout">
        <div className="stack">
          <JobMatchScoreSummary percent={assessment.percent} items={assessment.items} hasExternalSkills={Boolean(externalSkills.length)} />
          <ExternalSkillComparison skills={externalSkills} profileSkills={profile?.skills ?? []} />
          <ScheduleConflictBanner report={assessment.scheduleReport} />
        </div>
        <JobMatchNextSteps
          jobTitle={job.title}
          jobId={id}
          assessmentId={assessment.id}
          items={assessment.items}
          hasProfile={Boolean(profile)}
          saved={saved}
          applyUrl={job.applyUrl}
        />
        <AssessmentForm
          key={`${assessment.id}-${assessment.updatedAt.getTime()}`}
          id={assessment.id}
          jobId={id}
          items={assessment.items}
          historical={historical}
          saved={saved}
          external={Boolean(job.externalSource)}
        />
      </div>
      {!historical && <JobAiAdvicePanel jobId={id} assessmentId={assessment.id} />}
      <AssessmentHistoryCompare
        jobId={id}
        currentViewingId={assessment.id}
        history={history.map((entry) => ({
          id: entry.id,
          jobRevision: entry.jobRevision,
          percent: entry.percent,
          note: entry.note,
          createdAt: entry.createdAt.toISOString(),
          items: entry.items,
        }))}
      />
    </>
  );
}
