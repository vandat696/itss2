import { useT } from "@/frontend/i18n/useT";
import Link from "next/link";
import { ArrowLeft, ChevronDown, ChevronRight } from "lucide-react";
import { cloneElement, useId, type ReactElement, type ReactNode } from "react";

export function Back({ href = "/journey", children = "Về hành trình" }: { href?: string; children?: ReactNode }) {
  const t = useT();
  return <Link className="back" href={href}><ArrowLeft size={15} />{t(children)}</Link>;
}
export function Heading({ title, children, action }: { title: string; children: ReactNode; action?: ReactNode }) {
  const t = useT();
  return <header className="page-heading">
    <div><h1>{t(title)}</h1><p className="intro">{t(children)}</p></div>
    {t(action)}
  </header>;
}
export function SectionTitle({ children, detail }: { children: ReactNode; detail?: string }) {
  const t = useT();
  return <div className="section-title"><h2>{t(children)}</h2>{detail && <p>{t(detail)}</p>}</div>;
}
export function Disclosure({ label, children, open }: { label: string; children: ReactNode; open?: boolean }) {
  const t = useT();
  return <details className="disclosure" open={open}>
    <summary>{t(label)}<ChevronDown size={17} aria-hidden="true" /></summary>
    <div className="stack disclosure-content">{t(children)}</div>
  </details>;
}
type FieldControl = ReactElement<{ id?: string; "aria-describedby"?: string }>;
export function Field({ label, children, help }: { label: string; children: FieldControl; help?: string }) {
  const t = useT();
  const generatedId = useId();
  const id = children.props.id ?? generatedId;
  const helpId = help ? `${id}-help` : undefined;
  const description = [children.props["aria-describedby"], helpId].filter(Boolean).join(" ") || undefined;
  return <div className="field">
    <label htmlFor={id}>{t(label)}</label>
    {cloneElement(children, { id, "aria-describedby": description })}
    {help && <small id={helpId}>{t(help)}</small>}
  </div>;
}
export function Empty({ title, children }: { title: string; children: ReactNode }) {
  const t = useT();
  return <div className="empty"><strong>{t(title)}</strong><div>{t(children)}</div></div>;
}
export function RowLink({ href, title, detail, badge }: { href: string; title: string; detail: string; badge?: ReactNode }) {
  const t = useT();
  return <Link className="row-link" href={href}><div><strong>{t(title)}</strong><small>{t(detail)}</small></div>{t(badge)}<ChevronRight size={17} /></Link>;
}
export const dateLabel = (date: Date, locale = "vi") => new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeZone: "Asia/Ho_Chi_Minh" }).format(date);
