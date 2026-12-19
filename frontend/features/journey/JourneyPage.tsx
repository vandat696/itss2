import { useT } from "@/frontend/i18n/useT";
import { getT } from "@/backend/i18n/getT";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { requireUser } from "@/backend/auth/Session";
import { deleteGrowthRecord } from "@/backend/journey/GrowthRecordActions";
import { readJourney, type Journey } from "@/backend/journey/JourneyQueries";
import { Back, dateLabel, Heading, RowLink, SectionTitle } from "@/frontend/components/SharedUi";
import "@/frontend/styles/JourneyEnhance.css";
import { singleValues, type SearchParams } from "@/frontend/routing/SearchParams";
import { JourneyMilestoneList } from "./JourneyMilestoneList";
import { JourneyActivitySidebar } from "./JourneyActivitySidebar";
import { GrowthProgressPanel } from "./GrowthProgressPanel";
import { GrowthRecordForm } from "./GrowthRecordForm";
import { GrowthTimeline } from "./GrowthTimeline";

function nextStep({ profile, assessed }: Journey) {
  if (!profile) {
    return {
      text: "Thêm kỹ năng, kinh nghiệm và lịch học/giờ rảnh để Michii có dữ liệu đối chiếu.",
      href: "/profile",
      label: "Tạo hồ sơ năng lực",
    };
  }
  if (!assessed) {
    return {
      text: "Chọn một tin tuyển dụng để xem hồ sơ của bạn đáp ứng những yêu cầu nào.",
      href: "/jobs",
      label: "Khám phá tuyển dụng",
    };
  }
  return null;
}

function AssessmentHistory({ jobs }: { jobs: Journey["assessedJobs"] }) {
  const t = useT();
  if (!jobs.length) return null;
  return (
    <section className="card stack">
      <SectionTitle>{t("Cơ hội đã xem")}</SectionTitle>
      {jobs.map((job) => (
        <div key={job.id} className="stack compact">
          <div>
            <strong>{job.title}</strong>
            <p className="muted">
              {job.company}
              {t(job.saved && " · Đã lưu")}
            </p>
          </div>
          {job.assessments.map((assessment) => (
            <RowLink
              key={assessment.id}
              href={`/jobs/${job.id}/match?assessment=${assessment.id}`}
              title={t(assessment.percent === null ? "Chưa đủ thông tin" : `Phù hợp ${assessment.percent}%`)}
              detail={t(dateLabel(assessment.createdAt, t.locale))}
            />
          ))}
        </div>
      ))}
    </section>
  );
}

export default async function JourneyPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const t = await getT();
  const [user, rawQuery] = await Promise.all([requireUser("/journey"), searchParams]);
  const journey = await readJourney(user.id);
  const { status } = singleValues(rawQuery, ["status"]);
  const next = nextStep(journey);

  return (
    <>
      <Back href="/journeys">{t("Về cây kinh nghiệm")}</Back>
      <Heading
        title={t("Hành trình tìm việc")}
        action={
          journey.profile && (
            <Link className="button quiet" href="/profile">{t("Cập nhật hồ sơ")}</Link>
          )
        }
      >{t("Theo dõi cột mốc, ghi nhận thành quả theo timeline và đối chiếu tiến bộ so với mốc xuất phát.")}</Heading>
      {next && (
        <section className="card next-step">
          <div>
            <h2>{t("Bước tiếp theo")}</h2>
            <p>{t(next.text)}</p>
          </div>
          <Link className="button primary" href={next.href}>
            {t(next.label)}
            <ArrowRight size={17} />
          </Link>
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
            milestones={journey.milestones.map((m) => ({ id: m.id, title: m.title }))}
            jobs={journey.assessedJobs.map((j) => ({ id: j.id, title: j.title, company: j.company }))}
          />
          <GrowthTimeline records={journey.growthRecords} onDelete={deleteGrowthRecord} />
          <AssessmentHistory jobs={journey.assessedJobs} />
        </div>
        <JourneyActivitySidebar journey={journey} />
      </div>
    </>
  );
}
