"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const items = [
  { href: "/upload", label: "Upload" },
  { href: "/review", label: "Review" },
  { href: "/dashboard", label: "Dashboard" },
];

export default function AppSidebar() {
  const pathname = usePathname();

  return (
    <aside className="fixed left-0 top-0 h-screen w-64 border-r border-[color:var(--outline)] bg-[linear-gradient(180deg,#fffdf9_0%,#fff5eb_100%)] p-6">
      <div className="mb-8">
        <h1 className="text-2xl font-black tracking-tight text-[color:var(--primary-deep)]">
          Scaify
        </h1>
        <p className="mt-1 text-xs font-semibold uppercase tracking-[0.18em] text-stone-500">
          Architectural Ledger
        </p>
      </div>

      <nav className="flex flex-col gap-2">
        {items.map((item) => {
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`app-sidebar-link ${
                active ? "app-sidebar-link-active" : "app-sidebar-link-idle"
              }`}
            >
              {item.label}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
