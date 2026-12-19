import { useT } from "@/frontend/i18n/useT";
import type { ReactNode } from "react";
import { BriefcaseBusiness, CalendarDays, Clock3, ExternalLink, GraduationCap, Layers, ListChecks } from "lucide-react";
import type { Job } from "@/backend/jobs/JobPostingQueries";
import { dateLabel, Disclosure } from "@/frontend/components/SharedUi";
import { jobLabels } from "@/shared/jobs/JobTypes";
import { days, dayLabel, normalize, parseSlot, requirementLabel, requirementTypes } from "@/shared/matching/JobMatchingRules";
import { normalizeSlotText } from "@/shared/matching/SkillNormalizer";
import { categoryLabels, criterionLabels } from "./JobRequirementLabels";

type JobCriterion = Job["requirements"][number];

const firstHour = 6;
const lastHour = 20;
const hourLabels = Array.from({ length: lastHour - firstHour + 1 }, (_, index) =>
  `${String(firstHour + index).padStart(2, "0")}:00`,
);

function schedulePosition(time: string) {
  const [hour, minute] = time.split(":").map(Number);
  return ((hour - firstHour + minute / 60) / (lastHour - firstHour)) * 100;
}

function shiftFor(item: JobCriterion) {
  if (item.kind !== "AVAILABILITY" || item.type === "UNCLEAR" || (item.sourceText && !item.reviewed)) return null;
  return parseSlot(normalizeSlotText(item.value));
}

