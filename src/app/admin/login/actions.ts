"use server";

import { redirect } from "next/navigation";
import {
  clearAdminSessionCookie,
  createAdminSessionCookie,
  verifyAdminCredentials,
} from "@/lib/auth/admin-session";

export interface AdminLoginState {
  error: string | null;
}

export async function adminLoginAction(
  _prevState: AdminLoginState,
  formData: FormData,
): Promise<AdminLoginState> {
  const email = String(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");

  if (!email.trim() || !password) {
    return { error: "Masukkan email admin dan password." };
  }

  const session = verifyAdminCredentials(email, password);
  if (!session) {
    return { error: "Email atau password admin tidak valid." };
  }

  await createAdminSessionCookie(session);
  redirect("/admin");
}

export async function adminLogoutAction(): Promise<void> {
  await clearAdminSessionCookie();
  redirect("/admin/login");
}

