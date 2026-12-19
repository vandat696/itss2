import { useT } from "@/frontend/i18n/useT";
import Link from "next/link";
import { Plus } from "lucide-react";
import type { Journey } from "@/backend/journey/JourneyQueries";
import { calendarToday, deadlineState, dueDateLabel, milestoneLabels } from "@/shared/milestones/MilestoneRules";
import { dateLabel, Empty, RowLink, SectionTitle } from "@/frontend/components/SharedUi";

const tabs = [
  { value: "all", label: "Tất cả" },
  { value: "open", label: "Đang mở" },
  { value: "overdue", label: "Quá hạn" },
  { value: "completed", label: "Hoàn thành" },
] as const;

const badges = {
  completed: { label: "Hoàn thành", tone: "green" },
  overdue: { label: "Quá hạn", tone: "danger" },
  today: { label: "Đến hạn hôm nay", tone: "amber" },
  open: { label: "Đang mở", tone: "neutral" },
};

type Props = Pick<Journey, "milestones" | "completed" | "progress"> & {
  status?: string;
  primaryAction: boolean;
  baseHref?: string;
  newHref?: string;
};
type Milestone = Journey["milestones"][number];

function compareMilestones(a: Milestone, b: Milestone) {
  if (a.status !== b.status) return a.status === "COMPLETED" ? 1 : -1;
  return (a.dueDate ?? "9999-12-31").localeCompare(b.dueDate ?? "9999-12-31");
}

function MilestoneRow({ item, today }: { item: Milestone; today: string }) {
  const t = useT();
  const badge = badges[deadlineState(item, today)];
  const date = item.dueDate ? `Hạn ${dueDateLabel(item.dueDate, t.locale)}` : dateLabel(item.completedAt ?? item.createdAt, t.locale);
  return (
    <RowLink
      href={`/milestones/${item.id}`}
      title={t(item.title)}
      detail={t(`${[milestoneLabels[item.type], item.career, date, item.successCriteria].filter(Boolean).join(" · ")}`)}
      badge={<span className={`tag ${badge.tone}`}>{t(badge.label)}</span>}
    />
  );
}

export function JourneyMilestoneList({ milestones, completed, progress, status, primaryAction, baseHref = "/journey", newHref = "/milestones/new" }: Props) {
  const t = useT();
  const active = tabs.find((tab) => tab.value === status)?.value ?? "all";
  const today = calendarToday();
  const visible = milestones.filter((item) => {
    if (active === "all") return true;
    if (active === "open") return item.status === "OPEN";
    return deadlineState(item, today) === active;
  }).sort(compareMilestones);
  const total = milestones.length;

  return (
    <section className="card stack">
      <div className="section-heading-row">
        <SectionTitle detail={t(total ? `${completed} / ${total} cột mốc đã hoàn thành` : undefined)}>{t("Cột mốc của bạn")}</SectionTitle>
        <Link className={`button ${primaryAction ? "primary" : "secondary"}`} href={newHref}>
          <Plus size={17} />{t(" Tạo cột mốc")}</Link>
      </div>
      {total > 0 && (
        <>
          <progress className="progress" aria-label={t("Tiến độ cột mốc")} value={progress} max={100} />
          <nav className="milestone-tabs" aria-label={t("Lọc cột mốc")}>
            {tabs.map(({ value, label }) => (
              <Link
                key={value}
                href={value === "all" ? `${baseHref}#milestone-list` : `${baseHref}?status=${value}#milestone-list`}
                aria-current={active === value ? "page" : undefined}
              >
                {t(label)}
              </Link>
            ))}
          </nav>
        </>
      )}
      <div id="milestone-list" className="stack compact">
        {total === 0 && <Empty title={t("Chưa có cột mốc")}>{t("Ví dụ, bạn có thể đặt mục tiêu bổ sung một dự án vào CV.")}</Empty>}
        {total > 0 && visible.length === 0 && (
          <Empty title={t("Không có cột mốc trong nhóm này")}>
            <Link href={`${baseHref}#milestone-list`} className="text-link">{t("Xem tất cả cột mốc")}</Link>
          </Empty>
        )}
        {visible.length > 0 && <ol className={baseHref === "/journey" ? "stack compact" : "milestone-map stack compact"}>
          {visible.map((item) => <li key={item.id} data-completed={item.status === "COMPLETED"}><MilestoneRow item={item} today={today} /></li>)}
        </ol>}
      </div>
    </section>
  );
}
