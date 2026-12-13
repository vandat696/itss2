import { AlertTriangle, CalendarCheck2, CalendarClock } from "lucide-react";
import type { ScheduleConflictReport } from "@/shared/career/CareerTypes";

export function ScheduleConflictBanner({ report }: { report: ScheduleConflictReport }) {
  const tone =
    report.status === "CONFLICT" ? "danger" : report.status === "NEEDS_CONFIRMATION" ? "amber" : "green";
  const Icon =
    report.status === "CONFLICT" ? AlertTriangle : report.status === "NEEDS_CONFIRMATION" ? CalendarClock : CalendarCheck2;
  const heading =
    report.status === "CONFLICT"
      ? "Cảnh báo xung đột lịch làm việc"
      : report.status === "NEEDS_CONFIRMATION"
        ? "Lịch làm việc cần xác nhận thêm"
        : "Lịch làm việc tương thích";

  return (
    <section
      className={`card stack compact schedule-banner schedule-${tone}`}
      aria-label="Kiểm tra tương thích lịch học và ca làm việc"
    >
      <div className="aside-note">
        <span className={`tile-icon ${tone === "danger" ? "danger-icon" : tone}`}>
          <Icon size={19} />
        </span>
        <div>
          <h2>{heading}</h2>
          <p>{report.summary}</p>
        </div>
      </div>
      {report.conflicts.length > 0 && (
        <ul className="schedule-conflict-list">
          {report.conflicts.map((conflict, index) => (
            <li key={index}>{conflict.reason}</li>
          ))}
        </ul>
      )}
      <small>
        Kiểm tra xung đột lịch được tách riêng khỏi tỷ lệ phù hợp tổng để bạn dễ trao đổi đổi ca với nhà tuyển dụng.
      </small>
    </section>
  );
}
