import { createClient } from "@/lib/supabase/server";
import PainelClient from "./painel-client";
import type { School, CallWithDetails } from "@/types/database";

export default async function PainelPage() {
  const supabase = await createClient();

  const { data: school } = await supabase
    .from("painel_schools")
    .select("*")
    .eq("slug", process.env.NEXT_PUBLIC_SCHOOL_SLUG ?? "demo")
    .single();

  const schoolTyped = school as School | null;

  const { data: recentCalls } = await supabase
    .from("painel_calls")
    .select(`
      *,
      ticket:painel_tickets(*, queue:painel_queues(*)),
      service_window:painel_service_windows(*)
    `)
    .eq("school_id", schoolTyped?.id ?? "")
    .order("called_at", { ascending: false })
    .limit(6);

  return (
    <PainelClient
      school={schoolTyped}
      initialCalls={(recentCalls as unknown as CallWithDetails[]) ?? []}
    />
  );
}

