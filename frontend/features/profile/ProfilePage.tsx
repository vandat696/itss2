import { Download } from "lucide-react";
import { readJob } from "@/backend/jobs/JobPostingQueries";
import { readProfile } from "@/backend/profile/ProfileData";
import { ProfileForm } from "./ProfileForm";
import { Back, dateLabel, Disclosure, Heading } from "@/frontend/components/SharedUi";

import { SearchParams, singleValues } from "@/frontend/routing/SearchParams";

export default async function ProfilePage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const query = singleValues(await searchParams, ["job"]);
  const [profile, job] = await Promise.all([readProfile(), query.job ? readJob(query.job) : null]);
  const origin = job?.confirmedAt ? job.id : "";
  return <div className="reading-width">
    <Back href={origin ? `/jobs/${origin}/match` : "/journey"}>{origin ? "Về kết quả đánh giá" : "Về hành trình"}</Back>
    <Heading japanese="プロフィール・スキル" title="Hồ sơ năng lực">Ghi lại kỹ năng, kinh nghiệm và lịch rảnh để tìm cơ hội phù hợp với bạn.</Heading>
    <div className="stack">
      <ProfileForm profile={profile} origin={origin} />
      {!!profile?.snapshots.length && <div className="card"><Disclosure label={`CV đã lưu (${profile.snapshots.length})`} open>{profile.snapshots.map((snapshot, index) => <div className="cv-version stack compact" key={snapshot.id}><strong>{snapshot.original}</strong><small>{dateLabel(snapshot.createdAt)}{index === 0 ? " · Gần nhất" : ""}</small><a className="text-link actions fit" href={`/api/cv/${snapshot.id}`} download><Download size={15} /> Tải CV: {snapshot.original}</a></div>)}</Disclosure></div>}
    </div>
  </div>;
}
