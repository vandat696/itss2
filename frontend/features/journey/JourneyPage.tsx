import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { readJourney, type Journey } from "@/backend/journey/JourneyQueries";
import { dateLabel, Heading, RowLink, SectionTitle } from "@/frontend/components/SharedUi";
import { singleValues, type SearchParams } from "@/frontend/routing/SearchParams";
import { JourneyMilestoneList } from "./JourneyMilestoneList";
import { JourneyActivitySidebar } from "./JourneyActivitySidebar";
import { GrowthRecordForm } from "./GrowthRecordForm";
import { GrowthTimeline } from "./GrowthTimeline";
import { GrowthProgressPanel } from "./GrowthProgressPanel";
import { PlanBFlowStepper } from "@/frontend/components/PlanBFlowStepper";
import { calendarToday } from "@/shared/milestones/MilestoneRules";


function nextStep({ profile, assessed }: Journey) {
  if (!profile) {
    return {
      text: "Thêm kỹ năng và kinh nghiệm để Michii có dữ liệu đối chiếu.",
      href: "/profile",
      label: "Tạo hồ sơ năng lực",
    };
  }
  if (!assessed) {
    return {
      text: "Chọn một tin để xem hồ sơ của bạn đáp ứng những yêu cầu nào.",
      href: "/jobs",
      label: "Khám phá tuyển dụng",
    };
  }
  return null;
}

function AssessmentHistory({ jobs }: { jobs: Journey["assessedJobs"] }) {
  if (!jobs.length) return null;
  return (
    <section className="card stack">
      <SectionTitle>Cơ hội đã xem</SectionTitle>
      {jobs.map((job) => (
        <div key={job.id} className="stack compact">
          <div>
            <div className="section-heading-row">
              <div>
                <strong>{job.title}</strong>
                <p className="muted">{job.company}{job.saved && " · Đã lưu"}</p>
              </div>
              <Link className="text-link" href={`/jobs/${job.id}/goals`}>Gợi ý mục tiêu →</Link>
            </div>
          </div>
          {job.assessments.map((assessment) => (
            <RowLink
              key={assessment.id}
              href={`/jobs/${job.id}/match?assessment=${assessment.id}`}
              title={assessment.percent === null ? "Chưa đủ thông tin" : `Phù hợp ${assessment.percent}%`}
              detail={dateLabel(assessment.createdAt)}
            />
          ))}
        </div>
      ))}
    </section>
  );
}

export default async function JourneyPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const [journey, rawQuery] = await Promise.all([readJourney(), searchParams]);
  const { status, goalsSaved, growthSaved, reset } = singleValues(rawQuery, [
    "status",
    "goalsSaved",
    "growthSaved",
    "reset",
  ]);
  const next = nextStep(journey);
  const today = calendarToday();

  return (
    <>
      <Heading
        japanese="就職活動の歩み"
        title="Hành trình tìm việc"
        action={journey.profile && <Link className="button quiet" href="/profile">Cập nhật hồ sơ</Link>}
      >
        Theo dõi cột mốc và xem lại các tin bạn đã đối chiếu.
      </Heading>
      {reset && (
        <p className="notice green" role="status">
          Đã đặt lại sạch sẽ dữ liệu Phương án B. Bộ 5 JD mẫu dùng chung đã sẵn sàng cho lượt kiểm thử mới.
        </p>
      )}
      {goalsSaved && (
        <p className="notice green" role="status">
          Đã lưu {goalsSaved} mục tiêu mới ở trạng thái Đang mở kèm hạn hoàn thành và tiêu chí cụ thể.
        </p>
      )}
      {growthSaved && (
        <p className="notice green" role="status">
          Đã lưu bản ghi thành quả vào Timeline phát triển.
        </p>
      )}
      <div style={{ marginBottom: 20 }}>
        <PlanBFlowStepper journey={journey} />
      </div>
      {next && (
        <section className="card next-step">
          <div><h2>Bước tiếp theo</h2><p>{next.text}</p></div>
          <Link className="button primary" href={next.href}>{next.label}<ArrowRight size={17} /></Link>
        </section>
      )}
      <div className="journey-grid">
        <div className="stack">
          <GrowthProgressPanel summary={journey.growthProgress} />
          <JourneyMilestoneList
            milestones={journey.milestones}
            completed={journey.completed}
            progress={journey.progress}
            status={status}
            primaryAction={!next}
          />
          <GrowthRecordForm
            milestones={journey.milestones.map((m) => ({
              id: m.id,
              title: m.title,
              jobId: m.jobId,
              targetSkill: m.targetSkill,
              status: m.status,
            }))}
            jobs={journey.allJobs}
            defaultDate={today}
          />
          <GrowthTimeline records={journey.growthRecords} />
          <AssessmentHistory jobs={journey.assessedJobs} />
        </div>
        <JourneyActivitySidebar journey={journey} />
      </div>
    </>
  );
}
