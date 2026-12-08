"use client";

import { startTransition, useActionState, type ReactNode } from "react";
import type { ActionState } from "@/shared/FormValidation";

export type FormAction = (state: ActionState, data: FormData) => Promise<ActionState>;
export function ActionForm({ action, children }: { action: FormAction; children: (pending: boolean) => ReactNode }) {
  const [state, submit, pending] = useActionState<ActionState, FormData>(action, {});
  return <form className="stack" onSubmit={(event) => {
    event.preventDefault();
    if (pending) return;
    const data = new FormData(event.currentTarget, (event.nativeEvent as SubmitEvent).submitter);
    startTransition(() => submit(data));
  }}>{state.error && <p className="notice amber" role="alert">{state.error}</p>}{children(pending)}</form>;
}
