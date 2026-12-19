import { useT } from "@/frontend/i18n/useT";
import Link from "next/link";
import type { Journey } from "@/backend/journey/JourneyQueries";
import { dateLabel, Disclosure, SectionTitle } from "@/frontend/components/SharedUi";

import { learningDetailsSchema } from "@/backend/milestones/MilestoneService";

export function JourneyActivitySidebar({ journey }: { journey: Journey }) {
  const t = useT();
  const { timeline, profile } = journey;
  const showProgress = Boolean(profile || timeline.length || journey.assessed);
  if (!showProgress) return null;

  const stats = [
    { label: "Tin đã đánh giá", value: journey.assessed },
    { label: "Cơ hội đã lưu", value: journey.saved },
    { label: "Lần cập nhật CV", value: journey.cvUpdates },
  ];

  return (
    <aside className="stack">
      <section className="card stack">
        <SectionTitle>{t("Nhật ký tiến bộ")}</SectionTitle>
        {timeline.length ? (
          <ol className="timeline">
            {timeline.map((event) => {
              const learning = learningDetailsSchema.safeParse(event.learningResult).data;
              return <li key={event.id} id={`progress-${event.id}`}>
                <time dateTime={event.createdAt.toISOString()}>{t(dateLabel(event.createdAt, t.locale))}</time>
                <strong>{event.title}</strong>
                <p>{t(event.detail)}</p>
                {learning?.experience && <p>{t("Kinh nghiệm · ")}{t(learning.experience)}</p>}
                {learning?.projects && <p>{t("Dự án · ")}{t(learning.projects)}</p>}
                {event.milestoneId && <Link className="text-link" href={`/milestones/${event.milestoneId}`}>{t("Xem thành quả")}</Link>}
              </li>;
            })}
          </ol>
        ) : (
          <p className="muted">{t("Các lần cập nhật hồ sơ và cột mốc hoàn thành sẽ xuất hiện ở đây.")}</p>
        )}
        <Disclosure label={t("Xem thống kê")}>
          <dl className="metrics">
            {stats.map(({ label, value }) => <div key={label}><dt>{t(label)}</dt><dd>{value}</dd></div>)}
          </dl>
        </Disclosure>
      </section>
    </aside>
  );
}
