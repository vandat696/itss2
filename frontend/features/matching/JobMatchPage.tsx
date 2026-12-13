import Link from "next/link";
import { redirect } from "next/navigation";
import { readAssessment, readAssessmentHistory, recordAssessment } from "@/backend/matching/AssessmentData";
import { AssessmentForm } from "./AssessmentForm";
import { singleValues, type SearchParams } from "@/frontend/routing/SearchParams";
import { Back, Heading } from "@/frontend/components/SharedUi";
import { JobMatchNextSteps } from "./JobMatchNextSteps";
import { MatchHistory } from "./MatchHistory";
import { JobMatchScoreSummary } from "./JobMatchScoreSummary";


type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<SearchParams>;
};

export default async function MatchPage({ params, searchParams }: Props) {
  const [{ id }, rawQuery] = await Promise.all([params, searchParams]);
  const query = singleValues(rawQuery, ["assessment", "saved", "updated"]);
  const result = query.assessment ? await readAssessment(id, query.assessment) : await recordAssessment(id);
  if (!result?.job) redirect("/jobs");
  if (!result.assessment) redirect(`/jobs?job=${id}`);

  const { job, profile, assessment } = result;
  const history = await readAssessmentHistory(id);
  const revisionChanged = assessment.jobRevision !== job.revision
    || assessment.profileRevision.getTime() !== (profile?.updatedAt.getTime() ?? 0);
  const historical = Boolean(query.assessment && revisionChanged);
  const saved = Boolean(job.saved);

  return (
    <>
      <Back href="/jobs">Về danh sách tuyển dụng</Back>
      <Heading japanese="適合度の評価結果" title="Kết quả độ phù hợp" action={
        history.length > 1 && <a href="#match-history" className="button secondary">Xem lịch sử đối chiếu</a>
      }>
        {job.title} · {job.company}{job.sample && " · Tin mẫu"}
      </Heading>
      {!historical && ((query.saved && saved) || query.updated) && (
        <p className="notice green" role="status">
          {query.saved ? "Đã lưu kết quả vào hành trình." : "Đã cập nhật kết quả đối chiếu."}
        </p>
      )}
      {historical && (
        <p className="notice amber">
          Đây là kết quả đã ghi nhận trước khi hồ sơ hoặc JD thay đổi.{" "}
          <Link className="text-link" href={`/jobs/${id}/match`} prefetch={false}>Mở kết quả hiện tại</Link>
        </p>
      )}
      <div className="layout-side match-layout">
        <JobMatchScoreSummary percent={assessment.percent} items={assessment.items} />
        <AssessmentForm
          key={`${assessment.id}-${assessment.updatedAt.getTime()}`}
          id={assessment.id}
          jobId={id}
          items={assessment.items}
          historical={historical}
          saved={saved}
        />
        <JobMatchNextSteps
          jobId={id}
          assessmentId={historical ? assessment.id : undefined}
          items={assessment.items}
          hasProfile={Boolean(profile)}
          saved={saved}
          applyUrl={job.applyUrl}
        />
      </div>
      <MatchHistory jobId={id} history={history} currentId={assessment.id} />
    </>
  );
}
