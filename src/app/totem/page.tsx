import { createClient } from "@/lib/supabase/server";
import TotemClient from "./totem-client";
import type { School, Queue } from "@/types/database";

export default async function TotemPage() {
  const supabase = await createClient();

  const { data: school } = await supabase
    .from("painel_schools")
    .select("*")
    .eq("slug", process.env.NEXT_PUBLIC_SCHOOL_SLUG ?? "demo")
    .single();

  const { data: queues } = await supabase
    .from("painel_queues")
    .select("*")
    .eq("school_id", (school as School | null)?.id ?? "")
    .eq("is_active", true)
    .order("priority_order");

  return (
    <TotemClient
      school={school as School | null}
      queues={(queues as Queue[] | null) ?? []}
    />
  );
}

