"use client";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useAuth } from "@/components/AuthProvider";

export default function Me() {
  const { user, loading } = useAuth();
  const router = useRouter();
  useEffect(() => {
    if (!loading) router.replace(user ? `/u/${user.id}` : "/login?next=/me");
  }, [user, loading, router]);
  return <p className="text-mute">Loading…</p>;
}
