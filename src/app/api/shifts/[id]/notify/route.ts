import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase-admin";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id: shiftId } = await context.params;
    const { worker_id } = (await request.json()) ?? {};

    if (!worker_id) {
      return NextResponse.json(
        { error: "worker_id é obrigatório." },
        { status: 400 }
      );
    }

    const supabase = getSupabaseAdmin();
    const { error } = await supabase.from("shift_applications").upsert(
      {
        shift_id: shiftId,
        worker_id,
        status: "notified",
      },
      { onConflict: "shift_id,worker_id" }
    );

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Erro ao registrar notificação.",
      },
      { status: 500 }
    );
  }
}
