import { BriefcaseBusiness, CalendarDays, Clock3, GraduationCap, Layers, ListChecks } from "lucide-react";
import type { Job } from "@/backend/jobs/JobPostingQueries";
import { Disclosure } from "@/frontend/components/SharedUi";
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
  const repeatsShift = shifts.some(shift => {
    const text = `${dayLabel(shift.day)}, ${shift.start}–${shift.end}`;
    return job.schedule === text || job.schedule === `${text} (${sessionLabel})`;
  });
  const hours = job.schedule.split(/(\b\d{1,2}(?::\d{2}|h\d{0,2})\s*[-–—]\s*\d{1,2}(?::\d{2}|h\d{0,2})\b)/gi);
  const outsideHours = shifts.filter(shift => shift.top < 0 || shift.bottom > 100);

  return <section className="vacancy-schedule">
    <div className="vacancy-schedule-heading">
      <h2><CalendarDays aria-hidden="true" /> Lịch làm việc</h2>
      {sessionLabel && <strong>{sessionLabel}</strong>}
    </div>
    {shifts.length > 0 && (
      <div className="vacancy-week-scroll" role="region" aria-label="Lịch theo tuần từ 06:00 đến 20:00" tabIndex={0}>
        <div className="vacancy-week">
          <div className="vacancy-week-axis" aria-hidden="true">
            <div className="vacancy-week-heading">Giờ</div>
            <div className="vacancy-week-hours">
              {hourLabels.map(hour => (
                <span key={hour} style={{ top: `${schedulePosition(hour)}%` }}>{hour}</span>
              ))}
            </div>
          </div>
          {days.map(day => (
            <div key={day} role="group" aria-label={dayLabel(day)}>
              <div className="vacancy-week-heading">{dayLabel(day)}</div>
              <ul className="vacancy-week-track" aria-label={`Ca làm ${dayLabel(day)}`}>
                {shifts.filter(shift => shift.day === day && shift.bottom > 0 && shift.top < 100).map(shift => {
                  const label = `${shift.start}–${shift.end}`;
                  return (
                    <li
                      key={shift.id}
                      className="vacancy-shift"
                      data-type={shift.type}
                      aria-label={`${label}, ${categoryLabels[shift.type]}`}
                      title={`${label} · ${categoryLabels[shift.type]}`}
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
            {dayLabel(shift.day)} · <strong>{shift.start}–{shift.end}</strong> · {categoryLabels[shift.type]}
          </li>
        ))}
      </ul>
    )}
    {job.schedule && !repeatsShift && <p className="vacancy-schedule-note">
      {hours.map((part, index) => index % 2 ? <strong key={index}>{part}</strong> : part)}
    </p>}
    {!job.schedule && !shifts.length && <p>Chưa có giờ làm cụ thể.</p>}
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

export function JobDetails({ job }: { job: Job }) {
  const remaining = job.requirements.filter(item => !shiftFor(item));
  const showRequirements = job.major || job.experience || remaining.length > 0 || !job.requirements.length;
  return <>
    <header className="vacancy-header">
      <div className="tags">
        <span className="tag blue">{jobLabels[job.type]}</span>
        {job.sample && <span className="tag neutral">Tin mẫu</span>}
      </div>
      <h1>{job.title}</h1>
      <p>{job.company}</p>
    </header>
    <WorkSchedule job={job} />
    {job.description && <section className="vacancy-description">
      <h2>Mô tả công việc</h2>
      <p>{job.description}</p>
    </section>}
    {showRequirements && <section className="vacancy-requirements">
      <h2>Yêu cầu công việc</h2>
      <div className="vacancy-groups">
        {groups.map(({ kind, icon: Icon }) => {
          const items = remaining.filter(item => item.kind === kind);
          const summary = kind === "MAJOR" ? job.major : kind === "EXPERIENCE" ? job.experience : "";
          if (!summary && !items.length) return null;
          return <section className="vacancy-group" key={kind}>
            <span className="tile-icon"><Icon size={21} aria-hidden="true" /></span>
            <div>
              <h3>{criterionLabels[kind]}</h3>
              {summary && !items.some(item => normalize(requirementLabel(item)) === normalize(summary)) && <p>{summary}</p>}
              {requirementTypes.map(type => {
                const matching = items.filter(item => item.type === type);
                if (!matching.length) return null;
                return <div key={type} className="vacancy-values">
                  <small>{categoryLabels[type]}</small>
                  {matching.map(item => <span key={item.id} data-type={type}>{requirementLabel(item)}</span>)}
                </div>;
              })}
            </div>
          </section>;
        })}
      </div>
      {!job.requirements.length && <p className="muted">JD này chưa có tiêu chí để tính mức độ phù hợp.</p>}
    </section>}
    {job.jdText && <Disclosure label="Nội dung JD gốc" open={!job.description}><p>{job.jdText}</p></Disclosure>}
  </>;
}
