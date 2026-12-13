import Link from "next/link";
import { TrendingUp } from "lucide-react";
import type { Journey } from "@/backend/journey/JourneyQueries";
import { dateLabel, Disclosure } from "@/frontend/components/SharedUi";

function Tags({ values }: { values: string[] }) {
  return <ul className="tags">{values.map((value) => <li className="tag green" key={value}>{value}</li>)}</ul>;
}

export function JourneyGrowth({ journey }: { journey: Journey }) {
  const { baseline, profile, addedSkills, practicedSkills } = journey;
  if (!profile && !practicedSkills.length) return null;

  return <section className="card stack growth-card">
    <div className="aside-note"><span className="tile-icon green"><TrendingUp size={20} aria-hidden="true" /></span>
      <div><h2>Tiến bộ của bạn</h2><p>Theo dõi kỹ năng, kinh nghiệm và thành quả đã ghi nhận.</p></div>
    </div>
    {baseline && <div className="stack compact">
      <strong>Kỹ năng thêm vào hồ sơ</strong>
      {addedSkills.length ? <Tags values={addedSkills} /> : <p className="muted">Chưa có kỹ năng mới so với hồ sơ đầu tiên.</p>}
    </div>}
    {practicedSkills.length > 0 && <div className="stack compact"><strong>Kỹ năng đã luyện qua cột mốc</strong><Tags values={practicedSkills} /></div>}
    {baseline && <Disclosure label="So sánh với điểm xuất phát">
      <div className="comparison-grid">
        <div className="preview-block stack compact">
          <h3>Điểm xuất phát</h3>
          <time dateTime={baseline.createdAt.toISOString()}>{dateLabel(baseline.createdAt)}</time>
          <dl className="draft-values">
            <div><dt>Kỹ năng</dt><dd>{baseline.skills.join(", ") || "Chưa ghi nhận"}</dd></div>
            <div><dt>Kinh nghiệm</dt><dd>{baseline.profile?.experience || "Chưa ghi nhận"}{baseline.profile?.months != null && ` · ${baseline.profile.months} tháng`}</dd></div>
            <div><dt>Dự án</dt><dd>{baseline.profile?.projects || "Chưa ghi nhận"}</dd></div>
          </dl>
          {!baseline.profile && <small>Bản ghi trước đây chỉ lưu một phần thông tin.</small>}
        </div>
        <div className="preview-block stack compact">
          <h3>Hồ sơ hiện tại</h3>
          <time dateTime={profile?.updatedAt.toISOString()}>{profile ? dateLabel(profile.updatedAt) : ""}</time>
          <dl className="draft-values">
            <div><dt>Kỹ năng</dt><dd>{profile?.skills.join(", ") || "Chưa ghi nhận"}</dd></div>
            <div><dt>Kinh nghiệm</dt><dd>{profile?.experience || "Chưa ghi nhận"}{profile?.months != null && ` · ${profile.months} tháng`}</dd></div>
            <div><dt>Dự án</dt><dd>{profile?.projects || "Chưa ghi nhận"}</dd></div>
          </dl>
          <Link className="text-link" href="/profile">Xem hồ sơ</Link>
        </div>
      </div>
    </Disclosure>}
  </section>;
}
