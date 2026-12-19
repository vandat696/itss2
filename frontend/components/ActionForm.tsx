"use client";

import { useT } from "@/frontend/i18n/useT";
import { startTransition, useActionState, useEffect, useRef, type ReactNode } from "react";
import type { ActionState } from "@/shared/FormValidation";

export type FormAction = (state: ActionState, data: FormData) => Promise<ActionState>;
export function ActionForm({ action, children }: { action: FormAction; children: (pending: boolean) => ReactNode }) {
  const t = useT();
  const [state, submit, pending] = useActionState<ActionState, FormData>(action, {});
  const alert = useRef<HTMLParagraphElement>(null);
  useEffect(() => { if (state.error) alert.current?.focus(); }, [state]);
  return <form className="stack" onSubmit={(event) => {
    event.preventDefault();
    if (pending) return;
    const data = new FormData(event.currentTarget, (event.nativeEvent as SubmitEvent).submitter);
    startTransition(() => submit(data));
  }}>{state.error && <p ref={alert} tabIndex={-1} className="notice amber" role="alert">{t(state.error)}</p>}{t(children(pending))}</form>;
}
