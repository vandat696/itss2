import { render, type RenderOptions } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import type { ReactNode, ReactElement } from "react";
import type { Locale } from "@/shared/i18n/Locale";

export function renderLocalized(ui: ReactElement, options?: RenderOptions, locale: Locale = "vi") {
  return render(ui, {
    ...options,
    wrapper: ({ children }: { children: ReactNode }) => (
      <NextIntlClientProvider locale={locale} timeZone="Asia/Ho_Chi_Minh">{children}</NextIntlClientProvider>
    ),
  });
}
