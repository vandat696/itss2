"use client";

import Link from "next/link";
import { UserPlus } from "lucide-react";
import { registerAction } from "@/backend/auth/AuthActions";
import { ActionForm } from "@/frontend/components/ActionForm";
import { Field } from "@/frontend/components/SharedUi";

export function RegisterForm({ nextPath }: { nextPath: string }) {
  return (
    <div className="card auth-card">
      <ActionForm action={registerAction}>
        {(pending) => (
          <>
            <input type="hidden" name="next" value={nextPath} />
            <Field label="Họ và tên">
              <input
                name="name"
                type="text"
                autoComplete="name"
                required
                minLength={2}
                maxLength={80}
                placeholder="Nguyễn Văn A"
              />
            </Field>
            <Field label="Email">
              <input
                name="email"
                type="email"
                autoComplete="email"
                required
                placeholder="sinhvien@example.com"
              />
            </Field>
            <Field label="Mật khẩu" help="Tối thiểu 8 ký tự.">
              <input
                name="password"
                type="password"
                autoComplete="new-password"
                required
                minLength={8}
                maxLength={128}
                placeholder="Nhập mật khẩu"
              />
            </Field>
            <Field label="Xác nhận mật khẩu">
              <input
                name="confirmPassword"
                type="password"
                autoComplete="new-password"
                required
                minLength={8}
                maxLength={128}
                placeholder="Nhập lại mật khẩu"
              />
            </Field>
            <div className="actions">
              <button className="button primary" type="submit" disabled={pending}>
                <UserPlus size={17} aria-hidden="true" />
                {pending ? "Đang tạo tài khoản…" : "Đăng ký"}
              </button>
            </div>
            <p className="muted auth-switch">
              Đã có tài khoản?{" "}
              <Link
                className="text-link"
                href={nextPath ? `/login?next=${encodeURIComponent(nextPath)}` : "/login"}
              >
                Đăng nhập
              </Link>
            </p>
          </>
        )}
      </ActionForm>
    </div>
  );
}
