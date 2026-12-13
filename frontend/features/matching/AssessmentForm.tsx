"use client";

import Link from "next/link";
import { Bookmark, CheckCircle2, CircleHelp, MessageCircle, Sprout } from "lucide-react";
import { categoryLabels, criterionLabels } from "@/frontend/features/jobs/JobRequirementLabels";
import { ActionForm } from "@/frontend/components/ActionForm";
import { Empty } from "@/frontend/components/SharedUi";
import { updateAssessment } from "@/backend/matching/AssessmentActions";
import { requirementLabel, type Item } from "@/shared/matching/JobMatchingRules";
import { displayOutcome, milestoneHref } from "./AssessmentMilestoneUrl";
import { CollapsibleJdQuote } from "./CollapsibleJdQuote";

const groups = [
  {
    outcome: "MET",
    label: "Điểm mạnh",
    tone: "green",
    icon: CheckCircle2,
    detail: "Những yêu cầu bạn đang đáp ứng — nên nhấn mạnh trong CV và khi phỏng vấn.",
  },
  {
    outcome: "GAP",
    label: "Điều có thể cải thiện",
    tone: "blue",
    icon: Sprout,
    detail: "Những yêu cầu chưa đáp ứng theo hồ sơ hiện tại. Hãy chọn một bước nhỏ hoặc xem gợi ý mục tiêu.",
  },
  {
    outcome: "UNKNOWN",
    label: "Thông tin cần hỏi thêm",
    tone: "amber",
    icon: CircleHelp,
    detail: "Những mục chưa được tính điểm. Chưa rõ thông tin không đồng nghĩa với thiếu năng lực.",
  },
] as const;

const outcomeLabels = { MET: "Đáp ứng", GAP: "Chưa đáp ứng", UNKNOWN: "Chưa xác định" };

type AssessmentProps = {
  id: string;
  jobId: string;
  items: Item[];
  historical: boolean;
  saved: boolean;
};

type RowProps = Pick<AssessmentProps, "id" | "jobId" | "historical"> & { item: Item };

function suggestedQuestion(item: Item, label: string): string {
  if (item.type === "UNCLEAR") {
    return `“${label}” là điều kiện bắt buộc hay ưu tiên, và doanh nghiệp kỳ vọng mức độ cụ thể nào?`;
  }
  if (item.kind === "EXPERIENCE") {
    return `Dự án môn học hoặc đồ án cá nhân liên quan có được tính vào yêu cầu “${label}” không?`;
  }
  if (item.kind === "AVAILABILITY") {
    return `Ca làm “${label}” có thể linh hoạt đổi ca theo lịch học hoặc tuần thi không?`;
  }
  return `Anh/chị có thể làm rõ tiêu chí đánh giá cho yêu cầu “${label}” được không?`;
}

function nextActionHint(item: Item, outcome: "MET" | "GAP" | "UNKNOWN", label: string): string {
  if (outcome === "MET") {
    return `Gợi ý hành động: Đưa minh chứng dự án/kết quả liên quan đến “${label}” lên đầu CV khi ứng tuyển.`;
  }
  if (outcome === "GAP") {
    return item.kind === "SKILL"
      ? `Gợi ý hành động: Tạo cột mốc học & làm bài tập nhỏ với kỹ năng “${label}” rồi cập nhật hồ sơ.`
      : `Gợi ý hành động: Bổ sung thông tin còn thiếu trong hồ sơ hoặc đặt mục tiêu chuẩn bị trước khi nộp.`;
  }
  return `Gợi ý hành động: Ghi lại câu hỏi xác nhận để hỏi nhà tuyển dụng, sau đó cập nhật lại đối chiếu.`;
}

function AssessmentRow({ item, historical, jobId, id }: RowProps) {
  const label = requirementLabel(item);
  const outcome = displayOutcome(item);
  return (
    <div className="assessment-item">
      <div className="result-row">
        <div>
          <strong>{label}</strong>
          <small>
            {criterionLabels[item.kind]} · {categoryLabels[item.type]}
            {item.method === "SELF" && " · Bạn tự xác nhận"}
          </small>
        </div>
        {!historical && item.type !== "UNCLEAR" && (
          <select aria-label={`Mức đáp ứng cho ${item.value}`} name={`outcome-${item.id}`} defaultValue={item.outcome}>
            {Object.entries(outcomeLabels).map(([value, text]) => (
              <option key={value} value={value}>{text}</option>
            ))}
          </select>
        )}
      </div>
      <p className="assessment-explanation">
        {item.explanation || "Đây là kết quả đã ghi nhận. Bản lưu cũ chưa có giải thích chi tiết cho tiêu chí này."}
      </p>
      {item.evidence && (
        <details className="assessment-evidence">
          <summary>Hồ sơ tại lần đối chiếu</summary>
          <p>{item.evidence}</p>
        </details>
      )}
      {item.sourceText && <CollapsibleJdQuote text={item.sourceText} />}
      {(outcome === "UNKNOWN" || (outcome === "GAP" && (item.kind === "EXPERIENCE" || item.kind === "AVAILABILITY"))) && (
        <p className="clarification-question">
          <MessageCircle size={15} aria-hidden="true" />
          <span>Gợi ý hỏi doanh nghiệp: {suggestedQuestion(item, label)}</span>
        </p>
      )}
      <p className="action-hint">{nextActionHint(item, outcome, label)}</p>
      {outcome !== "MET" && (
        <div className="actions">
          <Link className="text-link assessment-next" href={milestoneHref(jobId, id, item)}>
            {outcome === "UNKNOWN" ? "Ghi lại việc cần hỏi" : `Tạo mục tiêu cho ${label}`} →
          </Link>
        </div>
      )}
    </div>
  );
}

export function AssessmentForm({ id, jobId, items, historical, saved }: AssessmentProps) {
  const results =
    items.length === 0 ? (
      <Empty title="Chưa có tiêu chí để đối chiếu">Bạn có thể quay lại tin tuyển dụng để thêm yêu cầu.</Empty>
    ) : (
      groups.map(({ outcome, label, detail, tone, icon: Icon }) => {
        const rows = items.filter((item) => displayOutcome(item) === outcome);
        if (!rows.length) return null;
        return (
          <section className="card stack" key={outcome}>
            <div className="aside-note">
              <span className={`tile-icon ${tone}`}><Icon size={19} /></span>
              <div>
                <h2>
                  {label} <span className="assessment-count">{rows.length}</span>
                </h2>
                <p>{detail}</p>
              </div>
            </div>
            {rows.map((item) => (
              <AssessmentRow key={item.id} item={item} historical={historical} jobId={jobId} id={id} />
            ))}
          </section>
        );
      })
    );

  if (historical) return <div className="stack">{results}</div>;

  return (
    <ActionForm action={updateAssessment.bind(null, id)}>
      {(pending) => (
        <>
          {results}
          <div className="actions">
            <button disabled={pending} name="intent" value="update" className="button secondary">
              Cập nhật đối chiếu
            </button>
            <button disabled={pending} name="intent" value="save" className="button quiet">
              <Bookmark size={16} />
              {saved ? "Lưu kết quả cập nhật" : "Lưu để xem sau"}
            </button>
          </div>
        </>
      )}
    </ActionForm>
  );
}
