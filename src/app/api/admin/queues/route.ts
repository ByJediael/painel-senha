import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { fetchMyProfile } from "@/lib/supabase/fetch-my-profile";

async function requireAdminForSchool(schoolId: string) {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError || !user) {
    return { response: NextResponse.json({ error: "Não autenticado." }, { status: 401 }) };
  }
  const profile = await fetchMyProfile(supabase);
  if (!profile || profile.role !== "admin" || profile.school_id !== schoolId) {
    return { response: NextResponse.json({ error: "Sem permissão." }, { status: 403 }) };
  }
  return { supabase, profile };
}

export async function POST(request: Request) {
  const body = (await request.json()) as {
    school_id?: string;
    name?: string;
    prefix?: string;
    description?: string | null;
    priority_order?: number;
  };

  const schoolId = body.school_id;
  if (!schoolId || !body.name || body.prefix === undefined || body.prefix === "") {
    return NextResponse.json({ error: "Dados inválidos." }, { status: 400 });
  }

  const auth = await requireAdminForSchool(schoolId);
  if ("response" in auth) return auth.response;

  const prefix = String(body.prefix).trim().slice(0, 1).toUpperCase();
  if (!prefix) {
    return NextResponse.json({ error: "Prefixo é obrigatório (1 letra)." }, { status: 400 });
  }

  const { data, error } = await auth.supabase
    .from("painel_queues")
    .insert({
      school_id: schoolId,
      name: body.name.trim(),
      prefix,
      description: body.description?.trim() || null,
      priority_order: Number(body.priority_order ?? 0),
    })
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
  return NextResponse.json({ data });
}

export async function PATCH(request: Request) {
  const body = (await request.json()) as {
    id?: string;
    school_id?: string;
    name?: string;
    prefix?: string;
    description?: string | null;
    priority_order?: number;
    is_active?: boolean;
  };

  if (!body.id || !body.school_id) {
    return NextResponse.json({ error: "id e school_id são obrigatórios." }, { status: 400 });
  }

  const auth = await requireAdminForSchool(body.school_id);
  if ("response" in auth) return auth.response;

  const { data: existing, error: fetchErr } = await auth.supabase
    .from("painel_queues")
    .select("id, school_id")
    .eq("id", body.id)
    .single();

  if (fetchErr || !existing || existing.school_id !== body.school_id) {
    return NextResponse.json({ error: "Fila não encontrada." }, { status: 404 });
  }

  const update: Record<string, unknown> = {};
  if (body.name !== undefined) update.name = body.name.trim();
  if (body.prefix !== undefined) {
    const p = String(body.prefix).trim().slice(0, 1).toUpperCase();
    if (!p) {
      return NextResponse.json({ error: "Prefixo inválido." }, { status: 400 });
    }
    update.prefix = p;
  }
  if (body.description !== undefined) update.description = body.description?.trim() ?? null;
  if (body.priority_order !== undefined) update.priority_order = Number(body.priority_order);
  if (body.is_active !== undefined) update.is_active = body.is_active;

  if (Object.keys(update).length === 0) {
    return NextResponse.json({ error: "Nada para atualizar." }, { status: 400 });
  }

  const { data, error } = await auth.supabase
    .from("painel_queues")
    .update(update)
    .eq("id", body.id)
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
  return NextResponse.json({ data });
}

export async function DELETE(request: Request) {
  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  const schoolId = searchParams.get("school_id");

  if (!id || !schoolId) {
    return NextResponse.json({ error: "id e school_id são obrigatórios." }, { status: 400 });
  }

  const auth = await requireAdminForSchool(schoolId);
  if ("response" in auth) return auth.response;

  const { data: existing, error: fetchErr } = await auth.supabase
    .from("painel_queues")
    .select("id, school_id")
    .eq("id", id)
    .single();

  if (fetchErr || !existing || existing.school_id !== schoolId) {
    return NextResponse.json({ error: "Fila não encontrada." }, { status: 404 });
  }

  const { error } = await auth.supabase.from("painel_queues").delete().eq("id", id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
  return NextResponse.json({ ok: true });
}
