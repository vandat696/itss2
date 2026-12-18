"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BriefcaseBusiness, Compass, LogIn, LogOut, Route, Send, UserPlus, UserRound } from "lucide-react";
import { logoutAction } from "@/backend/auth/AuthActions";

const links = [
  { href: "/", label: "Việc làm", icon: BriefcaseBusiness },
  { href: "/journeys", label: "Kinh nghiệm", icon: Route },
  { href: "/applications", label: "Ứng tuyển", icon: Send },
  { href: "/profile?cv=1", label: "Hồ sơ & CV", icon: UserRound },
];

export type NavUser = {
  name: string;
  email: string;
} | null;

export function Navigation({ user }: { user: NavUser }) {
  const path = usePathname();
  return (
    <div className="topbar">
      <div className="shell topbar-inner">
        <Link className="brand" href="/" aria-label="Michii · Trang chủ">
          <span className="brand-icon"><Compass size={23} /></span>
          <span>Michii<small>HƯỚNG NGHIỆP SINH VIÊN</small></span>
        </Link>
        {user ? (
          <nav aria-label="Điều hướng chính">
            {links.map(({ href, label, icon: Icon }) => {
              const active = href === "/"
                ? path === "/" || path.startsWith("/jobs")
                : path.startsWith(href.split("?")[0]) || (href === "/journeys" && (path === "/journey" || path.startsWith("/milestones")));
              return (
                <Link key={href} href={href} aria-current={active ? "page" : undefined}>
                  <Icon size={16} aria-hidden="true" />{label}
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
                <button className="button quiet account-logout" type="submit" aria-label="Đăng xuất">
                  <LogOut size={15} aria-hidden="true" />
                  <span>Đăng xuất</span>
                </button>
              </form>
            </>
          ) : (
            <div className="actions">
              <Link className="button quiet" href="/login" aria-current={path === "/login" ? "page" : undefined}>
                <LogIn size={15} aria-hidden="true" />
                Đăng nhập
              </Link>
              <Link className="button primary" href="/register" aria-current={path === "/register" ? "page" : undefined}>
                <UserPlus size={15} aria-hidden="true" />
                Đăng ký
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
