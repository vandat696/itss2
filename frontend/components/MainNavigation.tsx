"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BriefcaseBusiness, Compass, Route, Send, UserRound } from "lucide-react";

const links = [
  { href: "/journey", label: "Hành trình", icon: Route },
  { href: "/jobs", label: "Tuyển dụng", icon: BriefcaseBusiness },
  { href: "/applications", label: "Ứng tuyển", icon: Send },
  { href: "/profile", label: "Hồ sơ", icon: UserRound },
];

export function Navigation() {
  const path = usePathname();
  return (
    <div className="topbar">
      <div className="shell topbar-inner">
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- The root rewrite serves a standalone HTML document. */}
        <a className="brand" href="/">
          <span className="brand-icon"><Compass size={23} /></span>
          <span>Michii<small>HƯỚNG NGHIỆP SINH VIÊN</small></span>
        </a>
        <nav aria-label="Điều hướng chính">
          {links.map(({ href, label, icon: Icon }) => {
            const active = path.startsWith(href) || (href === "/journey" && path.startsWith("/milestones"));
            return (
              <Link key={href} href={href} aria-current={active ? "page" : undefined}>
                <Icon size={16} aria-hidden="true" />{label}
              </Link>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
