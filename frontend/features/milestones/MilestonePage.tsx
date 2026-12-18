import { readLevel } from "@/shared/milestones/Level";
import { redirect } from "next/navigation";
import { requireUser } from "@/backend/auth/Session";
import { SearchParams, singleValues } from "@/frontend/routing/SearchParams";
import { readMilestonePage } from "@/backend/milestones/MilestoneQueries";
import { findJourney } from "@/backend/journey/CareerJourneyQueries";
import { Back, Heading } from "@/frontend/components/SharedUi";
import { learningDetailsSchema, learningSchema } from "@/backend/milestones/MilestoneService";
import { skillsSchema } from "@/backend/profile/ProfileData";
import { MilestoneForm } from "./MilestoneForm";
import { milestoneTypes } from "@/shared/milestones/MilestoneRules";

export default async function MilestonePage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<SearchParams> }) {
  const [{ id }, rawQuery] = await Promise.all([params, searchParams]);
  const user = await requireUser(`/milestones/${id}`);
  const query = singleValues(rawQuery, ["from", "job", "title", "type", "assessment", "journey"]);
  const isNew = id === "new";
  const { milestone, jobs, assessment, job } = await readMilestonePage(user.id, id, query.job, query.assessment);
  if (!isNew && !milestone) redirect("/journey");
  const journeyId = isNew ? query.journey : milestone?.journeyId;
  if (isNew && journeyId && !await findJourney(user.id, journeyId)) redirect("/journeys");
  const fromMatch = query.from === "match" && job && (job.confirmedAt || job.sample || assessment);
  const suggestion = isNew && assessment && job ? `?${new URLSearchParams({
    job: job.id, assessment: assessment.id, title: query.title ?? "", type: query.type ?? "",
  })}` : "";
  const level = readLevel(milestone?.learningDraft);
  const back = level ? "/journeys#levels" : journeyId ? `/journeys/${journeyId}${suggestion}`
    : fromMatch ? `/jobs/${job.id}/match${assessment ? `?assessment=${assessment.id}` : ""}` : "/journey";
  const type = milestoneTypes.find((item) => item === query.type) ?? "RESEARCH";
  const details = learningDetailsSchema.safeParse(milestone?.result?.learningResult).data;
  const draftLearning = learningSchema.safeParse(milestone?.learningDraft).data;
  const learning = milestone?.result
    ? { skills: skillsSchema.parse(milestone.result.skills ?? []), experience: details?.experience ?? "", projects: details?.projects ?? "" }
    : draftLearning ?? { skills: [], experience: "", projects: "" };
  return <div className="reading-width">
    <Back href={back}>{level ? "Về cây kinh nghiệm" : journeyId ? "Về bản đồ cột mốc" : fromMatch ? "Về kết quả đánh giá" : "Về hành trình"}</Back>
    <Heading japanese="小さな目標の詳細" title={isNew ? "Tạo cột mốc nhỏ" : "Chi tiết cột mốc"}>{isNew ? "Chọn một việc cụ thể bạn muốn thực hiện." : "Cập nhật kế hoạch hoặc ghi lại điều đã học."}</Heading>
    <MilestoneForm milestone={milestone} jobs={jobs} back={back} learning={learning} draft={{ jobId: job?.id, career: job?.title, title: query.title?.slice(0, 160), type, journeyId: journeyId ?? undefined, assessmentId: assessment?.id }} />
  </div>;
}
