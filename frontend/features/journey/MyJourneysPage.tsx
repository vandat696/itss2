import { getT } from "@/backend/i18n/getT";
import Link from "next/link";
import { BookOpen, Flag, GraduationCap, Trophy } from "lucide-react";
import { readExperienceTree } from "@/backend/journey/CareerJourneyQueries";
import { requireUser } from "@/backend/auth/Session";
import { LevelMap } from "./LevelMap";

export default async function MyJourneysPage() {
  const t = await getT();
  const user = await requireUser("/journeys");
  const tree = await readExperienceTree(user.id);
  return <div className="journey-level-page">
    <header className="journey-heading">
      <h1>{t("Cây kinh nghiệm")}</h1>
      <div className="actions">
        <Link className="button secondary" href="/milestones">
          <Flag size={18} aria-hidden="true" />{t("Cột mốc của bạn")}
        </Link>
        <Link className="button secondary" href="/journeys/skills">
          <GraduationCap size={20} aria-hidden="true" />{t("Chọn kỹ năng để học")}
        </Link>
        <Link className="button secondary rewards-link" href="/journeys/achievements">
          <Trophy size={20} aria-hidden="true" />{t(`Thành tựu (${tree.achievementCount})`)}
        </Link>
        <Link className="button secondary" href="/journey">
          <BookOpen size={18} aria-hidden="true" />{t(" Nhật ký tiến bộ")}</Link>
      </div>
    </header>
    <LevelMap tasks={tree.tasks} />
  </div>;
}
