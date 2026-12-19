import { getT } from "@/backend/i18n/getT";
import { redirect } from "next/navigation";
import { readDemoAccount } from "@/backend/auth/DemoAccount";
import { getCurrentUser } from "@/backend/auth/Session";
import { sanitizeNextPath } from "@/shared/auth/AuthRules";
import { Heading } from "@/frontend/components/SharedUi";
import { LoginForm } from "@/frontend/features/auth/LoginForm";
import { singleValues, type SearchParams } from "@/frontend/routing/SearchParams";

export const dynamic = "force-dynamic";

export default async function LoginPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const t = await getT();
  const [user, rawQuery] = await Promise.all([getCurrentUser(), searchParams]);
  const query = singleValues(rawQuery, ["next"]);
  const nextPath = query.next ? sanitizeNextPath(query.next, "") : "";
  if (user) redirect(nextPath || "/journey");
  const demoAccount = process.env.NODE_ENV === "development" ? readDemoAccount() : null;

  return (
    <div className="auth-shell">
      <Heading title={t("Đăng nhập")}>{t("Mỗi tài khoản có hồ sơ năng lực, CV, hành trình và đơn ứng tuyển riêng biệt.")}</Heading>
      <LoginForm nextPath={nextPath} demoAccount={demoAccount ?? undefined} />
    </div>
  );
}
