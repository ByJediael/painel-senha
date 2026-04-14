import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { fetchMyProfile } from "@/lib/supabase/fetch-my-profile";
import AdminSidebar from "@/components/admin/admin-sidebar";
import type { Profile, School } from "@/types/database";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();

  const { data: { session } } = await supabase.auth.getSession();
  const user = session?.user ?? null;

  if (!user) {
    redirect("/login?redirect=/admin");
  }

  const profile = await fetchMyProfile(supabase);

  if (!profile || profile.role !== "admin") {
    redirect("/atendente");
  }

  const { data: school } = await supabase
    .from("painel_schools")
    .select("*")
    .eq("id", profile.school_id)
    .single();

  return (
    <div className="min-h-screen bg-slate-50 flex">
      <AdminSidebar school={school as School | null} profile={profile} />
      <main className="flex-1 overflow-auto">
        {children}
      </main>
    </div>
  );
}

