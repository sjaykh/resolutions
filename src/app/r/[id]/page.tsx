"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/components/AuthProvider";
import { WeekDots } from "@/components/WeekDots";
import { CATEGORY_COLOURS, type Checkin, type Member, type Resolution } from "@/lib/types";
import { dayNumber, endDate, joinClosesIn, mondayOf, phase, prettyDate, streakStats, targetFor, todayIso, weekOf, weekStatus } from "@/lib/week";

export default function ResolutionPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const [r, setR] = useState<Resolution | null | undefined>(undefined);
  const [members, setMembers] = useState<Member[]>([]);
  const [checkins, setCheckins] = useState<Checkin[]>([]);
  const [noteOpen, setNoteOpen] = useState(false);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const today = todayIso();

  const load = useCallback(async () => {
    const [a, b, c] = await Promise.all([
      supabase.from("resolutions").select("*").eq("id", id).maybeSingle(),
      supabase.from("memberships").select("user_id, profiles(id, name, avatar_url)").eq("resolution_id", id).order("joined_at"),
      supabase.from("checkins").select("id, resolution_id, user_id, day, note, created_at, claps(user_id)").eq("resolution_id", id).order("created_at", { ascending: false }),
    ]);
    setR((a.data as Resolution | null) ?? null);
    setMembers((b.data ?? []) as unknown as Member[]);
    setCheckins((c.data ?? []) as unknown as Checkin[]);
  }, [id]);
  useEffect(() => {
    (async () => { await load(); })();
  }, [load]);

  const daysBy = useMemo(() => {
    const m = new Map<string, Set<string>>();
    for (const c of checkins) (m.get(c.user_id) ?? m.set(c.user_id, new Set()).get(c.user_id)!).add(c.day);
    return m;
  }, [checkins]);

  if (r === undefined) return <p className="text-mute">Loading…</p>;
  if (r === null) return <><p>This resolution does not exist.</p><Link href="/" className="btn btn-ghost">Back to Explore</Link></>;

  const colour = CATEGORY_COLOURS[r.category];
  const ph = phase(r, today);
  const week = weekOf(today);
  const mine = daysBy.get(user?.id ?? "") ?? new Set<string>();
  const isMember = members.some((m) => m.user_id === user?.id);
  const checkedToday = members.filter((m) => daysBy.get(m.user_id)?.has(today)).length;
  const canJoin = joinClosesIn(r, today) >= 0;
  const sorted = [...members].sort((a, b) => Number(b.user_id === user?.id) - Number(a.user_id === user?.id));
  const nameOf = (uid: string) => members.find((m) => m.user_id === uid)?.profiles.name ?? "Someone";

  async function run(fn: () => PromiseLike<{ error: { message: string } | null }>) {
    setBusy(true); setError("");
    const { error } = await fn();
    if (error) setError(error.message);
    await load();
    setBusy(false);
  }
  const join = () => run(() => supabase.from("memberships").insert({ resolution_id: id }));
  const checkIn = () => run(() => supabase.from("checkins").insert({ resolution_id: id, day: today, note: note.trim() || null })).then(() => { setNoteOpen(false); setNote(""); });
  const clap = (c: Checkin) =>
    run(() => c.claps.some((x) => x.user_id === user?.id)
      ? supabase.from("claps").delete().eq("checkin_id", c.id).eq("user_id", user!.id)
      : supabase.from("claps").insert({ checkin_id: c.id }));
  async function invite() {
    const url = window.location.href;
    try {
      if (navigator.share) await navigator.share({ title: r!.title, text: `Join me: ${r!.title}`, url });
      else { await navigator.clipboard.writeText(url); setCopied(true); }
    } catch {}
  }

  const thisWeekDone = week.filter((d) => mine.has(d)).length;
  let cta: React.ReactNode;
  if (ph === "ended") cta = <div className="btn btn-ghost">Finished on {prettyDate(endDate(r))}</div>;
  else if (!user) cta = <Link href={`/login?next=/r/${id}`} className="btn">{canJoin ? "Sign in to join" : "Sign in"}</Link>;
  else if (!isMember) cta = canJoin ? <button className="btn" disabled={busy} onClick={join}>Join this resolution</button> : <div className="btn btn-ghost">Joining has closed</div>;
  else if (ph === "upcoming") cta = <div className="btn btn-ghost">You are in. Starts {prettyDate(r.start_date)}</div>;
  else if (mine.has(today)) cta = <div className="btn btn-ghost" style={{ borderColor: "var(--color-accent)", color: "var(--color-accent)" }}>Checked in. {thisWeekDone} of {targetFor(r, mondayOf(today))} this week</div>;
  else if (noteOpen) cta = (
    <div className="flex flex-col gap-2">
      <label className="label" htmlFor="note">Note (optional)</label>
      <input id="note" className="field" maxLength={80} value={note} onChange={(e) => setNote(e.target.value)} placeholder="One line about today" autoFocus />
      <button className="btn" disabled={busy} onClick={checkIn}>Done today</button>
    </div>
  );
  else cta = <button className="btn" onClick={() => setNoteOpen(true)}>Check in today</button>;

  return (
    <>
      <div className="flex items-center justify-between">
        <Link href="/" aria-label="Back to Explore" className="flex h-11 w-11 items-center justify-center rounded-full border border-line bg-surface">
          <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 12H5M11 6l-6 6 6 6" /></svg>
        </Link>
        <button onClick={invite} className="h-11 rounded-full border border-line bg-surface px-[18px] text-sm font-semibold">{copied ? "Link copied" : "Invite"}</button>
      </div>
      <div className="text-[13px] text-mute">
        <span style={{ color: colour.light }}>{r.category}</span> · {r.target_per_week} times a week ·{" "}
        {ph === "live" ? `Day ${dayNumber(r, today)} of ${r.duration_days}` : ph === "upcoming" ? `Starts ${prettyDate(r.start_date)}, ${r.duration_days} days` : "Finished"}
      </div>
      <h1 className="display text-[38px]">{r.title}</h1>

      <div className="flex flex-col gap-3 rounded-3xl px-5 py-[18px]" style={{ background: colour.deep }}>
        <div className="flex items-baseline gap-2">
          <span className="display text-[44px] leading-none" style={{ color: colour.light }}>{ph === "live" ? checkedToday : members.length}</span>
          <span className="text-[15px]">{ph === "live" ? `of ${members.length} checked in today` : members.length === 1 ? "person in" : "people in"}</span>
        </div>
        {ph === "live" && (
          <div className="h-1.5 rounded-full bg-black/25">
            <div className="h-1.5 rounded-full" style={{ width: `${members.length ? (100 * checkedToday) / members.length : 0}%`, background: colour.light }} />
          </div>
        )}
      </div>

      {cta}
      {error && <p className="text-sm text-[#F5C6A5]">{error}</p>}
      {ph !== "ended" && canJoin && members.length < 3 && (
        <p className="text-sm text-mute">Shown in Explore once 3 people have joined. Until then, share the link.</p>
      )}

      <div className="label flex justify-between"><span>This week</span><span>M T W T F S S</span></div>
      <div className="flex flex-col">
        {sorted.map((m) => {
          const days = daysBy.get(m.user_id) ?? new Set<string>();
          const status = ph === "live" ? weekStatus(r, days, today) : ph === "upcoming" ? "Waiting" : "";
          const { streak } = streakStats(r, days, today);
          return (
            <div key={m.user_id} className="grid min-h-11 grid-cols-[1fr_auto_76px] items-center gap-3 border-b border-line last:border-0">
              <Link href={`/u/${m.user_id}`} className="truncate text-[15px]">
                <span className={m.user_id === user?.id ? "font-semibold" : ""}>{m.user_id === user?.id ? "You" : m.profiles.name}</span>
                {streak > 1 && <span className="text-[13px] text-mute"> {streak} wk streak</span>}
              </Link>
              <WeekDots week={week} days={days} today={today} />
              <span className={`text-right text-[13px] ${status === "Done" ? "font-semibold" : "text-mute"}`}>{status}</span>
            </div>
          );
        })}
      </div>

      {checkins.length > 0 && <div className="label">Check-ins</div>}
      {checkins.slice(0, 20).map((c) => (
        <div key={c.id} className="card flex items-center justify-between gap-3 rounded-[18px] px-[18px] py-3.5">
          <span className="text-sm">
            <b>{nameOf(c.user_id)}</b> checked in {c.day === today ? "today" : `on ${prettyDate(c.day)}`}.{c.note ? ` “${c.note}”` : ""}
          </span>
          <button disabled={!user || busy} onClick={() => clap(c)} className={`min-h-11 shrink-0 px-2 text-[13px] ${c.claps.some((x) => x.user_id === user?.id) ? "font-semibold text-accent" : "text-mute"}`}>
            {c.claps.length} {c.claps.length === 1 ? "clap" : "claps"}
          </button>
        </div>
      ))}
    </>
  );
}
