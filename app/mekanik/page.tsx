"use client";

import { useState, useEffect } from "react";
import { ORDERS_CONTOH, JASA_DASAR, DIAGNOSA_CONTOH, ambilStatusSiaga, simpanStatusSiaga, type OrderMasuk, type ItemBiayaMekanik } from "@/lib/mekanik";
import { rupiah } from "@/lib/gejala";
import Image from "next/image";

type Status = "daftar" | "order" | "diagnosa" | "bukti";

export default function MekanikPage() {
  const [status, setStatus] = useState<Status>("daftar");
  const [siaga, setSiaga] = useState(true);
  const [orderDipilih, setOrderDipilih] = useState<OrderMasuk | null>(null);
  const [itemBiaya, setItemBiaya] = useState<ItemBiayaMekanik[]>([...JASA_DASAR]);
  const [fotoBukti, setFotoBukti] = useState<File | null>(null);
  const [pesanFoto, setPesanFoto] = useState<string | null>(null);
  const [diagnosaRingkas, setDiagnosaRingkas] = useState(DIAGNOSA_CONTOH.ringkas);
  const [diagnosaCatatan, setDiagnosaCatatan] = useState(DIAGNOSA_CONTOH.catatan);

  useEffect(() => {
    setSiaga(ambilStatusSiaga());
  }, []);

  function toggleSiaga() {
    const baru = !siaga;
    setSiaga(baru);
    simpanStatusSiaga(baru);
  }

  function terimaOrder(order: OrderMasuk) {
    setOrderDipilih(order);
    setStatus("order");
  }

  function buatDiagnosa() {
    setStatus("diagnosa");
  }

  function simpanDiagnosa() {
    setStatus("bukti");
  }

  function validasiFoto(file: File): string | null {
    if (!file.type.startsWith("image/")) return "File harus berupa gambar (JPG atau PNG).";
    if (file.size > 5 * 1024 * 1024) return "Ukuran foto maksimal 5 MB.";
    return null;
  }

  function tanganiFoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const salah = validasiFoto(file);
    setPesanFoto(salah);
    setFotoBukti(salah ? null : file);
  }

  function selesai() {
    setOrderDipilih(null);
    setItemBiaya([...JASA_DASAR]);
    setFotoBukti(null);
    setPesanFoto(null);
    setDiagnosaRingkas(DIAGNOSA_CONTOH.ringkas);
    setDiagnosaCatatan(DIAGNOSA_CONTOH.catatan);
    setStatus("daftar");
  }

  const total = itemBiaya.reduce((s, i) => s + i.nilai, 0);

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col bg-cream text-navy">
      <header className="flex items-center justify-between px-5 pt-6 pb-4 border-b border-navy/10">
        <div className="flex items-center gap-3">
          <span className="grid size-10 place-items-center rounded-xl bg-navy text-lg text-white">
            B
          </span>
          <span className="text-sm font-semibold leading-tight">
            Aplikasi Mekanik
          </span>
        </div>
      </header>

      {status === "daftar" && (
        <DaftarOrder
          siaga={siaga}
          onToggleSiaga={toggleSiaga}
          orders={ORDERS_CONTOH}
          onTerima={terimaOrder}
        />
      )}

      {status === "order" && orderDipilih && (
        <DetailOrder
          order={orderDipilih}
          onBuatDiagnosa={buatDiagnosa}
          onKembali={() => setStatus("daftar")}
        />
      )}

      {status === "diagnosa" && (
        <FormDiagnosa
          itemBiaya={itemBiaya}
          setItemBiaya={setItemBiaya}
          total={total}
          diagnosaRingkas={diagnosaRingkas}
          setDiagnosaRingkas={setDiagnosaRingkas}
          diagnosaCatatan={diagnosaCatatan}
          setDiagnosaCatatan={setDiagnosaCatatan}
          onSimpan={simpanDiagnosa}
          onKembali={() => setStatus("order")}
        />
      )}

      {status === "bukti" && (
        <FormBukti
          fotoBukti={fotoBukti}
          pesanFoto={pesanFoto}
          onFotoChange={tanganiFoto}
          onSelesai={selesai}
          onKembali={() => setStatus("diagnosa")}
        />
      )}
    </main>
  );
}

