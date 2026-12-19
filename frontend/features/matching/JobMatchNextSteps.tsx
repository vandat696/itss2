import { useT } from "@/frontend/i18n/useT";
import { generateGoalCandidates } from "@/shared/milestones/GoalSuggestionEngine";
import Link from "next/link";
import { ArrowUpRight, Sparkles } from "lucide-react";
import type { Item } from "@/shared/matching/JobMatchingRules";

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
  const t = useT();
  const { candidates } = generateGoalCandidates({ jobId, jobTitle, items });
  const apply = applyUrl && /^https?:\/\//i.test(applyUrl) ? applyUrl : null;
  const primary = !hasProfile ? "profile" : candidates.length ? "goals" : apply ? "apply" : "profile";
  const profileLink = (
    <Link className={`button ${primary === "profile" ? "primary" : "quiet"}`} href={`/profile?job=${jobId}`}>
      {t(hasProfile ? "Cập nhật hồ sơ" : "Nhập hồ sơ")}
    </Link>
  );
  const goalsLink = (
    <Link
      className={`button ${primary === "goals" ? "primary" : "secondary"}`}
      href={`/jobs/${encodeURIComponent(jobId)}/goals?assessment=${encodeURIComponent(assessmentId)}`}
    >
      <Sparkles size={17} />{t(" Xem và nhận bài học")}</Link>
  );
  const applyLink = apply && (
    <a
      className={`button ${primary === "apply" ? "primary" : "quiet"}`}
      href={apply}
      target="_blank"
      rel="noopener noreferrer"
    >{t("Mở trang ứng tuyển ")}<ArrowUpRight size={15} />
    </a>
  );
  const links = { profile: profileLink, goals: goalsLink, apply: applyLink };

  return (
    <aside className="actions fit-links">
      {links[primary]}
      {primary !== "goals" && candidates.length > 0 && goalsLink}
      {primary !== "profile" && profileLink}
      <Link className="button quiet" href={`/jobs?view=${encodeURIComponent(jobId)}`}>
        {t("Xem JD")}
      </Link>
      {primary !== "apply" && applyLink}
      <Link className="button quiet" href="/journeys">{t("Xem hành trình")}</Link>
      {saved && <small>{t("Đã lưu cơ hội vào hành trình")}</small>}
    </aside>
  );
}
