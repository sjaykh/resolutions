"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/", label: "Explore", match: (p: string) => p === "/" || p.startsWith("/r/") },
  { href: "/start", label: "Start", match: (p: string) => p.startsWith("/start") },
  { href: "/me", label: "You", match: (p: string) => p.startsWith("/me") || p.startsWith("/u/") || p.startsWith("/login") },
];

export function TabBar() {
  const path = usePathname();
  return (
    <nav className="fixed bottom-0 left-1/2 flex h-[72px] w-full max-w-[430px] -translate-x-1/2 border-t border-line bg-ground pb-[env(safe-area-inset-bottom)]">
      {TABS.map((t) => (
        <Link key={t.href} href={t.href} className={`flex flex-1 items-center justify-center text-sm ${t.match(path) ? "font-semibold text-accent" : "text-mute"}`}>
          {t.label}
        </Link>
      ))}
    </nav>
  );
}
