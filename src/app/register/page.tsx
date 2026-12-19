import { getT } from "@/backend/i18n/getT";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/backend/auth/Session";
import { sanitizeNextPath } from "@/shared/auth/AuthRules";
import { Heading } from "@/frontend/components/SharedUi";
import { RegisterForm } from "@/frontend/features/auth/RegisterForm";
import { singleValues, type SearchParams } from "@/frontend/routing/SearchParams";

export const dynamic = "force-dynamic";

export default async function RegisterPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const t = await getT();
  const [user, rawQuery] = await Promise.all([getCurrentUser(), searchParams]);
  const query = singleValues(rawQuery, ["next"]);
  const nextPath = query.next ? sanitizeNextPath(query.next, "") : "";
  if (user) redirect(nextPath || "/journey");

  return (
    <div className="auth-shell">
      <Heading title={t("Đăng ký tài khoản")}>{t("Tạo không gian nghề nghiệp riêng của bạn để lưu hồ sơ, đối chiếu JD và theo dõi tiến bộ.")}</Heading>
      <RegisterForm nextPath={nextPath} />
    </div>
  );
}
