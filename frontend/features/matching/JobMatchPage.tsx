import Link from "next/link";
import { redirect } from "next/navigation";
import { readAssessment, readAssessmentHistory, recordAssessment } from "@/backend/matching/AssessmentData";
import { AssessmentForm } from "./AssessmentForm";
import { AssessmentHistoryCompare } from "./AssessmentHistoryCompare";
import { singleValues, type SearchParams } from "@/frontend/routing/SearchParams";
import { Back, Heading } from "@/frontend/components/SharedUi";
import { JobMatchNextSteps } from "./JobMatchNextSteps";
import { JobMatchScoreSummary } from "./JobMatchScoreSummary";
import { ScheduleConflictBanner } from "./ScheduleConflictBanner";


type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<SearchParams>;
};

export default async function MatchPage({ params, searchParams }: Props) {
  const [{ id }, rawQuery] = await Promise.all([params, searchParams]);
  const query = singleValues(rawQuery, ["assessment", "saved", "updated", "reassessed"]);
  const result = query.assessment ? await readAssessment(id, query.assessment) : await recordAssessment(id);
  if (!result?.job) redirect("/jobs");
  if (!result.assessment) redirect(`/jobs?job=${id}`);
  const history = await readAssessmentHistory(id);

  const { job, profile, assessment, scheduleReport } = result;
  const revisionChanged = assessment.jobRevision !== job.revision
    || assessment.profileRevision.getTime() !== (profile?.updatedAt.getTime() ?? 0);
  const historical = Boolean(query.assessment && revisionChanged);
  const saved = Boolean(job.saved);

  return (
    <>
      <Back href="/jobs">Về danh sách tuyển dụng</Back>
      <Heading japanese="適合度の評価結果" title="Kết quả độ phù hợp">
        {job.title} · {job.company}{job.sample && " · Tin mẫu"}
      </Heading>
      {((query.saved && saved) || query.updated || query.reassessed) && (
        <p className="notice green" role="status">
          {query.reassessed
            ? "Đã lưu bản đối chiếu mới theo ngày mà không ghi đè kết quả trước đó."
            : query.saved
              ? "Đã lưu kết quả vào hành trình."
              : "Đã cập nhật kết quả đối chiếu."}
        </p>
      )}
      {historical && (
        <p className="notice amber">
          Đây là kết quả đã ghi nhận trước khi hồ sơ hoặc JD thay đổi.{" "}
          <Link className="text-link" href={`/jobs/${id}/match`} prefetch={false}>Mở kết quả hiện tại</Link>
        </p>
      )}
      <div className="layout-side match-layout">
        <div className="stack">
          <JobMatchScoreSummary percent={assessment.percent} items={assessment.items} sourceUrl={job.sourceUrl ?? job.applyUrl} />
          {scheduleReport && <ScheduleConflictBanner report={scheduleReport} />}
        </div>
        <JobMatchNextSteps
          jobId={id}
          assessmentId={query.assessment}
          items={assessment.items}
          hasProfile={Boolean(profile)}
          saved={saved}
          applyUrl={job.applyUrl}
        />
        <div className="stack">
          <AssessmentForm
            key={`${assessment.id}-${assessment.updatedAt.getTime()}`}
            id={assessment.id}
            jobId={id}
            items={assessment.items}
            historical={historical}
            saved={saved}
          />
          <AssessmentHistoryCompare
            jobId={id}
            history={history.map((entry) => ({
              ...entry,
              createdAt: entry.createdAt.toISOString(),
            }))}
          />
        </div>
      </div>
    </>
  );
}
