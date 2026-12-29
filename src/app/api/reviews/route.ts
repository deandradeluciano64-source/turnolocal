import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase-admin";

export async function POST(request: Request) {
  try {
    const { shift_id, reviewer_id, reviewee_id, rating } =
      (await request.json()) ?? {};

    if (!shift_id || !reviewer_id || !reviewee_id || !rating) {
      return NextResponse.json(
        { error: "Dados de avaliação incompletos." },
        { status: 400 }
      );
    }

    const numericRating = Number(rating);
    if (numericRating < 1 || numericRating > 5) {
      return NextResponse.json(
        { error: "A nota deve ser entre 1 e 5." },
        { status: 400 }
      );
    }

    const supabase = getSupabaseAdmin();

    const { error: reviewError } = await supabase.from("reviews").upsert(
      {
        shift_id,
        reviewer_id,
        reviewee_id,
        rating: numericRating,
      },
      { onConflict: "shift_id,reviewer_id,reviewee_id" }
    );

    if (reviewError) {
      return NextResponse.json(
        { error: reviewError.message },
        { status: 500 }
      );
    }

    const { data: allReviews } = await supabase
      .from("reviews")
      .select("rating")
      .eq("reviewee_id", reviewee_id);

    if (allReviews && allReviews.length > 0) {
      const sum = allReviews.reduce((acc, r) => acc + Number(r.rating), 0);
      const avg = Number((sum / allReviews.length).toFixed(2));
      await supabase
        .from("worker_profiles")
        .update({ rating_avg: avg, rating_count: allReviews.length })
        .eq("id", reviewee_id);
    }

    return NextResponse.json({ ok: true, rating: numericRating });
  } catch (err) {
    return NextResponse.json(
      {
        error: err instanceof Error ? err.message : "Erro ao salvar avaliação.",
      },
      { status: 500 }
    );
  }
}
