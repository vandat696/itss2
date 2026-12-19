"use client";

import { useEffect } from "react";
import { Trash2, X } from "lucide-react";
import { useT } from "@/frontend/i18n/useT";

type ConfirmDialogProps = {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  pendingLabel?: string;
  cancelLabel?: string;
  pending?: boolean;
  onCancel: () => void;
  onConfirm?: () => void;
  confirmSubmit?: { name: string; value: string; formNoValidate?: boolean };
};

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  pendingLabel = "Đang xóa…",
  cancelLabel = "Hủy",
  pending = false,
  onCancel,
  onConfirm,
  confirmSubmit,
}: ConfirmDialogProps) {
  const t = useT();

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !pending) onCancel();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, pending, onCancel]);

  if (!open) return null;

  return (
    <div
      className="confirm-backdrop"
      onClick={(event) => {
        if (event.target === event.currentTarget && !pending) onCancel();
      }}
    >
      <div
        className="confirm-dialog"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-dialog-title"
        aria-describedby="confirm-dialog-desc"
      >
        <div className="confirm-dialog-head">
          <span className="tile-icon danger" aria-hidden="true">
            <Trash2 size={19} />
          </span>
          <h2 id="confirm-dialog-title">{t(title)}</h2>
          <button
            type="button"
            className="confirm-dialog-close"
            onClick={onCancel}
            disabled={pending}
            aria-label={t("Đóng")}
          >
            <X size={17} aria-hidden="true" />
          </button>
        </div>
        <p id="confirm-dialog-desc" className="confirm-dialog-desc">
          {t(description)}
        </p>
        <div className="confirm-dialog-actions">
          <button type="button" className="button secondary" onClick={onCancel} disabled={pending}>
            {t(cancelLabel)}
          </button>
          {confirmSubmit ? (
            <button
              type="submit"
              name={confirmSubmit.name}
              value={confirmSubmit.value}
              formNoValidate={confirmSubmit.formNoValidate}
              className="button danger-solid"
              disabled={pending}
            >
              <Trash2 size={15} aria-hidden="true" />
              {t(pending ? pendingLabel : confirmLabel)}
            </button>
          ) : (
            <button
              type="button"
              className="button danger-solid"
              onClick={onConfirm}
              disabled={pending}
            >
              <Trash2 size={15} aria-hidden="true" />
              {t(pending ? pendingLabel : confirmLabel)}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
