import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { statusLabels, statusTones } from "@/shared/applications/ApplicationRules";
import type { Journey } from "@/backend/journey/JourneyQueries";
import { dateLabel, Disclosure, RowLink, SectionTitle } from "@/frontend/components/SharedUi";
import { PlanBResetButton } from "@/frontend/components/PlanBResetButton";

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
  const { applications, timeline, initial, initialSkills, profile } = journey;
  const showProgress = Boolean(profile || timeline.length || journey.assessed);

  const latestCv = profile?.snapshots[0];
  const stats = [
    { label: "Kỹ năng bổ sung", value: journey.added },
    { label: "Tin đã đánh giá", value: journey.assessed },
    { label: "Cơ hội đã lưu", value: journey.saved },
    { label: "Lần cập nhật CV", value: journey.cvUpdates },
  ];

  return (
    <aside className="stack">
      {applications.length > 0 && <RecentApplications applications={applications} />}
      {showProgress && <section className="card stack">
        <SectionTitle>Nhật ký tiến bộ</SectionTitle>
        {timeline.length ? (
          <ol className="timeline">
            {timeline.map((event) => (
              <li key={event.id}>
                <time dateTime={event.createdAt.toISOString()}>{dateLabel(event.createdAt)}</time>
                <strong>{event.title}</strong>
                <p>{event.detail}</p>
              </li>
            ))}
          </ol>
        ) : (
          <p className="muted">Các lần cập nhật hồ sơ và cột mốc hoàn thành sẽ xuất hiện ở đây.</p>
        )}
        <Disclosure label="Xem thống kê">
          <dl className="metrics">
            {stats.map(({ label, value }) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
          </dl>
          <div className="stack compact">
            <strong>Điểm xuất phát</strong>
            {initial ? (
              <>
                <span>{initial.title}</span>
                <p className="muted">{dateLabel(initial.createdAt)} · {initial.detail}</p>
                {initialSkills.length > 0 && <p className="muted">Kỹ năng ban đầu · {initialSkills.join(", ")}</p>}
                <small>{latestCv ? `CV gần nhất: ${latestCv.original}` : "Chưa đính kèm CV"}</small>
              </>
            ) : (
              <Link className="text-link" href="/profile">Thiết lập hồ sơ</Link>
            )}
          </div>
        </Disclosure>
      </section>}
      <section className="card stack compact" aria-label="Đặt lại dữ liệu kiểm thử Phương án B">
        <SectionTitle detail="Dùng giữa các lượt thử nghiệm người dùng để khôi phục trạng thái sạch (giữ nguyên 5 JD mẫu và dữ liệu Phương án A).">
          Quản lý phiên kiểm thử (Phương án B)
        </SectionTitle>
        <PlanBResetButton />
      </section>
    </aside>
  );
}
