"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/components/AuthProvider";
import { Logo } from "@/components/Logo";
import { SetupNotice } from "@/components/SetupNotice";

/** Only same-site paths are accepted as a return address. */
const safeNext = (v: string | null) => (v && v.startsWith("/") && !v.startsWith("//") ? v : "/");

export default function Login() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const next = new URLSearchParams(window.location.search).get("next");
    try { if (next) sessionStorage.setItem("next", safeNext(next)); } catch {}
  }, []);
  useEffect(() => {
    if (loading || !user) return;
    let next: string | null = null;
    try { next = sessionStorage.getItem("next"); sessionStorage.removeItem("next"); } catch {}
    router.replace(safeNext(next));
  }, [user, loading, router]);

  const redirectTo = () => `${window.location.origin}/login`;
  async function google() {
    const { error } = await supabase.auth.signInWithOAuth({ provider: "google", options: { redirectTo: redirectTo() } });
    if (error) setError(error.message);
  }
  async function magicLink(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const { error } = await supabase.auth.signInWithOtp({ email, options: { emailRedirectTo: redirectTo() } });
    if (error) setError(error.message); else setSent(true);
  }

  return (
    <>
      <Logo />
      <h1 className="display text-[40px]">Sign in to be counted.</h1>
      <p className="text-mute">Your name and check-ins are public. That is how this works.</p>
      <SetupNotice />
      <button className="btn" onClick={google}>Continue with Google</button>
      <div className="label text-center">or</div>
      {sent ? (
        <p className="card p-4">Check {email} for a sign-in link.</p>
      ) : (
        <form onSubmit={magicLink} className="flex flex-col gap-2">
          <label htmlFor="email" className="label">Email</label>
          <input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="field" placeholder="you@example.com" />
          <button className="btn btn-ghost">Email me a link</button>
        </form>
      )}
      {error && <p className="text-sm text-[#F5C6A5]">{error}</p>}
    </>
  );
}
