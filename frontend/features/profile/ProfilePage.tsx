import { Download, Flag } from "lucide-react";
import { requireUser } from "@/backend/auth/Session";
import { readJob } from "@/backend/jobs/JobPostingQueries";
import { readProfile } from "@/backend/profile/ProfileData";
import { readBaseline } from "@/backend/profile/ProfileService";
import { ProfileForm } from "./ProfileForm";
import { Back, dateLabel, Disclosure, Heading } from "@/frontend/components/SharedUi";
import { SearchParams, singleValues } from "@/frontend/routing/SearchParams";

export default async function ProfilePage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const [user, rawQuery] = await Promise.all([requireUser("/profile"), searchParams]);
  const query = singleValues(rawQuery, ["job", "start", "cv"]);
  const [profile, baseline, job] = await Promise.all([
    readProfile(user.id),
    readBaseline(user.id),
    query.job ? readJob(user.id, query.job) : null,
  ]);
  const origin = job && (job.confirmedAt || job.sample) ? job.id : "";
  const onboarding = query.start === "1" && !profile && !origin;
  const updatingCv = query.cv === "1" && !origin;
  return (
    <div className="reading-width">
      <Back href={origin ? `/jobs/${origin}/match` : "/journey"}>
        {origin ? "Về kết quả đánh giá" : "Về hành trình"}
      </Back>
      <Heading japanese="プロフィール・スキル" title={onboarding ? "Xác nhận điểm xuất phát" : updatingCv ? "Hồ sơ & CV" : "Hồ sơ năng lực"}>
        Ghi lại kỹ năng, kinh nghiệm, lịch học cố định và lịch rảnh để tìm cơ hội phù hợp với bạn.
      </Heading>
      <div className="stack">
        {baseline && (
          <section className="card stack compact" aria-label="Mốc xuất phát ban đầu">
            <div className="aside-note">
              <span className="tile-icon green">
                <Flag size={18} aria-hidden="true" />
              </span>
              <div>
                <strong>Mốc xuất phát ban đầu (bất biến) · {dateLabel(baseline.createdAt)}</strong>
                <p className="muted">
                  Được giữ nguyên khi bạn cập nhật hồ sơ hoặc tải CV mới để đo lường tiến bộ cá nhân.
                </p>
              </div>
            </div>
            <div className="tags">
              {baseline.skills.length > 0 ? (
                baseline.skills.map((skill) => (
                  <span className="tag" key={skill}>
                    {skill}
                  </span>
                ))
              ) : (
                <small className="muted">Mốc ban đầu chưa có kỹ năng khai báo.</small>
              )}
            </div>
          </section>
        )}
        <p className="muted">
          Hồ sơ năng lực và tệp CV được lưu riêng theo tài khoản <strong>{user.email}</strong>. Chỉ tài khoản của bạn mới có quyền xem, chỉnh sửa và tải lại CV.
        </p>
        <ProfileForm profile={profile} origin={origin} onboarding={onboarding} updatingCv={updatingCv} />
        {!!profile?.snapshots.length && (
          <div className="card">
            <Disclosure label={`CV đã lưu (${profile.snapshots.length})`} open>
              {profile.snapshots.map((snapshot, index) => (
                <div className="cv-version stack compact" key={snapshot.id}>
                  <strong>{snapshot.original}</strong>
                  <small>
                    {dateLabel(snapshot.createdAt)}
                    {index === 0 ? " · Gần nhất" : ""}
                  </small>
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
