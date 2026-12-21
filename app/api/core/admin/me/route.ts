import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function GET() {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) {
    return NextResponse.json({ error: "Autenticação necessária." }, { status: 401 });
  }

  const { data, error } = await supabase.rpc("is_global_admin");
  if (error) {
    return NextResponse.json({ error: "Não foi possível validar as permissões globais." }, { status: 503 });
  }

  return NextResponse.json({
    is_global_admin: data === true,
    user_id: user.id,
  });
}