function DaftarOrder({
  siaga,
  onToggleSiaga,
  orders,
  onTerima,
}: {
  siaga: boolean;
  onToggleSiaga: () => void;
  orders: OrderMasuk[];
  onTerima: (order: OrderMasuk) => void;
}) {
  return (
    <section className="flex flex-1 flex-col gap-4 px-5">
      <div className="flex items-center justify-between rounded-2xl bg-white p-4 shadow-sm ring-1 ring-navy/5">
        <div className="flex items-center gap-3">
          <span className={`grid size-12 place-items-center rounded-full text-white font-semibold ${
            siaga ? "bg-green-600" : "bg-navy/40"
          }`}>
            {siaga ? "Siaga" : "Sibuk"}
          </span>
          <div>
            <p className="text-sm font-semibold">Status Unit</p>
            <p className="text-xs text-navy/55">Minibus B-03 · Plat AA 1234 XX</p>
          </div>
        </div>
        <button
          type="button"
          onClick={onToggleSiaga}
          className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
            siaga ? "bg-navy/10 text-navy" : "bg-orange text-navy"
          }`}
        >
          {siaga ? "Ubah ke Sibuk" : "Ubah ke Siaga"}
        </button>
      </div>

      <h2 className="text-xl font-bold">Order Masuk</h2>

      {orders.length === 0 ? (
        <div className="flex-1 flex items-center justify-center text-navy/50">
          Tidak ada order masuk saat ini.
        </div>
      ) : (
        <div className="space-y-3">
          {orders.map((order) => (
            <button
              key={order.id}
              type="button"
              onClick={() => onTerima(order)}
              className="w-full text-left rounded-2xl bg-white p-4 shadow-sm ring-1 ring-navy/5 hover:ring-navy/20 transition"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold">{order.gejala}</p>
                  <p className="mt-1 text-xs text-navy/55">{order.lokasi}</p>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-lg font-bold">{order.jarakKm} km</p>
                  <p className="text-xs text-navy/55">± {order.etaMenit} menit</p>
                </div>
              </div>
              <div className="mt-3 flex items-center justify-between text-[11px] text-navy/45">
                <span>{order.waktu}</span>
                <span className="font-semibold text-orange">Terima & Navigasi</span>
              </div>
            </button>
          ))}
        </div>
      )}
    </section>
  );
}

function DetailOrder({
  order,
  onBuatDiagnosa,
  onKembali,
}: {
  order: OrderMasuk;
  onBuatDiagnosa: () => void;
  onKembali: () => void;
}) {
  return (
    <section className="flex flex-1 flex-col gap-4 px-5">
      <div className="rounded-2xl bg-navy px-4 py-3 text-sm font-semibold text-white">
        Order diterima · Menuju lokasi
      </div>

      <div className="relative h-36 overflow-hidden rounded-2xl bg-[#EDE7DC] ring-1 ring-navy/5">
        <svg viewBox="0 0 360 144" className="absolute inset-0 h-full w-full" aria-hidden="true">
          <rect width="360" height="144" fill="#EDE7DC" />
          <path d="M-10 40 H370" stroke="#F7F3EC" strokeWidth="14" />
          <path d="M120 -10 V154" stroke="#F7F3EC" strokeWidth="12" />
          <path d="M250 -10 V154" stroke="#F7F3EC" strokeWidth="10" />
          <rect x="20" y="66" width="70" height="34" rx="6" fill="#D8E4D0" />
          <rect x="150" y="10" width="80" height="22" rx="5" fill="#D8E4D0" />
          <rect x="270" y="90" width="70" height="40" rx="6" fill="#D8E4D0" />
          <path d="M60 118 C 110 92, 170 96, 215 66 S 280 44, 310 48" fill="none" stroke="#10203C" strokeWidth="3" strokeDasharray="7 5" />
          <circle cx="310" cy="48" r="7" fill="#F97316" />
          <circle cx="60" cy="118" r="5" fill="#10203C" />
        </svg>
      </div>

      <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-navy/5">
        <p className="text-xs text-navy/55">Gejala: {order.gejala}</p>
        <p className="mt-1 text-xs text-navy/55">Lokasi: {order.lokasi}</p>
        <div className="mt-3 flex items-center justify-between text-sm">
          <span className="text-navy/60">Jarak</span>
          <span className="font-semibold">{order.jarakKm} km</span>
        </div>
        <div className="flex items-center justify-between text-sm">
          <span className="text-navy/60">ETA</span>
          <span className="font-semibold">± {order.etaMenit} menit</span>
        </div>
      </div>

      {order.fotoUrl && (
        <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-navy/5">
          <p className="text-xs text-navy/55">Foto dari pelanggan</p>
          <div className="mt-2 relative w-full aspect-video rounded-xl overflow-hidden ring-1 ring-navy/10">
            <Image
              src={order.fotoUrl}
              alt="Foto kerusakan"
              fill
              className="object-cover"
              sizes="100vw"
            />
          </div>
        </div>
      )}

      <div className="mt-auto space-y-2 pt-2">
        <button
          type="button"
          onClick={onBuatDiagnosa}
          className="w-full rounded-2xl bg-orange py-3.5 text-sm font-semibold text-navy"
        >
          Buat Diagnosa & Rincian Biaya
        </button>
        <button
          type="button"
          onClick={onKembali}
          className="w-full rounded-2xl border border-navy/15 py-3.5 text-sm font-semibold"
        >
          Kembali ke Daftar
        </button>
      </div>
    </section>
  );
}

function FormDiagnosa({
  itemBiaya,
  setItemBiaya,
  total,
  diagnosaRingkas,
  setDiagnosaRingkas,
  diagnosaCatatan,
  setDiagnosaCatatan,
  onSimpan,
  onKembali,
}: {
  itemBiaya: ItemBiayaMekanik[];
  setItemBiaya: React.Dispatch<React.SetStateAction<ItemBiayaMekanik[]>>;
  total: number;
  diagnosaRingkas: string;
  setDiagnosaRingkas: (v: string) => void;
  diagnosaCatatan: string;
  setDiagnosaCatatan: (v: string) => void;
  onSimpan: () => void;
  onKembali: () => void;
}) {
  return (
    <section className="flex flex-1 flex-col gap-4 px-5">
      <h1 className="text-2xl font-bold">Input Diagnosa</h1>

      <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-navy/5">
        <label className="block text-sm font-medium">Hasil diagnosa (ringkas)</label>
        <input
          type="text"
          value={diagnosaRingkas}
          onChange={(e) => setDiagnosaRingkas(e.target.value)}
          className="mt-1 w-full rounded-xl border border-navy/20 bg-cream px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange"
          placeholder="Contoh: Ban dalam sobek, katup rusak"
        />
        <label className="mt-3 block text-sm font-medium">Catatan tambahan</label>
        <textarea
          value={diagnosaCatatan}
          onChange={(e) => setDiagnosaCatatan(e.target.value)}
          rows={3}
          className="mt-1 w-full rounded-xl border border-navy/20 bg-cream px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange"
          placeholder="Catatan untuk pelanggan..."
        />
      </div>

      <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-navy/5">
        <h2 className="text-sm font-semibold">Rincian biaya</h2>
        <div className="mt-2 space-y-2">
          {itemBiaya.map((item, i) => (
            <div key={i} className="flex items-center gap-2">
              <input
                type="text"
                value={item.label}
                onChange={(e) => {
                  const arr = [...itemBiaya];
                  arr[i] = { ...arr[i], label: e.target.value };
                  setItemBiaya(arr);
                }}
                className="flex-1 rounded-xl border border-navy/20 bg-cream px-3 py-2 text-sm"
              />
              <input
                type="number"
                value={item.nilai}
                onChange={(e) => {
                  const arr = [...itemBiaya];
                  arr[i] = { ...arr[i], nilai: Number(e.target.value) || 0 };
                  setItemBiaya(arr);
                }}
                className="w-28 rounded-xl border border-navy/20 bg-cream px-3 py-2 text-sm text-right"
              />
              <button
                type="button"
                onClick={() => setItemBiaya(itemBiaya.filter((_, j) => j !== i))}
                className="text-navy/45 hover:text-red-600"
                aria-label="Hapus"
              >
                ✕
              </button>
            </div>
          ))}
          <button
            type="button"
            onClick={() => setItemBiaya([...itemBiaya, { label: "Jasa tambahan", nilai: 0 }])}
            className="w-full rounded-xl border border-dashed border-navy/25 py-2 text-sm font-medium text-navy/60"
          >
            + Tambah item
          </button>
        </div>
        <div className="mt-3 flex items-center justify-between border-t border-navy/10 pt-3">
          <span className="text-sm font-semibold">Total</span>
          <span className="text-xl font-bold">{rupiah(total)}</span>
        </div>
      </div>

      <div className="mt-auto space-y-2 pt-2">
        <button
          type="button"
          onClick={onSimpan}
          className="w-full rounded-2xl bg-orange py-3.5 text-sm font-semibold text-navy"
        >
          Simpan & Lanjut bukti selesai
        </button>
        <button
          type="button"
          onClick={onKembali}
          className="w-full rounded-2xl border border-navy/15 py-3.5 text-sm font-semibold"
        >
          Kembali
        </button>
      </div>
    </section>
  );
}

function FormBukti({
  fotoBukti,
  pesanFoto,
  onFotoChange,
  onSelesai,
  onKembali,
}: {
  fotoBukti: File | null;
  pesanFoto: string | null;
  onFotoChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onSelesai: () => void;
  onKembali: () => void;
}) {
  return (
    <section className="flex flex-1 flex-col gap-4 px-5">
      <h1 className="text-2xl font-bold">Bukti Selesai</h1>

      <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-navy/5">
        <p className="text-xs text-navy/55">Unggah foto hasil perbaikan</p>
        <input
          type="file"
          accept="image/*"
          onChange={onFotoChange}
          className="mt-2 hidden"
          id="foto-bukti"
        />
        {fotoBukti ? (
          <div className="mt-3 flex items-center justify-between gap-3">
            <p className="truncate text-sm font-medium">{fotoBukti.name}</p>
            <button
              type="button"
              onClick={() => onFotoChange({ currentTarget: { files: [] } } as unknown as React.ChangeEvent<HTMLInputElement>)}
              className="text-xs font-semibold text-orange"
            >
              Hapus
            </button>
          </div>
        ) : (
          <label htmlFor="foto-bukti" className="mt-3 w-full cursor-pointer">
            <button type="button" className="w-full rounded-xl border border-dashed border-navy/25 bg-cream/60 p-4 text-left">
              <span className="text-sm font-semibold">Tambah foto hasil perbaikan</span>
              <span className="mt-1 block text-xs text-navy/55">Maksimal 5 MB, JPG atau PNG</span>
            </button>
          </label>
        )}
        {pesanFoto && <p role="alert" className="mt-2 text-xs font-medium text-red-600">{pesanFoto}</p>}
      </div>

      <div className="mt-auto space-y-2 pt-2">
        <button
          type="button"
          onClick={onSelesai}
          disabled={!fotoBukti}
          className="w-full rounded-2xl bg-orange py-3.5 text-sm font-semibold text-navy disabled:cursor-not-allowed disabled:bg-navy/15 disabled:text-navy/40"
        >
          Selesai & Kirim ke Pelanggan
        </button>
        <button
          type="button"
          onClick={onKembali}
          className="w-full rounded-2xl border border-navy/15 py-3.5 text-sm font-semibold"
        >
          Kembali
        </button>
      </div>
    </section>
  );
}