function WorkSchedule({ job }: { job: Job }) {
  const t = useT();
  const shifts = job.requirements.flatMap(item => {
    const slot = shiftFor(item);
    return slot ? [{
      ...slot,
      id: item.id,
      type: item.type,
      top: schedulePosition(slot.start),
      bottom: schedulePosition(slot.end),
    }] : [];
  }).sort((a, b) => a.day - b.day || a.start.localeCompare(b.start));
  const sessionLabel = job.sessionsPerWeek == null ? "" : `${job.sessionsPerWeek} buổi/tuần`;
  const flexibleSessions =
    job.sessionsPerWeek != null && shifts.length > 0 && shifts.length < job.sessionsPerWeek
      ? job.sessionsPerWeek - shifts.length
      : 0;
  const repeatsShift = shifts.some(shift => {
    const text = `${dayLabel(shift.day)}, ${shift.start}–${shift.end}`;
    return job.schedule === text || job.schedule === `${text} (${sessionLabel})`;
  });
  const schedule = job.sample ? t(job.schedule) : job.schedule;
  const hours = schedule.split(/(\b\d{1,2}(?::\d{2}|h\d{0,2})\s*[-–—]\s*\d{1,2}(?::\d{2}|h\d{0,2})\b)/gi);
  const outsideHours = shifts.filter(shift => shift.top < 0 || shift.bottom > 100);
  if (job.externalSource && !schedule && !shifts.length && !sessionLabel) return null;

  return <section className="vacancy-schedule">
    <div className="vacancy-schedule-heading">
      <h2><CalendarDays aria-hidden="true" />{t(" Lịch làm việc")}</h2>
      {sessionLabel && <strong>{t(sessionLabel)}</strong>}
    </div>
    {shifts.length > 0 && (
      <div className="vacancy-week-scroll" role="region" aria-label={t("Lịch theo tuần từ 06:00 đến 20:00")} tabIndex={0}>
        <div className="vacancy-week">
          <div className="vacancy-week-axis" aria-hidden="true">
            <div className="vacancy-week-heading">{t("Giờ")}</div>
            <div className="vacancy-week-hours">
              {hourLabels.map(hour => (
                <span key={hour} style={{ top: `${schedulePosition(hour)}%` }}>{hour}</span>
              ))}
            </div>
          </div>
          {days.map(day => (
            <div key={day} role="group" aria-label={t(dayLabel(day))}>
              <div className="vacancy-week-heading">{t(dayLabel(day))}</div>
              <ul className="vacancy-week-track" aria-label={t(`Ca làm ${t(dayLabel(day))}`)}>
                {shifts.filter(shift => shift.day === day && shift.bottom > 0 && shift.top < 100).map(shift => {
                  const label = `${shift.start}–${shift.end}`;
                  return (
                    <li
                      key={shift.id}
                      className="vacancy-shift"
                      data-type={shift.type}
                      aria-label={`${label}, ${t(categoryLabels[shift.type])}`}
                      title={`${label} · ${t(categoryLabels[shift.type])}`}
                      style={{ top: `${Math.max(0, shift.top)}%`, bottom: `${100 - Math.min(100, shift.bottom)}%` }}
                    >
                      <strong>{label}</strong>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      </div>
    )}
    {outsideHours.length > 0 && (
      <ul className="vacancy-schedule-note">
        {outsideHours.map(shift => (
          <li key={shift.id}>
            {t(dayLabel(shift.day))} · <strong>{shift.start}–{shift.end}</strong> · {t(categoryLabels[shift.type])}
          </li>
        ))}
      </ul>
    )}
    {flexibleSessions > 0 && (
      <p className="vacancy-schedule-note">
        {t(`Lịch trên hiển thị ${shifts.length} ca cố định bắt buộc; ${flexibleSessions} buổi còn lại linh hoạt sắp xếp theo lịch học của bạn (tổng ${job.sessionsPerWeek} buổi/tuần).`)}
      </p>
    )}
    {job.schedule && !repeatsShift && <p className="vacancy-schedule-note">
      {hours.map((part, index) => index % 2 ? <strong key={index}>{t(part)}</strong> : part)}
    </p>}
    {!job.schedule && !shifts.length && <p>{t("Chưa có giờ làm cụ thể.")}</p>}
  </section>;
}

const groups = [
  { kind: "SKILL", icon: Layers },
  { kind: "MAJOR", icon: GraduationCap },
  { kind: "EXPERIENCE", icon: BriefcaseBusiness },
  { kind: "AVAILABILITY", icon: Clock3 },
  { kind: "SESSIONS", icon: CalendarDays },
  { kind: "OTHER", icon: ListChecks },
] as const;

export function JobDetails({ job, action }: { job: Job; action: ReactNode }) {
  const t = useT();
  const remaining = job.requirements.filter(item => !shiftFor(item));
  const showRequirements = job.major || job.experience || remaining.length > 0 || !job.requirements.length;
  return <>
    <header className="vacancy-header">
      <div className="tags">
        <span className="tag blue">{t(jobLabels[job.type])}</span>
        {job.sample && <span className="tag neutral">{t("Tin mẫu")}</span>}
      </div>
      <h1>{job.sample ? t(job.title) : job.title}</h1>
      <p>{job.company}{job.externalLocation ? ` · ${job.externalLocation}` : ""}</p>
      {job.postedAt && <time className="muted" dateTime={job.postedAt.toISOString()}>
        {t(`Ngày đăng: ${dateLabel(job.postedAt, t.locale)}`)}
      </time>}
    </header>
    {action}
    {(job.companyUrl || (job.externalSource && job.sourceUrl)) && <div className="actions">
      {job.companyUrl && <a className="button secondary" href={job.companyUrl} target="_blank" rel="noopener noreferrer">
        <ExternalLink size={16} aria-hidden="true" /> {t("Website công ty")}
      </a>}
      {job.externalSource && job.sourceUrl && <a className="text-link" href={job.sourceUrl} target="_blank" rel="noopener noreferrer">
        {t(`Xem tin và ứng tuyển trên ${job.externalSource}`)}
      </a>}
      {!job.externalListed && <span className="muted">{t("Tin đã rời danh sách cập nhật")}</span>}
    </div>}
    <WorkSchedule job={job} />
    {job.description && <section className="vacancy-description">
      <h2>{t(job.externalSource ? "Trích mô tả công việc" : "Mô tả công việc")}</h2>
      <p>{job.sample ? t(job.description) : job.description}</p>
    </section>}
    {showRequirements && <section className="vacancy-requirements">
      <h2>{t(job.externalQualifications ? "Trích yêu cầu ứng tuyển" : "Yêu cầu công việc")}</h2>
      {job.externalQualifications && <p>{job.externalQualifications}</p>}
      {job.externalSource && job.requirements.length > 0 && <p className="muted">{t("Tiêu chí có mức yêu cầu rõ được trích từ tin gốc để đối chiếu.")}</p>}
      {job.externalSkills.length > 0 && <div className="stack compact">
        <h3>{t("Kỹ năng được nhắc đến")}</h3>
        <div className="tags">
          {job.externalSkills.map(skill => <span key={skill} className="tag neutral">{skill}</span>)}
        </div>
      </div>}
      <div className="vacancy-groups">
        {groups.map(({ kind, icon: Icon }) => {
          const items = remaining.filter(item => item.kind === kind);
          const summary = kind === "MAJOR" ? job.major : kind === "EXPERIENCE" ? job.experience : "";
          if (!summary && !items.length) return null;
          return <section className="vacancy-group" key={kind}>
            <span className="tile-icon"><Icon size={21} aria-hidden="true" /></span>
            <div>
              <h3>{t(criterionLabels[kind])}</h3>
              {summary && !items.some(item => normalize(requirementLabel(item)) === normalize(summary)) && <p>{t(summary)}</p>}
              {requirementTypes.map(type => {
                const matching = items.filter(item => item.type === type);
                if (!matching.length) return null;
                return <div key={type} className="vacancy-values">
                  <small>{t(categoryLabels[type])}</small>
                  {matching.map(item => <span key={item.id} data-type={type}>{t(requirementLabel(item))}</span>)}
                </div>;
              })}
            </div>
          </section>;
        })}
      </div>
      {!job.requirements.length && <p className="muted">{t(job.externalSource
        ? job.externalQualifications ? "Xem yêu cầu đầy đủ trong tin gốc." : "Xem yêu cầu ứng tuyển trong tin gốc."
        : "JD này chưa có tiêu chí để tính mức độ phù hợp.")}</p>}
    </section>}
    {job.jdText && <Disclosure label={t("Nội dung JD gốc")} open={!job.description}><p>{job.jdText}</p></Disclosure>}
  </>;
}
