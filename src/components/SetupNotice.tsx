import { configured } from "@/lib/supabase";

export function SetupNotice() {
  if (configured) return null;
  return (
    <div className="card p-4 text-sm">
      <b>Not connected to a database yet.</b> Copy <code>.env.example</code> to <code>.env.local</code>, add your Supabase URL and anon key, and restart. See the README.
    </div>
  );
}
