import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase-admin";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const {
      full_name,
      phone,
      legal_status,
      skills,
      bio,
      pix_key,
      city,
      state,
    } = body ?? {};

    if (!full_name || !phone || !Array.isArray(skills) || skills.length === 0) {
      return NextResponse.json(
        { error: "Preencha nome, WhatsApp e pelo menos uma função." },
        { status: 400 }
      );
    }

    const supabase = getSupabaseAdmin();

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .insert({
        role: "worker",
        full_name: String(full_name).trim(),
        phone: String(phone).trim(),
      })
      .select("id")
      .single();

    if (profileError || !profile) {
      return NextResponse.json(
        { error: profileError?.message ?? "Erro ao criar perfil." },
        { status: 500 }
      );
    }

    const { error: workerError } = await supabase
      .from("worker_profiles")
      .insert({
        id: profile.id,
        legal_status: legal_status ?? "diarista",
        skills,
        bio: bio ?? null,
        pix_key: pix_key ? String(pix_key).trim() : null,
        city: city ? String(city).trim() : "Guarapuava",
        state: state ? String(state).trim() : "PR",
      });

    if (workerError) {
      return NextResponse.json(
        { error: workerError.message },
        { status: 500 }
      );
    }

    return NextResponse.json({ id: profile.id }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Erro interno ao salvar cadastro.",
      },
      { status: 500 }
    );
  }
}
