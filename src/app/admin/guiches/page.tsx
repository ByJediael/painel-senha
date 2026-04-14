import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { fetchMyProfile } from "@/lib/supabase/fetch-my-profile";
import GuichesClient from "./guiches-client";
import type { ServiceWindow } from "@/types/database";

export default async function GuichesPage() {
  const supabase = await createClient();
  const profile = await fetchMyProfile(supabase);
  if (!profile) {
    redirect("/login?redirect=/admin/guiches");
  }

  const { data: serviceWindowsRaw } = await supabase
    .from("painel_service_windows")
    .select("*")
    .eq("school_id", profile.school_id)
    .order("number");

  return (
    <GuichesClient
      schoolId={profile.school_id}
      serviceWindows={(serviceWindowsRaw as ServiceWindow[] | null) ?? []}
    />
  );
}

