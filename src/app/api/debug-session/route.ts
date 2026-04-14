import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import type { Profile } from "@/types/database";

export async function GET() {
  const cookieStore = await cookies();
  const allCookies = cookieStore.getAll();

  const supabase = await createClient();
  const { data: { session } } = await supabase.auth.getSession();
  const userId = session?.user?.id ?? null;
  const hasAccessToken = !!session?.access_token;

  let profile = null;
  let profileError: string | null = null;
  let profileErrorCode: string | null = null;
  if (userId) {
    const { data, error } = await supabase.rpc("painel_my_profile");
    profile = (data as Profile[] | null)?.[0] ?? null;
    if (error) {
      profileError = error.message;
      profileErrorCode = error.code ?? null;
    }
  }

  return NextResponse.json({
    cookieCount: allCookies.length,
    cookieNames: allCookies.map((c) => c.name),
    hasSession: !!session,
    hasAccessToken,
    userId,
    userEmail: session?.user?.email ?? null,
    hasProfile: !!profile,
    profile,
    profileError,
    profileErrorCode,
  });
}
