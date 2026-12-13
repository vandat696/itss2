"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { RotateCcw } from "lucide-react";
import { clearPlanBBrowserStorage } from "@/frontend/lib/PlanBBrowserStorage";

export function PlanBResetButton() {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function handleReset() {
    if (
      !window.confirm(
        "Đặt lại toàn bộ dữ liệu Phương án B (hồ sơ, mốc gốc, kết quả đối chiếu, mục tiêu và Timeline) để bắt đầu lượt kiểm thử mới? Bộ 5 JD mẫu dùng chung và dữ liệu Phương án A vẫn được giữ nguyên.",
      )
    ) {
      return;
    }
    setPending(true);
    setError("");
    try {
      const response = await fetch("/api/plan-b/reset", { method: "POST" });
      const payload = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) {
        setError(payload.error ?? "Không thể đặt lại dữ liệu. Vui lòng thử lại.");
        return;
      }
      clearPlanBBrowserStorage();
      router.push("/journey?reset=1");
      router.refresh();
    } catch {
      setError("Lỗi kết nối khi đặt lại dữ liệu thử nghiệm.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="stack compact">
      <button
        type="button"
        className="button secondary fit"
        disabled={pending}
        onClick={handleReset}
      >
        <RotateCcw size={15} /> {pending ? "Đang đặt lại dữ liệu…" : "Đặt lại dữ liệu thử nghiệm (Phương án B)"}
      </button>
      {error && <small style={{ color: "#a22e24" }} role="alert">{error}</small>}
    </div>
  );
}
