"use client";

import Image from "next/image";
import Link from "next/link";
import { useActionState } from "react";
import { adminLoginAction, type AdminLoginState } from "./actions";
import { Button } from "@/components/ui/Button";
import { Badge, Eyebrow } from "@/components/ui/Typography";

const INITIAL: AdminLoginState = { error: null };

export function AdminLoginForm() {
  const [state, action, pending] = useActionState(adminLoginAction, INITIAL);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-cream px-5 py-12">
      <div className="w-full max-w-md rounded-[2rem] border border-rose bg-ivory p-7 shadow-sm md:p-9">
        <div className="flex items-center justify-between gap-3">
          <Link href="/" className="flex items-center gap-2">
            <Image
              src="/assets/logo/logo_rb_bagiee.bags.png"
              alt="Logo Bagiee Bags"
              width={48}
              height={48}
              className="size-11 object-contain"
            />
            <span className="text-lg font-extrabold tracking-[-0.07em]">Bagiee Bags</span>
          </Link>
          <Badge tone="ink">Admin Portal</Badge>
        </div>

        <div className="mt-6">
          <Eyebrow className="mb-1">Akses Khusus Admin</Eyebrow>
          <h1 className="display text-4xl">
            Masuk ke <em>Dashboard.</em>
          </h1>
          <p className="mt-2.5 text-xs leading-relaxed text-ink-soft">
            Portal ini terpisah dari akun customer dan diverifikasi di server menggunakan role
            authorization.
          </p>
        </div>

        <form action={action} className="mt-6 space-y-4">
          <div>
            <label htmlFor="admin-email" className="mb-1.5 block text-xs font-bold">
              Email Admin
            </label>
            <input
              id="admin-email"
              name="email"
              type="email"
              required
              autoComplete="username"
              placeholder="admin@bagieebags.com"
              className="w-full rounded-xl border border-rose bg-cream px-4 py-3 text-xs focus:border-ink focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="admin-password" className="mb-1.5 block text-xs font-bold">
              Password
            </label>
            <input
              id="admin-password"
              name="password"
              type="password"
              required
              autoComplete="current-password"
              placeholder="Masukkan password admin"
              className="w-full rounded-xl border border-rose bg-cream px-4 py-3 text-xs focus:border-ink focus:outline-none"
            />
          </div>

          {state.error ? (
            <p role="alert" className="rounded-xl bg-brand/5 px-3.5 py-2.5 text-xs text-brand">
              {state.error}
            </p>
          ) : null}

          <Button type="submit" size="lg" disabled={pending} arrow="→" className="w-full">
            {pending ? "Memverifikasi..." : "Masuk Admin"}
          </Button>
        </form>

        <div className="mt-6 rounded-2xl bg-blush-soft px-4 py-3 text-[11px] leading-relaxed text-wine">
          <strong>Kredensial Demo Lokal (Phase 4):</strong>
          <br />
          Email: <code className="font-mono">admin@bagieebags.com</code>
          <br />
          Password: <code className="font-mono">bagiee-admin-2026</code>
          <br />
          <span className="text-ink-soft">
            Pada Phase 5, verifikasi diganti ke Supabase Auth + pengecekan kolom{" "}
            <code className="font-mono">profiles.role = &apos;admin&apos;</code>.
          </span>
        </div>

        <div className="mt-5 text-center">
          <Link
            href="/"
            className="font-mono text-[11px] text-ink-soft underline-offset-4 hover:text-ink hover:underline"
          >
            ← Kembali ke Storefront
          </Link>
        </div>
      </div>
    </div>
  );
}

