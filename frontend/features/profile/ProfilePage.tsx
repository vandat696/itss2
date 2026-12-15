import { Download } from "lucide-react";
import { readJob } from "@/backend/jobs/JobPostingQueries";
import { readProfile } from "@/backend/profile/ProfileData";
import { ProfileForm } from "./ProfileForm";
import { Back, dateLabel, Disclosure, Heading } from "@/frontend/components/SharedUi";

import { SearchParams, singleValues } from "@/frontend/routing/SearchParams";

export default async function ProfilePage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const query = singleValues(await searchParams, ["job", "start", "cv"]);
  const [profile, job] = await Promise.all([readProfile(), query.job ? readJob(query.job) : null]);
  const origin = job?.confirmedAt ? job.id : "";
  const onboarding = query.start === "1" && !profile && !origin;
  const updatingCv = query.cv === "1" && !origin;
  return <div className="reading-width">
    <Back href={origin ? `/jobs/${origin}/match` : "/"}>{origin ? "Về kết quả đánh giá" : "Về trang chủ"}</Back>
    {!onboarding && <Heading japanese="プロフィール・スキル" title="Hồ sơ & CV">{origin ? `Điền thông tin để so sánh với vị trí ${job?.title}.` : "Cập nhật kỹ năng, kinh nghiệm và lịch rảnh để đối chiếu với công việc."}</Heading>}
    <div className="stack">
      <ProfileForm profile={profile} origin={origin} onboarding={onboarding} updatingCv={updatingCv} />
      {!!profile?.snapshots.length && <div className="card"><Disclosure label={`CV đã lưu (${profile.snapshots.length})`} open>{profile.snapshots.map((snapshot, index) => <div className="cv-version stack compact" key={snapshot.id}><strong>{snapshot.original}</strong><small>{dateLabel(snapshot.createdAt)}{index === 0 ? " · Gần nhất" : ""}</small><a className="text-link actions fit" href={`/api/cv/${snapshot.id}`} download><Download size={15} /> Tải CV: {snapshot.original}</a></div>)}</Disclosure></div>}
    </div>
  </div>;
}
