import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase-admin";

export async function POST(request: Request) {
  try {
    const { phone } = (await request.json()) ?? {};
    if (!phone) {
      return NextResponse.json(
        { error: "Informe o WhatsApp do gerente." },
        { status: 400 }
      );
    }

    const supabase = getSupabaseAdmin();

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("id, full_name, phone")
      .eq("role", "store_manager")
      .eq("phone", String(phone).trim())
      .maybeSingle();

    if (profileError) {
      return NextResponse.json(
        { error: profileError.message },
        { status: 500 }
      );
    }

    if (!profile) {
      return NextResponse.json(
        {
          error:
            "Não encontramos um gerente cadastrado com este WhatsApp. Use a aba 'Cadastrar Mercado'.",
        },
        { status: 404 }
      );
    }

    const { data: store, error: storeError } = await supabase
      .from("stores")
      .select("id, business_name, neighborhood")
      .eq("owner_id", profile.id)
      .maybeSingle();

    if (storeError) {
      return NextResponse.json(
        { error: storeError.message },
        { status: 500 }
      );
    }

    if (!store) {
      return NextResponse.json(
        {
          error:
            "Encontramos seu perfil, mas nenhum mercado vinculado. Cadastre novamente.",
        },
        { status: 404 }
      );
    }

    return NextResponse.json({
      storeId: store.id,
      managerId: profile.id,
      storeName: store.business_name,
      storeNeighborhood: store.neighborhood ?? "",
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Erro ao entrar." },
      { status: 500 }
    );
  }
}
