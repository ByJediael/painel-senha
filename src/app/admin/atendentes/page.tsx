import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { fetchMyProfile } from "@/lib/supabase/fetch-my-profile";
import AtendentesClient from "./atendentes-client";
import type { ServiceWindow } from "@/types/database";

export default async function AtendentesPage() {
  const supabase = await createClient();
  const profile = await fetchMyProfile(supabase);
  if (!profile) {
    redirect("/login?redirect=/admin/atendentes");
  }

  const { data: attendantsRaw } = await supabase
    .from("painel_profiles")
    .select("*, service_window:painel_service_windows(name, number)")
    .eq("school_id", profile.school_id)
    .order("full_name");

  const { data: serviceWindowsRaw } = await supabase
    .from("painel_service_windows")
    .select("*")
    .eq("school_id", profile.school_id)
    .eq("is_active", true)
    .order("number");

  return (
    <AtendentesClient
      schoolId={profile.school_id}
      attendants={(attendantsRaw as never) ?? []}
      serviceWindows={(serviceWindowsRaw as ServiceWindow[] | null) ?? []}
    />
  );
}

