import Link from "next/link";
import { BookOpen, Check } from "lucide-react";
import type { readExperienceTree } from "@/backend/journey/CareerJourneyQueries";
import { useT } from "@/frontend/i18n/useT";
import { dueDateLabel } from "@/shared/milestones/MilestoneRules";

type Tasks = Awaited<ReturnType<typeof readExperienceTree>>["tasks"];

export function LevelMap({ tasks }: { tasks: Tasks }) {
  const t = useT();
  const pending = tasks.findLast(task => !task.completedAt);
  const completed = tasks.reduce<Tasks[number] | undefined>((latest, task) =>
    task.completedAt && (!latest?.completedAt || task.completedAt > latest.completedAt) ? task : latest, undefined);

  return (
    <section id="levels" className="experience-tree lesson-map" aria-label={t("Hành trình của bạn")}>
      {!tasks.length ? (
        <p className="lesson-empty">{t("Bạn chưa nhận nhiệm vụ nào.")}</p>
      ) : (
        <ol className="lesson-tree">
          {tasks.map(task => {
            const Icon = task.completedAt ? Check : BookOpen;
            const anchor = task === pending ? "learning-latest" : task === completed ? "experience-latest" : undefined;
            return (
              <li className="lesson-node" key={task.id} id={anchor}
                data-kind="milestone" data-experience-node={`milestone:${task.id}`}
                data-learning={task.completedAt ? "completed" : "pending"}>
                <Link className="lesson-stop" href={task.href}>
                  <span className="lesson-orb" aria-hidden="true"><span className="level-token"><Icon /></span></span>
                  <span className="lesson-caption">
                    <small className="lesson-event-label">{t(task.completedAt ? "Đã hoàn thành" : "Đang thực hiện")}</small>
                    <strong>{t(task.title)}</strong>
                    {!task.completedAt && <small>{t(task.progress)}</small>}
                    {!task.completedAt && task.dueDate && (
                      <small>{t(`Dự kiến hoàn thành ${dueDateLabel(task.dueDate, t.locale)}`)}</small>
                    )}
                  </span>
                </Link>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
