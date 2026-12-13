import Link from "next/link";
import { Download } from "lucide-react";
import { readJob } from "@/backend/jobs/JobPostingQueries";
import { readProfile } from "@/backend/profile/ProfileData";
import { ProfileForm } from "./ProfileForm";
import { Back, dateLabel, Disclosure, Heading } from "@/frontend/components/SharedUi";
import { SearchParams, singleValues } from "@/frontend/routing/SearchParams";
import { PLAN_B_PROFILE_ID } from "@/shared/planb/PlanBTypes";

export default async function ProfilePage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const query = singleValues(await searchParams, ["job"]);
  const [profile, job] = await Promise.all([readProfile(), query.job ? readJob(query.job) : null]);
  const origin = job?.confirmedAt ? job.id : "";
  return (
    <div className="reading-width">
      <Back href={origin ? `/jobs/${origin}/match` : "/journey"}>
        {origin ? "Về kết quả đánh giá" : "Về hành trình"}
      </Back>
      <Heading
        japanese="プロフィール・スキル"
        title="Hồ sơ năng lực"
        action={profile && <Link className="button secondary" href="/jobs">Xem gợi ý JD phù hợp</Link>}
      >
        Ghi lại chuyên ngành, kỹ năng, kinh nghiệm, lịch học và giờ rảnh để đối chiếu cơ hội phù hợp.
      </Heading>
      <div className="card stack compact" style={{ marginBottom: 16 }}>
        <div className="section-heading-row">
          <strong>Mã hồ sơ (Phương án B): {profile?.id ?? PLAN_B_PROFILE_ID}</strong>
          <span className={`tag ${profile ? "green" : "neutral"}`}>
            {profile ? `Đã lưu · cập nhật ${dateLabel(profile.updatedAt)}` : "Chưa lưu hồ sơ"}
          </span>
        </div>
        <small>Dữ liệu và ID hồ sơ được lưu tách biệt hoàn toàn với Phương án A và giữ nguyên khi tải lại trang.</small>
        {profile?.baseline && (
          <div className="baseline-chip stack compact">
            <div className="section-heading-row">
              <strong>Mốc xuất phát ban đầu (bất biến)</strong>
              <span className="tag lavender">Lưu ngày {dateLabel(profile.baseline.createdAt)}</span>
            </div>
            <small>
              Kỹ năng ban đầu: {profile.baseline.skills.length ? profile.baseline.skills.join(", ") : "Chưa khai báo"} ·{" "}
              Kinh nghiệm ban đầu: {profile.baseline.months !== null ? `${profile.baseline.months} tháng` : "Chưa xác định"} ·{" "}
              {profile.baseline.hasCv ? "Có đính kèm CV" : "Nhập thủ công (chưa có CV)"}
            </small>
            <small>Mốc gốc này chỉ được tạo một lần duy nhất và không bị ghi đè khi bạn cập nhật hồ sơ sau này.</small>
          </div>
        )}
      </div>
      <div className="stack">
        <ProfileForm profile={profile} origin={origin} />
        {!!profile?.snapshots.length && (
          <div className="card">
            <Disclosure label={`CV đã lưu (${profile.snapshots.length})`} open>
              {profile.snapshots.map((snapshot, index) => (
                <div className="cv-version stack compact" key={snapshot.id}>
                  <strong>{snapshot.original}</strong>
                  <small>{dateLabel(snapshot.createdAt)}{index === 0 ? " · Gần nhất" : ""}</small>
                  <a className="text-link actions fit" href={`/api/cv/${snapshot.id}`} download>
                    <Download size={15} /> Tải CV: {snapshot.original}
                  </a>
                </div>
              ))}
            </Disclosure>
          </div>
        )}
      </div>
    </div>
  );
}
