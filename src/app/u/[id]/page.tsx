"use client";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/components/AuthProvider";
import { WeekDots } from "@/components/WeekDots";
import { CATEGORY_COLOURS, type Profile, type Resolution } from "@/lib/types";
import { dayNumber, mondayOf, phase, prettyDate, streakStats, targetFor, todayIso, weekOf } from "@/lib/week";

type Row = { resolutions: Resolution };

export default function ProfilePage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const router = useRouter();
  const [profile, setProfile] = useState<Profile | null | undefined>(undefined);
  const [resolutions, setResolutions] = useState<Resolution[]>([]);
  const [days, setDays] = useState<Map<string, Set<string>>>(new Map());
  const today = todayIso();

  useEffect(() => {
    (async () => {
      const [p, m, c] = await Promise.all([
        supabase.from("profiles").select("id, name, avatar_url, created_at").eq("id", id).maybeSingle(),
        supabase.from("memberships").select("resolutions(*)").eq("user_id", id),
        supabase.from("checkins").select("resolution_id, day").eq("user_id", id),
      ]);
      const map = new Map<string, Set<string>>();
      for (const x of c.data ?? []) (map.get(x.resolution_id) ?? map.set(x.resolution_id, new Set()).get(x.resolution_id)!).add(x.day);
      setDays(map);
      setResolutions(((m.data ?? []) as unknown as Row[]).map((x) => x.resolutions).filter(Boolean));
      setProfile((p.data as Profile | null) ?? null);
    })();
  }, [id]);

  if (profile === undefined) return <p className="text-mute">Loading…</p>;
  if (profile === null) return <><p>This person does not exist.</p><Link href="/" className="btn btn-ghost">Back to Explore</Link></>;

  const stats = resolutions.map((r) => ({ r, d: days.get(r.id) ?? new Set<string>(), ...streakStats(r, days.get(r.id) ?? new Set(), today) }));
  const active = stats.filter((s) => phase(s.r, today) !== "ended");
  // Only resolutions the person actually showed up for are listed as finished. Dropped ones are not shown.
  const finished = stats.filter((s) => phase(s.r, today) === "ended" && s.weeksHit > 0);
  const best = Math.max(0, ...stats.map((s) => s.best));
  const hit = stats.reduce((n, s) => n + s.weeksHit, 0);
  const total = stats.reduce((n, s) => n + s.weeksTotal, 0);
  const week = weekOf(today);

  return (
    <>
      <div className="flex items-center gap-4">
        <span className="display flex h-[72px] w-[72px] shrink-0 items-center justify-center rounded-full bg-accent text-3xl text-ground">{profile.name.slice(0, 1).toUpperCase()}</span>
        <div className="min-w-0">
          <h1 className="display truncate text-[32px]">{profile.name}</h1>
          {profile.created_at && <span className="text-sm text-mute">Here since {new Date(profile.created_at).toLocaleDateString("en-GB", { month: "short", year: "numeric" })}</span>}
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2">
        {[[finished.length, "finished"], [best, "week best streak"], [total ? `${hit}/${total}` : "0", "weeks hit"]].map(([n, l]) => (
          <div key={l} className="card rounded-[18px] p-4">
            <div className="display text-[34px] leading-none">{n}</div>
            <div className="mt-1.5 text-[13px] text-mute">{l}</div>
          </div>
        ))}
      </div>

      <div className="label">Doing now</div>
      {active.length === 0 && <p className="text-mute">Nothing active.</p>}
      {active.map(({ r, d }) => {
        const c = CATEGORY_COLOURS[r.category];
        const live = phase(r, today) === "live";
        return (
          <Link key={r.id} href={`/r/${r.id}`} className="flex flex-col gap-3 rounded-3xl p-5" style={{ background: c.deep }}>
            <div className="flex justify-between text-[13px] font-semibold">
              <span>{live ? `Day ${dayNumber(r, today)} of ${r.duration_days}` : `Starts ${prettyDate(r.start_date)}`}</span>
              {live && <span>{week.filter((x) => d.has(x)).length} of {targetFor(r, mondayOf(today))} this week</span>}
            </div>
            <div className="display text-[26px]" style={{ color: c.light }}>{r.title}</div>
            {live && <WeekDots week={week} days={d} today={today} size={18} />}
          </Link>
        );
      })}

      {finished.length > 0 && <div className="label">Finished</div>}
      {finished.map(({ r, weeksHit, weeksTotal }) => (
        <Link key={r.id} href={`/r/${r.id}`} className="flex min-h-[68px] items-center justify-between gap-3 rounded-[18px] px-5" style={{ background: CATEGORY_COLOURS[r.category].deep }}>
          <span className="flex min-w-0 flex-col">
            <span className="truncate font-semibold">{r.title}</span>
            <span className="text-[13px] text-mute">Started {prettyDate(r.start_date)}</span>
          </span>
          <span className="shrink-0 text-sm font-semibold">{weeksHit} of {weeksTotal} wks</span>
        </Link>
      ))}

      {user?.id === id && (
        <button className="btn btn-ghost mt-2" onClick={async () => { await supabase.auth.signOut(); router.push("/"); }}>Sign out</button>
      )}
    </>
  );
}
