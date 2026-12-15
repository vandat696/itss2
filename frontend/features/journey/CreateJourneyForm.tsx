"use client";

import { createJourney } from "@/backend/journey/CareerJourneyActions";
import { ActionForm } from "@/frontend/components/ActionForm";
import { Field, SectionTitle } from "@/frontend/components/SharedUi";

export function CreateJourneyForm({ suggestion }: { suggestion: string }) {
  return <ActionForm action={createJourney.bind(null, suggestion)}>{(pending) => (
    <section className="card stack">
      <SectionTitle>Tạo hành trình</SectionTitle>
      <Field label="Tên hành trình"><input name="title" required maxLength={160} placeholder="Ví dụ Thực tập Frontend" /></Field>
      <button className="button primary fit" disabled={pending}>{pending ? "Đang tạo…" : "Tạo hành trình"}</button>
    </section>
  )}</ActionForm>;
}
