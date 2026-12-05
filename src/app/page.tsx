"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/components/AuthProvider";
import { Logo } from "@/components/Logo";
import { SetupNotice } from "@/components/SetupNotice";
import { CATEGORIES, CATEGORY_COLOURS, type Category, type Member, type Resolution } from "@/lib/types";
import { addDays, dayNumber, phase, prettyDate, todayIso } from "@/lib/week";

type Row = Resolution & { memberships: Member[] };
/** A resolution appears in Explore once it has this many members. Smaller ones are reachable by link. */
const MIN_MEMBERS = 3;

export default function Explore() {
  const { user } = useAuth();
  const [rows, setRows] = useState<Row[] | null>(null);
  const [checkedToday, setCheckedToday] = useState<Record<string, number>>({});
  const [cat, setCat] = useState<"All" | Category>("All");
  const today = todayIso();

  useEffect(() => {
    (async () => {
      const [res, cks] = await Promise.all([
        supabase.from("resolutions").select("*, memberships(user_id, profiles(id, name, avatar_url))").gte("start_date", addDays(today, -90)).order("start_date"),
        supabase.from("checkins").select("resolution_id").eq("day", today),
      ]);
      const counts: Record<string, number> = {};
      for (const c of cks.data ?? []) counts[c.resolution_id] = (counts[c.resolution_id] ?? 0) + 1;
      setCheckedToday(counts);
      setRows((res.data ?? []) as unknown as Row[]);
    })();
  }, [today]);

  const visible = (rows ?? []).filter(
    (r) =>
      phase(r, today) !== "ended" &&
      (cat === "All" || r.category === cat) &&
      (r.memberships.length >= MIN_MEMBERS || r.memberships.some((m) => m.user_id === user?.id)),
  );
  const live = visible.filter((r) => phase(r, today) === "live").sort((a, b) => b.memberships.length - a.memberships.length);
  const upcoming = visible.filter((r) => phase(r, today) === "upcoming");

  return (
    <>
      <div className="flex items-center justify-between">
        <Logo />
        <Link href="/me" aria-label="Your profile" className="flex h-11 w-11 items-center justify-center rounded-full border border-line bg-surface text-[15px] font-semibold">
          {(user?.user_metadata?.full_name ?? user?.email ?? "?").slice(0, 1).toUpperCase()}
        </Link>
      </div>
      <h1 className="display text-[40px]">
        PDA.
        <span className="mt-1.5 block text-xl leading-tight tracking-[-0.01em] text-mute">Public Displays of Accountability</span>
      </h1>
      <SetupNotice />
      <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5">
        {(["All", ...CATEGORIES] as const).map((c) => (
          <button key={c} onClick={() => setCat(c)} className={`h-11 shrink-0 rounded-full px-4 text-sm ${c === cat ? "bg-ink font-semibold text-ground" : "border border-line"}`}>
            {c}
          </button>
        ))}
      </div>

      {rows === null ? (
        <p className="text-mute">Loading…</p>
      ) : visible.length === 0 ? (
        <div className="card flex flex-col gap-3 p-5">
          <p>Nothing here yet. Be the first.</p>
          <Link href="/start" className="btn">Start a resolution</Link>
        </div>
      ) : (
        <>
          {live.length > 0 && <div className="label">Running now</div>}
          {live.map((r, i) => <Card key={r.id} r={r} big={i === 0} today={today} checked={checkedToday[r.id] ?? 0} />)}
          {upcoming.length > 0 && <div className="label">Starting soon</div>}
          {upcoming.map((r) => <Card key={r.id} r={r} today={today} checked={0} />)}
        </>
      )}
    </>
  );
}

function Card({ r, big, today, checked }: { r: Row; big?: boolean; today: string; checked: number }) {
  const c = CATEGORY_COLOURS[r.category];
  const isLive = phase(r, today) === "live";
  return (
    <Link href={`/r/${r.id}`} className="flex flex-col gap-3 rounded-3xl p-5" style={{ background: c.deep }}>
      <div className="flex justify-between text-[13px] font-semibold">
        <span className="flex items-center gap-1.5" style={{ color: c.light }}>
          <i className="h-2.5 w-2.5 rounded-[3px]" style={{ background: c.light }} />
          {r.category}
        </span>
        <span>{isLive ? `Day ${dayNumber(r, today)} of ${r.duration_days}` : `Starts ${prettyDate(r.start_date)}`}</span>
      </div>
      <div className={`display ${big ? "text-3xl" : "text-xl"}`} style={big ? { color: c.light } : undefined}>{r.title}</div>
      <div className="text-sm">
        {r.memberships.length} in{isLive ? ` · ${checked} checked in today` : ""}
      </div>
    </Link>
  );
}
