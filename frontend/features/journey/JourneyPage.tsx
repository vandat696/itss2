import { BookOpen, BriefcaseBusiness, CircleCheckBig, Zap } from "lucide-react";
import { requireUser } from "@/backend/auth/Session";
import { getT } from "@/backend/i18n/getT";
import { readProgressStats } from "@/backend/journey/JourneyQueries";
import { Back } from "@/frontend/components/SharedUi";
import { useT } from "@/frontend/i18n/useT";
import "./ProgressStats.css";

type Stats = Awaited<ReturnType<typeof readProgressStats>>;

function WeeklyChart({ week }: Pick<Stats, "week">) {
  const t = useT();
  const series = [
    { key: "accepted", label: "Đã nhận", color: "#199ade" },
    { key: "completed", label: "Đã hoàn thành", color: "#54aa21" },
  ] as const;
  const step = Math.ceil(Math.max(4, ...week.map(day => Math.max(day.accepted, day.completed))) / 4);
  const x = (index: number) => 100 * index / 6;
  const y = (count: number) => 100 - 25 * count / step;
  const dateFormat = new Intl.DateTimeFormat(t.locale, { day: "numeric", month: "numeric", timeZone: "UTC" });

  return (
    <section className="card weekly-chart">
      <h2>{t("Nhiệm vụ · 7 ngày qua")}</h2>
      <div className="chart-key">
        {series.map(({ key, label, color }) => (
          <span key={key}><i style={{ background: color }} />{t(label)}</span>
        ))}
      </div>
      <div className="chart-plot">
        {[0, 1, 2, 3, 4].map(tick => (
          <div className="chart-line" key={tick} style={{ top: `${y(tick * step)}%` }}>
            <span>{tick * step}</span>
          </div>
        ))}
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          {series.map(({ key, color }) => (
            <polyline key={key} points={week.map((day, index) => `${x(index)},${y(day[key])}`).join(" ")}
              fill="none" stroke={color} strokeWidth="3" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
          ))}
        </svg>
        {week.map((day, index) => (
          <div className="chart-day" key={day.date} style={{ left: `${x(index)}%` }}>
            <time dateTime={day.date}>{dateFormat.format(new Date(day.date))}</time>
            {series.map(({ key, color, label }) => (
              <span key={key} className="chart-dot" style={{ top: `${y(day[key])}%`, background: color }}>
                <span className="sr-only">{t(label)} {day[key]}</span>
              </span>
            ))}
            <div className="chart-values" aria-hidden="true">
              {series.map(({ key, label }) => <span key={key}>{t(label)} <b>{day[key]}</b></span>)}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function TaskProgress({ accepted, completed, active, overdue }: Stats) {
  const t = useT();
  const done = accepted ? 100 * completed / accepted : 0;
  const remaining = accepted ? 100 * active / accepted : 0;
  const parts = [
    { label: "Đã hoàn thành", value: completed, color: "#65bd2d" },
    { label: "Đang thực hiện", value: active, color: "#ffbf24" },
    { label: "Quá hạn", value: overdue, color: "#f66b62" },
  ];
  const background = accepted
    ? `conic-gradient(${parts[0].color} ${done}%, ${parts[1].color} ${done}% ${done + remaining}%, ${parts[2].color} 0)`
    : "#eeeae2";
  return (
    <section className="card task-progress">
      <h2>{t("Tiến độ nhiệm vụ")}</h2>
      <div className="stats-ring" style={{ background }}>
        <strong>{accepted ? `${Math.round(done)}%` : "—"}</strong>
        <small>{t("Đã hoàn thành")}</small>
      </div>
      <dl>
        {parts.map(({ label, value, color }) => (
          <div key={label}><dt><i style={{ background: color }} />{t(label)}</dt><dd>{value}</dd></div>
        ))}
      </dl>
    </section>
  );
}

export default async function JourneyPage() {
  const user = await requireUser("/journey");
  const [t, stats] = await Promise.all([getT(), readProgressStats(user.id)]);
  const totals = [
    { label: "Nhiệm vụ đã nhận", count: stats.accepted, icon: Zap, tone: "gold" },
    { label: "Đã hoàn thành", count: stats.completed, icon: CircleCheckBig, tone: "lime" },
    { label: "Kỹ năng đã luyện", count: stats.skills, icon: BookOpen, tone: "blue" },
    { label: "Tin đã đối chiếu", count: stats.jobs, icon: BriefcaseBusiness, tone: "purple" },
  ];
  return (
    <div className="progress-stats">
      <Back href="/journeys">{t("Về cây kinh nghiệm")}</Back>
      <h1>{t("Nhật ký tiến bộ")}</h1>
      <dl className="stats-totals">
        {totals.map(({ label, count, icon: Icon, tone }) => (
          <div key={label} className="card">
            <dt><span data-tone={tone}><Icon size={24} aria-hidden="true" /></span>{t(label)}</dt>
            <dd>{count}</dd>
          </div>
        ))}
      </dl>
      <div className="stats-charts">
        <WeeklyChart week={stats.week} />
        <TaskProgress {...stats} />
      </div>
    </div>
  );
}
