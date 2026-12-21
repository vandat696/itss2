import { redirect } from "next/navigation";
import { requireUser } from "@/backend/auth/Session";
import { getT } from "@/backend/i18n/getT";
import { readProfile } from "@/backend/profile/ProfileData";
import { Back, dateLabel } from "@/frontend/components/SharedUi";
import { dayLabel, type Slot } from "@/shared/matching/JobMatchingRules";
import { unpackEntries } from "@/shared/profile/ProfileEntries";
import { skillKey } from "@/shared/profile/SkillRatings";
import { PrintProfileButton } from "./PrintProfileButton";
import "./ProfileExport.css";

export async function generateMetadata() {
  const t = await getT();
  return { title: t("Hồ sơ năng lực"), robots: { index: false, follow: false } };
}

export default async function ProfileExportPage() {
  const [user, t] = await Promise.all([requireUser("/profile/export"), getT()]);
  const profile = await readProfile(user.id);
  if (!profile) redirect("/profile");

  const groups = [
    { title: "Kinh nghiệm", entries: unpackEntries(profile.experience) },
    { title: "Dự án", entries: unpackEntries(profile.projects) },
  ];
  const schedules: { title: string; slots: Slot[] }[] = [
    { title: "Lịch rảnh", slots: profile.availability },
    { title: "Lịch học cố định", slots: profile.classSchedule },
  ];
  const ratings = new Map(profile.skillRatings.map(({ name, level }) => [skillKey(name), level]));
  const fields = [
    { label: "Chuyên ngành", value: profile.major },
    { label: "Năm học", value: profile.year },
    { label: "Số tháng kinh nghiệm", value: profile.months },
    { label: "Số buổi có thể làm mỗi tuần", value: profile.weeklySessions },
  ].filter(({ value }) => value !== "" && value !== null);

  return <div className="profile-export">
    <div className="profile-export-toolbar">
      <Back href="/profile">{t("Về hồ sơ")}</Back>
      <PrintProfileButton label={t("Lưu PDF")} />
    </div>
    <article className="profile-export-sheet" aria-label={t("Hồ sơ năng lực")}>
      <header className="profile-export-header">
        <p className="profile-export-label">{t("Hồ sơ năng lực")}</p>
        <h1>{user.name}</h1>
        <p>{user.email}</p>
        <p className="profile-export-updated">{t("Cập nhật lần cuối")}{" "}<time dateTime={profile.updatedAt.toISOString()}>{dateLabel(profile.updatedAt, t.locale)}</time></p>
      </header>
      {fields.length > 0 && <dl className="profile-export-facts">
        {fields.map(({ label, value }) => <div key={label}><dt>{t(label)}</dt><dd>{t(value)}</dd></div>)}
      </dl>}
      {profile.skills.length > 0 && <section>
        <h2>{t("Kỹ năng")}</h2>
        <ul className="profile-export-skills">
          {profile.skills.map(name => {
            const level = ratings.get(skillKey(name));
            return <li key={name}>{name}{level && <> · {t(level)}</>}</li>;
          })}
        </ul>
      </section>}
      {groups.map(({ title, entries }) => entries.length > 0 && <section key={title}>
        <h2>{t(title)}</h2>
        <ul className="profile-export-entries">
          {entries.map((entry, index) => <li key={index}>
            {(entry.title || entry.category) && <h3>{[entry.title, t(entry.category)].filter(Boolean).join(" · ")}</h3>}
            {entry.description && <p>{entry.description}</p>}
            {entry.git && <a href={entry.git}>{entry.git}</a>}
          </li>)}
        </ul>
      </section>)}
      {schedules.map(({ title, slots }) => slots.length > 0 && <section key={title}>
        <h2>{t(title)}</h2>
        <ul className="profile-export-schedule">
          {slots.map(({ day, start, end }, index) => <li key={index}>
            <strong>{t(dayLabel(day))}</strong><span>{start} - {end}</span>
          </li>)}
        </ul>
      </section>)}
    </article>
  </div>;
}
