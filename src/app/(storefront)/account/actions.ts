"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@supabase/supabase-js";
import type { CustomerProfile, SavedAddress } from "@/types";
import {
  ensureProfileForAuthUser,
  getCustomerProfileById,
  isCustomerLiveAuthEnabled,
  isValidUuid,
  mapDbAddress,
} from "@/lib/services/customer-auth";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const USERNAME_RE = /^[a-z0-9._]{3,24}$/i;

function revalidateCustomerViews() {
  revalidatePath("/account");
  revalidatePath("/checkout");
  revalidatePath("/cart");
  revalidatePath("/admin/users");
}

async function requireAuthenticatedUserId(): Promise<
  { ok: true; userId: string; email: string } | { ok: false; error: string }
> {
  if (!isCustomerLiveAuthEnabled()) {
    return { ok: false, error: "Supabase Auth belum dikonfigurasi di server." };
  }
  const sb = await createSupabaseServerClient();
  const {
    data: { user },
    error,
  } = await sb.auth.getUser();
  if (error || !user || !user.email) {
    return { ok: false, error: "Sesi login telah berakhir. Silakan login kembali." };
  }
  return { ok: true, userId: user.id, email: user.email };
}

export async function loginCustomerAction(input: {
  identifier: string;
  password: string;
}): Promise<{ ok: true; user: CustomerProfile } | { ok: false; error: string }> {
  if (!isCustomerLiveAuthEnabled()) {
    return { ok: false, error: "Supabase Auth belum dikonfigurasi di server." };
  }

  const key = input.identifier.trim().toLowerCase();
  const password = input.password;

  if (!key) return { ok: false, error: "Masukkan email atau username." };
  if (password.length < 6) return { ok: false, error: "Password minimal 6 karakter." };

  const sbAdmin = createSupabaseAdminClient();
  let targetEmail = key;

  if (key.includes("@")) {
    const { data: profileByEmail } = await sbAdmin
      .from("profiles")
      .select("email, is_active")
      .ilike("email", key)
      .maybeSingle();

    if (profileByEmail) {
      if (!profileByEmail.is_active) {
        return { ok: false, error: "Akun ini sedang dinonaktifkan oleh admin." };
      }
      targetEmail = profileByEmail.email;
    }
  } else {
    const { data: profileByUsername } = await sbAdmin
      .from("profiles")
      .select("email, is_active")
      .eq("username", key)
      .maybeSingle();

    if (!profileByUsername) {
      return { ok: false, error: "Email/username atau password salah." };
    }
    if (!profileByUsername.is_active) {
      return { ok: false, error: "Akun ini sedang dinonaktifkan oleh admin." };
    }
    targetEmail = profileByUsername.email;
  }

  const sbServer = await createSupabaseServerClient();
  const { data, error } = await sbServer.auth.signInWithPassword({
    email: targetEmail,
    password,
  });

  if (error || !data.user) {
    return { ok: false, error: "Email/username atau password salah." };
  }

  const profile = await ensureProfileForAuthUser(data.user);
  if (!profile) {
    await sbServer.auth.signOut();
    return { ok: false, error: "Gagal memuat profil akun dari database." };
  }
  if (!profile.isActive) {
    await sbServer.auth.signOut();
    return { ok: false, error: "Akun ini sedang dinonaktifkan oleh admin." };
  }

  revalidateCustomerViews();
  return { ok: true, user: profile };
}

