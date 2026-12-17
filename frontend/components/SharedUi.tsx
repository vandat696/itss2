import Link from "next/link";
import { ArrowLeft, ChevronDown, ChevronRight } from "lucide-react";
import { cloneElement, useId, type ReactElement, type ReactNode } from "react";

export function Back({ href = "/journey", children = "Về hành trình" }: { href?: string; children?: ReactNode }) {
  return <Link className="back" href={href}><ArrowLeft size={15} />{children}</Link>;
}
export function Heading({ japanese, title, children, action }: { japanese: string; title: string; children: ReactNode; action?: ReactNode }) {
  return <header className="page-heading">
    <div><p className="eyebrow" lang="ja">{japanese}</p><h1>{title}</h1><p className="intro">{children}</p></div>
    {action}
  </header>;
}
export function SectionTitle({ children, detail }: { children: ReactNode; detail?: string }) {
  return <div className="section-title"><h2>{children}</h2>{detail && <p>{detail}</p>}</div>;
}
export function Disclosure({ label, children, open }: { label: string; children: ReactNode; open?: boolean }) {
  return <details className="disclosure" open={open}>
    <summary>{label}<ChevronDown size={17} aria-hidden="true" /></summary>
    <div className="stack disclosure-content">{children}</div>
  </details>;
}
type FieldControl = ReactElement<{ id?: string; "aria-describedby"?: string }>;
export function Field({ label, children, help }: { label: string; children: FieldControl; help?: string }) {
  const generatedId = useId();
  const id = children.props.id ?? generatedId;
  const helpId = help ? `${id}-help` : undefined;
  const description = [children.props["aria-describedby"], helpId].filter(Boolean).join(" ") || undefined;
  return <div className="field">
    <label htmlFor={id}>{label}</label>
    {cloneElement(children, { id, "aria-describedby": description })}
    {help && <small id={helpId}>{help}</small>}
  </div>;
}
export function Empty({ title, children }: { title: string; children: ReactNode }) {
  return <div className="empty"><strong>{title}</strong><div>{children}</div></div>;
}
export function RowLink({ href, title, detail, badge }: { href: string; title: string; detail: string; badge?: ReactNode }) {
  return <Link className="row-link" href={href}><div><strong>{title}</strong><small>{detail}</small></div>{badge}<ChevronRight size={17} /></Link>;
}
export const dateLabel = (date: Date) => new Intl.DateTimeFormat("vi-VN", { dateStyle: "medium", timeZone: "Asia/Bangkok" }).format(date);
