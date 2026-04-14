import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { fetchMyProfile } from "@/lib/supabase/fetch-my-profile";
import FilasClient from "./filas-client";
import type { Profile, Queue } from "@/types/database";

export default async function FilasPage() {
  const supabase = await createClient();
  const profile = await fetchMyProfile(supabase);
  if (!profile) {
    redirect("/login?redirect=/admin/filas");
  }

  const { data: queuesRaw } = await supabase
    .from("painel_queues")
    .select("*")
    .eq("school_id", profile.school_id)
    .order("priority_order");

  return <FilasClient schoolId={profile.school_id} queues={(queuesRaw as Queue[] | null) ?? []} />;
}

