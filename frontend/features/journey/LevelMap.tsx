import Link from "next/link";
import { BookOpen, Bookmark, Check, ClipboardCheck, FileText, Flag, Route, Sprout, TrendingUp, UserRound } from "lucide-react";
import type { readExperienceTree } from "@/backend/journey/CareerJourneyQueries";
import { dateLabel } from "@/frontend/components/SharedUi";
import { useT } from "@/frontend/i18n/useT";
import { arrangeExperienceTree, type ExperienceKind, type ExperienceNode } from "@/shared/journey/ExperienceTree";
import { dueDateLabel } from "@/shared/milestones/MilestoneRules";
import { LearningConnections } from "./LearningConnections";

const kinds = {
  origin: { icon: Sprout, label: "" },
  profile: { icon: UserRound, label: "" },
  cv: { icon: FileText, label: "Tải CV lên" },
  milestone: { icon: Flag, label: "Cột mốc" },
  completed: { icon: Check, label: "Đã hoàn thành" },
  growth: { icon: TrendingUp, label: "Thành quả" },
  assessment: { icon: ClipboardCheck, label: "Đối chiếu JD" },
  saved: { icon: Bookmark, label: "Đã lưu tin" },
  journey: { icon: Route, label: "Hành trình" },
} satisfies Record<ExperienceKind, { icon: typeof Sprout; label: string }>;

function MapNode({ node, current, latestLearning, childrenByParent }: {
  node: ExperienceNode;
  current: string;
  latestLearning?: string;
  childrenByParent: Map<string, ExperienceNode[]>;
}) {
  const t = useT();
  const { icon: Icon, label } = node.learning
    ? { icon: BookOpen, label: node.learning.completionId ? "Đã học" : "Đang học" }
    : kinds[node.kind];
  const isCurrent = current === node.id;
  const children = childrenByParent.get(node.id) ?? [];
  const date = node.activityDate ? dueDateLabel(node.activityDate, t.locale)
    : node.createdAt ? dateLabel(new Date(node.createdAt), t.locale) : "";
  const contents = <>
    {isCurrent && <small className="current-location">{t("Bạn đang ở đây")}</small>}
    <span className="lesson-orb" aria-hidden="true"><span className="level-token"><Icon /></span></span>
    <span className="lesson-caption">
      {label && <small className="lesson-event-label">{t(label)}</small>}
      <strong>{node.kind === "origin" || node.kind === "profile" || node.learning ? t(node.title) : node.title}</strong>
      {date && <small>{date}</small>}
      {node.learning?.dueDate && <small>{t(`Dự kiến hoàn thành ${dueDateLabel(node.learning.dueDate, t.locale)}`)}</small>}
      {node.detail && <small>{t(node.detail)}</small>}
    </span>
  </>;
  const anchor = isCurrent ? "experience-latest" : node.id === latestLearning ? "learning-latest" : undefined;
  return <li className="lesson-node" id={anchor} data-kind={node.kind} data-experience-node={node.id}
    data-learning={node.learning ? node.learning.completionId ? "completed" : "pending" : undefined}>
    {node.href
      ? <Link className="lesson-stop" href={node.href} aria-current={isCurrent ? "location" : undefined}>{contents}</Link>
      : <div className="lesson-stop" aria-current={isCurrent ? "location" : undefined}>{contents}</div>}
    {children.length > 0 && <ul className="lesson-branches">
      {children.map(child => <MapNode key={child.id} node={child} current={current} latestLearning={latestLearning} childrenByParent={childrenByParent} />)}
    </ul>}
  </li>;
}

export function LevelMap({ nodes, started, skills }: Awaited<ReturnType<typeof readExperienceTree>>) {
  const t = useT();
  const { latest, latestLearning, childrenByParent, learningConnections } = arrangeExperienceTree(nodes);
  const origin: ExperienceNode = {
    id: "origin", kind: "origin", title: "Điểm xuất phát", createdAt: started?.toISOString() ?? "",
    detail: skills.join(", ") || "Hồ sơ đầu tiên",
  };
  return <section id="levels" className="experience-tree lesson-map" aria-label={t("Hành trình của bạn")}>
    <div className="lesson-diagram">
      <ul className="lesson-tree"><MapNode node={origin} current={latest} latestLearning={latestLearning} childrenByParent={childrenByParent} /></ul>
      {learningConnections.length > 0 && <LearningConnections links={learningConnections} />}
    </div>
    {!nodes.length && <p className="lesson-empty">{t("Hoạt động mới của bạn sẽ xuất hiện tại đây.")}</p>}
  </section>;
}
