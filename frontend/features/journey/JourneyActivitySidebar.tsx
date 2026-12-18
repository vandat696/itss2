import Link from "next/link";
import type { Journey } from "@/backend/journey/JourneyQueries";
import { dateLabel, Disclosure, SectionTitle } from "@/frontend/components/SharedUi";

import { learningDetailsSchema } from "@/backend/milestones/MilestoneService";

export function JourneyActivitySidebar({ journey }: { journey: Journey }) {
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
        <SectionTitle>Nhật ký tiến bộ</SectionTitle>
        {timeline.length ? (
          <ol className="timeline">
            {timeline.map((event) => {
              const learning = learningDetailsSchema.safeParse(event.learningResult).data;
              return <li key={event.id}>
                <time dateTime={event.createdAt.toISOString()}>{dateLabel(event.createdAt)}</time>
                <strong>{event.title}</strong>
                <p>{event.detail}</p>
                {learning?.experience && <p>Kinh nghiệm · {learning.experience}</p>}
                {learning?.projects && <p>Dự án · {learning.projects}</p>}
                {event.milestoneId && <Link className="text-link" href={`/milestones/${event.milestoneId}`}>Xem thành quả</Link>}
              </li>;
            })}
          </ol>
        ) : (
          <p className="muted">Các lần cập nhật hồ sơ và cột mốc hoàn thành sẽ xuất hiện ở đây.</p>
        )}
        <Disclosure label="Xem thống kê">
          <dl className="metrics">
            {stats.map(({ label, value }) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
          </dl>
        </Disclosure>
      </section>
    </aside>
  );
}
