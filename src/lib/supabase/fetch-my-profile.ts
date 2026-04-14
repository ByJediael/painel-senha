import type { SupabaseClient } from "@supabase/supabase-js";
import type { Profile } from "@/types/database";

/** Lê o perfil do usuário logado via RPC (contorna RLS quando o SELECT direto falha). */
export async function fetchMyProfile(supabase: SupabaseClient): Promise<Profile | null> {
  const { data, error } = await supabase.rpc("painel_my_profile");
  if (error) return null;
  const rows = data as Profile[] | null;
  return rows?.[0] ?? null;
}
