import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { statusLabels, statusTones } from "@/shared/applications/ApplicationRules";
import type { Journey } from "@/backend/journey/JourneyQueries";
import { dateLabel, Disclosure, RowLink, SectionTitle } from "@/frontend/components/SharedUi";

import { JourneyGrowth } from "./JourneyGrowth";
import { learningDetailsSchema } from "@/backend/milestones/MilestoneService";

function RecentApplications({ applications }: Pick<Journey, "applications">) {
  return (
    <section className="card stack">
      <SectionTitle detail="Các đơn vừa cập nhật, để bạn tiếp tục từ nơi đã dừng.">Ứng tuyển gần đây</SectionTitle>
      {applications.map(({ id, title, company, status }) => (
        <RowLink
          key={id}
          href={`/applications/${id}`}
          title={title}
          detail={company}
          badge={<span className={`tag ${statusTones[status]}`}>{statusLabels[status]}</span>}
        />
      ))}
      <Link className="text-link actions" href="/applications">Theo dõi ứng tuyển <ArrowUpRight size={15} /></Link>
    </section>
  );
}

export function JourneyActivitySidebar({ journey }: { journey: Journey }) {
  const { applications, timeline, profile } = journey;
  const showProgress = Boolean(profile || timeline.length || journey.assessed);
  if (!showProgress && !applications.length) return null;

  const stats = [
    { label: "Tin đã đánh giá", value: journey.assessed },
    { label: "Cơ hội đã lưu", value: journey.saved },
    { label: "Lần cập nhật CV", value: journey.cvUpdates },
  ];

  return (
    <aside className="stack">
      <JourneyGrowth journey={journey} />
      {showProgress && <section className="card stack">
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
      </section>}
      {applications.length > 0 && <RecentApplications applications={applications} />}
    </aside>
  );
}
