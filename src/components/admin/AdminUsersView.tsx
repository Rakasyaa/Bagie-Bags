"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import type { CustomerProfile, OrderRecord } from "@/types";
import {
  deleteCustomerByAdminAction,
  updateCustomerByAdminAction,
} from "@/app/admin/(panel)/actions";
import { AdminSavingToast } from "@/components/admin/AdminSavingToast";
import { Button } from "@/components/ui/Button";
import { Badge, Eyebrow } from "@/components/ui/Typography";
import { formatDateTime, formatRupiah } from "@/lib/format";
import { demoActions } from "@/lib/store/demo-store";
import { useDemoState } from "@/lib/store/use-demo-state";

export function AdminUsersView({
  initialCustomers = [],
  initialOrders = [],
  liveMode = false,
}: {
  initialCustomers?: CustomerProfile[];
  initialOrders?: OrderRecord[];
  liveMode?: boolean;
}) {
  const router = useRouter();
  const demo = useDemoState();
  const ready = liveMode || demo.hydrated;
  const customers = liveMode ? initialCustomers : demo.customers;
  const orders = liveMode ? initialOrders : demo.orders;
  const [pending, startTransition] = useTransition();
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [modalMode, setModalMode] = useState<"add" | "edit" | null>(null);
  const [form, setForm] = useState({
    id: "",
    fullName: "",
    username: "",
    email: "",
    whatsapp: "",
  });
  const [error, setError] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return customers.filter(
      (c) =>
        !q ||
        `${c.fullName} ${c.username} ${c.email} ${c.whatsapp}`.toLowerCase().includes(q),
    );
  }, [customers, search]);

  const selected: CustomerProfile | null = useMemo(
    () => customers.find((c) => c.id === selectedId) ?? null,
    [customers, selectedId],
  );

  function openAdd() {
    setError(null);
    setForm({ id: "", fullName: "", username: "", email: "", whatsapp: "" });
    setModalMode("add");
  }

  function openEdit(user: CustomerProfile) {
    setError(null);
    setForm({
      id: user.id,
      fullName: user.fullName,
      username: user.username,
      email: user.email,
      whatsapp: user.whatsapp,
    });
    setModalMode("edit");
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (form.fullName.trim().length < 2 || form.username.trim().length < 3 || !form.email.includes("@")) {
      setError("Lengkapi nama, username (min. 3 karakter), dan email yang valid.");
      return;
    }

    if (modalMode === "add") {
      if (liveMode) {
        setError("Di mode Supabase Auth, akun pelanggan dibuat melalui form Register agar autentikasi aman.");
        return;
      }
      const res = demoActions.addCustomerByAdmin({
        fullName: form.fullName,
        username: form.username,
        email: form.email,
        whatsapp: form.whatsapp,
      });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setModalMode(null);
    } else if (modalMode === "edit") {
      if (!liveMode) {
        const res = demoActions.updateProfile(form.id, {
          fullName: form.fullName.trim(),
          username: form.username.trim().toLowerCase(),
          email: form.email.trim().toLowerCase(),
          whatsapp: form.whatsapp.trim(),
        });
        if (!res.ok) {
          setError(res.error);
          return;
        }
        setModalMode(null);
        return;
      }
      startTransition(async () => {
        const res = await updateCustomerByAdminAction(form.id, {
          fullName: form.fullName,
          username: form.username,
          email: form.email,
          whatsapp: form.whatsapp,
        });
        if (!res.ok) {
          setError(res.error);
          return;
        }
        setModalMode(null);
        router.refresh();
      });
    }
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Eyebrow className="mb-1">User Management</Eyebrow>
          <h1 className="display text-[clamp(32px,4vw,48px)]">
            Kelola <em>Pelanggan.</em>
          </h1>
          <p className="mt-1 text-xs text-ink-soft">
            Demi keamanan, password pelanggan tidak pernah disimpan dalam bentuk plaintext maupun
            ditampilkan kepada admin.
          </p>
        </div>
        <Button type="button" onClick={openAdd} arrow="+">
          Tambah Pelanggan
        </Button>
      </header>

      <div className="rounded-2xl border border-rose bg-ivory p-4">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Cari nama, username, email, atau nomor WhatsApp..."
          className="w-full rounded-full border border-rose bg-cream px-4 py-2 text-xs focus:border-ink focus:outline-none sm:w-80"
        />
      </div>

      {!ready ? (
        <p className="font-mono text-xs text-ink-soft">Memuat daftar pelanggan...</p>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-rose bg-ivory p-10 text-center text-xs text-ink-soft">
          Belum ada pelanggan terdaftar di database.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-[1.5rem] border border-rose bg-ivory">
          <table className="w-full min-w-[740px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-rose/80 bg-cream/60 font-mono text-[10px] uppercase text-ink-soft">
                <th className="px-4 py-3.5">Pelanggan</th>
                <th className="px-4 py-3.5">Kontak</th>
                <th className="px-4 py-3.5">Pesanan</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-4 py-3.5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-rose/50">
              {filtered.map((user) => {
                const userOrders = orders.filter((o) => o.userId === user.id);
                const spent = userOrders
                  .filter((o) => o.status !== "cancelled")
                  .reduce((sum, o) => sum + o.total, 0);

                return (
                  <tr key={user.id} className="hover:bg-cream/60">
                    <td className="px-4 py-3.5">
                      <p className="font-bold">{user.fullName}</p>
                      <p className="font-mono text-[10px] text-ink-soft">@{user.username}</p>
                    </td>
                    <td className="px-4 py-3.5">
                      <p>{user.email}</p>
                      <p className="text-[11px] text-ink-soft">{user.whatsapp || "—"}</p>
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-mono font-bold">{userOrders.length} pesanan</p>
                      <p className="font-mono text-[10px] text-ink-soft">
                        {formatRupiah(spent)}
                      </p>
                    </td>
                    <td className="px-4 py-3.5">
                      <Badge tone={user.isActive ? "blush" : "brand"}>
                        {user.isActive ? "Aktif" : "Nonaktif"}
                      </Badge>
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <div className="inline-flex gap-3">
                        <button
                          type="button"
                          onClick={() => setSelectedId(user.id)}
                          className="font-bold underline underline-offset-4 hover:text-brand"
                        >
                          Detail
                        </button>
                        <button
                          type="button"
                          onClick={() => openEdit(user)}
                          className="text-ink-soft hover:text-ink"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          disabled={pending}
                          onClick={() => {
                            if (!liveMode) {
                              demoActions.updateProfile(user.id, { isActive: !user.isActive });
                              return;
                            }
                            startTransition(async () => {
                              await updateCustomerByAdminAction(user.id, {
                                isActive: !user.isActive,
                              });
                              router.refresh();
                            });
                          }}
                          className="text-ink-soft hover:text-brand"
                        >
                          {user.isActive ? "Nonaktifkan" : "Aktifkan"}
                        </button>
                        <button
                          type="button"
                          disabled={pending}
                          onClick={() => {
                            if (!window.confirm(`Hapus akun "${user.fullName}"?`)) return;
                            if (!liveMode) {
                              demoActions.deleteCustomer(user.id);
                              if (selectedId === user.id) setSelectedId(null);
                              return;
                            }
                            startTransition(async () => {
                              await deleteCustomerByAdminAction(user.id);
                              if (selectedId === user.id) setSelectedId(null);
                              router.refresh();
                            });
                          }}
                          className="text-brand hover:underline"
                        >
                          Hapus
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Detail Modal */}
      {selected ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedId(null);
          }}
        >
          <div className="max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-[1.75rem] border border-rose bg-cream p-6 shadow-2xl">
            <div className="flex items-start justify-between border-b border-rose/70 pb-4">
              <div>
                <Eyebrow className="mb-1">Detail Pelanggan</Eyebrow>
                <h2 className="text-xl font-bold">{selected.fullName}</h2>
                <p className="font-mono text-xs text-ink-soft">
                  @{selected.username} · Bergabung {formatDateTime(selected.createdAt)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedId(null)}
                className="grid size-8 place-items-center rounded-full border border-rose bg-ivory text-xs"
              >
                ✕
              </button>
            </div>

            <dl className="mt-4 space-y-2 text-xs">
              <div className="flex justify-between">
                <dt className="text-ink-soft">Email</dt>
                <dd className="font-medium">{selected.email}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-ink-soft">WhatsApp</dt>
                <dd className="font-medium">{selected.whatsapp || "—"}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-ink-soft">Status Akun</dt>
                <dd>{selected.isActive ? "Aktif" : "Nonaktif"}</dd>
              </div>
            </dl>

            <div className="mt-5 border-t border-rose/60 pt-4">
              <Eyebrow className="mb-2">Alamat Tersimpan ({selected.addresses.length})</Eyebrow>
              {selected.addresses.length === 0 ? (
                <p className="text-xs text-ink-soft">Belum ada alamat tersimpan.</p>
              ) : (
                <div className="space-y-2">
                  {selected.addresses.map((a) => (
                    <div key={a.id} className="rounded-xl bg-ivory p-3 text-xs">
                      <p className="font-bold">
                        {a.label} {a.isDefault ? "(Utama)" : ""}
                      </p>
                      <p className="mt-0.5 text-ink-soft">
                        {a.address}, Kec. {a.district}, {a.city}, {a.province} {a.postalCode}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      ) : null}

      {/* Add / Edit Modal (NO password field!) */}
      {modalMode ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setModalMode(null);
          }}
        >
          <form
            onSubmit={handleSubmit}
            className="w-full max-w-md rounded-[1.75rem] border border-rose bg-cream p-6 shadow-2xl"
          >
            <Eyebrow className="mb-1">
              {modalMode === "add" ? "Tambah Pelanggan" : "Edit Profil Pelanggan"}
            </Eyebrow>
            <h2 className="text-xl font-bold">
              {modalMode === "add" ? "Data Pelanggan Baru" : form.fullName}
            </h2>

            <div className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-xs font-bold">Nama Lengkap *</label>
                <input
                  type="text"
                  value={form.fullName}
                  onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                  className="w-full rounded-xl border border-rose bg-ivory px-3.5 py-2.5 text-xs focus:border-ink focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold">Username *</label>
                <input
                  type="text"
                  value={form.username}
                  onChange={(e) => setForm({ ...form, username: e.target.value })}
                  className="w-full rounded-xl border border-rose bg-ivory px-3.5 py-2.5 font-mono text-xs focus:border-ink focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold">Email *</label>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="w-full rounded-xl border border-rose bg-ivory px-3.5 py-2.5 text-xs focus:border-ink focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold">Nomor WhatsApp</label>
                <input
                  type="tel"
                  value={form.whatsapp}
                  onChange={(e) => setForm({ ...form, whatsapp: e.target.value })}
                  placeholder="08xxxxxxxxxx"
                  className="w-full rounded-xl border border-rose bg-ivory px-3.5 py-2.5 text-xs focus:border-ink focus:outline-none"
                />
              </div>
              {modalMode === "add" ? (
                <p className="rounded-xl bg-blush-soft px-3 py-2 text-[11px] text-wine">
                  Password tidak dibuat manual oleh admin. Akun pelanggan dibuat melalui halaman
                  Register agar autentikasi tetap aman.
                </p>
              ) : null}
              {error ? <p className="text-xs text-brand">{error}</p> : null}
            </div>

            <div className="mt-6 flex justify-end gap-2 border-t border-rose/60 pt-4">
              <Button type="button" variant="ghost" size="sm" onClick={() => setModalMode(null)}>
                Batal
              </Button>
              <Button type="submit" size="sm" disabled={pending}>
                {pending ? "Menyimpan..." : "Simpan"}
              </Button>
            </div>
          </form>
        </div>
      ) : null}

      <AdminSavingToast pending={pending} pendingLabel="Memperbarui data pelanggan..." />
    </div>
  );
}

