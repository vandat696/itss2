import Link from "next/link";
import { History } from "lucide-react";
import type { AssessmentHistory } from "@/backend/matching/AssessmentData";
import { assessmentSummary } from "@/shared/matching/JobMatchingRules";
import { Disclosure } from "@/frontend/components/SharedUi";

const timeLabel = new Intl.DateTimeFormat("vi-VN", { dateStyle: "short", timeStyle: "short", timeZone: "Asia/Bangkok" });
type Entry = AssessmentHistory[number];

function Snapshot({ label, entry }: { label: string; entry: Entry }) {
  const { assessed, requiredGaps, unknown } = assessmentSummary(entry.items);
  return <div className="preview-block stack compact">
    <h3>{label}</h3>
    <time dateTime={entry.createdAt.toISOString()}>{timeLabel.format(entry.createdAt)} · JD {entry.jobRevision}</time>
    <strong>{entry.percent === null ? "Chưa đủ thông tin" : `${entry.percent}% phù hợp`}</strong>
    <p className="muted">{assessed}/{entry.items.length} tiêu chí đã đánh giá · {unknown} cần xác nhận</p>
    <p className="muted">Còn {requiredGaps} điều kiện bắt buộc cần bổ sung</p>
  </div>;
}

export function MatchHistory({ jobId, history, currentId }: { jobId: string; history: AssessmentHistory; currentId: string }) {
  const selected = history.findIndex((entry) => entry.id === currentId);
  if (selected < 0) return null;
  const current = history[selected];
  const previous = history[selected + 1];
  const change = previous && [previous.jobRevision !== current.jobRevision && "JD", previous.profileRevision.getTime() !== current.profileRevision.getTime() && "hồ sơ"]
    .filter(Boolean).join(" và ");

  return <section id="match-history" className="card stack match-history" aria-labelledby="match-history-title">
    <div className="aside-note"><span className="tile-icon lavender"><History size={20} aria-hidden="true" /></span>
      <div><h2 id="match-history-title">Lịch sử đối chiếu</h2><p>{history.length} lần đối chiếu đã lưu</p></div>
    </div>
    {previous && <>
      <div className="comparison-grid"><Snapshot label="Lần trước" entry={previous} /><Snapshot label="Lần đang xem" entry={current} /></div>
      {change && <p className="muted">Đã thay đổi {change} giữa hai lần. Hãy xem số tiêu chí đủ thông tin khi so sánh tỷ lệ.</p>}
      <Link className="text-link fit" href={`/jobs/${jobId}/match?assessment=${previous.id}`}>Xem chi tiết lần trước</Link>
    </>}
    {history.length > 1 && <Disclosure label="Xem tất cả các lần đối chiếu">
      <ol className="stack compact">{history.map((entry, index) => <li key={entry.id}>
        <Link className="row-link" aria-current={entry.id === currentId ? "page" : undefined} href={`/jobs/${jobId}/match?assessment=${entry.id}`}>
          <div><strong>Lần {history.length - index} · {entry.percent === null ? "Chưa đủ thông tin" : `${entry.percent}% phù hợp`}</strong>
            <small>{timeLabel.format(entry.createdAt)} · JD {entry.jobRevision}</small></div>
          {entry.id === currentId && <span className="tag lavender">Đang xem</span>}
        </Link>
      </li>)}</ol>
    </Disclosure>}
  </section>;
}
