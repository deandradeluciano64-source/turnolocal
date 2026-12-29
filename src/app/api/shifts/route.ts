import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase-admin";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const storeId = searchParams.get("store_id");

    if (!storeId) {
      return NextResponse.json(
        { error: "store_id é obrigatório." },
        { status: 400 }
      );
    }

    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("shifts")
      .select(
        "id, title, role_needed, shift_date, start_time, end_time, pay_amount, spots_total, spots_filled, status"
      )
      .eq("store_id", storeId)
      .order("created_at", { ascending: false });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ shifts: data ?? [] });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Erro ao buscar turnos." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const {
      store_id,
      role_needed,
      description,
      shift_date,
      start_time,
      end_time,
      pay_amount,
      spots_total,
    } = body ?? {};

    if (!store_id || !role_needed || !shift_date || !start_time || !end_time || !pay_amount) {
      return NextResponse.json(
        { error: "Preencha todos os campos obrigatórios do turno." },
        { status: 400 }
      );
    }

    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("shifts")
      .insert({
        store_id,
        title: `Turno de ${role_needed}`,
        role_needed,
        description: description ?? null,
        legal_status: "diarista",
        status: "open",
        shift_date,
        start_time,
        end_time,
        pay_amount: Number(pay_amount),
        spots_total: Number(spots_total ?? 1),
        spots_filled: 0,
      })
      .select("id")
      .single();

    if (error || !data) {
      return NextResponse.json(
        { error: error?.message ?? "Erro ao criar turno." },
        { status: 500 }
      );
    }

    return NextResponse.json({ id: data.id }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Erro ao publicar turno." },
      { status: 500 }
    );
  }
}
