import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  try {
    const supabase = getSupabaseAdminClient();
    const body = await req.json();

    const { error, data } = await supabase.from("vehicles").insert([body]).select();
    if (error) {
      console.error("Supabase INSERT error:", error);
      throw new Error(error.message || JSON.stringify(error));
    }

    return NextResponse.json(data, { status: 201 });
  } catch (err) {
    console.error("Error creating vehicle:", err);
    const message = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function PUT(req: NextRequest) {
  try {
    const supabase = getSupabaseAdminClient();
    const body = await req.json();
    const { id, ...rest } = body;

    const { error, data } = await supabase.from("vehicles").update(rest).eq("id", id).select();
    if (error) {
      console.error("Supabase UPDATE error:", error);
      throw new Error(error.message || JSON.stringify(error));
    }

    return NextResponse.json(data, { status: 200 });
  } catch (err) {
    console.error("Error updating vehicle:", err);
    const message = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const supabase = getSupabaseAdminClient();
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ error: "ID is required" }, { status: 400 });
    }

    const { error } = await supabase.from("vehicles").delete().eq("id", id);
    if (error) {
      console.error("Supabase DELETE error:", error);
      throw new Error(error.message || JSON.stringify(error));
    }

    return NextResponse.json({ success: true }, { status: 200 });
  } catch (err) {
    console.error("Error deleting vehicle:", err);
    const message = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
