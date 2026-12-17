import Link from "next/link";
import { CheckCircle2, Circle, GitBranch, Sprout } from "lucide-react";
import { readExperienceTree } from "@/backend/journey/CareerJourneyQueries";
import { requireUser } from "@/backend/auth/Session";
import { Back, dateLabel } from "@/frontend/components/SharedUi";
import type { SearchParams } from "@/frontend/routing/SearchParams";
import { CreateJourneyForm } from "./CreateJourneyForm";
import { readJourneySuggestion } from "./JourneySuggestion";

export default async function MyJourneysPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const [user, queryParams] = await Promise.all([requireUser("/journeys"), searchParams]);
  const [tree, suggestion] = await Promise.all([
    readExperienceTree(user.id),
    readJourneySuggestion(user.id, queryParams),
  ]);
  const query = suggestion ? `?${suggestion.params}` : "";
  const branches = tree.journeys.map(journey => ({
    ...journey, href: `/journeys/${journey.id}${query}`,
  }));
  if (!suggestion && tree.other.length) {
    branches.push({ id: "general", title: "Cột mốc chung", href: "/journey", milestones: tree.other });
  }

  return <>
    {suggestion && <Back href={suggestion.resultHref}>Về kết quả đối chiếu</Back>}
    <header className="board-title">
      <h1>{suggestion ? "Chọn hành trình" : "Cây kinh nghiệm"}</h1>
      <Link className="text-link" href="/journey">Nhật ký tiến bộ</Link>
    </header>
    {suggestion && <p className="notice green">Chọn nhánh để thêm mục tiêu <strong>{suggestion.title}</strong></p>}
    <section className="experience-tree" aria-label="Hành trình của bạn">
      <div className="tree-root">
        <Sprout aria-hidden="true" />
        <h2>Điểm xuất phát</h2>
        {tree.started ? <p>{dateLabel(tree.started)} · {tree.skills.join(", ") || "Hồ sơ đầu tiên"}</p>
          : <Link href="/profile?start=1">Tạo hồ sơ ban đầu</Link>}
      </div>
      <ul className="branches">
        {!suggestion && <li>
          <Link className="branch-head" href="/profile"><GitBranch size={18} />Kỹ năng mới</Link>
          {!tree.added.length && <Link className="leaf text-link" href="/profile">+ Cập nhật kỹ năng</Link>}
          {tree.added.map(skill => <div className="leaf" key={skill}><CheckCircle2 size={17} />{skill}</div>)}
        </li>}
        {branches.map(branch => {
          const completed = branch.milestones.filter(item => item.completedAt).length;
          return <li key={branch.id}>
            <Link className="branch-head" href={branch.href}>
              <GitBranch size={18} /><strong>{branch.title}</strong>
              <small>{completed}/{branch.milestones.length} cột mốc</small>
            </Link>
            {!suggestion && branch.milestones.map(item => (
              <Link className="leaf" key={item.id} href={`/milestones/${item.id}`}>
                {item.completedAt ? <CheckCircle2 size={17} /> : <Circle size={17} />}
                <div><strong>{item.title}</strong>
                  <small>{item.completedAt ? dateLabel(item.completedAt) : "Đang thực hiện"}</small>
                  {item.learned && <p>{item.learned}</p>}
                </div>
              </Link>
            ))}
            {!suggestion && !branch.milestones.length &&
              <Link className="leaf text-link" href={`/milestones/new?journey=${branch.id}`}>+ Thêm cột mốc đầu tiên</Link>}
          </li>;
        })}
        {!suggestion && !tree.other.length && <li>
          <Link className="branch-head" href="/journey"><GitBranch size={18} />Cột mốc chung</Link>
          <Link className="leaf text-link" href="/milestones/new">+ Thêm cột mốc</Link>
        </li>}
        <li className="new-branch">
          <details open={Boolean(suggestion)}>
            <summary>+ Tạo nhánh mới</summary>
            <CreateJourneyForm suggestion={suggestion?.params.toString() ?? ""} />
          </details>
        </li>
      </ul>
    </section>
  </>;
}
