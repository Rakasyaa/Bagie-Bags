import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

const AUTH_AWARE_PREFIXES = ["/account", "/cart", "/checkout"];

function isAuthAwareRoute(pathname: string): boolean {
  return AUTH_AWARE_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

/**
 * Next.js 16 Proxy untuk menyegarkan sesi cookie Supabase Auth hanya pada rute
 * storefront yang membutuhkan akun customer (`/account`, `/cart`, `/checkout`),
 * agar halaman publik (`/`, `/products`, `/about`) dan prefetch `<Link>` tidak
 * terhambat round-trip jaringan ke Supabase Auth.
 */
export async function proxy(request: NextRequest) {
  const isPrefetch =
    request.headers.get("next-router-prefetch") === "1" ||
    request.headers.get("purpose") === "prefetch";
  if (isPrefetch) {
    return NextResponse.next({ request });
  }

  if (!isAuthAwareRoute(request.nextUrl.pathname)) {
    return NextResponse.next({ request });
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey) {
    return NextResponse.next({ request });
  }

  const hasAuthCookie = request.cookies.getAll().some((c) => c.name.startsWith("sb-"));
  if (!hasAuthCookie) {
    return NextResponse.next({ request });
  }

  let response = NextResponse.next({ request });

  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        for (const { name, value } of cookiesToSet) {
          request.cookies.set(name, value);
        }
        response = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) {
          response.cookies.set(name, value, options);
        }
      },
    },
  });

  // Menyegarkan token bila mendekati kedaluwarsa (hanya jika pengguna punya cookie sesi)
  await supabase.auth.getUser();

  return response;
}

export const config = {
  matcher: [
    "/account/:path*",
    "/cart/:path*",
    "/checkout/:path*",
  ],
};
