import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase-admin";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id: appId } = await context.params;
    const { action } = (await request.json()) ?? {};

    const supabase = getSupabaseAdmin();
    const { data: app, error: appFetchError } = await supabase
      .from("shift_applications")
      .select("id, shift_id, worker_id, status")
      .eq("id", appId)
      .single();

    if (appFetchError || !app) {
      return NextResponse.json(
        { error: "Candidatura não encontrada." },
        { status: 404 }
      );
    }

    const now = new Date().toISOString();

    if (action === "checkin") {
      const { error } = await supabase
        .from("shift_applications")
        .update({ status: "checked_in", check_in_at: now })
        .eq("id", appId);

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
      }
      return NextResponse.json({ ok: true, status: "checked_in", check_in_at: now });
    }

    if (action === "checkout") {
      const { error } = await supabase
        .from("shift_applications")
        .update({ status: "completed", check_out_at: now })
        .eq("id", appId);

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
      }

      const { data: wp } = await supabase
        .from("worker_profiles")
        .select("completed_shifts_count")
        .eq("id", app.worker_id)
        .single();

      const nextCount = Number(wp?.completed_shifts_count ?? 0) + 1;
      await supabase
        .from("worker_profiles")
        .update({ completed_shifts_count: nextCount })
        .eq("id", app.worker_id);

      return NextResponse.json({
        ok: true,
        status: "completed",
        check_out_at: now,
        completed_shifts_count: nextCount,
      });
    }

    if (action === "no_show") {
      const { error } = await supabase
        .from("shift_applications")
        .update({ status: "no_show" })
        .eq("id", appId);

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
      }

      const { data: wp } = await supabase
        .from("worker_profiles")
        .select("rating_avg")
        .eq("id", app.worker_id)
        .single();

      const newRating = Math.max(
        1.0,
        Number((Number(wp?.rating_avg ?? 5) - 0.5).toFixed(2))
      );
      await supabase
        .from("worker_profiles")
        .update({ rating_avg: newRating })
        .eq("id", app.worker_id);

      const { data: sh } = await supabase
        .from("shifts")
        .select("spots_filled")
        .eq("id", app.shift_id)
        .single();

      const newFilled = Math.max(0, Number(sh?.spots_filled ?? 1) - 1);
      await supabase
        .from("shifts")
        .update({ spots_filled: newFilled, status: "open" })
        .eq("id", app.shift_id);

      return NextResponse.json({
        ok: true,
        status: "no_show",
        spots_filled: newFilled,
      });
    }

    return NextResponse.json({ error: "Ação inválida." }, { status: 400 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Erro ao processar ação." },
      { status: 500 }
    );
  }
}
