import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";

import { getSupabaseAdminClient } from "../../../../lib/supabase/admin";

type Params = { reservationCode: string };

export async function PATCH(
  request: Request,
  context: { params: Promise<Params> },
) {
  let supabase;
  try {
    supabase = getSupabaseAdminClient();
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Supabase admin not configured" },
      { status: 500 },
    );
  }
  const { reservationCode } = await context.params;

  const body = (await request.json().catch(() => null)) as
    | { status?: "In Progress" | "Confirmed" | "Action Required" | "Completed" | "Cancelled"; amount_cents?: number }
    | null;

  if (!body || (!body.status && typeof body.amount_cents !== "number")) {
    return NextResponse.json({ error: "Missing fields" }, { status: 400 });
  }

  const updates: Record<string, unknown> = {};
  if (body.status) updates.status = body.status;
  if (typeof body.amount_cents === "number") updates.amount_cents = body.amount_cents;

  const { data, error } = await supabase
    .from("reservations")
    .update(updates)
    .eq("reservation_code", reservationCode)
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  revalidatePath("/", "layout");

  return NextResponse.json({ reservation: data });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<Params> },
) {
  let supabase;
  try {
    supabase = getSupabaseAdminClient();
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Supabase admin not configured" },
      { status: 500 },
    );
  }
  const { reservationCode } = await context.params;

  const { error } = await supabase
    .from("reservations")
    .delete()
    .eq("reservation_code", reservationCode);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  revalidatePath("/", "layout");

  return NextResponse.json({ ok: true });
}
