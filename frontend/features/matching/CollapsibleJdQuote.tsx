"use client";

import { useT } from "@/frontend/i18n/useT";
import { useState } from "react";

const COLLAPSE_THRESHOLD = 140;

export function CollapsibleJdQuote({
  text,
  label = "Trích JD đã xác nhận",
}: {
  text: string;
  label?: string;
}) {
  const t = useT();
  const [expanded, setExpanded] = useState(false);
  const trimmed = text.trim();
  const isLong = trimmed.length > COLLAPSE_THRESHOLD;
  const visible = isLong && !expanded ? `${trimmed.slice(0, COLLAPSE_THRESHOLD).trimEnd()}…` : trimmed;

  return (
    <blockquote className="jd-source jd-source-safe">
      <span>{t(label)}</span>
      <p className="jd-source-body">{visible}</p>
      {isLong && (
        <button
          type="button"
          className="text-link jd-quote-toggle"
          aria-expanded={expanded}
          onClick={() => setExpanded((current) => !current)}
        >
          {t(expanded ? "Thu gọn" : "Xem thêm")}
        </button>
      )}
    </blockquote>
  );
}
