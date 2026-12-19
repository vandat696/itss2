import { getT } from "@/backend/i18n/getT";
import Link from "next/link";
import { ArrowRight, ArrowUp, ArrowUpFromLine, ChartNoAxesColumnIncreasing, Check, CodeXml, FileText, Flag, Layers3, ScanLine, Search } from "lucide-react";
import { readHomeOverview } from "@/backend/journey/HomeOverviewQuery";
import { requireUser } from "@/backend/auth/Session";
import { dateLabel } from "@/frontend/components/SharedUi";
import "./HomeStyles.css";

export default async function HomePage() {
  const t = await getT();
  const user = await requireUser("/home");
  const { hasProfile, cvName, lessons, totalLessons, assessment, completedMilestones } = await readHomeOverview(user.id);
  const cvHref = hasProfile ? "/profile?cv=1#profile-cv" : "/profile?start=1";
  const jobHref = "/jobs?job=new";
  const steps = [
    { label: "Tải CV", href: cvHref, icon: FileText },
    { label: "Chọn công việc", href: jobHref, icon: Search },
    { label: "Theo dõi tiến độ", href: "/journey", icon: ChartNoAxesColumnIncreasing },
  ];
  const score = assessment?.percent;

  return <div className="home-dashboard">
    <header className="home-greeting">
      <h1>{t("Xin chào! ")}<span aria-hidden="true">👋</span></h1>
      <p>{t("Bắt đầu hành trình nghề nghiệp của bạn từ hồ sơ và mục tiêu của mình.")}</p>
    </header>

    <section className="home-cv" aria-labelledby="home-cv-title">
      <div className="home-cv-art" aria-hidden="true">
        <div className="home-cv-sheet"><span>{t("CV")}</span><i /><i /><i /></div>
        <div className="home-cv-arrow"><ArrowUp size={24} strokeWidth={2.8} /></div>
      </div>
      <div className="home-cv-content">
        <h2 id="home-cv-title">{t(cvName ? "CV của bạn" : "Bắt đầu từ CV")}</h2>
        <p>{cvName ? <>{t("Đã lưu ")}<strong>{cvName}</strong>{t(". Cập nhật hồ sơ khi có thêm kỹ năng hoặc kinh nghiệm.")}</> : t("Tải CV và xác nhận hồ sơ để đối chiếu với công việc bạn quan tâm.")}</p>
        <Link className="button home-upload" href={cvHref}><ArrowUpFromLine size={17} aria-hidden="true" /> {t(cvName ? "Cập nhật CV" : "Tải CV lên")}</Link>
      </div>
    </section>

    <div className="home-panels">
      <section className="card home-panel" aria-labelledby="home-journeys-title">
        <div className="home-panel-header">
          <span className="home-icon"><Layers3 size={19} aria-hidden="true" /></span>
          <h2 id="home-journeys-title">{t("Bài học đang làm")}</h2>
          <span className="tag green">{t(`${totalLessons} bài`)}</span>
        </div>
        {lessons.length > 0 ? <ul className="home-journey-list">
          {lessons.map(({ id, title, percent }, index) => {
            const Icon = index === 0 ? CodeXml : ChartNoAxesColumnIncreasing;
            return <li key={id}>
              <Link className={`home-journey-row${index === 1 ? " home-journey-green" : ""}`} href={`/milestones/${id}`}>
                <span className="home-icon"><Icon size={19} aria-hidden="true" /></span>
                <div className="home-journey-progress">
                  <strong>{t(title)}</strong>
                  <progress value={percent} max={100} aria-label={t(`Tiến độ ${title}`)} />
                </div>
                <span className="tag">{percent}%</span>
              </Link>
            </li>;
          })}
        </ul> : <p className="home-empty">{t("Chọn một bài học từ kết quả đối chiếu JD để bắt đầu.")}</p>}
        <Link className="home-card-link" href="/journeys">{t("Xem cây kinh nghiệm ")}<ArrowRight size={16} aria-hidden="true" /></Link>
      </section>

      <section className="card home-panel" aria-labelledby="home-match-title">
        <div className="home-panel-header">
          <span className="home-icon"><ScanLine size={19} aria-hidden="true" /></span>
          <div><h2 id="home-match-title">{t("Độ phù hợp gần nhất")}</h2>
            {assessment && <small>{assessment.job.title} · {t(dateLabel(assessment.updatedAt, t.locale))}</small>}
          </div>
        </div>
        {typeof score === "number" ? <div className="home-score-ring" style={{ backgroundImage: `conic-gradient(#77cf48 ${score}%, #e5eddf 0)` }}>
          <div><strong>{score}%</strong><span>{t("Phù hợp")}</span></div>
        </div> : <p className="home-empty">{t(assessment ? "Chưa đủ thông tin để tính mức độ phù hợp." : "Nhập JD để xem kết quả đối chiếu với hồ sơ.")}</p>}
        <Link className="home-card-link" href={assessment ? `/jobs/${assessment.job.id}/match?assessment=${assessment.id}` : jobHref}>
          {t(assessment ? "Xem kết quả" : "Nhập JD")} <ArrowRight size={16} aria-hidden="true" />
        </Link>
      </section>

      <section className="card home-panel" aria-labelledby="home-progress-title">
        <div className="home-panel-header">
          <span className="home-icon home-icon-green"><Flag size={19} aria-hidden="true" /></span>
          <h2 id="home-progress-title">{t("Tiến độ hành trình")}</h2>
        </div>
        <div className="home-achievement">
          <span><Check size={21} strokeWidth={2.8} aria-hidden="true" /></span>
          <p><strong>{t(`${completedMilestones} cột mốc`)}</strong><br />{t("đã hoàn thành")}</p>
        </div>
        <Link className="home-card-link" href="/journey">{t("Xem nhật ký tiến bộ ")}<ArrowRight size={16} aria-hidden="true" /></Link>
      </section>
    </div>

    <nav className="home-steps" aria-label={t("Các bước bắt đầu")}>
      <ol>{steps.map(({ label, href, icon: Icon }, index) => (
        <li key={label}>
          <Link href={href}><span className="home-icon"><Icon size={18} aria-hidden="true" /></span><span><strong>{t(`Bước ${index + 1}`)}</strong> · {t(label)}</span></Link>
          {index < steps.length - 1 && <ArrowRight className="home-step-arrow" size={16} aria-hidden="true" />}
        </li>
      ))}</ol>
    </nav>
  </div>;
}
