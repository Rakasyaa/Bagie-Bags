"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, useTransition } from "react";
import type { CustomerProfile, SavedAddress } from "@/types";
import {
  changeCustomerPasswordAction,
  deleteCustomerAddressAction,
  forgotCustomerPasswordAction,
  loginCustomerAction,
  logoutCustomerAction,
  registerCustomerAction,
  saveCustomerAddressAction,
  updateCustomerProfileAction,
} from "@/app/(storefront)/account/actions";
import { Button, ButtonLink } from "@/components/ui/Button";
import { notifyNavigationStart } from "@/components/layout/NavigationProgress";
import { Badge, Eyebrow } from "@/components/ui/Typography";
import { useCartCount } from "@/lib/cart/use-cart";
import { cn } from "@/lib/cn";
import { INDONESIAN_PROVINCES } from "@/lib/data/provinces";
import { demoActions } from "@/lib/store/demo-store";
import { useDemoState } from "@/lib/store/use-demo-state";

type AuthMode = "login" | "register" | "forgot";
type ProfileTab = "profile" | "addresses" | "password";

const EMPTY_ADDRESS: Omit<SavedAddress, "id"> = {
  label: "",
  recipientName: "",
  whatsapp: "",
  address: "",
  district: "",
  city: "",
  province: "",
  postalCode: "",
  isDefault: false,
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const USERNAME_RE = /^[a-z0-9._]{3,24}$/i;

export function AccountView({
  liveMode = false,
  initialUser = null,
  initialOrderCount = 0,
}: {
  liveMode?: boolean;
  initialUser?: CustomerProfile | null;
  initialOrderCount?: number;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next");
  const initialMode: AuthMode =
    searchParams.get("mode") === "register" ? "register" : "login";

  const demo = useDemoState();
  const [liveUser, setLiveUser] = useState<CustomerProfile | null>(initialUser);
  const [prevInitialUser, setPrevInitialUser] = useState<CustomerProfile | null>(initialUser);
  if (prevInitialUser !== initialUser) {
    setPrevInitialUser(initialUser);
    setLiveUser(initialUser);
  }

  const currentUser = liveMode ? liveUser : demo.currentUser;
  const hydrated = liveMode || demo.hydrated;
  const orders = demo.orders;
  const cartCount = useCartCount();
  const [pending, startTransition] = useTransition();

  // Auth states
  const [authMode, setAuthMode] = useState<AuthMode>(initialMode);
  const [identifier, setIdentifier] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [regName, setRegName] = useState("");
  const [regUsername, setRegUsername] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [regConfirm, setRegConfirm] = useState("");
  const [forgotEmail, setForgotEmail] = useState("");
  const [authNotice, setAuthNotice] = useState<{ type: "error" | "success"; text: string } | null>(
    null,
  );
  const [cartMergedBanner, setCartMergedBanner] = useState(false);

  // Profile states
  const [profileTab, setProfileTab] = useState<ProfileTab>("profile");
  const [profileMsg, setProfileMsg] = useState<{ type: "error" | "success"; text: string } | null>(
    null,
  );

  // Edit profile form
  const [editName, setEditName] = useState("");
  const [editUsername, setEditUsername] = useState("");
  const [editEmail, setEditEmail] = useState("");
  const [editWhatsapp, setEditWhatsapp] = useState("");
  const [editingProfile, setEditingProfile] = useState(false);

  // Change password form (never reads or stores plaintext password)
  const [oldPw, setOldPw] = useState("");
  const [newPw, setNewPw] = useState("");
  const [confirmPw, setConfirmPw] = useState("");
  const [pwMsg, setPwMsg] = useState<{ type: "error" | "success"; text: string } | null>(null);

  // Address manager
  const [addressForm, setAddressForm] = useState<(Omit<SavedAddress, "id"> & { id?: string }) | null>(
    null,
  );
  const [addressError, setAddressError] = useState<string | null>(null);

  function finishAuth(hadCart: boolean, refreshOnStay = false) {
    setLoginPassword("");
    setRegPassword("");
    setRegConfirm("");
    if (hadCart) setCartMergedBanner(true);
    if (nextPath && nextPath.startsWith("/") && !nextPath.startsWith("//")) {
      notifyNavigationStart();
      router.push(nextPath);
    } else if (refreshOnStay) {
      router.refresh();
    }
  }

  function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setAuthNotice(null);
    if (!identifier.trim()) {
      setAuthNotice({ type: "error", text: "Masukkan email atau username." });
      return;
    }
    if (loginPassword.length < 6) {
      setAuthNotice({ type: "error", text: "Password minimal 6 karakter." });
      return;
    }
    const hadCart = cartCount > 0;

    if (liveMode) {
      startTransition(async () => {
        const res = await loginCustomerAction({
          identifier,
          password: loginPassword,
        });
        if (!res.ok) {
          setAuthNotice({ type: "error", text: res.error });
          return;
        }
        demoActions.logout();
        setLiveUser(res.user);
        finishAuth(hadCart, true);
      });
      return;
    }

    const res = demoActions.login(identifier);
    if (!res.ok) {
      setAuthNotice({ type: "error", text: res.error });
      return;
    }
    finishAuth(hadCart);
  }

  function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    setAuthNotice(null);
    if (regName.trim().length < 2) {
      setAuthNotice({ type: "error", text: "Nama lengkap minimal 2 karakter." });
      return;
    }
    if (!USERNAME_RE.test(regUsername.trim())) {
      setAuthNotice({
        type: "error",
        text: "Username 3–24 karakter (huruf, angka, titik, atau underscore).",
      });
      return;
    }
    if (!EMAIL_RE.test(regEmail.trim())) {
      setAuthNotice({ type: "error", text: "Format email tidak valid." });
      return;
    }
    if (regPassword.length < 8) {
      setAuthNotice({ type: "error", text: "Password minimal 8 karakter." });
      return;
    }
    if (regPassword !== regConfirm) {
      setAuthNotice({ type: "error", text: "Konfirmasi password tidak cocok." });
      return;
    }

    const hadCart = cartCount > 0;

    if (liveMode) {
      startTransition(async () => {
        const res = await registerCustomerAction({
          fullName: regName,
          username: regUsername,
          email: regEmail,
          password: regPassword,
        });
        if (!res.ok) {
          setAuthNotice({ type: "error", text: res.error });
          return;
        }
        demoActions.logout();
        setLiveUser(res.user);
        finishAuth(hadCart, true);
      });
      return;
    }

    const res = demoActions.register({
      fullName: regName,
      username: regUsername,
      email: regEmail,
    });
    if (!res.ok) {
      setAuthNotice({ type: "error", text: res.error });
      return;
    }
    finishAuth(hadCart);
  }

  function handleForgot(e: React.FormEvent) {
    e.preventDefault();
    setAuthNotice(null);
    if (!EMAIL_RE.test(forgotEmail.trim())) {
      setAuthNotice({ type: "error", text: "Masukkan alamat email yang valid." });
      return;
    }
    if (liveMode) {
      startTransition(async () => {
        const res = await forgotCustomerPasswordAction(forgotEmail);
        if (!res.ok) {
          setAuthNotice({ type: "error", text: res.error });
          return;
        }
        setAuthNotice({ type: "success", text: res.message });
      });
      return;
    }
    setAuthNotice({
      type: "success",
      text: `Permintaan reset password untuk ${forgotEmail.trim()} telah dikirim. Silakan cek email atau hubungi admin jika belum masuk.`,
    });
  }

  function startEditProfile() {
    if (!currentUser) return;
    setEditName(currentUser.fullName);
    setEditUsername(currentUser.username);
    setEditEmail(currentUser.email);
    setEditWhatsapp(currentUser.whatsapp);
    setProfileMsg(null);
    setEditingProfile(true);
  }

  function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    if (!currentUser) return;
    setProfileMsg(null);
    if (editName.trim().length < 2) {
      setProfileMsg({ type: "error", text: "Nama lengkap minimal 2 karakter." });
      return;
    }
    if (!USERNAME_RE.test(editUsername.trim())) {
      setProfileMsg({ type: "error", text: "Username tidak valid." });
      return;
    }
    if (!EMAIL_RE.test(editEmail.trim())) {
      setProfileMsg({ type: "error", text: "Email tidak valid." });
      return;
    }

    if (liveMode) {
      startTransition(async () => {
        const res = await updateCustomerProfileAction({
          fullName: editName.trim(),
          username: editUsername.trim().toLowerCase(),
          email: editEmail.trim().toLowerCase(),
          whatsapp: editWhatsapp.trim(),
        });
        if (!res.ok) {
          setProfileMsg({ type: "error", text: res.error });
          return;
        }
        setLiveUser(res.user);
        setEditingProfile(false);
        setProfileMsg({ type: "success", text: "Profil berhasil diperbarui." });
        router.refresh();
      });
      return;
    }

    const res = demoActions.updateProfile(currentUser.id, {
      fullName: editName.trim(),
      username: editUsername.trim().toLowerCase(),
      email: editEmail.trim().toLowerCase(),
      whatsapp: editWhatsapp.trim(),
    });
    if (!res.ok) {
      setProfileMsg({ type: "error", text: res.error });
      return;
    }
    setEditingProfile(false);
    setProfileMsg({ type: "success", text: "Profil berhasil diperbarui." });
  }

  function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    setPwMsg(null);
    if (oldPw.length < 6) {
      setPwMsg({ type: "error", text: "Masukkan password saat ini." });
      return;
    }
    if (newPw.length < 8) {
      setPwMsg({ type: "error", text: "Password baru minimal 8 karakter." });
      return;
    }
    if (newPw !== confirmPw) {
      setPwMsg({ type: "error", text: "Konfirmasi password baru tidak cocok." });
      return;
    }
    if (liveMode) {
      startTransition(async () => {
        const res = await changeCustomerPasswordAction({
          oldPassword: oldPw,
          newPassword: newPw,
        });
        if (!res.ok) {
          setPwMsg({ type: "error", text: res.error });
          return;
        }
        setOldPw("");
        setNewPw("");
        setConfirmPw("");
        setPwMsg({ type: "success", text: "Password berhasil diperbarui." });
      });
      return;
    }
    setOldPw("");
    setNewPw("");
    setConfirmPw("");
    setPwMsg({
      type: "success",
      text: "Password berhasil diperbarui.",
    });
  }

  function handleSaveAddress(e: React.FormEvent) {
    e.preventDefault();
    if (!currentUser || !addressForm) return;
    setAddressError(null);
    if (
      addressForm.label.trim().length < 2 ||
      addressForm.recipientName.trim().length < 2 ||
      addressForm.address.trim().length < 8 ||
      addressForm.district.trim().length < 2 ||
      addressForm.city.trim().length < 2 ||
      !addressForm.province ||
      !/^\d{5}$/.test(addressForm.postalCode.trim())
    ) {
      setAddressError("Lengkapi seluruh field alamat dengan benar (kode pos 5 angka).");
      return;
    }
    const cleanAddress = {
      ...addressForm,
      label: addressForm.label.trim(),
      recipientName: addressForm.recipientName.trim(),
      whatsapp: addressForm.whatsapp.trim(),
      address: addressForm.address.trim(),
      district: addressForm.district.trim(),
      city: addressForm.city.trim(),
      postalCode: addressForm.postalCode.trim(),
    };
    if (liveMode) {
      startTransition(async () => {
        const res = await saveCustomerAddressAction(cleanAddress);
        if (!res.ok) {
          setAddressError(res.error);
          return;
        }
        setLiveUser((prev) => (prev ? { ...prev, addresses: res.addresses } : prev));
        setAddressForm(null);
        router.refresh();
      });
      return;
    }
    demoActions.saveAddress(currentUser.id, cleanAddress);
    setAddressForm(null);
  }

  if (!hydrated) {
    return (
      <div className="py-24 text-center font-mono text-xs text-ink-soft">
        Memuat status akun...
      </div>
    );
  }

  // ---------- LOGGED IN VIEW ----------
  if (currentUser) {
    const myOrderCount = liveMode
      ? initialOrderCount
      : orders.filter((o) => o.userId === currentUser.id).length;

    return (
      <section className="bg-ivory px-[5%] pb-24 pt-10">
        <div className="mx-auto max-w-5xl space-y-8">
          {cartMergedBanner ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-ink/20 bg-blush-soft px-5 py-3.5 text-xs">
              <span>
                ✦ Keranjang belanjamu ({cartCount} item) berhasil dihubungkan dengan sesi akun ini.
              </span>
              <Link href="/cart" className="font-bold underline underline-offset-4">
                Buka Keranjang →
              </Link>
            </div>
          ) : null}

          <div className="grid gap-8 lg:grid-cols-[260px_1fr] lg:items-start">
            {/* Sidebar */}
            <aside className="rounded-[1.75rem] border border-rose bg-cream p-5">
              <div className="flex items-center gap-3 border-b border-rose/60 pb-4">
                <div className="grid size-12 shrink-0 place-items-center rounded-full bg-blush font-bold text-wine">
                  {currentUser.fullName.slice(0, 2).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold">{currentUser.fullName}</p>
                  <p className="truncate font-mono text-[10px] text-ink-soft">
                    @{currentUser.username}
                  </p>
                </div>
              </div>

              <nav className="mt-4 space-y-1" aria-label="Menu akun">
                {(
                  [
                    ["profile", "Profil Saya"],
                    ["addresses", `Alamat (${currentUser.addresses.length})`],
                    ["password", "Ubah Password"],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => {
                      setProfileTab(key);
                      setProfileMsg(null);
                    }}
                    className={cn(
                      "flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-left text-xs font-semibold transition",
                      profileTab === key
                        ? "bg-ink text-ivory"
                        : "text-ink hover:bg-blush-soft",
                    )}
                  >
                    {label}
                  </button>
                ))}

                <Link
                  href="/cart?tab=orders"
                  className="flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-xs font-semibold text-ink transition hover:bg-blush-soft"
                >
                  <span>Pesanan Saya</span>
                  <Badge tone="blush">{myOrderCount}</Badge>
                </Link>
              </nav>

              <div className="mt-5 border-t border-rose/60 pt-4">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={pending}
                  onClick={() => {
                    if (liveMode) {
                      startTransition(async () => {
                        await logoutCustomerAction();
                        demoActions.logout();
                        setLiveUser(null);
                        setCartMergedBanner(false);
                        router.refresh();
                      });
                      return;
                    }
                    demoActions.logout();
                    setCartMergedBanner(false);
                  }}
                  className="w-full"
                >
                  {pending ? "Keluar..." : "Logout"}
                </Button>
              </div>
            </aside>

            {/* Main Panel */}
            <div className="rounded-[1.75rem] border border-rose bg-cream p-6 md:p-8">
              {profileTab === "profile" ? (
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-rose/60 pb-5">
                    <div>
                      <Eyebrow className="mb-1">Informasi Akun</Eyebrow>
                      <h2 className="text-2xl font-bold tracking-[-0.04em]">Profil Saya</h2>
                    </div>
                    {!editingProfile ? (
                      <Button type="button" variant="outline" size="sm" onClick={startEditProfile}>
                        Edit Profil
                      </Button>
                    ) : null}
                  </div>

                  {profileMsg ? (
                    <p
                      role="status"
                      className={cn(
                        "mt-4 rounded-xl px-4 py-2.5 text-xs",
                        profileMsg.type === "success"
                          ? "bg-blush-soft text-ink"
                          : "bg-brand/5 text-brand",
                      )}
                    >
                      {profileMsg.text}
                    </p>
                  ) : null}

                  {editingProfile ? (
                    <form onSubmit={saveProfile} className="mt-6 grid gap-4 sm:grid-cols-2">
                      <div>
                        <label className="mb-1.5 block text-xs font-bold">Nama Lengkap</label>
                        <input
                          type="text"
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          className="w-full rounded-xl border border-rose bg-ivory px-4 py-2.5 text-xs focus:border-ink focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="mb-1.5 block text-xs font-bold">Username</label>
                        <input
                          type="text"
                          value={editUsername}
                          onChange={(e) => setEditUsername(e.target.value)}
                          className="w-full rounded-xl border border-rose bg-ivory px-4 py-2.5 font-mono text-xs focus:border-ink focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="mb-1.5 block text-xs font-bold">Email</label>
                        <input
                          type="email"
                          value={editEmail}
                          onChange={(e) => setEditEmail(e.target.value)}
                          className="w-full rounded-xl border border-rose bg-ivory px-4 py-2.5 text-xs focus:border-ink focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="mb-1.5 block text-xs font-bold">Nomor WhatsApp</label>
                        <input
                          type="tel"
                          value={editWhatsapp}
                          onChange={(e) => setEditWhatsapp(e.target.value)}
                          placeholder="08xxxxxxxxxx"
                          className="w-full rounded-xl border border-rose bg-ivory px-4 py-2.5 text-xs focus:border-ink focus:outline-none"
                        />
                      </div>
                      <div className="flex gap-2.5 pt-2 sm:col-span-2">
                        <Button type="submit" size="sm" disabled={pending}>
                          {pending ? "Menyimpan..." : "Simpan Perubahan"}
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => setEditingProfile(false)}
                        >
                          Batal
                        </Button>
                      </div>
                    </form>
                  ) : (
                    <dl className="mt-6 grid gap-5 text-sm sm:grid-cols-2">
                      <div>
                        <dt className="eyebrow mb-1 text-ink-soft">Nama Lengkap</dt>
                        <dd className="font-semibold">{currentUser.fullName}</dd>
                      </div>
                      <div>
                        <dt className="eyebrow mb-1 text-ink-soft">Username</dt>
                        <dd className="font-mono text-xs">@{currentUser.username}</dd>
                      </div>
                      <div>
                        <dt className="eyebrow mb-1 text-ink-soft">Email</dt>
                        <dd>{currentUser.email}</dd>
                      </div>
                      <div>
                        <dt className="eyebrow mb-1 text-ink-soft">Nomor WhatsApp</dt>
                        <dd>{currentUser.whatsapp || "Belum diisi"}</dd>
                      </div>
                      <div>
                        <dt className="eyebrow mb-1 text-ink-soft">Password</dt>
                        <dd className="flex items-center gap-3">
                          <span className="font-mono text-xs text-ink-soft">••••••••••••</span>
                          <button
                            type="button"
                            onClick={() => setProfileTab("password")}
                            className="text-xs font-bold text-brand underline underline-offset-4"
                          >
                            Ubah
                          </button>
                        </dd>
                      </div>
                    </dl>
                  )}
                </div>
              ) : null}

              {profileTab === "addresses" ? (
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-rose/60 pb-5">
                    <div>
                      <Eyebrow className="mb-1">Pengiriman</Eyebrow>
                      <h2 className="text-2xl font-bold tracking-[-0.04em]">Alamat Tersimpan</h2>
                    </div>
                    {!addressForm ? (
                      <Button
                        type="button"
                        size="sm"
                        arrow="+"
                        onClick={() => {
                          setAddressError(null);
                          setAddressForm({
                            ...EMPTY_ADDRESS,
                            recipientName: currentUser.fullName,
                            whatsapp: currentUser.whatsapp,
                            isDefault: currentUser.addresses.length === 0,
                          });
                        }}
                      >
                        Tambah Alamat
                      </Button>
                    ) : null}
                  </div>

                  {addressForm ? (
                    <form onSubmit={handleSaveAddress} className="mt-6 grid gap-4 sm:grid-cols-2">
                      <div>
                        <label className="mb-1.5 block text-xs font-bold">Label Alamat *</label>
                        <input
                          type="text"
                          value={addressForm.label}
                          onChange={(e) => setAddressForm({ ...addressForm, label: e.target.value })}
                          placeholder="Rumah, Kos, Kantor"
                          className="w-full rounded-xl border border-rose bg-ivory px-4 py-2.5 text-xs focus:border-ink focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="mb-1.5 block text-xs font-bold">Nama Penerima *</label>
                        <input
                          type="text"
                          value={addressForm.recipientName}
                          onChange={(e) =>
                            setAddressForm({ ...addressForm, recipientName: e.target.value })
                          }
                          className="w-full rounded-xl border border-rose bg-ivory px-4 py-2.5 text-xs focus:border-ink focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="mb-1.5 block text-xs font-bold">WhatsApp *</label>
                        <input
                          type="tel"
                          value={addressForm.whatsapp}
                          onChange={(e) =>
                            setAddressForm({ ...addressForm, whatsapp: e.target.value })
                          }
                          placeholder="08xxxxxxxxxx"
                          className="w-full rounded-xl border border-rose bg-ivory px-4 py-2.5 text-xs focus:border-ink focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="mb-1.5 block text-xs font-bold">Kode Pos *</label>
                        <input
                          type="text"
                          maxLength={5}
                          value={addressForm.postalCode}
                          onChange={(e) =>
                            setAddressForm({
                              ...addressForm,
                              postalCode: e.target.value.replace(/\D/g, ""),
                            })
                          }
                          className="w-full rounded-xl border border-rose bg-ivory px-4 py-2.5 text-xs focus:border-ink focus:outline-none"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="mb-1.5 block text-xs font-bold">Alamat Lengkap *</label>
                        <textarea
                          rows={2}
                          value={addressForm.address}
                          onChange={(e) =>
                            setAddressForm({ ...addressForm, address: e.target.value })
                          }
                          className="w-full rounded-xl border border-rose bg-ivory px-4 py-2.5 text-xs focus:border-ink focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="mb-1.5 block text-xs font-bold">Kecamatan *</label>
                        <input
                          type="text"
                          value={addressForm.district}
                          onChange={(e) =>
                            setAddressForm({ ...addressForm, district: e.target.value })
                          }
                          className="w-full rounded-xl border border-rose bg-ivory px-4 py-2.5 text-xs focus:border-ink focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="mb-1.5 block text-xs font-bold">Kota/Kabupaten *</label>
                        <input
                          type="text"
                          value={addressForm.city}
                          onChange={(e) => setAddressForm({ ...addressForm, city: e.target.value })}
                          className="w-full rounded-xl border border-rose bg-ivory px-4 py-2.5 text-xs focus:border-ink focus:outline-none"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="mb-1.5 block text-xs font-bold">Provinsi *</label>
                        <select
                          value={addressForm.province}
                          onChange={(e) =>
                            setAddressForm({ ...addressForm, province: e.target.value })
                          }
                          className="w-full rounded-xl border border-rose bg-ivory px-4 py-2.5 text-xs focus:border-ink focus:outline-none"
                        >
                          <option value="">Pilih Provinsi</option>
                          {INDONESIAN_PROVINCES.map((p) => (
                            <option key={p} value={p}>
                              {p}
                            </option>
                          ))}
                        </select>
                      </div>
                      <label className="flex items-center gap-2 text-xs sm:col-span-2">
                        <input
                          type="checkbox"
                          checked={addressForm.isDefault}
                          onChange={(e) =>
                            setAddressForm({ ...addressForm, isDefault: e.target.checked })
                          }
                          className="accent-brand"
                        />
                        Jadikan alamat utama
                      </label>
                      {addressError ? (
                        <p className="text-xs text-brand sm:col-span-2">{addressError}</p>
                      ) : null}
                      <div className="flex gap-2.5 sm:col-span-2">
                        <Button type="submit" size="sm" disabled={pending}>
                          {pending ? "Menyimpan..." : "Simpan Alamat"}
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => setAddressForm(null)}
                        >
                          Batal
                        </Button>
                      </div>
                    </form>
                  ) : currentUser.addresses.length === 0 ? (
                    <p className="mt-6 text-sm text-ink-soft">
                      Belum ada alamat tersimpan. Tambahkan alamat untuk mempercepat proses checkout.
                    </p>
                  ) : (
                    <div className="mt-6 space-y-3">
                      {currentUser.addresses.map((addr) => (
                        <article
                          key={addr.id}
                          className="rounded-2xl border border-rose/80 bg-ivory p-4 text-xs"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <span className="font-bold">{addr.label}</span>
                              {addr.isDefault ? <Badge tone="blush">Utama</Badge> : null}
                            </div>
                            <div className="flex gap-3">
                              <button
                                type="button"
                                onClick={() => setAddressForm(addr)}
                                className="font-bold underline underline-offset-4 hover:text-brand"
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                disabled={pending}
                                onClick={() => {
                                  if (liveMode) {
                                    startTransition(async () => {
                                      const res = await deleteCustomerAddressAction(addr.id);
                                      if (res.ok) {
                                        setLiveUser((prev) =>
                                          prev ? { ...prev, addresses: res.addresses } : prev,
                                        );
                                        router.refresh();
                                      }
                                    });
                                    return;
                                  }
                                  demoActions.deleteAddress(currentUser.id, addr.id);
                                }}
                                className="text-ink-soft hover:text-brand"
                              >
                                Hapus
                              </button>
                            </div>
                          </div>
                          <p className="mt-2 font-semibold">{addr.recipientName}</p>
                          <p className="text-ink-soft">{addr.whatsapp}</p>
                          <p className="mt-1 text-ink-soft">
                            {addr.address}, Kec. {addr.district}, {addr.city}, {addr.province}{" "}
                            {addr.postalCode}
                          </p>
                        </article>
                      ))}
                    </div>
                  )}
                </div>
              ) : null}

              {profileTab === "password" ? (
                <div>
                  <div className="border-b border-rose/60 pb-5">
                    <Eyebrow className="mb-1">Keamanan</Eyebrow>
                    <h2 className="text-2xl font-bold tracking-[-0.04em]">Ubah Password</h2>
                  </div>
                  <form onSubmit={handleChangePassword} className="mt-6 max-w-md space-y-4">
                    <div>
                      <label className="mb-1.5 block text-xs font-bold">Password Saat Ini</label>
                      <input
                        type="password"
                        value={oldPw}
                        onChange={(e) => setOldPw(e.target.value)}
                        autoComplete="current-password"
                        className="w-full rounded-xl border border-rose bg-ivory px-4 py-2.5 text-xs focus:border-ink focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-xs font-bold">Password Baru</label>
                      <input
                        type="password"
                        value={newPw}
                        onChange={(e) => setNewPw(e.target.value)}
                        autoComplete="new-password"
                        placeholder="Minimal 8 karakter"
                        className="w-full rounded-xl border border-rose bg-ivory px-4 py-2.5 text-xs focus:border-ink focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-xs font-bold">
                        Konfirmasi Password Baru
                      </label>
                      <input
                        type="password"
                        value={confirmPw}
                        onChange={(e) => setConfirmPw(e.target.value)}
                        autoComplete="new-password"
                        className="w-full rounded-xl border border-rose bg-ivory px-4 py-2.5 text-xs focus:border-ink focus:outline-none"
                      />
                    </div>
                    {pwMsg ? (
                      <p
                        role="status"
                        className={cn(
                          "rounded-xl px-4 py-2.5 text-xs",
                          pwMsg.type === "success"
                            ? "bg-blush-soft text-ink"
                            : "bg-brand/5 text-brand",
                        )}
                      >
                        {pwMsg.text}
                      </p>
                    ) : null}
                    <Button type="submit" size="sm" disabled={pending}>
                      {pending ? "Memperbarui..." : "Perbarui Password"}
                    </Button>
                  </form>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      </section>
    );
  }

  // ---------- GUEST AUTH VIEW (LOGIN / REGISTER / FORGOT) ----------
  return (
    <section className="bg-ivory px-[5%] pb-24 pt-10">
      <div className="mx-auto max-w-md">
        <div className="rounded-[2rem] border border-rose bg-cream p-6 shadow-sm md:p-8">
          {/* Switcher */}
          <div className="mb-6 grid grid-cols-2 rounded-full border border-rose bg-ivory p-1">
            <button
              type="button"
              onClick={() => {
                setAuthMode("login");
                setAuthNotice(null);
              }}
              className={cn(
                "rounded-full py-2 text-xs font-bold transition",
                authMode === "login" || authMode === "forgot"
                  ? "bg-ink text-ivory"
                  : "text-ink-soft hover:text-ink",
              )}
            >
              Masuk
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthMode("register");
                setAuthNotice(null);
              }}
              className={cn(
                "rounded-full py-2 text-xs font-bold transition",
                authMode === "register" ? "bg-ink text-ivory" : "text-ink-soft hover:text-ink",
              )}
            >
              Daftar Akun
            </button>
          </div>

          {authMode === "login" ? (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label htmlFor="login-id" className="mb-1.5 block text-xs font-bold">
                  Email atau Username
                </label>
                <input
                  id="login-id"
                  type="text"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="email@contoh.com atau username"
                  autoComplete="username"
                  className="w-full rounded-xl border border-rose bg-ivory px-4 py-3 text-xs focus:border-ink focus:outline-none"
                />
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label htmlFor="login-pw" className="text-xs font-bold">
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setAuthMode("forgot");
                      setAuthNotice(null);
                    }}
                    className="text-[11px] font-medium text-brand hover:underline"
                  >
                    Lupa password?
                  </button>
                </div>
                <input
                  id="login-pw"
                  type="password"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="Masukkan password"
                  autoComplete="current-password"
                  className="w-full rounded-xl border border-rose bg-ivory px-4 py-3 text-xs focus:border-ink focus:outline-none"
                />
              </div>

              {authNotice ? (
                <p
                  role="alert"
                  className={cn(
                    "rounded-xl px-3.5 py-2.5 text-xs",
                    authNotice.type === "error"
                      ? "bg-brand/5 text-brand"
                      : "bg-blush-soft text-ink",
                  )}
                >
                  {authNotice.text}
                </p>
              ) : null}

              <Button type="submit" size="lg" arrow="→" disabled={pending} className="w-full">
                {pending ? "Memproses..." : "Masuk"}
              </Button>
            </form>
          ) : null}

          {authMode === "register" ? (
            <form onSubmit={handleRegister} className="space-y-3.5">
              <div>
                <label htmlFor="reg-name" className="mb-1 block text-xs font-bold">
                  Nama Lengkap
                </label>
                <input
                  id="reg-name"
                  type="text"
                  value={regName}
                  onChange={(e) => setRegName(e.target.value)}
                  placeholder="Nama lengkap kamu"
                  className="w-full rounded-xl border border-rose bg-ivory px-4 py-2.5 text-xs focus:border-ink focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="reg-user" className="mb-1 block text-xs font-bold">
                  Username
                </label>
                <input
                  id="reg-user"
                  type="text"
                  value={regUsername}
                  onChange={(e) => setRegUsername(e.target.value)}
                  placeholder="contoh: bagieefriend"
                  className="w-full rounded-xl border border-rose bg-ivory px-4 py-2.5 font-mono text-xs focus:border-ink focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="reg-email" className="mb-1 block text-xs font-bold">
                  Email
                </label>
                <input
                  id="reg-email"
                  type="email"
                  value={regEmail}
                  onChange={(e) => setRegEmail(e.target.value)}
                  placeholder="nama@email.com"
                  className="w-full rounded-xl border border-rose bg-ivory px-4 py-2.5 text-xs focus:border-ink focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="reg-pw" className="mb-1 block text-xs font-bold">
                  Password
                </label>
                <input
                  id="reg-pw"
                  type="password"
                  value={regPassword}
                  onChange={(e) => setRegPassword(e.target.value)}
                  placeholder="Minimal 8 karakter"
                  autoComplete="new-password"
                  className="w-full rounded-xl border border-rose bg-ivory px-4 py-2.5 text-xs focus:border-ink focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="reg-confirm" className="mb-1 block text-xs font-bold">
                  Konfirmasi Password
                </label>
                <input
                  id="reg-confirm"
                  type="password"
                  value={regConfirm}
                  onChange={(e) => setRegConfirm(e.target.value)}
                  placeholder="Ulangi password"
                  autoComplete="new-password"
                  className="w-full rounded-xl border border-rose bg-ivory px-4 py-2.5 text-xs focus:border-ink focus:outline-none"
                />
              </div>

              {authNotice ? (
                <p role="alert" className="rounded-xl bg-brand/5 px-3.5 py-2.5 text-xs text-brand">
                  {authNotice.text}
                </p>
              ) : null}

              <Button type="submit" size="lg" arrow="→" disabled={pending} className="w-full">
                {pending ? "Mendaftarkan akun..." : "Buat Akun Customer"}
              </Button>
            </form>
          ) : null}

          {authMode === "forgot" ? (
            <form onSubmit={handleForgot} className="space-y-4">
              <div>
                <h2 className="text-lg font-bold">Reset Password</h2>
                <p className="mt-1 text-xs text-ink-soft">
                  Masukkan email akunmu untuk menerima tautan pengaturan ulang password.
                </p>
              </div>
              <div>
                <label htmlFor="forgot-email" className="mb-1.5 block text-xs font-bold">
                  Email
                </label>
                <input
                  id="forgot-email"
                  type="email"
                  value={forgotEmail}
                  onChange={(e) => setForgotEmail(e.target.value)}
                  placeholder="nama@email.com"
                  className="w-full rounded-xl border border-rose bg-ivory px-4 py-3 text-xs focus:border-ink focus:outline-none"
                />
              </div>

              {authNotice ? (
                <p
                  role="status"
                  className={cn(
                    "rounded-xl px-3.5 py-2.5 text-xs",
                    authNotice.type === "error"
                      ? "bg-brand/5 text-brand"
                      : "bg-blush-soft text-ink",
                  )}
                >
                  {authNotice.text}
                </p>
              ) : null}

              <div className="flex flex-col gap-2">
                <Button type="submit" arrow="→" disabled={pending} className="w-full">
                  {pending ? "Mengirim..." : "Kirim Tautan Reset"}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setAuthMode("login");
                    setAuthNotice(null);
                  }}
                >
                  ← Kembali ke Login
                </Button>
              </div>
            </form>
          ) : null}
        </div>

        <div className="mt-6 text-center">
          <p className="text-xs text-ink-soft">
            Tidak ingin membuat akun? Kamu tetap bisa berbelanja &amp; checkout sebagai tamu.
          </p>
          <div className="mt-3 flex justify-center gap-3">
            <ButtonLink href="/products" variant="ghost" size="sm" arrow="→">
              Belanja sebagai Tamu
            </ButtonLink>
            <ButtonLink href="/cart?tab=orders" variant="ghost" size="sm">
              Lacak Pesanan
            </ButtonLink>
          </div>
        </div>
      </div>
    </section>
  );
}

