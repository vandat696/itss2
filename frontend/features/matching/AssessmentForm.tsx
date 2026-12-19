"use client";

import { useT } from "@/frontend/i18n/useT";
import Link from "next/link";
import { Bookmark, CheckCircle2, CircleHelp, ChevronDown, MessageCircle, Sprout } from "lucide-react";
import { categoryLabels, criterionLabels } from "@/frontend/features/jobs/JobRequirementLabels";
import { ActionForm } from "@/frontend/components/ActionForm";
import { Empty } from "@/frontend/components/SharedUi";
import { updateAssessment } from "@/backend/matching/AssessmentActions";
import { requirementLabel, type Item } from "@/shared/matching/JobMatchingRules";
import { displayOutcome, milestoneHref } from "./AssessmentMilestoneUrl";
import { CollapsibleJdQuote } from "./CollapsibleJdQuote";
import { GapAiMissionsAction } from "./GapAiMissionsAction";

const groups = [
  {
    outcome: "MET",
    label: "Điểm mạnh",
    tone: "green",
    icon: CheckCircle2,
  },
  {
    outcome: "GAP",
    label: "Yêu cầu chưa đáp ứng",
    tone: "blue",
    icon: Sprout,
  },
  {
    outcome: "UNKNOWN",
    label: "Thông tin cần bổ sung",
    tone: "amber",
    icon: CircleHelp,
  },
] as const;

const outcomeLabels = { MET: "Đáp ứng", GAP: "Chưa đáp ứng", UNKNOWN: "Chưa xác định" } as const;
const outcomeTagTones = { MET: "green", GAP: "lavender", UNKNOWN: "amber" } as const;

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
    <div className="criterion-row">
      <details className="assessment-item">
        <summary>
          <strong>{t(label)}</strong>
          <small>{t(categoryLabels[item.type])}</small>
          <ChevronDown size={17} aria-hidden="true" />
        </summary>
        <div className="result-row">
          <small>{t(criterionLabels[item.kind])}{t(item.method === "SELF" && " · Bạn tự xác nhận")}</small>
          {item.type !== "UNCLEAR" && (
            <span className={`tag ${outcomeTagTones[item.outcome]}`}>
              {t(outcomeLabels[item.outcome])}
            </span>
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
      </details>
      {!historical && outcome === "UNKNOWN" && (
        <Link className="button secondary criterion-task" href={milestoneHref(jobId, id, item.id)}>
          {t("Tạo nhiệm vụ")}
        </Link>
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
      <div className="fit-groups">
        {groups.map(({ outcome, label, tone, icon: Icon }) => {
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
                  {outcome === "GAP" && rows.some(item => item.type === "REQUIRED") && (
                    <p>{t("Yêu cầu bắt buộc cần bổ sung")} · {rows.filter(item => item.type === "REQUIRED").length}</p>
                  )}
                </div>
              </div>
              {rows.map((item) => (
                <AssessmentRow key={item.id} item={item} historical={historical} jobId={jobId} id={id} />
              ))}
              {!historical && outcome === "GAP" && (
                <GapAiMissionsAction jobId={jobId} assessmentId={id} gapCount={rows.length} />
              )}
            </section>
          );
        })}
      </div>
    );

  if (historical) return <div className="stack">{results}</div>;

  return (
    <ActionForm action={updateAssessment.bind(null, id)}>
      {(pending) => (
        <>
          {results}
          <div className="actions">
            <button disabled={pending} name="intent" value="save" className="button primary">
              <Bookmark size={16} />
              {t(saved ? "Lưu kết quả cập nhật" : "Lưu để xem sau")}
            </button>
          </div>
        </>
      )}
    </ActionForm>
  );
}
