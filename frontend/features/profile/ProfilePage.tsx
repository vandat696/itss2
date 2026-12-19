import { getT } from "@/backend/i18n/getT";
import Link from "next/link";
import { compareSkills } from "@/shared/profile/SkillRatings";
import { readSkillGaps } from "@/backend/journey/JourneyQueries";
import { Download, Flag } from "lucide-react";
import { requireUser } from "@/backend/auth/Session";
import { readJob } from "@/backend/jobs/JobPostingQueries";
import { readProfile } from "@/backend/profile/ProfileData";
import { readBaseline } from "@/backend/profile/ProfileService";
import { ProfileForm } from "./ProfileForm";
import { CvAiReviewPanel } from "@/frontend/features/ai/CvAiReviewPanel";
import { Back, dateLabel, Disclosure, Heading } from "@/frontend/components/SharedUi";
import { SearchParams, singleValues } from "@/frontend/routing/SearchParams";

export default async function ProfilePage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const t = await getT();
  const [user, rawQuery] = await Promise.all([requireUser("/profile"), searchParams]);
  const query = singleValues(rawQuery, ["job", "start", "cv"]);
  const [profile, baseline, job, gaps] = await Promise.all([
    readProfile(user.id),
    readBaseline(user.id),
    query.job ? readJob(user.id, query.job) : null,
    readSkillGaps(user.id),
  ]);
  const comparison = baseline && profile
    ? compareSkills({ skills: baseline.skills, skillRatings: baseline.profile?.skillRatings }, profile, gaps)
    : null;
  const origin = job && (job.confirmedAt || job.sample) ? job.id : "";
  const onboarding = query.start === "1" && !profile && !origin;
  const updatingCv = query.cv === "1" && !origin;
  return (
    <div className="reading-width">
      <Back href={origin ? `/jobs/${origin}/match` : "/journey"}>
        {t(origin ? "Về kết quả đánh giá" : "Về hành trình")}
      </Back>
      <Heading
        title={t(onboarding ? "Xác nhận điểm xuất phát" : updatingCv ? "Hồ sơ & CV" : "Hồ sơ năng lực")}
        action={profile && <a className="button secondary" href="/profile/export">
          <Download size={18} aria-hidden="true" />{t("Xuất hồ sơ")}
        </a>}
      >{t("Ghi lại kỹ năng, kinh nghiệm, lịch học cố định và lịch rảnh để tìm cơ hội phù hợp với bạn.")}</Heading>
      <div className="stack">
        {baseline && comparison && (
          <section className="card stack compact">
            <div className="section-heading-row">
              <h2 className="actions"><Flag size={19} />{t("Điểm xuất phát")} · {dateLabel(baseline.createdAt, t.locale)}</h2>
              <Link className="text-link" href="/milestones">{t("Cột mốc của bạn")}</Link>
            </div>
            <div className="tags">
              {baseline.skills.map(skill => <span className="tag neutral" key={skill}>{skill}</span>)}
            </div>
            {[
              { label: "Kỹ năng đã cải thiện", skills: comparison.improved.map(({ name, from, to }) => `${name} · ${t(from)} → ${t(to)}`), tone: "green" },
              { label: "Kỹ năng mới trong hồ sơ", skills: comparison.added, tone: "blue" },
              { label: "Cần phát triển", skills: comparison.develop, tone: "amber" },
            ].map(group => (
              <div key={group.label} className="skill-change">
                <strong>{t(group.label)}</strong>
                <div className="tags">
                  {group.skills.length ? group.skills.map(skill => (
                    <span className={`tag ${group.tone}`} key={skill}>{skill}</span>
                  )) : "—"}
                </div>
              </div>
            ))}
          </section>
        )}
        <p className="muted">{t("Hồ sơ năng lực và tệp CV được lưu riêng theo tài khoản ")}<strong>{user.email}</strong>{t(". Chỉ tài khoản của bạn mới có quyền xem, chỉnh sửa và tải lại CV.")}</p>
        <ProfileForm profile={profile} origin={origin} onboarding={onboarding} updatingCv={updatingCv} />
        {!onboarding && <CvAiReviewPanel jobId={origin || undefined} hasProfile={Boolean(profile)} />}
        {!!profile?.snapshots.length && (
          <div className="card">
            <Disclosure label={t(`CV đã lưu (${profile.snapshots.length})`)} open>
              {profile.snapshots.map((snapshot, index) => (
                <div className="cv-version stack compact" key={snapshot.id}>
                  <strong>{snapshot.original}</strong>
                  <small>
                    {t(dateLabel(snapshot.createdAt, t.locale))}
                    {t(index === 0 ? " · Gần nhất" : "")}
                  </small>
                  <a className="text-link actions fit" href={`/api/cv/${snapshot.id}`} download>
                    <Download size={15} />{t(`Tải CV: ${snapshot.original}`)}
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
