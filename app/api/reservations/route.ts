import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";

import { getSupabaseAdminClient } from "../../../lib/supabase/admin";

function randDigits(len: number) {
  let out = "";
  for (let i = 0; i < len; i += 1) out += Math.floor(Math.random() * 10).toString();
  return out;
}

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)]!;
}

export async function POST(request: Request) {
  let supabase;
  try {
    supabase = getSupabaseAdminClient();
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Supabase admin not configured" },
      { status: 500 },
    );
  }

  // Try to parse body from checkout, fall back to random mock data
  let body: Record<string, unknown> = {};
  try {
    body = await request.json();
  } catch { /* no body = use mock data */ }

  const names = [
    { name: "Alex Thompson", code: "#RT-9011" },
    { name: "Elena Rodriguez", code: "#RT-8842" },
    { name: "David Chen", code: "#RT-44031" },
    { name: "Sarah J. Miller", code: "#RT-44029" },
    { name: "Priya Nair", code: "#RT-11844" },
  ];

  const vehicles = [
    "Porsche 911 Carrera S",
    "BMW M4 Competition",
    "Tesla Model S Plaid",
    "Range Rover Sport SVR",
    "Tesla Model 3",
    "BMW X5",
  ];

  const who = body.customer_name ? { name: body.customer_name as string, code: `#DF-${randDigits(5)}` } : pick(names);
  const vehicleName = (body.vehicle_name as string) || pick(vehicles);
  const validStatuses: ["In Progress", "Confirmed", "Action Required"] = ["In Progress", "Confirmed", "Action Required"];
  const status: "In Progress" | "Confirmed" | "Action Required" = pick(validStatuses);
  const reservationCode = `RSV-${randDigits(4)}`;

  const now = new Date();
  const startDate = (body.start_date as string) || new Date(now.getTime() + 60 * 60 * 1000).toISOString().slice(0, 10);
  const endDate = (body.end_date as string) || new Date(now.getTime() + 6 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const pickupAt = new Date(startDate + "T09:00:00Z").toISOString();
  const returnAt = new Date(endDate + "T17:00:00Z").toISOString();
  const amountCents = (body.amount_cents as number) || pick([18000, 24000, 32000, 54000, 61000]);

  const insertPayload = {
    reservation_code: reservationCode,
    customer_name: who.name,
    customer_code: who.code,
    vehicle: vehicleName,
    start_date: startDate,
    end_date: endDate,
    pickup_at: pickupAt,
    return_at: returnAt,
    status,
    amount_cents: amountCents,
    image_url: null,
  };

  const { data, error } = await supabase
    .from("reservations")
    .insert([insertPayload])
    .select("*")
    .single();

  if (error) {
    console.error("Supabase INSERT error:", error);
    return NextResponse.json({ error: error.message || JSON.stringify(error) }, { status: 500 });
  }

  // Invalidate cache across all routes (layout) so dashboard and bookings refresh immediately
  revalidatePath("/", "layout");

  return NextResponse.json({ reservation: data });
}
