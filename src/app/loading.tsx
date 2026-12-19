import { useT } from "@/frontend/i18n/useT";
export default function Loading() {
  const t = useT();
  return <div className="card" role="status">{t("Đang tải dữ liệu…")}</div>;
}
