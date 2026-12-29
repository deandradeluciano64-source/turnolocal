import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase-admin";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id: shiftId } = await context.params;
    const supabase = getSupabaseAdmin();

    const { data: shiftData, error: shiftError } = await supabase
      .from("shifts")
      .select(
        `id, store_id, role_needed, description, shift_date, start_time, end_time, pay_amount, spots_total, spots_filled, status,
         stores ( id, business_name, cnpj, neighborhood, address, city )`
      )
      .eq("id", shiftId)
      .single();

    if (shiftError || !shiftData) {
      return NextResponse.json(
        { error: shiftError?.message ?? "Turno não encontrado." },
        { status: 404 }
      );
    }

    const [appsRes, workersRes, profilesRes, reviewsRes] = await Promise.all([
      supabase
        .from("shift_applications")
        .select("id, shift_id, worker_id, status, check_in_at, check_out_at")
        .eq("shift_id", shiftId),
      supabase
        .from("worker_profiles")
        .select(
          "id, cpf, cnpj_mei, legal_status, skills, bio, rating_avg, rating_count, completed_shifts_count"
        )
        .order("rating_avg", { ascending: false }),
      supabase.from("profiles").select("id, full_name, phone"),
      supabase
        .from("reviews")
        .select("reviewee_id, rating")
        .eq("shift_id", shiftId),
    ]);

    if (appsRes.error) {
      return NextResponse.json({ error: appsRes.error.message }, { status: 500 });
    }
    if (workersRes.error) {
      return NextResponse.json({ error: workersRes.error.message }, { status: 500 });
    }
    if (profilesRes.error) {
      return NextResponse.json({ error: profilesRes.error.message }, { status: 500 });
    }

    const profileMap = new Map<
      string,
      { id: string; full_name: string; phone: string | null }
    >();
    for (const p of profilesRes.data ?? []) {
      profileMap.set(p.id, p);
    }

    const workerMap = new Map<string, Record<string, unknown>>();
    const allWorkers = (workersRes.data ?? []).map((w) => {
      const merged = {
        ...w,
        profiles: profileMap.get(w.id) ?? null,
      };
      workerMap.set(w.id, merged);
      return merged;
    });

    const compatibleWorkers = allWorkers.filter(
      (w) => Array.isArray(w.skills) && w.skills.includes(shiftData.role_needed)
    );

    const applications = (appsRes.data ?? []).map((a) => ({
      ...a,
      worker_profiles: workerMap.get(a.worker_id) ?? null,
    }));

    const ratingsMap: Record<string, number> = {};
    for (const r of reviewsRes.data ?? []) {
      ratingsMap[r.reviewee_id] = r.rating;
    }

    return NextResponse.json({
      shift: shiftData,
      applications,
      compatibleWorkers,
      ratingsMap,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Erro ao carregar turno." },
      { status: 500 }
    );
  }
}
