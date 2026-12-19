"use client";

import { useT } from "@/frontend/i18n/useT";
import { createJourney } from "@/backend/journey/CareerJourneyActions";
import { ActionForm } from "@/frontend/components/ActionForm";
import { Field, SectionTitle } from "@/frontend/components/SharedUi";

export function CreateJourneyForm({ suggestion }: { suggestion: string }) {
  const t = useT();
  return <ActionForm action={createJourney.bind(null, suggestion)}>{(pending) => (
    <section className="card stack">
      <SectionTitle>{t("Tạo hành trình")}</SectionTitle>
      <Field label={t("Tên hành trình")}><input name="title" required maxLength={160} placeholder={t("Ví dụ Thực tập Frontend")} /></Field>
      <button className="button primary fit" disabled={pending}>{t(pending ? "Đang tạo…" : "Tạo hành trình")}</button>
    </section>
  )}</ActionForm>;
}
