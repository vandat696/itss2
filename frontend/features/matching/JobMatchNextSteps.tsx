import { generateGoalCandidates } from "@/shared/milestones/GoalSuggestionEngine";
import Link from "next/link";
import { ArrowUpRight, Sparkles } from "lucide-react";
import type { Item } from "@/shared/matching/JobMatchingRules";
import { displayOutcome } from "./AssessmentMilestoneUrl";
import { Disclosure, SectionTitle } from "@/frontend/components/SharedUi";

type Props = {
  jobId: string;
  jobTitle: string;
  assessmentId: string;
  items: Item[];
  hasProfile: boolean;
  saved: boolean;
  applyUrl: string | null;
};

export function JobMatchNextSteps({ jobId, jobTitle, assessmentId, items, hasProfile, saved, applyUrl }: Props) {
  const { candidates } = generateGoalCandidates({ jobId, jobTitle, items });
  const focus =
    items.find((item) => item.type === "REQUIRED" && item.outcome === "GAP") ??
    items.find((item) => displayOutcome(item) === "UNKNOWN") ??
    items.find((item) => item.outcome === "GAP");

  const apply = applyUrl && /^https?:\/\//i.test(applyUrl) ? applyUrl : null;
  const primary = !hasProfile ? "profile" : candidates.length ? "goals" : apply ? "apply" : "profile";
  const detail =
    hasProfile && focus ? `${displayOutcome(focus) === "UNKNOWN" ? "Làm rõ" : "Bổ sung"} · ${focus.value}` : undefined;

  const profileLink = (
    <Link className={`button ${primary === "profile" ? "primary" : "quiet"}`} href={`/profile?job=${jobId}`}>
      {hasProfile ? "Cập nhật hồ sơ" : "Nhập hồ sơ"}
    </Link>
  );
  const goalsLink = (
    <Link
      className={`button ${primary === "goals" ? "primary" : "secondary"}`}
      href={`/jobs/${encodeURIComponent(jobId)}/goals?assessment=${encodeURIComponent(assessmentId)}`}
    >
      <Sparkles size={17} /> Xem và nhận bài học
    </Link>
  );
  const applyLink = apply && (
    <a
      className={`button ${primary === "apply" ? "primary" : "quiet"}`}
      href={apply}
      target="_blank"
      rel="noopener noreferrer"
    >
      Mở trang ứng tuyển <ArrowUpRight size={15} />
    </a>
  );
  const links = { profile: profileLink, goals: goalsLink, apply: applyLink };

  return (
    <aside className="stack">
      <section className="card stack">
        <SectionTitle detail={detail}>Bước tiếp theo</SectionTitle>
        {candidates.length > 0 && <ul className="task-preview">
          {candidates.slice(0, 3).map(task => <li key={task.key}><Sparkles size={16} />{task.title}</li>)}
        </ul>}
        {links[primary]}
        <div className="actions">
          {primary !== "goals" && candidates.length > 0 && goalsLink}
          {primary !== "profile" && profileLink}
          <Link className="button quiet" href={`/jobs?job=${jobId}#job-detail`}>
            Sửa yêu cầu tuyển dụng
          </Link>
          <Link className="button quiet" href={`/applications/new?job=${encodeURIComponent(jobId)}`}>
            Theo dõi đơn ứng tuyển
          </Link>
          {primary !== "apply" && applyLink}
          <Link className="button quiet" href="/journeys">
            Xem hành trình
          </Link>
        </div>
        {saved && <small>Đã lưu cơ hội vào hành trình</small>}
        <Disclosure label="Cách tính điểm">
          <p className="muted">
            Điểm bằng tổng trọng số đạt chia cho tổng trọng số đánh giá được. Yêu cầu bắt buộc có trọng số 2, ưu tiên có
            trọng số 1. Tiêu chí chưa rõ hoặc thiếu thông tin không bị tính vào mẫu số.
          </p>
        </Disclosure>
      </section>
    </aside>
  );
}
