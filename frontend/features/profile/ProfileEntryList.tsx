import { BriefcaseBusiness, FolderGit2, Plus, Trash2 } from "lucide-react";
import { Field } from "@/frontend/components/SharedUi";
import { useT } from "@/frontend/i18n/useT";
import { blankEntry, experienceTypes, packEntries, type ProfileEntry } from "@/shared/profile/ProfileEntries";

type Props = {
  name: "experience" | "projects";
  entries: ProfileEntry[];
  onChange: (entries: ProfileEntry[]) => void;
};

export function ProfileEntryList({ name, entries, onChange }: Props) {
  const t = useT();
  const project = name === "projects";
  const Icon = project ? FolderGit2 : BriefcaseBusiness;

  function update(index: number, changes: Partial<ProfileEntry>) {
    onChange(entries.map((entry, i) => i === index ? { ...entry, ...changes } : entry));
  }

  return (
    <section className="card stack profile-entries">
      <h2><Icon size={21} aria-hidden="true" />{t(project ? "Dự án cá nhân" : "Kinh nghiệm")}</h2>
      <input type="hidden" name={name} value={packEntries(entries)} />
      {entries.map((entry, index) => {
        const label = project ? `Dự án ${index + 1}` : `Kinh nghiệm ${index + 1}`;
        return (
          <fieldset key={index} className="stack compact" aria-label={t(label)}>
            <div className="section-heading-row">
              <strong>{t(label)}</strong>
              <button type="button" className="button quiet" aria-label={t(`Xóa ${t(label)}`)}
                onClick={() => onChange(entries.filter((_, i) => i !== index))}>
                <Trash2 size={17} aria-hidden="true" />
              </button>
            </div>
            <div className={project ? undefined : "two"}>
              {!project && (
                <Field label={t("Loại kinh nghiệm")}>
                  <select value={entry.category}
                    onChange={event => update(index, { category: event.target.value as ProfileEntry["category"] })}>
                    <option value="">{t("Chọn loại")}</option>
                    {experienceTypes.map(type => <option key={type} value={type}>{t(type)}</option>)}
                  </select>
                </Field>
              )}
              <Field label={t(project ? "Chủ đề" : "Vị trí / Tổ chức")}>
                <input value={entry.title} maxLength={160} required={project && Boolean(entry.git || entry.title)}
                  onChange={event => update(index, { title: event.target.value })} />
              </Field>
            </div>
            <Field label={t("Mô tả")}>
              <textarea rows={3} value={entry.description} maxLength={4000}
                required={project && Boolean(entry.title || entry.git)}
                onChange={event => update(index, { description: event.target.value })} />
            </Field>
            {project && (
              <Field label={t("Link Git (tùy chọn)")}>
                <input type="url" value={entry.git} placeholder="https://github.com/..."
                  onChange={event => update(index, { git: event.target.value })} />
              </Field>
            )}
          </fieldset>
        );
      })}
      <button type="button" className="button secondary fit" onClick={() => onChange([...entries, { ...blankEntry }])}>
        <Plus size={17} aria-hidden="true" />{t(project ? "Thêm dự án" : "Thêm kinh nghiệm")}
      </button>
    </section>
  );
}
