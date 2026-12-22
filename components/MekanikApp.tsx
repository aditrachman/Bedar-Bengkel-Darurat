"use client";

import { useState, useEffect, useRef } from "react";
import { JASA_DASAR, DIAGNOSA_CONTOH, type ItemBiayaMekanik } from "@/lib/mekanik";
import {
  LAYANAN_AWAL,
  bisaTanganiKendaraan,
  filterOrderByKendaraan,
  hitungEstimasiDariLayanan,
  labelLayananKendaraan,
  type Layanan,
  type Mekanik,
  type Order,
} from "@/lib/bengkel";
import { GEJALA, LABEL_KENDARAAN, rupiah, type GejalaId } from "@/lib/gejala";
import { muatDatabase, ubahMekanikApi, ubahOrderApi } from "@/lib/api";
import { PeranNav } from "@/components/PeranNav";
import { KendaraanNav, type FilterKendaraan } from "@/components/KendaraanNav";
import Image from "next/image";

type Status = "daftar" | "order" | "diagnosa" | "bukti";

const MEKANIK_ID = "M-01";

function labelGejala(id: GejalaId) {
  return GEJALA.find((item) => item.id === id)?.label ?? id;
}

// Kecilkan foto bukti sebelum disimpan ke database bersama agar ukuran JSON tetap ringan.
function fileKeDataUrl(file: File, sisiMaks = 900): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Gagal membaca foto."));
    reader.onload = () => {
      const gambar = new window.Image();
      gambar.onerror = () => reject(new Error("Gagal memuat foto."));
      gambar.onload = () => {
        const skala = Math.min(1, sisiMaks / Math.max(gambar.width, gambar.height));
        const kanvas = document.createElement("canvas");
        kanvas.width = Math.max(1, Math.round(gambar.width * skala));
        kanvas.height = Math.max(1, Math.round(gambar.height * skala));
        const konteks = kanvas.getContext("2d");
        if (!konteks) {
          resolve(String(reader.result));
          return;
        }
        konteks.drawImage(gambar, 0, 0, kanvas.width, kanvas.height);
        resolve(kanvas.toDataURL("image/jpeg", 0.72));
      };
      gambar.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function MekanikApp({ showPeranNav = false }: { showPeranNav?: boolean }) {
  const [status, setStatus] = useState<Status>("daftar");
  const [filterKendaraan, setFilterKendaraan] = useState<FilterKendaraan>("semua");
  const [siaga, setSiaga] = useState(true);
  const [orders, setOrders] = useState<Order[]>([]);
  const [mekanik, setMekanik] = useState<Mekanik[]>([]);
  const [layanan, setLayanan] = useState<Layanan[]>(() =>
    LAYANAN_AWAL.map((item) => ({ ...item, motor: { ...item.motor } })),
  );
  const [orderDipilih, setOrderDipilih] = useState<Order | null>(null);
  const [itemBiaya, setItemBiaya] = useState<ItemBiayaMekanik[]>([...JASA_DASAR]);
  const [fotoBukti, setFotoBukti] = useState<File | null>(null);
  const [pesanFoto, setPesanFoto] = useState<string | null>(null);
  const [diagnosaRingkas, setDiagnosaRingkas] = useState(DIAGNOSA_CONTOH.ringkas);
  const [diagnosaCatatan, setDiagnosaCatatan] = useState(DIAGNOSA_CONTOH.catatan);
  const [menyimpan, setMenyimpan] = useState(false);
  const [galatSync, setGalatSync] = useState<string | null>(null);
  const versiDb = useRef<number | undefined>(undefined);

  useEffect(() => {
    let aktif = true;

    async function muat(awal = false) {
      try {
        const data = await muatDatabase(awal ? undefined : versiDb.current);
        if (!aktif || data.unchanged) return;
        versiDb.current = data.version;
        setOrders(data.orders);
        setMekanik(data.mekanik);
        setLayanan(data.layanan);
        setSiaga(data.mekanik.find((item) => item.id === MEKANIK_ID)?.status === "siaga");
        setGalatSync(null);
      } catch {
        if (aktif) setGalatSync("Tidak dapat terhubung ke database lokal.");
      }
    }

    void muat(true);
    const timer = window.setInterval(() => void muat(false), 2000);
    return () => {
      aktif = false;
      window.clearInterval(timer);
    };
  }, []);

  async function toggleSiaga() {
    if (menyimpan) return;
    const baru = !siaga;
    const statusBaru: Mekanik["status"] = baru ? "siaga" : "sibuk";
    setMenyimpan(true);
    try {
      const hasil = await ubahMekanikApi(MEKANIK_ID, { status: statusBaru });
      versiDb.current = hasil.version;
      setSiaga(baru);
      setMekanik((lama) =>
        lama.map((item) => (item.id === MEKANIK_ID ? hasil.mekanik : item)),
      );
      setGalatSync(null);
    } catch {
      setGalatSync("Gagal memperbarui status unit.");
    } finally {
      setMenyimpan(false);
    }
  }

  async function terimaOrder(order: Order) {
    if (menyimpan) return;
    setMenyimpan(true);
    try {
      const hasil = await ubahOrderApi(order.id, {
        status: "diterima",
        mekanikId: MEKANIK_ID,
      });
      versiDb.current = hasil.version;
      setOrders((lama) =>
        lama.map((item) => (item.id === hasil.order.id ? hasil.order : item)),
      );
      setMekanik(hasil.mekanik);
      setSiaga(false);
      setGalatSync(null);

      try {
        const est = hitungEstimasiDariLayanan(order.gejalaId, layanan, order.kendaraan);
        setItemBiaya([
          {
            label: `Panggilan on-site (${LABEL_KENDARAAN[order.kendaraan]})`,
            nilai: est.tarifDasar,
          },
          { label: est.jasa, nilai: est.jasaBiaya },
        ]);
      } catch {
        setItemBiaya([...JASA_DASAR]);
      }

      setOrderDipilih(hasil.order);
      setStatus("order");
    } catch {
      setGalatSync("Gagal menerima order. Coba lagi.");
    } finally {
      setMenyimpan(false);
    }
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

  function hapusFoto() {
    setFotoBukti(null);
    setPesanFoto(null);
  }

  async function selesai() {
    if (menyimpan) return;
    setMenyimpan(true);
    try {
      if (orderDipilih) {
        let fotoBuktiUrl: string | undefined;
        if (fotoBukti) {
          try {
            fotoBuktiUrl = await fileKeDataUrl(fotoBukti);
          } catch {
            fotoBuktiUrl = undefined;
          }
        }

        const totalFinal = itemBiaya.reduce((s, i) => s + i.nilai, 0);
        const hasil = await ubahOrderApi(orderDipilih.id, {
          status: "selesai",
          diagnosa: diagnosaRingkas,
          fotoBuktiUrl,
          total: totalFinal > 0 ? totalFinal : orderDipilih.total,
        });
        versiDb.current = hasil.version;
        setOrders((lama) =>
          lama.map((item) => (item.id === hasil.order.id ? hasil.order : item)),
        );
        setMekanik(hasil.mekanik);
        setSiaga(true);
      } else {
        const hasil = await ubahMekanikApi(MEKANIK_ID, { status: "siaga" });
        versiDb.current = hasil.version;
        setMekanik((lama) =>
          lama.map((item) => (item.id === MEKANIK_ID ? hasil.mekanik : item)),
        );
        setSiaga(true);
      }

      setGalatSync(null);
      setOrderDipilih(null);
      setItemBiaya([...JASA_DASAR]);
      setFotoBukti(null);
      setPesanFoto(null);
      setDiagnosaRingkas(DIAGNOSA_CONTOH.ringkas);
      setDiagnosaCatatan(DIAGNOSA_CONTOH.catatan);
      setStatus("daftar");
    } catch {
      setGalatSync("Gagal mengirim bukti selesai. Coba lagi.");
    } finally {
      setMenyimpan(false);
    }
  }

  const mekanikAktif = mekanik.find((item) => item.id === MEKANIK_ID);
  const orderBaruDidukung = orders.filter(
    (item) =>
      item.status === "baru" &&
      (mekanikAktif ? bisaTanganiKendaraan(mekanikAktif, item.kendaraan) : true),
  );
  const orderMasuk = filterOrderByKendaraan(orderBaruDidukung, filterKendaraan);
  const tidakDidukung =
    filterKendaraan !== "semua" &&
    Boolean(mekanikAktif) &&
    !bisaTanganiKendaraan(mekanikAktif!, filterKendaraan);

  const total = itemBiaya.reduce((s, i) => s + i.nilai, 0);

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col bg-cream text-navy">
      <header className="flex items-center justify-between px-5 pt-6 pb-4">
        <div className="flex items-center gap-3">
          <span className="grid size-10 place-items-center rounded-xl bg-navy text-lg text-white">
            B
          </span>
          <span className="text-sm font-semibold leading-tight">
            Aplikasi Mekanik
          </span>
        </div>
        <span className="rounded-full bg-orange/10 px-3 py-1.5 text-xs font-semibold text-orange">
          Mekanik
        </span>
      </header>

      {showPeranNav && <PeranNav aktif="mekanik" />}

      {galatSync && (
        <div className="mx-5 mb-2 rounded-xl bg-red-600/10 px-3 py-2 text-xs font-medium text-red-700 ring-1 ring-red-600/20">
          {galatSync}
        </div>
      )}

      {status === "daftar" ? (
        <KendaraanNav
          nilai={filterKendaraan}
          onPilih={setFilterKendaraan}
          sertakanSemua
          className="mx-5 mt-1 mb-3"
        />
      ) : (
        <div className="mb-2" />
      )}

      {status === "daftar" && (
        <DaftarOrder
          siaga={siaga}
          onToggleSiaga={() => void toggleSiaga()}
          mekanikAktif={mekanikAktif}
          orders={orderMasuk}
          filterKendaraan={filterKendaraan}
          tidakDidukung={tidakDidukung}
          sibuk={menyimpan}
          onTerima={(order) => void terimaOrder(order)}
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
          order={orderDipilih}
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
          menyimpan={menyimpan}
          onFotoChange={tanganiFoto}
          onHapus={hapusFoto}
          onSelesai={() => void selesai()}
          onKembali={() => setStatus("diagnosa")}
        />
      )}
    </main>
  );
}

function DaftarOrder({
  siaga,
  onToggleSiaga,
  mekanikAktif,
  orders,
  filterKendaraan,
  tidakDidukung,
  sibuk,
  onTerima,
}: {
  siaga: boolean;
  onToggleSiaga: () => void;
  mekanikAktif?: Mekanik;
  orders: Order[];
  filterKendaraan: FilterKendaraan;
  tidakDidukung: boolean;
  sibuk: boolean;
  onTerima: (order: Order) => void;
}) {
  return (
    <section className="flex flex-1 flex-col gap-4 px-5 pb-6">
      <div className="flex items-center justify-between rounded-2xl bg-white p-4 shadow-sm ring-1 ring-navy/5">
        <div className="flex items-center gap-3">
          <span
            className={`grid size-12 place-items-center rounded-full text-xs font-semibold text-white ${
              siaga ? "bg-green-600" : "bg-navy/40"
            }`}
          >
            {siaga ? "Siaga" : "Sibuk"}
          </span>
          <div>
            <p className="text-sm font-semibold">Status Unit</p>
            <p className="text-xs text-navy/55">
              {mekanikAktif
                ? `Unit ${mekanikAktif.unitKode} · ${mekanikAktif.plat}`
                : "Unit B-03 · AA 1234 XX"}
            </p>
            {mekanikAktif && (
              <p className="mt-0.5 text-[11px] font-medium text-navy/45">
                Layanan: {labelLayananKendaraan(mekanikAktif.layananKendaraan)}
              </p>
            )}
          </div>
        </div>
        <button
          type="button"
          disabled={sibuk}
          onClick={onToggleSiaga}
          className={`shrink-0 rounded-xl px-4 py-2 text-xs font-semibold transition disabled:opacity-60 ${
            siaga ? "bg-navy/10 text-navy" : "bg-orange text-navy"
          }`}
        >
          {siaga ? "Ubah ke Sibuk" : "Ubah ke Siaga"}
        </button>
      </div>

      <h2 className="text-xl font-bold">Order Masuk</h2>

      {orders.length === 0 ? (
        <div className="flex flex-1 items-center justify-center rounded-2xl bg-white p-6 text-center text-sm text-navy/50 ring-1 ring-navy/5">
          {tidakDidukung
            ? `Unit kamu belum diatur untuk menangani order ${LABEL_KENDARAAN[filterKendaraan as "mobil" | "motor"]}.`
            : "Tidak ada order masuk saat ini."}
        </div>
      ) : (
        <div className="space-y-3">
          {orders.map((order) => (
            <button
              key={order.id}
              type="button"
              disabled={sibuk}
              onClick={() => onTerima(order)}
              className="w-full rounded-2xl bg-white p-4 text-left shadow-sm ring-1 ring-navy/5 transition hover:ring-navy/20 disabled:opacity-60"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-semibold">{labelGejala(order.gejalaId)}</p>
                    <span className="rounded-full bg-navy/5 px-2 py-0.5 text-[10px] font-semibold text-navy/70">
                      {LABEL_KENDARAAN[order.kendaraan]}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-navy/55">{order.lokasi}</p>
                </div>
                <div className="shrink-0 text-right">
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
  order: Order;
  onBuatDiagnosa: () => void;
  onKembali: () => void;
}) {
  return (
    <section className="flex flex-1 flex-col gap-4 px-5 pb-6">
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
          <path
            d="M60 118 C 110 92, 170 96, 215 66 S 280 44, 310 48"
            fill="none"
            stroke="#10203C"
            strokeWidth="3"
            strokeDasharray="7 5"
          />
          <circle cx="310" cy="48" r="7" fill="#F97316" />
          <circle cx="60" cy="118" r="5" fill="#10203C" />
        </svg>
      </div>

      <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-navy/5">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs text-navy/55">Gejala: {labelGejala(order.gejalaId)}</p>
          <span className="rounded-full bg-navy/5 px-2.5 py-0.5 text-[11px] font-semibold text-navy">
            {LABEL_KENDARAAN[order.kendaraan]}
          </span>
        </div>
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
          <div className="relative mt-2 aspect-video w-full overflow-hidden rounded-xl ring-1 ring-navy/10">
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
  order,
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
  order: Order | null;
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
    <section className="flex flex-1 flex-col gap-4 px-5 pb-6">
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-2xl font-bold">Input Diagnosa</h1>
        {order && (
          <span className="rounded-full bg-navy/5 px-3 py-1 text-xs font-semibold text-navy">
            {LABEL_KENDARAAN[order.kendaraan]}
          </span>
        )}
      </div>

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
            <div key={i} className="flex min-w-0 items-center gap-2">
              <input
                type="text"
                value={item.label}
                onChange={(e) => {
                  const arr = [...itemBiaya];
                  arr[i] = { ...arr[i], label: e.target.value };
                  setItemBiaya(arr);
                }}
                className="min-w-0 flex-1 rounded-xl border border-navy/20 bg-cream px-3 py-2 text-sm"
              />
              <input
                type="number"
                value={item.nilai}
                onChange={(e) => {
                  const arr = [...itemBiaya];
                  arr[i] = { ...arr[i], nilai: Number(e.target.value) || 0 };
                  setItemBiaya(arr);
                }}
                className="w-24 shrink-0 rounded-xl border border-navy/20 bg-cream px-2 py-2 text-right text-sm"
              />
              <button
                type="button"
                onClick={() => setItemBiaya(itemBiaya.filter((_, j) => j !== i))}
                className="grid size-8 shrink-0 place-items-center rounded-lg text-navy/45 transition hover:bg-red-50 hover:text-red-600"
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
  menyimpan,
  onFotoChange,
  onHapus,
  onSelesai,
  onKembali,
}: {
  fotoBukti: File | null;
  pesanFoto: string | null;
  menyimpan: boolean;
  onFotoChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onHapus: () => void;
  onSelesai: () => void;
  onKembali: () => void;
}) {
  return (
    <section className="flex flex-1 flex-col gap-4 px-5 pb-6">
      <h1 className="text-2xl font-bold">Bukti Selesai</h1>

      <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-navy/5">
        <p className="text-xs text-navy/55">Unggah foto hasil perbaikan</p>
        <input
          key={fotoBukti ? "terisi" : "kosong"}
          type="file"
          accept="image/*"
          onChange={onFotoChange}
          className="hidden"
          id="foto-bukti"
        />
        {fotoBukti ? (
          <div className="mt-3 flex items-center justify-between gap-3">
            <p className="truncate text-sm font-medium">{fotoBukti.name}</p>
            <button
              type="button"
              onClick={onHapus}
              className="text-xs font-semibold text-orange"
            >
              Hapus
            </button>
          </div>
        ) : (
          <label
            htmlFor="foto-bukti"
            className="mt-3 block w-full cursor-pointer rounded-xl border border-dashed border-navy/25 bg-cream/60 p-4 text-left"
          >
            <span className="text-sm font-semibold">Tambah foto hasil perbaikan</span>
            <span className="mt-1 block text-xs text-navy/55">Maksimal 5 MB, JPG atau PNG</span>
          </label>
        )}
        {pesanFoto && (
          <p role="alert" className="mt-2 text-xs font-medium text-red-600">
            {pesanFoto}
          </p>
        )}
      </div>

      <div className="mt-auto space-y-2 pt-2">
        <button
          type="button"
          onClick={onSelesai}
          disabled={!fotoBukti || menyimpan}
          className="w-full rounded-2xl bg-orange py-3.5 text-sm font-semibold text-navy disabled:cursor-not-allowed disabled:bg-navy/15 disabled:text-navy/40"
        >
          {menyimpan ? "Mengirim…" : "Selesai & Kirim ke Pelanggan"}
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
