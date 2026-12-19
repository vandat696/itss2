import Link from "next/link";
import { getT } from "@/backend/i18n/getT";

export default async function NotFound() {
  const t = await getT();
  return (
    <section className="card stack">
      <h1>{t("Không tìm thấy trang này.")}</h1>
      <Link className="text-link" href="/">{t("Về trang chủ")}</Link>
    </section>
  );
}
