"use client";

import { useT } from "@/frontend/i18n/useT";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BriefcaseBusiness, Compass, LogIn, LogOut, Route, UserPlus, UserRound } from "lucide-react";
import { logoutAction } from "@/backend/auth/AuthActions";
import { LanguageSelector } from "./LanguageSelector";

const links = [
  { href: "/", label: "Việc làm", icon: BriefcaseBusiness },
  { href: "/journeys", label: "Kinh nghiệm", icon: Route },
  { href: "/profile?cv=1", label: "Hồ sơ & CV", icon: UserRound },
];

export type NavUser = {
  name: string;
  email: string;
} | null;

export function Navigation({ user }: { user: NavUser }) {
  const t = useT();
  const path = usePathname();
  return (
    <div className="topbar">
      <div className="shell topbar-inner">
        <Link className="brand" href="/" aria-label={t("Michii · Trang chủ")}>
          <span className="brand-icon"><Compass size={23} /></span>
          <span>Michii<small>{t("HƯỚNG NGHIỆP SINH VIÊN")}</small></span>
        </Link>
        {user ? (
          <nav aria-label={t("Điều hướng chính")}>
            {links.map(({ href, label, icon: Icon }) => {
              const active = href === "/"
                ? path === "/" || path.startsWith("/jobs")
                : path.startsWith(href.split("?")[0]) || (href === "/journeys" && (path === "/journey" || path.startsWith("/milestones")));
              return (
                <Link key={href} href={href} aria-current={active ? "page" : undefined}>
                  <Icon size={16} aria-hidden="true" />
                  <span>{t(label)}</span>
                </Link>
              );
            })}
          </nav>
        ) : (
          <div aria-hidden="true" />
        )}
        <div className="topbar-account">
          {user ? (
            <>
              <span className="account-badge" title={user.email}>
                <span className="account-avatar" aria-hidden="true">
                  {Array.from(user.name)[0]?.toUpperCase() || "U"}
                </span>
                <span className="account-name">{user.name}</span>
              </span>
              <form action={logoutAction}>
                <button className="button quiet account-logout" type="submit" aria-label={t("Đăng xuất")}>
                  <LogOut size={15} aria-hidden="true" />
                  <span>{t("Đăng xuất")}</span>
                </button>
              </form>
            </>
          ) : (
            <div className="actions">
              <Link className="button quiet" href="/login" aria-current={path === "/login" ? "page" : undefined}>
                <LogIn size={15} aria-hidden="true" />{t("Đăng nhập")}</Link>
              <Link className="button primary" href="/register" aria-current={path === "/register" ? "page" : undefined}>
                <UserPlus size={15} aria-hidden="true" />{t("Đăng ký")}</Link>
            </div>
          )}
          <LanguageSelector />
        </div>
      </div>
    </div>
  );
}