export async function registerCustomerAction(input: {
  fullName: string;
  username: string;
  email: string;
  password: string;
}): Promise<{ ok: true; user: CustomerProfile } | { ok: false; error: string }> {
  if (!isCustomerLiveAuthEnabled()) {
    return { ok: false, error: "Supabase Auth belum dikonfigurasi di server." };
  }

  const fullName = input.fullName.trim();
  const username = input.username.trim().toLowerCase();
  const email = input.email.trim().toLowerCase();
  const password = input.password;

  if (fullName.length < 2) {
    return { ok: false, error: "Nama lengkap minimal 2 karakter." };
  }
  if (!USERNAME_RE.test(username)) {
    return {
      ok: false,
      error: "Username 3–24 karakter (huruf, angka, titik, atau underscore).",
    };
  }
  if (!EMAIL_RE.test(email)) {
    return { ok: false, error: "Format email tidak valid." };
  }
  if (password.length < 8) {
    return { ok: false, error: "Password minimal 8 karakter." };
  }

  const sbAdmin = createSupabaseAdminClient();

  const [{ data: existingEmail }, { data: existingUsername }] = await Promise.all([
    sbAdmin.from("profiles").select("id").ilike("email", email).maybeSingle(),
    sbAdmin.from("profiles").select("id").eq("username", username).maybeSingle(),
  ]);

  if (existingEmail) {
    return { ok: false, error: "Email sudah terdaftar." };
  }
  if (existingUsername) {
    return { ok: false, error: "Username sudah digunakan." };
  }

  const { data: created, error: createErr } = await sbAdmin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: {
      full_name: fullName,
      username,
    },
  });

  if (createErr || !created.user) {
    const msg = createErr?.message?.toLowerCase() ?? "";
    if (msg.includes("already") || msg.includes("registered") || msg.includes("exists")) {
      return { ok: false, error: "Email sudah terdaftar. Silakan masuk dengan akun tersebut." };
    }
    return { ok: false, error: createErr?.message ?? "Gagal membuat akun baru." };
  }

  const { error: profileErr } = await sbAdmin.from("profiles").insert({
    id: created.user.id,
    role: "customer",
    full_name: fullName,
    username,
    email,
    whatsapp: "",
    avatar_url: null,
    is_active: true,
  });

  if (profileErr) {
    await sbAdmin.auth.admin.deleteUser(created.user.id);
    if (profileErr.code === "23505") {
      return { ok: false, error: "Email atau username sudah digunakan." };
    }
    return { ok: false, error: `Gagal menyimpan profil ke database: ${profileErr.message}` };
  }

  const sbServer = await createSupabaseServerClient();
  const { error: signInErr } = await sbServer.auth.signInWithPassword({ email, password });
  if (signInErr) {
    return {
      ok: false,
      error: "Akun berhasil dibuat, namun gagal masuk otomatis. Silakan login manual.",
    };
  }

  const profile = await getCustomerProfileById(created.user.id);
  if (!profile) {
    return { ok: false, error: "Akun dibuat, namun gagal memuat profil." };
  }

  revalidateCustomerViews();
  return { ok: true, user: profile };
}

export async function logoutCustomerAction(): Promise<{ ok: true }> {
  if (isCustomerLiveAuthEnabled()) {
    const sb = await createSupabaseServerClient();
    await sb.auth.signOut();
  }
  revalidateCustomerViews();
  return { ok: true };
}

export async function forgotCustomerPasswordAction(
  emailInput: string,
): Promise<{ ok: true; message: string } | { ok: false; error: string }> {
  const email = emailInput.trim().toLowerCase();
  if (!EMAIL_RE.test(email)) {
    return { ok: false, error: "Masukkan alamat email yang valid." };
  }

  if (isCustomerLiveAuthEnabled()) {
    const sb = await createSupabaseServerClient();
    const { error } = await sb.auth.resetPasswordForEmail(email);
    if (error) {
      return { ok: false, error: error.message };
    }
  }

  return {
    ok: true,
    message: `Permintaan reset password untuk ${email} telah dikirim. Silakan cek email atau hubungi admin jika belum masuk.`,
  };
}

export async function updateCustomerProfileAction(input: {
  fullName: string;
  username: string;
  email: string;
  whatsapp: string;
}): Promise<{ ok: true; user: CustomerProfile } | { ok: false; error: string }> {
  const auth = await requireAuthenticatedUserId();
  if (!auth.ok) return auth;

  const fullName = input.fullName.trim();
  const username = input.username.trim().toLowerCase();
  const email = input.email.trim().toLowerCase();
  const whatsapp = input.whatsapp.trim();

  if (fullName.length < 2) {
    return { ok: false, error: "Nama lengkap minimal 2 karakter." };
  }
  if (!USERNAME_RE.test(username)) {
    return { ok: false, error: "Username tidak valid." };
  }
  if (!EMAIL_RE.test(email)) {
    return { ok: false, error: "Email tidak valid." };
  }

  const sbAdmin = createSupabaseAdminClient();
  const [{ data: dupEmail }, { data: dupUsername }] = await Promise.all([
    sbAdmin.from("profiles").select("id").ilike("email", email).neq("id", auth.userId).maybeSingle(),
    sbAdmin.from("profiles").select("id").eq("username", username).neq("id", auth.userId).maybeSingle(),
  ]);

  if (dupEmail) return { ok: false, error: "Email sudah dipakai akun lain." };
  if (dupUsername) return { ok: false, error: "Username sudah dipakai akun lain." };

  if (email !== auth.email.toLowerCase()) {
    const { error: authUpdateErr } = await sbAdmin.auth.admin.updateUserById(auth.userId, {
      email,
      email_confirm: true,
      user_metadata: { full_name: fullName, username },
    });
    if (authUpdateErr) {
      return { ok: false, error: `Gagal memperbarui email akun: ${authUpdateErr.message}` };
    }
  }

  const { error } = await sbAdmin
    .from("profiles")
    .update({
      full_name: fullName,
      username,
      email,
      whatsapp,
      updated_at: new Date().toISOString(),
    })
    .eq("id", auth.userId);

  if (error) return { ok: false, error: error.message };

  const updated = await getCustomerProfileById(auth.userId);
  if (!updated) return { ok: false, error: "Gagal memuat profil terbaru." };

  revalidateCustomerViews();
  return { ok: true, user: updated };
}

