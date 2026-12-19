"use client";

import { useT } from "@/frontend/i18n/useT";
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
    detail: "Những yêu cầu bạn đang đáp ứng.",
  },
  {
    outcome: "GAP",
    label: "Điều có thể cải thiện",
    tone: "blue",
    icon: Sprout,
    detail: "Những thông tin chưa đáp ứng theo hồ sơ đã khai báo. Chọn một bước nhỏ để bổ sung.",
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
  external: boolean;
};

type RowProps = Pick<AssessmentProps, "id" | "jobId" | "historical"> & { item: Item };

function AssessmentRow({ item, historical, jobId, id }: RowProps) {
  const t = useT();
  const label = requirementLabel(item);
  const outcome = displayOutcome(item);
  return (
    <div className="assessment-item">
      <div className="result-row">
        <div>
          <strong>{t(label)}</strong>
          <small>
            {t(criterionLabels[item.kind])} · {t(categoryLabels[item.type])}
            {t(item.method === "SELF" && " · Bạn tự xác nhận")}
          </small>
        </div>
        {!historical && item.type !== "UNCLEAR" && (
          <select aria-label={t(`Mức đáp ứng cho ${item.value}`)} name={`outcome-${item.id}`} defaultValue={item.outcome}>
            {Object.entries(outcomeLabels).map(([value, text]) => (
              <option key={value} value={value}>
                {t(text)}
              </option>
            ))}
          </select>
        )}
      </div>
      <p className="assessment-explanation">
        {t(item.explanation || "Đây là kết quả đã ghi nhận. Bản lưu cũ chưa có giải thích chi tiết cho tiêu chí này.")}
      </p>
      {item.evidence && (
        <details className="assessment-evidence">
          <summary>{t("Hồ sơ tại lần đối chiếu")}</summary>
          <p>{item.evidence}</p>
        </details>
      )}
      {item.sourceText && <CollapsibleJdQuote text={item.sourceText} />}
      {outcome === "UNKNOWN" && (
        <p className="clarification-question">
          <MessageCircle size={15} />
          <span>{t("Gợi ý hỏi:")}{" "}
            {t(item.type === "UNCLEAR"
              ? `“${label}” là điều kiện bắt buộc hay ưu tiên, và cần đáp ứng ở mức nào?`
              : `Anh/chị có thể làm rõ cách đánh giá yêu cầu “${label}” được không?`)}
          </span>
        </p>
      )}
      {outcome === "GAP" && item.kind === "SKILL" && (
        <Link className="text-link assessment-next" href={milestoneHref(jobId, id)}>{t("Xem bài học gợi ý →")}</Link>
      )}
    </div>
  );
}

export function AssessmentForm({ id, jobId, items, historical, saved, external }: AssessmentProps) {
  const t = useT();
  const results =
    items.length === 0 ? (
      <Empty title={t("Chưa có tiêu chí để chấm điểm")}>{t(external
        ? "Bạn có thể mở tin gốc để kiểm tra các yêu cầu đầy đủ."
        : "Bạn có thể quay lại tin tuyển dụng để thêm yêu cầu.")}</Empty>
    ) : (
      groups.map(({ outcome, label, detail, tone, icon: Icon }) => {
        const rows = items.filter((item) => displayOutcome(item) === outcome);
        if (!rows.length) return null;
        return (
          <section className="card stack assessment-group" id={`assessment-${outcome}`} key={outcome}>
            <div className="aside-note">
              <span className={`tile-icon ${tone}`}>
                <Icon size={19} />
              </span>
              <div>
                <h2>
                  {t(label)} <span className="assessment-count">{rows.length}</span>
                </h2>
                <p>{t(detail)}</p>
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
            {items.length > 0 && <button disabled={pending} name="intent" value="update" className="button secondary">{t("Cập nhật đối chiếu")}</button>}
            <button disabled={pending} name="intent" value="save" className="button quiet">
              <Bookmark size={16} />
              {t(saved ? "Lưu kết quả cập nhật" : "Lưu để xem sau")}
            </button>
          </div>
        </>
      )}
    </ActionForm>
  );
}
