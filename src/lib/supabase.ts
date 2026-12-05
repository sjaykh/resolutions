import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

/** False until .env.local is filled in; the app shows a setup notice instead of failing. */
export const configured = Boolean(url && key);

export const supabase = createClient(url ?? "http://localhost:54321", key ?? "not-configured");
