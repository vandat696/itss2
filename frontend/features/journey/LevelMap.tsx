import type { CSSProperties } from "react";
import Link from "next/link";
import { Check, MapPin, Sprout, Star } from "lucide-react";
import type { readExperienceTree } from "@/backend/journey/CareerJourneyQueries";
import { dateLabel } from "@/frontend/components/SharedUi";

type MapData = Awaited<ReturnType<typeof readExperienceTree>>;
type Lesson = {
  id: string; parent: string; title: string; job: string; detail: string;
  href: string; done: boolean; fill: number; accepted: string;
};

function MapNode({ lesson, current, childrenByParent }: {
  lesson: Lesson; current: string; childrenByParent: Map<string, Lesson[]>;
}) {
  const root = lesson.id === "origin";
  const children = childrenByParent.get(lesson.id) ?? [];
  const contents = <>
    <span className="lesson-orb" style={{ "--level-fill": `${lesson.fill}%` } as CSSProperties}>
      <span className="level-token">{root ? <Sprout /> : lesson.done ? <Check /> : <Star />}</span>
      {current === lesson.id && <span className="player-pin" aria-label="Vị trí hiện tại"><MapPin size={17} /></span>}
    </span>
    <span className="lesson-caption">
      {current === lesson.id && <small className="current-location">Bạn đang ở đây</small>}
      <strong>{lesson.title}</strong>
      {lesson.job && <small>{lesson.job}</small>}
      <small>{lesson.detail}</small>
    </span>
  </>;
  return <li className="lesson-node" data-done={lesson.done}>
    {root ? <div className="lesson-stop">{contents}</div> :
      <Link className="lesson-stop" href={lesson.href}>{contents}</Link>}
    {children.length > 0 && <ul className="lesson-branches">
      {children.map(child => <MapNode key={child.id} lesson={child} current={current} childrenByParent={childrenByParent} />)}
    </ul>}
  </li>;
}

export function LevelMap({ active, achievements, started, skills }: MapData) {
  const completed = achievements;
  const lessons = [
    ...active.map(item => ({
      id: item.id, parent: item.parentAchievementId ?? "origin", title: item.title, job: item.jobTitle,
      detail: `${item.checked.length}/${item.steps.length} bước`, fill: 100 * item.checked.length / item.steps.length,
      href: `/milestones/${item.id}`, done: false, accepted: item.acceptedAt,
    })),
    ...completed.map(item => ({
      id: item.milestoneId ?? item.id, parent: item.parentAchievementId ?? "origin", title: item.title, job: item.jobTitle,
      detail: "Đã hoàn thành", fill: 100, href: `/journeys/achievements?level=${item.id}#earned-${item.id}`,
      done: true, accepted: item.acceptedAt ?? item.completedAt,
    })),
  ].sort((a, b) => a.accepted.localeCompare(b.accepted) || a.id.localeCompare(b.id));
  const childrenByParent = new Map<string, Lesson[]>();
  const ids = new Map(completed.map(item => [item.id, item.milestoneId ?? item.id]));
  for (const lesson of lessons) {
    const parent = ids.get(lesson.parent) ?? "origin";
    const siblings = childrenByParent.get(parent) ?? [];
    siblings.push(lesson);
    childrenByParent.set(parent, siblings);
  }
  const origin = {
    id: "origin", parent: "", title: "Điểm xuất phát", job: started ? dateLabel(started) : "",
    detail: skills.join(", ") || "Hồ sơ đầu tiên", href: "", fill: 100, done: true, accepted: "",
  };
  return <section id="levels" className="experience-tree lesson-map" aria-label="Hành trình của bạn">
    <ul className="lesson-tree"><MapNode lesson={origin} current={completed[0]?.milestoneId ?? completed[0]?.id ?? "origin"} childrenByParent={childrenByParent} /></ul>
    {!lessons.length && <p className="lesson-empty">Bài học bạn nhận từ kết quả đối chiếu JD sẽ xuất hiện tại đây.</p>}
  </section>;
}
