import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase-admin";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id: shiftId } = await context.params;
    const supabase = getSupabaseAdmin();

    const { data, error } = await supabase
      .from("shifts")
      .select(
        `id, role_needed, description, shift_date, start_time, end_time, pay_amount, spots_total, spots_filled, status,
         stores ( id, business_name, neighborhood, address, city )`
      )
      .eq("id", shiftId)
      .single();

    if (error || !data) {
      return NextResponse.json(
        { error: error?.message ?? "Vaga não encontrada." },
        { status: 404 }
      );
    }

    return NextResponse.json({ shift: data });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Erro ao carregar vaga." },
      { status: 500 }
    );
  }
}
