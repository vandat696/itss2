"use client";

import { useEffect, useRef, useTransition } from "react";
import { setLocale } from "@/backend/i18n/SetLocale";
import { useT } from "@/frontend/i18n/useT";
import { locales, type Locale } from "@/shared/i18n/Locale";

const labels = { vi: "Tiếng Việt", en: "English", ja: "日本語" };

export function LanguageSelector() {
  const t = useT();
  const [pending, startTransition] = useTransition();
  const picker = useRef<HTMLDetailsElement>(null);
  const trigger = useRef<HTMLElement>(null);

  useEffect(() => {
    function dismiss(event: PointerEvent) {
      if (picker.current?.open && event.target instanceof Node && !picker.current.contains(event.target)) {
        picker.current.open = false;
      }
    }
    document.addEventListener("pointerdown", dismiss);
    return () => document.removeEventListener("pointerdown", dismiss);
  }, []);

  function close() {
    if (picker.current) picker.current.open = false;
    trigger.current?.focus();
  }

  function choose(locale: Locale) {
    close();
    if (locale !== t.locale) startTransition(() => setLocale(locale));
  }

  return (
    <details ref={picker} className="language-picker" onKeyDown={event => {
      if (event.key === "Escape" && picker.current?.open) {
        event.preventDefault();
        event.stopPropagation();
        close();
      }
    }}>
      <summary ref={trigger} aria-label={`${t("Ngôn ngữ")} · ${labels[t.locale]}`}>
        <span className="language-flag" data-flag={t.locale} aria-hidden="true" />
      </summary>
      <ul className="language-options" aria-label={t("Ngôn ngữ")}>
        {locales.map(locale => (
          <li key={locale}>
            <button type="button" lang={locale} aria-pressed={t.locale === locale} disabled={pending} onClick={() => choose(locale)}>
              <span className="language-flag" data-flag={locale} aria-hidden="true" />
              <span>{labels[locale]}</span>
            </button>
          </li>
        ))}
      </ul>
    </details>
  );
}
