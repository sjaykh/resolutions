export const CATEGORIES = ["Fitness", "Learning", "Money", "Reading", "Health", "Creative"] as const;
export type Category = (typeof CATEGORIES)[number];

/** Deep fill for cards, light shade for labels. Lime (Fitness) doubles as the action colour. */
export const CATEGORY_COLOURS: Record<Category, { deep: string; light: string }> = {
  Fitness: { deep: "#1F3A2A", light: "#C8F25C" },
  Reading: { deep: "#2A2550", light: "#BDB4F5" },
  Learning: { deep: "#17334A", light: "#A9D4F5" },
  Health: { deep: "#4A2A1C", light: "#F5C6A5" },
  Money: { deep: "#3D3414", light: "#F0D97A" },
  Creative: { deep: "#42203A", light: "#F2B3DC" },
};

export type Profile = { id: string; name: string; avatar_url: string | null; created_at?: string };

export type Resolution = {
  id: string;
  title: string;
  category: Category;
  target_per_week: number;
  duration_days: number;
  start_date: string;
  created_by: string;
};

export type Member = { user_id: string; profiles: Profile };

export type Checkin = {
  id: string;
  resolution_id: string;
  user_id: string;
  day: string;
  note: string | null;
  created_at: string;
  claps: { user_id: string }[];
};
