import { NextResponse } from "next/server";

import { getSupabaseAdminClient } from "../../../lib/supabase/admin";

function randDigits(len: number) {
  let out = "";
  for (let i = 0; i < len; i += 1) out += Math.floor(Math.random() * 10).toString();
  return out;
}

function pick<T>(arr: T[]) {
  return arr[Math.floor(Math.random() * arr.length)]!;
}

export async function POST() {
  let supabase;
  try {
    supabase = getSupabaseAdminClient();
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Supabase admin not configured" },
      { status: 500 },
    );
  }

  const firstNames = ["Marcus", "Elena", "David", "Sarah", "Alex", "Priya", "Nora", "Omar"];
  const lastNames = ["Chen", "Rodriguez", "Smith", "Jenkins", "Rivera", "Nair", "Khan", "Miller"];
  const cities = [
    "San Francisco, CA",
    "San Jose, CA",
    "Oakland, CA",
    "Berkeley, CA",
    "Palo Alto, CA",
  ];
  const tiers = ["Elite Platinum", "Preferred", "Standard"] as const;

  const name = `${pick(firstNames)} ${pick(lastNames)}`;
  const code = `DF-${randDigits(5)}`;
  const email = `${name.toLowerCase().replace(/\s+/g, ".")}.${randDigits(2)}@example.com`;

  const { data, error } = await supabase
    .from("customers")
    .insert({
      customer_code: code,
      name,
      city: pick(cities),
      email,
      phone: `+1 (555) ${randDigits(3)}-${randDigits(4)}`,
      rentals: Math.floor(Math.random() * 35),
      tier: pick([...tiers]),
      member_since: "—",
      last_rental: "—",
      revenue_contributed: "—",
      preferred_vehicle_class: [pick(["SUV", "Luxury Sedan", "Electric", "Compact"])],
      avatar_url: null,
    })
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ customer: data });
}
