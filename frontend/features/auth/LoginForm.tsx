"use client";

import { useT } from "@/frontend/i18n/useT";
import Link from "next/link";
import { LogIn, Sparkles } from "lucide-react";
import { loginAction, loginDemoAction } from "@/backend/auth/AuthActions";
import { ActionForm } from "@/frontend/components/ActionForm";
import { Field } from "@/frontend/components/SharedUi";

export function LoginForm({ nextPath, demoAccount }: {
  nextPath: string;
  demoAccount?: { email: string; password: string };
}) {
  const t = useT();
  return (
    <div className="card auth-card stack">
      <ActionForm action={loginAction}>
        {(pending) => (
          <>
            <input type="hidden" name="next" value={nextPath} />
            {demoAccount && <p className="muted">{t("Đã điền sẵn tài khoản demo. Bấm Đăng nhập để tiếp tục.")}</p>}
            <Field label={t("Email")}>
              <input
                name="email"
                type="email"
                autoComplete="email"
                required
                defaultValue={demoAccount?.email}
                placeholder="sinhvien@example.com"
              />
            </Field>
            <Field label={t("Mật khẩu")}>
              <input
                name="password"
                type="password"
                autoComplete="current-password"
                required
                defaultValue={demoAccount?.password}
                placeholder={t("Nhập mật khẩu của bạn")}
              />
            </Field>
            <div className="actions">
              <button className="button primary" type="submit" disabled={pending}>
                <LogIn size={17} aria-hidden="true" />
                {t(pending ? "Đang đăng nhập…" : "Đăng nhập")}
              </button>
            </div>
          </>
        )}
      </ActionForm>

      <div className="auth-divider" aria-hidden="true">
        <span>{t("hoặc")}</span>
      </div>

      <ActionForm action={loginDemoAction}>
        {(pending) => (
          <>
            <input type="hidden" name="next" value={nextPath} />
            <button className="button secondary auth-demo-button" type="submit" disabled={pending}>
              <Sparkles size={17} aria-hidden="true" />
              {t(pending ? "Đang mở tài khoản trải nghiệm…" : "Dùng thử với tài khoản trải nghiệm")}
            </button>
            <p className="muted auth-demo-hint">
              {t("Tự động đăng nhập vào tài khoản trải nghiệm có sẵn hồ sơ sinh viên mẫu.")}
            </p>
          </>
        )}
      </ActionForm>

      <p className="muted auth-switch">{t("Chưa có tài khoản?")}{" "}
        <Link
          className="text-link"
          href={nextPath ? `/register?next=${encodeURIComponent(nextPath)}` : "/register"}
        >{t("Tạo tài khoản mới")}</Link>
      </p>
    </div>
  );
}
