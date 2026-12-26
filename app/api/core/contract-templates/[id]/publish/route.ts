import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function POST() {
  return NextResponse.json(
    { error: "A publicação de modelos é uma função exclusiva da administração global do RentFlow." },
    { status: 403 },
  );
}
