"use client";

import { useT } from "@/frontend/i18n/useT";
import { useTransition } from "react";

export default function ErrorPage({ retry }: { retry: () => void }) {
  const t = useT();
  const [pending, startTransition] = useTransition();
  return (
    <section className="card stack" role="alert">
      <h1>{t("Chưa thể tải dữ liệu")}</h1>
      <p className="muted">{t("Hãy thử tải lại hoặc về trang chủ để xem bản mẫu.")}</p>
      <div className="actions">
        <button className="button primary" disabled={pending} onClick={() => startTransition(retry)}>
          {t(pending ? "Đang tải lại…" : "Thử lại")}
        </button>
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- The landing page is a standalone HTML document. */}
        <a className="button secondary" href="/">{t("Về trang chủ")}</a>
      </div>
    </section>
  );
}
