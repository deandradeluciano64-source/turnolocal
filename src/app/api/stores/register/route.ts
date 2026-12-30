import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
import { hashPassword } from "@/lib/password";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const {
      managerName,
      phone,
      password,
      businessName,
      cnpj,
      neighborhood,
      address,
    } = body ?? {};

    if (
      !managerName ||
      !phone ||
      !password ||
      !businessName ||
      !neighborhood ||
      !address
    ) {
      return NextResponse.json(
        { error: "Preencha todos os campos obrigatórios." },
        { status: 400 }
      );
    }

    if (String(password).length < 6) {
      return NextResponse.json(
        { error: "A senha deve ter pelo menos 6 caracteres." },
        { status: 400 }
      );
    }

    const supabase = getSupabaseAdmin();

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .insert({
        role: "store_manager",
        full_name: String(managerName).trim(),
        phone: String(phone).trim(),
        password_hash: hashPassword(String(password)),
      })
      .select("id")
      .single();

    if (profileError || !profile) {
      return NextResponse.json(
        { error: profileError?.message ?? "Erro ao criar gerente." },
        { status: 500 }
      );
    }

    const { data: store, error: storeError } = await supabase
      .from("stores")
      .insert({
        owner_id: profile.id,
        business_name: String(businessName).trim(),
        cnpj: cnpj ? String(cnpj).trim() : null,
        category: "Varejo local",
        address: String(address).trim(),
        neighborhood: String(neighborhood).trim(),
        city: "Guarapuava",
        state: "PR",
      })
      .select("id, business_name, neighborhood")
      .single();

    if (storeError || !store) {
      return NextResponse.json(
        { error: storeError?.message ?? "Erro ao cadastrar mercado." },
        { status: 500 }
      );
    }

    return NextResponse.json(
      {
        storeId: store.id,
        managerId: profile.id,
        storeName: store.business_name,
        storeNeighborhood: store.neighborhood ?? "",
      },
      { status: 201 }
    );
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Erro ao cadastrar mercado.",
      },
      { status: 500 }
    );
  }
}
