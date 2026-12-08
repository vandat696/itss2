import Link from "next/link";
import { ArrowUpRight, ListPlus } from "lucide-react";
import { redirect } from "next/navigation";
import { readAssessment, recordAssessment } from "@/modules/matching/data";
import { AssessmentForm } from "@/modules/matching/form";
import { Back, Disclosure, Heading, SectionTitle } from "@/shared/ui";

import { SearchParams, singleValues } from "@/shared/query";
import { assessmentSummary } from "@/modules/matching/domain";

export const dynamic = "force-dynamic";
export default async function MatchPage({ params, searchParams }: {
  params: Promise<{ id: string }>; searchParams: Promise<SearchParams>;
}) {
  const [{ id }, rawQuery] = await Promise.all([params, searchParams]);
  const query = singleValues(rawQuery, ["assessment", "saved", "updated"]);
  const result = query.assessment ? await readAssessment(id, query.assessment) : await recordAssessment(id);
  if (!result?.job) redirect("/jobs");
  if (!result.assessment) redirect(`/jobs?job=${id}`);
  const { job, profile, assessment } = result;
  const summary = assessmentSummary(assessment.items);
  const matchHref = `/jobs/${id}/match`;
  const isHistorical = Boolean(query.assessment && (assessment.jobRevision !== job.revision || assessment.profileRevision.getTime() !== (profile?.updatedAt?.getTime() ?? 0)));
  const gaps = assessment.items.filter((item) => item.outcome === "GAP" && item.type === "REQUIRED");
  const focus = gaps[0] ?? assessment.items.find((item) => item.outcome === "UNKNOWN") ?? assessment.items.find((item) => item.outcome === "GAP");
  const milestoneHref = `/milestones/new?${new URLSearchParams({ from: "match", job: id, ...(query.assessment && { assessment: query.assessment }), ...(focus && { title: `${focus.outcome === "UNKNOWN" ? "Làm rõ" : "Bổ sung"}: ${focus.value}`.slice(0, 160), type: focus.outcome === "UNKNOWN" ? "CLARIFY" : focus.kind === "SKILL" ? "SKILL" : "RESEARCH" }) })}`;
  const applyUrl = job.applyUrl && /^https?:\/\//i.test(job.applyUrl) ? job.applyUrl : null;
  return <>
    <Back href="/jobs">Về danh sách tuyển dụng</Back>
    <Heading japanese="適合度の評価結果" title="Kết quả độ phù hợp">{job.title} · {job.company}{job.sample ? " · Tin mẫu" : ""}</Heading>
    {!isHistorical && (query.saved && job.saved || query.updated) && <p className="notice green" role="status">{query.saved ? "Đã lưu kết quả vào hành trình." : "Đã cập nhật kết quả đối chiếu."}</p>}
    {isHistorical && <p className="notice amber">Đây là kết quả đã ghi nhận trước khi hồ sơ hoặc JD thay đổi. <Link className="text-link" href={matchHref} prefetch={false}>Mở kết quả hiện tại</Link></p>}
    <div className="layout-side match-layout">
      <div className="stack">
        <section className="card score-summary">
          <div><h2>{assessment.percent === null ? "Chưa đủ thông tin để đánh giá" : "Mức độ phù hợp ước tính"}</h2><p>{assessment.percent === null ? "Kiểm tra các yêu cầu bên dưới hoặc bổ sung thông tin hồ sơ." : "Tỷ lệ yêu cầu bạn đáp ứng trong số các tiêu chí đánh giá được, có tính trọng số."}</p></div>
          {assessment.percent !== null && <strong className="score-number">{assessment.percent}%</strong>}
        </section>
        <section className="assessment-overview card stack" aria-label="Phạm vi kết quả đánh giá">
          <p><strong>{summary.assessed} / {assessment.items.length} tiêu chí đủ thông tin</strong> để tính tỷ lệ theo trọng số.</p>
          <div className="assessment-totals"><div><strong>{summary.met}</strong><span>Điểm mạnh</span></div><div><strong>{summary.assessed - summary.met}</strong><span>Có thể cải thiện</span></div><div><strong>{summary.unknown}</strong><span>Cần hỏi thêm</span></div></div>
          {!assessment.items.length ? <p className="muted">Chưa có tiêu chí để đánh giá. Bạn có thể bổ sung yêu cầu từ JD trước.</p> : summary.unknown > 0 ? <p className="assessment-reassurance">Còn {summary.unknown} tiêu chí cần bổ sung hoặc xác nhận, chưa được tính vào tỷ lệ. Những điểm chưa rõ trong JD không phải kết luận về năng lực của bạn.</p> : <p className="muted">Tất cả tiêu chí hiện đã có kết quả đối chiếu. Bạn vẫn có thể trao đổi với nhà tuyển dụng về cách đáp ứng trong thực tế.</p>}
        </section>
        {gaps.length > 0 && <div className="notice amber"><strong>Yêu cầu bắt buộc cần bổ sung</strong><p>{gaps.map((item) => item.value).join(" · ")}</p></div>}
<<<<<<< HEAD
      </div>
      <aside className="stack">
        <section className="card stack"><SectionTitle detail={profile && focus ? `${focus.outcome === "UNKNOWN" ? "Làm rõ" : "Bổ sung"} · ${focus.value}` : undefined}>Bước tiếp theo</SectionTitle>
          {profile && (focus || !applyUrl) && <Link className="button primary" href={milestoneHref}><ListPlus size={17} /> Tạo cột mốc cải thiện</Link>}
          {!profile && <Link className="button primary" href={`/profile?job=${id}`}>Nhập hồ sơ</Link>}
          {applyUrl && profile && !focus && <a className="button primary" href={applyUrl} target="_blank" rel="noopener noreferrer">Mở trang ứng tuyển <ArrowUpRight size={15} /></a>}
          <div className="actions">
            {profile && <Link className="button quiet" href={`/profile?job=${id}`}>Cập nhật hồ sơ</Link>}
            <Link className="button quiet" href={`/jobs?job=${id}`}>Sửa yêu cầu tuyển dụng</Link>
            {applyUrl && (!profile || focus) && <a className="button quiet" href={applyUrl} target="_blank" rel="noopener noreferrer">Mở trang ứng tuyển <ArrowUpRight size={15} /></a>}
            {(!profile || (!focus && applyUrl)) && <Link className="button quiet" href={milestoneHref}>Tạo cột mốc cải thiện</Link>}
            <Link className="button quiet" href="/journey">Xem hành trình</Link>
          </div>
          {job.saved && <small>Đã lưu cơ hội vào hành trình</small>}
          <Disclosure label="Cách tính điểm"><p className="muted">Điểm bằng tổng trọng số đạt chia cho tổng trọng số đánh giá được. Yêu cầu bắt buộc có trọng số 2, ưu tiên có trọng số 1.</p></Disclosure>
=======
        <AssessmentForm key={`${assessment.id}-${assessment.updatedAt.getTime()}`} id={assessment.id} jobId={id} items={assessment.items} historical={isHistorical} saved={Boolean(job.saved)} />
      </div>
      <aside className="stack">
        <section className="card stack"><SectionTitle>Bước tiếp theo</SectionTitle>
          <Link className="button primary" href={milestoneHref}><ListPlus size={17} /> Tạo cột mốc cải thiện</Link>
          <Link className="button secondary" href={`/profile?job=${id}`}>{profile ? "Cập nhật hồ sơ" : "Nhập hồ sơ"}</Link>
          <Link className="button secondary" href={`/jobs?job=${id}#job-detail`}>Sửa yêu cầu tuyển dụng</Link>
          <Link className="button secondary" href={`/applications/new?job=${encodeURIComponent(id)}`}>Theo dõi đơn ứng tuyển</Link>
          {applyUrl && <a className="button secondary" href={applyUrl} target="_blank" rel="noopener noreferrer">Mở trang ứng tuyển <ArrowUpRight size={15} /></a>}
          <Link className="text-link" href="/journey">Xem hành trình</Link>
>>>>>>> 0dd5eeaae8d2158fb1247b21eeaa4c54483b5798
        </section>
      </aside>
      <AssessmentForm key={`${assessment.id}-${assessment.updatedAt.getTime()}`} id={assessment.id} items={assessment.items} historical={isHistorical} saved={Boolean(job.saved)} />
    </div>
  </>;
}
