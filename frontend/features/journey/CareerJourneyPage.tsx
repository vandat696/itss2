import { getT } from "@/backend/i18n/getT";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Plus } from "lucide-react";
import { readCareerJourney } from "@/backend/journey/CareerJourneyQueries";
import { requireUser } from "@/backend/auth/Session";
import { Back, dateLabel, Heading, SectionTitle } from "@/frontend/components/SharedUi";
import type { SearchParams } from "@/frontend/routing/SearchParams";
import { JourneyMilestoneList } from "./JourneyMilestoneList";
import { readJourneySuggestion } from "./JourneySuggestion";

export default async function CareerJourneyPage({ params, searchParams }: {
  params: Promise<{ id: string }>;
  searchParams: Promise<SearchParams>;
}) {
  const t = await getT();
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const user = await requireUser(`/journeys/${id}`);
  const [journey, suggestion] = await Promise.all([
    readCareerJourney(user.id, id),
    readJourneySuggestion(user.id, query),
  ]);
  if (!journey) notFound();
  const completed = journey.milestones.flatMap((item) => item.completedAt ? [{ ...item, completedAt: item.completedAt }] : [])
    .sort((a, b) => b.completedAt.getTime() - a.completedAt.getTime());
  const progress = journey.milestones.length ? Math.round(100 * completed.length / journey.milestones.length) : 0;
  const draft = new URLSearchParams(suggestion?.params);
  draft.set("journey", id);
  const newHref = `/milestones/new?${draft}`;

  return <div className="reading-width">
    <Back href={suggestion ? `/journeys?${suggestion.params}` : "/journeys"}>{t("Về cây kinh nghiệm")}</Back>
    <Heading title={journey.title}>{t("Bản đồ cột mốc")}</Heading>
    <div className="stack">
      {suggestion && <section className="card next-step">
        <div><h2>{t("Mục tiêu từ kết quả đối chiếu")}</h2><p>{suggestion.title}</p></div>
        <Link className="button primary" href={newHref}><Plus size={17} />{t(" Thêm cột mốc gợi ý")}</Link>
      </section>}
      <JourneyMilestoneList milestones={journey.milestones} completed={completed.length} progress={progress}
        status={typeof query.status === "string" ? query.status : undefined} primaryAction={!suggestion}
        baseHref={`/journeys/${id}`} newHref={`/milestones/new?journey=${encodeURIComponent(id)}`} />
      {completed.length > 0 && <section className="card stack">
        <SectionTitle>{t("Thành quả đã ghi nhận")}</SectionTitle>
        <ol className="timeline">
          {completed.map((item) => <li key={item.id}>
            <time dateTime={item.completedAt.toISOString()}>{t(dateLabel(item.completedAt, t.locale))}</time>
            <strong>{item.title}</strong>
            <p>{t(item.learned || "Đã hoàn thành cột mốc.")}</p>
            {item.jobId && <div className="actions">
              {item.assessmentId && <Link className="text-link" href={`/jobs/${item.jobId}/match?assessment=${item.assessmentId}`}>{t("Xem kết quả gốc")}</Link>}
              {item.job?.confirmedAt && <Link className="text-link" prefetch={false} href={`/jobs/${item.jobId}/match`}>{t("Đối chiếu lại với hồ sơ hiện tại")}</Link>}
            </div>}
          </li>)}
        </ol>
      </section>}
    </div>
  </div>;
}
