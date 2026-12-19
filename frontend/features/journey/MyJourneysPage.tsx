import { getT } from "@/backend/i18n/getT";
import Link from "next/link";
import { BookOpen, Flag, GraduationCap, Trophy } from "lucide-react";
import { readExperienceTree } from "@/backend/journey/CareerJourneyQueries";
import { requireUser } from "@/backend/auth/Session";
import "@/frontend/styles/JourneyEnhance.css";
import { LevelMap } from "./LevelMap";

export default async function MyJourneysPage() {
  const t = await getT();
  const user = await requireUser("/journeys");
  const tree = await readExperienceTree(user.id);

  const learningCount = tree.nodes.filter((node) => node.learning && !node.learning.completionId).length;
  const completedCount = tree.nodes.filter((node) => node.kind === "completed").length;
  const growthCount = tree.nodes.filter((node) => node.kind === "growth").length;
  const newSkillSet = new Set<string>();
  for (const node of tree.nodes) {
    if (node.kind === "profile" && node.detail) {
      for (const skill of node.detail.split(",").map((s) => s.trim()).filter(Boolean)) {
        newSkillSet.add(skill.toLowerCase());
      }
    }
  }
  const newSkillsCount = newSkillSet.size;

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
          <Trophy size={20} aria-hidden="true" />{t(`Thành tựu (${tree.achievements.length})`)}
        </Link>
        <Link className="button secondary" href="/journey">
          <BookOpen size={18} aria-hidden="true" />{t("Nhật ký tiến bộ")}</Link>
      </div>
    </header>
    <section className="journey-summary-strip" aria-label={t("Tóm tắt hành trình")}>
      <div className="journey-summary-card">
        <small>{t("Kỹ năng đang học")}</small>
        <strong>{learningCount}</strong>
      </div>
      <div className="journey-summary-card">
        <small>{t("Cột mốc đã hoàn thành")}</small>
        <strong>{completedCount}</strong>
      </div>
      <div className="journey-summary-card">
        <small>{t("Bản ghi tiến bộ")}</small>
        <strong>{growthCount}</strong>
      </div>
      <div className="journey-summary-card">
        <small>{t("Kỹ năng mới")}</small>
        <strong>{newSkillsCount}</strong>
      </div>
    </section>
    {tree.nodes.length === 0 && (
      <div className="journey-quickstart">
        <p>{t("Bắt đầu hành trình bằng cách chọn một kỹ năng muốn học hoặc đối chiếu một JD phù hợp.")}</p>
        <div className="actions">
          <Link className="button primary" href="/journeys/skills">{t("Thêm kỹ năng đầu tiên")}</Link>
          <Link className="button secondary" href="/jobs">{t("Khám phá tuyển dụng")}</Link>
        </div>
      </div>
    )}
    <LevelMap {...tree} />
  </div>;
}
