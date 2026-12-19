import { useT } from "@/frontend/i18n/useT";
import { getT } from "@/backend/i18n/getT";
import Link from "next/link";
import { ChevronDown, Medal, Trophy } from "lucide-react";
import { requireUser } from "@/backend/auth/Session";
import { readAchievements } from "@/backend/journey/CareerJourneyQueries";
import { Back, dateLabel } from "@/frontend/components/SharedUi";
import { singleValues, type SearchParams } from "@/frontend/routing/SearchParams";

type Achievement = Awaited<ReturnType<typeof readAchievements>>[number];

function Snapshot({ item, open }: { item: Achievement; open: boolean }) {
  const t = useT();
  return <details id={`earned-${item.id}`} className="card level-snapshot" open={open}>
    <summary>
      <Medal aria-hidden="true" />
      <span><strong>{item.title}</strong><small>{dateLabel(new Date(item.completedAt), t.locale)} · {item.jobTitle}</small></span>
      <ChevronDown size={18} aria-hidden="true" />
    </summary>
    <div className="stack compact">
      {item.steps.map((step, index) => <p key={index}>✓ {t(step)}</p>)}
      {item.learned && <p>{t(item.learned)}</p>}
      {item.skills.length > 0 && <strong>{t(item.skills.join(", "))}</strong>}
      {item.experience && <p>{t(item.experience)}</p>}
      {item.projects && <p>{t(item.projects)}</p>}
      {item.milestoneId && <Link className="text-link" href={`/milestones/${item.milestoneId}`}>{t("Xem cột mốc")}</Link>}
    </div>
  </details>;
}

export default async function AchievementsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const t = await getT();
  const user = await requireUser("/journeys/achievements");
  const { stage, level } = singleValues(await searchParams, ["stage", "level"]);
  const achievements = await readAchievements(user.id);
  const selected = achievements.filter(item => item.stage === stage);
  const items = selected.length ? selected : achievements;

  return <div className="reading-width level-rewards stack">
    <Back href="/journeys">{t("Về cây kinh nghiệm")}</Back>
    <header>
      <Trophy size={40} aria-hidden="true" />
      <div>
        <h1>{t(selected.length ? "Thành tựu của chặng" : "Thành tựu")}</h1>
        <p>{items.length}{t(" nhiệm vụ đã hoàn thành")}</p>
      </div>
    </header>
    {selected.length > 0 && <Link className="text-link" href="/journeys/achievements">{t("Xem tất cả thành tựu")}</Link>}
    {!items.length && <section className="card stack">
      <h2>{t("Huy chương đầu tiên đang chờ bạn")}</h2>
      <p>{t("Hoàn thành một nhiệm vụ trên cây kinh nghiệm để lưu lại kết quả tại đây.")}</p>
      <Link className="button primary fit" href="/journeys#levels">{t("Xem nhiệm vụ")}</Link>
    </section>}
    {items.map(item => <Snapshot key={item.id} item={item} open={item.id === level} />)}
  </div>;
}
