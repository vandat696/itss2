import { useT } from "@/frontend/i18n/useT";
import { compareProfileSkill } from "@/shared/matching/JobMatchingRules";

const groups = [
  { outcome: "MET", label: "Đã có trong hồ sơ", tone: "green" },
  { outcome: "GAP", label: "Chưa thấy trong hồ sơ", tone: "lavender" },
  { outcome: "UNKNOWN", label: "Chưa đủ dữ liệu hồ sơ", tone: "amber" },
] as const;

export function ExternalSkillComparison({ skills, profileSkills }: { skills: string[]; profileSkills: string[] }) {
  const t = useT();
  if (!skills.length) return null;
  const compared = skills.map(skill => ({ skill, outcome: compareProfileSkill(profileSkills, skill) }));
  return <section className="card stack compact" aria-labelledby="external-skill-comparison">
    <h2 id="external-skill-comparison">{t("Kỹ năng được nhắc đến trong JD")}</h2>
    <p className="muted">{t("Các kỹ năng này được đối chiếu với hồ sơ hiện tại. Chúng chưa có mức yêu cầu rõ ràng nên được để ngoài tỷ lệ phù hợp.")}</p>
    {groups.map(({ outcome, label, tone }) => {
      const matching = compared.filter(item => item.outcome === outcome);
      if (!matching.length) return null;
      return <div className="stack compact" key={outcome}>
        <h3>{t(label)}</h3>
        <ul className="tags">{matching.map(({ skill }) => <li className={`tag ${tone}`} key={skill}>{skill}</li>)}</ul>
      </div>;
    })}
  </section>;
}
