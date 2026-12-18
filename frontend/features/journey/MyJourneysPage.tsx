import Link from "next/link";
import { BookOpen, Trophy } from "lucide-react";
import { readExperienceTree } from "@/backend/journey/CareerJourneyQueries";
import { requireUser } from "@/backend/auth/Session";
import { LevelMap } from "./LevelMap";

export default async function MyJourneysPage() {
  const user = await requireUser("/journeys");
  const tree = await readExperienceTree(user.id);
  return <div className="journey-level-page">
    <header className="journey-heading">
      <h1>Cây kinh nghiệm</h1>
      <div className="actions">
        <Link className="button secondary rewards-link" href="/journeys/achievements">
          <Trophy size={20} aria-hidden="true" /> Thành tựu ({tree.achievements.length})
        </Link>
        <Link className="button secondary" href="/journey">
          <BookOpen size={18} aria-hidden="true" /> Nhật ký tiến bộ
        </Link>
      </div>
    </header>
    <LevelMap {...tree} />
  </div>;
}
