"use client";

import { Download } from "lucide-react";

export function PrintProfileButton({ label }: { label: string }) {
  return <button className="button primary" type="button" onClick={async () => {
    await document.fonts.ready;
    window.print();
  }}>
    <Download size={18} aria-hidden="true" />{label}
  </button>;
}
