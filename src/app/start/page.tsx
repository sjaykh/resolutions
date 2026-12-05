"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/components/AuthProvider";
import { CATEGORIES, type Category } from "@/lib/types";
import { addDays, diffDays, mondayOf, prettyDate, todayIso } from "@/lib/week";

type Similar = { id: string; title: string; memberships: { count: number }[] };

export default function Start() {
  const { user } = useAuth();
  const router = useRouter();
  const today = todayIso();
  const starts = useMemo(() => {
    const year = Number(today.slice(0, 4)) + 1;
    const opts = [
      { label: "Tomorrow", date: addDays(today, 1) },
      { label: "Next Monday", date: addDays(mondayOf(today), 7) },
      { label: `1 Jan ${year}`, date: `${year}-01-01` },
    ];
    return opts.filter((o, i) => opts.findIndex((x) => x.date === o.date) === i);
  }, [today]);

  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<Category>("Fitness");
  const [perWeek, setPerWeek] = useState(3);
  const [duration, setDuration] = useState(30);
  // Close to New Year, 1 January is the default; otherwise next Monday.
  const [start, setStart] = useState(() => {
    const jan = `${Number(today.slice(0, 4)) + 1}-01-01`;
    return diffDays(jan, today) <= 45 ? jan : addDays(mondayOf(today), 7);
  });
  const [similar, setSimilar] = useState<Similar | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  // Push people towards an existing group before they start a group of one.
  useEffect(() => {
    const words = (title.toLowerCase().match(/[a-z0-9]{4,}/g) ?? []).slice(0, 3);
    const t = setTimeout(async () => {
      if (!words.length) return setSimilar(null);
      const { data } = await supabase
        .from("resolutions")
        .select("id, title, memberships(count)")
        .or(words.map((w) => `title.ilike.%${w}%`).join(","))
        .gte("start_date", addDays(today, -7))
        .limit(20);
      const best = ((data ?? []) as unknown as Similar[]).sort((a, b) => (b.memberships[0]?.count ?? 0) - (a.memberships[0]?.count ?? 0))[0];
      setSimilar(best ?? null);
    }, 300);
    return () => clearTimeout(t);
  }, [title, today]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setError("");
    const { data, error } = await supabase
      .from("resolutions")
      .insert({ title: title.trim(), category, target_per_week: perWeek, duration_days: duration, start_date: start })
      .select("id")
      .single();
    setBusy(false);
    if (error) setError(error.message);
    else router.push(`/r/${data.id}`);
  }

  const pill = (on: boolean) => `h-11 rounded-xl text-sm ${on ? "bg-ink font-bold text-ground" : "border border-line"}`;
  const count = similar?.memberships[0]?.count ?? 0;

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <div className="flex h-11 items-center text-[13px] text-mute">Starts {prettyDate(start)} · public from today</div>
      <h1 className="display text-[40px]">What will you do?</h1>

      <div className="flex flex-col gap-2">
        <label htmlFor="title" className="label">Your resolution</label>
        <input id="title" required minLength={3} maxLength={60} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Run 3 times a week" className="field font-display text-xl font-extrabold" />
      </div>

      {similar && (
        <Link href={`/r/${similar.id}`} className="flex items-center justify-between gap-3 rounded-[18px] bg-accent px-[18px] py-4 text-ground">
          <span className="text-sm leading-snug">
            <b>{count} {count === 1 ? "person is" : "people are"} already doing “{similar.title}”.</b>
            <br />Join them instead of starting alone.
          </span>
          <svg aria-hidden="true" className="shrink-0" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
        </Link>
      )}

      <fieldset className="flex flex-col gap-2">
        <legend className="label mb-2">Category</legend>
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((c) => (
            <button type="button" key={c} onClick={() => setCategory(c)} className={`h-11 rounded-full px-4 text-sm ${c === category ? "bg-ink font-semibold text-ground" : "border border-line"}`}>{c}</button>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className="label mb-2">Times per week</legend>
        <div className="grid grid-cols-7 gap-1.5">
          {[1, 2, 3, 4, 5, 6, 7].map((n) => <button type="button" key={n} onClick={() => setPerWeek(n)} className={pill(n === perWeek)}>{n}</button>)}
        </div>
      </fieldset>

      <fieldset>
        <legend className="label mb-2">For how long</legend>
        <div className="grid grid-cols-3 gap-1.5">
          {[30, 60, 90].map((n) => <button type="button" key={n} onClick={() => setDuration(n)} className={pill(n === duration)}>{n} days</button>)}
        </div>
      </fieldset>

      <fieldset>
        <legend className="label mb-2">Starting</legend>
        <div className="grid grid-cols-3 gap-1.5">
          {starts.map((o) => <button type="button" key={o.date} onClick={() => setStart(o.date)} className={pill(o.date === start)}>{o.label}</button>)}
        </div>
      </fieldset>

      {error && <p className="text-sm text-[#F5C6A5]">{error}</p>}
      {user ? (
        <button className={`btn ${similar ? "btn-ghost" : ""}`} disabled={busy}>{similar ? "Start it anyway" : "Make it public"}</button>
      ) : (
        <Link href="/login?next=/start" className="btn">Sign in to start</Link>
      )}
    </form>
  );
}
