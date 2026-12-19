import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Compass } from "lucide-react";
import { NextIntlClientProvider } from "next-intl";
import { getCurrentUser } from "@/backend/auth/Session";
import { getT } from "@/backend/i18n/getT";
import { Navigation } from "@/frontend/components/MainNavigation";
import { AiAssistantWidget } from "@/frontend/features/ai/AiAssistantWidget";
import "@/frontend/styles/AppStyles.css";
import "@/frontend/landing/LanguagePicker.css";
import "@/frontend/styles/JobBoard.css";
import "@/frontend/styles/Levels.css";
import "@/frontend/styles/AiAssistant.css";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return {
    title: t("Michii · Hành trình nghề nghiệp"),
    description: t("Hiểu yêu cầu tuyển dụng và nhìn thấy tiến bộ của bạn."),
  };
}

export default async function RootLayout({ children }: { children: ReactNode }) {
  const [user, t] = await Promise.all([getCurrentUser(), getT()]);
  return (
    <html lang={t.locale}>
      <body>
        <NextIntlClientProvider locale={t.locale}>
          <a className="skip-link" href="#main-content">{t("Đến nội dung chính")}</a>
          <Navigation user={user ? { name: user.name, email: user.email } : null} />
          <main className="shell" id="main-content">{children}</main>
          <footer>
            <div className="shell footer-inner">
              <span><Compass size={16} /> Michii</span>
              <a className="text-link" href="/gioi-thieu">{t("Giới thiệu Michii")}</a>
            </div>
          </footer>
          {user && <AiAssistantWidget />}
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
