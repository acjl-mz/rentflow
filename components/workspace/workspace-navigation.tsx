"use client";

import Link from "next/link";
import { useState } from "react";

type NavigationItem = { href: string; label: string };

export function WorkspaceNavigation({ items }: { items: NavigationItem[] }) {
  const [open, setOpen] = useState(false);
  return <div className="app-navigation">
    <button
      type="button"
      className="app-nav-toggle"
      aria-expanded={open}
      aria-controls="rentflow-primary-navigation"
      onClick={() => setOpen((value) => !value)}
    >
      <span className="app-nav-toggle-icon" aria-hidden="true">{open ? "×" : "☰"}</span>
      <span>Menu</span>
    </button>
    <nav id="rentflow-primary-navigation" className={open ? "app-primary-nav is-open" : "app-primary-nav"} aria-label="Navegação principal">
      {items.map((item) => <Link key={item.href} href={item.href} onClick={() => setOpen(false)}>{item.label}</Link>)}
    </nav>
  </div>;
}
