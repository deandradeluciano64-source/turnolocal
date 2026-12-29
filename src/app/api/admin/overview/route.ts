import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase-admin";

function isAuthorized(request: Request): boolean {
  const expected =
    process.env.ADMIN_PASSWORD ?? process.env.NEXT_PUBLIC_ADMIN_PASSWORD ?? "";
  if (!expected) return false;
  const provided = request.headers.get("x-admin-password") ?? "";
  return provided === expected;
}

export async function GET(request: Request) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  }

  try {
    const supabase = getSupabaseAdmin();
    const [storesRes, workersRes, profilesRes, openRes, completedRes] =
      await Promise.all([
        supabase
          .from("stores")
          .select(
            "id, business_name, neighborhood, city, subscription_status, owner_id"
          )
          .order("created_at", { ascending: false }),
        supabase
          .from("worker_profiles")
          .select("id, legal_status, skills, bio, rating_avg")
          .order("created_at", { ascending: false }),
        supabase.from("profiles").select("id, full_name, phone"),
        supabase
          .from("shifts")
          .select("id", { count: "exact", head: true })
          .in("status", ["open", "in_progress"]),
        supabase
          .from("shifts")
          .select("id", { count: "exact", head: true })
          .eq("status", "completed"),
      ]);

    if (storesRes.error) {
      return NextResponse.json({ error: storesRes.error.message }, { status: 500 });
    }
    if (workersRes.error) {
      return NextResponse.json({ error: workersRes.error.message }, { status: 500 });
    }
    if (profilesRes.error) {
      return NextResponse.json({ error: profilesRes.error.message }, { status: 500 });
    }

    const profileMap = new Map<
      string,
      { full_name: string; phone: string | null }
    >();
    for (const p of profilesRes.data ?? []) {
      profileMap.set(p.id, { full_name: p.full_name, phone: p.phone });
    }

    const stores = (storesRes.data ?? []).map((s) => ({
      id: s.id,
      business_name: s.business_name,
      neighborhood: s.neighborhood,
      city: s.city,
      subscription_status: s.subscription_status,
      profiles: profileMap.get(s.owner_id) ?? null,
    }));

    const workers = (workersRes.data ?? []).map((w) => ({
      id: w.id,
      legal_status: w.legal_status,
      skills: w.skills ?? [],
      bio: w.bio ?? null,
      rating_avg: w.rating_avg ?? 0,
      profiles: profileMap.get(w.id) ?? null,
    }));

    return NextResponse.json({
      stores,
      workers,
      openShiftsCount: openRes.count ?? 0,
      completedShiftsCount: completedRes.count ?? 0,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Erro ao carregar dados." },
      { status: 500 }
    );
  }
}
