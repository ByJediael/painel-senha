import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { fetchMyProfile } from "@/lib/supabase/fetch-my-profile";
import AtendenteClient from "./atendente-client";
import type { School, Queue, ServiceWindow, Profile } from "@/types/database";

export default async function AtendentePage() {
  const supabase = await createClient();

  const { data: { session } } = await supabase.auth.getSession();
  const user = session?.user ?? null;

  if (!user) {
    redirect("/login?redirect=/atendente");
  }

  const baseProfile = await fetchMyProfile(supabase);
  if (!baseProfile) {
    redirect("/login");
  }

  let serviceWindow: ServiceWindow | null = null;
  if (baseProfile.service_window_id) {
    const { data: sw } = await supabase
      .from("painel_service_windows")
      .select("*")
      .eq("id", baseProfile.service_window_id)
      .single();
    serviceWindow = sw as ServiceWindow | null;
  }

  const profile = { ...baseProfile, service_window: serviceWindow } as Profile & {
    service_window: ServiceWindow | null;
  };

  const { data: school } = await supabase
    .from("painel_schools")
    .select("*")
    .eq("id", profile.school_id)
    .single();

  const { data: queues } = await supabase
    .from("painel_queues")
    .select("*")
    .eq("school_id", profile.school_id)
    .eq("is_active", true)
    .order("priority_order");

  let swQuery = supabase
    .from("painel_service_windows")
    .select("*")
    .eq("school_id", profile.school_id);

  if (profile.service_window_id) {
    swQuery = swQuery.or(
      `is_active.eq.true,id.eq.${profile.service_window_id}`
    );
  } else {
    swQuery = swQuery.eq("is_active", true);
  }

  const { data: serviceWindows } = await swQuery.order("number");

  const { data: waitingTickets } = await supabase
    .from("painel_tickets")
    .select("*, queue:painel_queues(*)")
    .eq("school_id", profile.school_id)
    .eq("status", "waiting")
    .order("type", { ascending: false })
    .order("created_at");

  return (
    <AtendenteClient
      profile={profile}
      school={school as School | null}
      queues={(queues as Queue[] | null) ?? []}
      serviceWindows={(serviceWindows as ServiceWindow[] | null) ?? []}
      initialWaiting={(waitingTickets as never) ?? []}
    />
  );
}

