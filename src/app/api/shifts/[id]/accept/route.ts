import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase-admin";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id: shiftId } = await context.params;
    const { phone } = (await request.json()) ?? {};

    if (!phone) {
      return NextResponse.json(
        { error: "Informe seu WhatsApp cadastrado." },
        { status: 400 }
      );
    }

    const supabase = getSupabaseAdmin();

    const { data: workerProfile, error: profileError } = await supabase
      .from("profiles")
      .select("id, full_name, phone")
      .eq("role", "worker")
      .eq("phone", String(phone).trim())
      .maybeSingle();

    if (profileError) {
      return NextResponse.json(
        { error: profileError.message },
        { status: 500 }
      );
    }

    if (!workerProfile) {
      return NextResponse.json({ workerNotFound: true }, { status: 404 });
    }

    const { data: latestShift, error: latestError } = await supabase
      .from("shifts")
      .select(
        "id, store_id, spots_total, spots_filled, status, stores ( business_name, neighborhood, address, city, owner_id )"
      )
      .eq("id", shiftId)
      .single();

    if (latestError || !latestShift) {
      return NextResponse.json(
        { error: "Vaga não encontrada." },
        { status: 404 }
      );
    }

    if (
      latestShift.status !== "open" ||
      latestShift.spots_filled >= latestShift.spots_total
    ) {
      return NextResponse.json(
        {
          error: "Esta vaga acabou de ser preenchida.",
          spots_filled: latestShift.spots_filled,
          status: latestShift.status,
        },
        { status: 409 }
      );
    }

    const { error: appError } = await supabase
      .from("shift_applications")
      .upsert(
        {
          shift_id: shiftId,
          worker_id: workerProfile.id,
          status: "accepted",
          accepted_at: new Date().toISOString(),
        },
        { onConflict: "shift_id,worker_id" }
      );

    if (appError) {
      return NextResponse.json({ error: appError.message }, { status: 500 });
    }

    const newFilled = latestShift.spots_filled + 1;
    const newStatus =
      newFilled >= latestShift.spots_total ? "filled" : "open";

    const { error: updateShiftError } = await supabase
      .from("shifts")
      .update({
        spots_filled: newFilled,
        status: newStatus,
      })
      .eq("id", shiftId);

    if (updateShiftError) {
      return NextResponse.json(
        { error: updateShiftError.message },
        { status: 500 }
      );
    }

    const storeInfo = latestShift.stores as unknown as {
      business_name: string;
      neighborhood: string | null;
      address: string;
      city: string;
      owner_id: string;
    } | null;

    let managerPhone: string | null = null;
    if (storeInfo?.owner_id) {
      const { data: mgr } = await supabase
        .from("profiles")
        .select("phone")
        .eq("id", storeInfo.owner_id)
        .maybeSingle();
      managerPhone = mgr?.phone ?? null;
    }

    return NextResponse.json({
      ok: true,
      spots_filled: newFilled,
      status: newStatus,
      storeAddress: storeInfo?.address ?? "",
      storeNeighborhood: storeInfo?.neighborhood ?? "",
      storeCity: storeInfo?.city ?? "",
      managerPhone,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Erro ao aceitar turno." },
      { status: 500 }
    );
  }
}