export async function changeCustomerPasswordAction(input: {
  oldPassword: string;
  newPassword: string;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const auth = await requireAuthenticatedUserId();
  if (!auth.ok) return auth;

  if (input.oldPassword.length < 6) {
    return { ok: false, error: "Masukkan password saat ini." };
  }
  if (input.newPassword.length < 8) {
    return { ok: false, error: "Password baru minimal 8 karakter." };
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) {
    return { ok: false, error: "Supabase belum dikonfigurasi." };
  }

  // Verifikasi password lama dengan client terpisah tanpa mengubah cookie sesi saat ini
  const verifier = createClient(url, anonKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const { error: verifyErr } = await verifier.auth.signInWithPassword({
    email: auth.email,
    password: input.oldPassword,
  });
  if (verifyErr) {
    return { ok: false, error: "Password saat ini tidak sesuai." };
  }

  const sbServer = await createSupabaseServerClient();
  const { error: updateErr } = await sbServer.auth.updateUser({ password: input.newPassword });
  if (updateErr) {
    return { ok: false, error: updateErr.message };
  }

  return { ok: true };
}

async function fetchUserAddresses(userId: string): Promise<SavedAddress[]> {
  const sbAdmin = createSupabaseAdminClient();
  const { data } = await sbAdmin
    .from("addresses")
    .select(
      "id, label, recipient_name, whatsapp, address, district, city, province, postal_code, is_default",
    )
    .eq("user_id", userId);

  return (data ?? [])
    .map(mapDbAddress)
    .sort((a, b) => Number(b.isDefault) - Number(a.isDefault));
}

export async function saveCustomerAddressAction(
  address: Omit<SavedAddress, "id"> & { id?: string },
): Promise<{ ok: true; addresses: SavedAddress[] } | { ok: false; error: string }> {
  const auth = await requireAuthenticatedUserId();
  if (!auth.ok) return auth;

  const label = address.label.trim();
  const recipientName = address.recipientName.trim();
  const whatsapp = address.whatsapp.trim();
  const street = address.address.trim();
  const district = address.district.trim();
  const city = address.city.trim();
  const province = address.province.trim();
  const postalCode = address.postalCode.trim();

  if (
    label.length < 2 ||
    recipientName.length < 2 ||
    street.length < 8 ||
    district.length < 2 ||
    city.length < 2 ||
    !province ||
    !/^\d{5}$/.test(postalCode)
  ) {
    return {
      ok: false,
      error: "Lengkapi seluruh field alamat dengan benar (kode pos 5 angka).",
    };
  }

  const sbAdmin = createSupabaseAdminClient();
  const existing = await fetchUserAddresses(auth.userId);
  const makeDefault = address.isDefault || existing.length === 0;

  if (makeDefault) {
    await sbAdmin.from("addresses").update({ is_default: false }).eq("user_id", auth.userId);
  }

  const payload = {
    user_id: auth.userId,
    label,
    recipient_name: recipientName,
    whatsapp,
    address: street,
    district,
    city,
    province,
    postal_code: postalCode,
    is_default: makeDefault,
  };

  if (address.id && isValidUuid(address.id)) {
    const { error } = await sbAdmin
      .from("addresses")
      .update(payload)
      .eq("id", address.id)
      .eq("user_id", auth.userId);
    if (error) return { ok: false, error: error.message };
  } else {
    const { error } = await sbAdmin.from("addresses").insert(payload);
    if (error) return { ok: false, error: error.message };
  }

  const addresses = await fetchUserAddresses(auth.userId);
  revalidateCustomerViews();
  return { ok: true, addresses };
}

export async function deleteCustomerAddressAction(
  addressId: string,
): Promise<{ ok: true; addresses: SavedAddress[] } | { ok: false; error: string }> {
  const auth = await requireAuthenticatedUserId();
  if (!auth.ok) return auth;

  if (!isValidUuid(addressId)) {
    return { ok: false, error: "ID alamat tidak valid." };
  }

  const sbAdmin = createSupabaseAdminClient();
  const { error } = await sbAdmin
    .from("addresses")
    .delete()
    .eq("id", addressId)
    .eq("user_id", auth.userId);

  if (error) return { ok: false, error: error.message };

  const remaining = await fetchUserAddresses(auth.userId);
  if (remaining.length > 0 && !remaining.some((a) => a.isDefault)) {
    await sbAdmin
      .from("addresses")
      .update({ is_default: true })
      .eq("id", remaining[0].id)
      .eq("user_id", auth.userId);
    remaining[0] = { ...remaining[0], isDefault: true };
  }

  revalidateCustomerViews();
  return { ok: true, addresses: remaining };
}
