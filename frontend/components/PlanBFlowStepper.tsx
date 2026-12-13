import Link from "next/link";
import { CheckCircle2, Circle } from "lucide-react";
import type { Journey } from "@/backend/journey/JourneyQueries";

export function PlanBFlowStepper({ journey }: { journey: Journey }) {
  const latestJob = journey.assessedJobs[0];
  const latestMatchHref = latestJob ? `/jobs/${latestJob.id}/match` : "/jobs";
  const latestGoalsHref = latestJob ? `/jobs/${latestJob.id}/goals` : "/jobs";

  const flow1 = [
    { label: "1. Hồ sơ & Mốc gốc", href: "/profile", done: Boolean(journey.profile) },
    { label: "2. Gợi ý 5 JD mẫu", href: "/jobs", done: journey.assessed > 0 },
    { label: "3. Kết quả & Lịch sử", href: latestMatchHref, done: journey.assessed > 0 },
  ];

  const flow2 = [
    { label: "1. Gợi ý mục tiêu", href: latestGoalsHref, done: journey.milestones.length > 0 },
    { label: "2. Ghi nhận & Timeline", href: "/journey#growth-timeline", done: journey.growthRecords.length > 0 },
    {
      label: "3. Tiến bộ cá nhân",
      href: "/journey",
      done: journey.growthProgress.newlyAcquiredSkills.length > 0 || journey.completed > 0,
    },
  ];

  return (
    <section className="card stack compact flow-stepper" aria-label="Hai luồng trải nghiệm Phương án B">
      <div className="two">
        <div className="stack compact">
          <small><strong>Luồng 1 · Đối chiếu & So sánh JD</strong></small>
          <div className="flow-pills">
            {flow1.map((step) => (
              <Link key={step.label} href={step.href} className={`flow-pill ${step.done ? "done" : ""}`}>
                {step.done ? <CheckCircle2 size={14} /> : <Circle size={14} />}
                <span>{step.label}</span>
              </Link>
            ))}
          </div>
        </div>
        <div className="stack compact">
          <small><strong>Luồng 2 · Gợi ý mục tiêu & Timeline phát triển</strong></small>
          <div className="flow-pills">
            {flow2.map((step) => (
              <Link key={step.label} href={step.href} className={`flow-pill ${step.done ? "done" : ""}`}>
                {step.done ? <CheckCircle2 size={14} /> : <Circle size={14} />}
                <span>{step.label}</span>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
