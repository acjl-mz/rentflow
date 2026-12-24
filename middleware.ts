import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import type { Database } from "@/lib/supabase/database.types";

export async function middleware(request: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!url || !publishableKey) {
    if (request.nextUrl.pathname.startsWith("/api/")) {
      return NextResponse.json({ error: "Serviço indisponível." }, { status: 503 });
    }
    return NextResponse.redirect(new URL("/login?reason=configuration", request.url));
  }

  const authorization = request.headers.get("authorization");
  if (request.nextUrl.pathname.startsWith("/api/core/") && authorization) {
    const match = /^Bearer ([A-Za-z0-9._~-]+)$/.exec(authorization);
    if (!match) return NextResponse.json({ error: "Token de autenticação inválido." }, { status: 401 });
    const bearerClient = createServerClient<Database>(url, publishableKey, {
      global: { headers: { Authorization: `Bearer ${match[1]}` } },
      cookies: { getAll: () => [], setAll: () => undefined },
    });
    const { data: { user }, error } = await bearerClient.auth.getUser(match[1]);
    if (error || !user) return NextResponse.json({ error: "Sessão móvel inválida ou expirada." }, { status: 401 });
    // Individual route handlers still resolve business membership and permissions.
    return NextResponse.next({ request });
  }

  let response = NextResponse.next({ request });
  const supabase = createServerClient<Database>(url, publishableKey, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(values, headers) {
        values.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        values.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        Object.entries(headers).forEach(([name, value]) => response.headers.set(name, value));
      },
    },
  });

  const { data, error } = await supabase.auth.getClaims();
  if (error || !data?.claims) {
    if (request.nextUrl.pathname.startsWith("/api/")) {
      return NextResponse.json({ error: "Autenticação necessária." }, { status: 401 });
    }
    const target = new URL("/login", request.url);
    target.searchParams.set("next", request.nextUrl.pathname);
    return NextResponse.redirect(target);
  }
  return response;
}

export const config = { matcher: ["/app/:path*", "/api/core/:path*"] };
