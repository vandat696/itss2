"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BriefcaseBusiness, Compass, Route, Send, UserRound } from "lucide-react";

const links = [
  { href: "/", label: "Việc làm", icon: BriefcaseBusiness },
  { href: "/journeys", label: "Kinh nghiệm", icon: Route },
  { href: "/applications", label: "Ứng tuyển", icon: Send },
  { href: "/profile?cv=1", label: "Hồ sơ & CV", icon: UserRound },
];

export function Navigation() {
  const path = usePathname();
  return (
    <div className="topbar">
      <div className="shell topbar-inner">
        <Link className="brand" href="/" aria-label="Michii · Trang chủ">
          <span className="brand-icon"><Compass size={23} /></span>
          <span>Michii<small>HƯỚNG NGHIỆP SINH VIÊN</small></span>
        </Link>
        <nav aria-label="Điều hướng chính">
          {links.map(({ href, label, icon: Icon }) => {
            const active = href === "/" ? path === "/" || path.startsWith("/jobs") : path.startsWith(href.split("?")[0]) || (href === "/journeys" && (path === "/journey" || path.startsWith("/milestones")));
            return (
              <Link key={href} href={href} aria-current={active ? "page" : undefined}>
                <Icon size={16} />{label}
              </Link>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
