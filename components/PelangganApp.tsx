"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import {
  GEJALA,
  LABEL_KENDARAAN,
  LOKASI,
  UNIT_TERDEKAT,
  rupiah,
  validasiFoto,
  type GejalaId,
  type KendaraanId,
} from "@/lib/gejala";
import {
  LAYANAN_AWAL,
  ambilIdOrderPelanggan,
  cariOrder,
  hapusIdOrderPelanggan,
  hitungEstimasiDariLayanan,
  simpanIdOrderPelanggan,
  type Layanan,
  type Mekanik,
  type Order,
} from "@/lib/bengkel";
import { buatOrderApi, muatDatabase, ubahOrderApi } from "@/lib/api";
import { PeranNav } from "@/components/PeranNav";
import { KendaraanNav } from "@/components/KendaraanNav";

type Langkah = "triage" | "estimasi" | "pesan";

export function PelangganApp({ showPeranNav = false }: { showPeranNav?: boolean }) {
  const [langkah, setLangkah] = useState<Langkah>("triage");
  const [kendaraan, setKendaraan] = useState<KendaraanId>("mobil");
  const [gejala, setGejala] = useState<GejalaId | null>(null);
  const [namaFoto, setNamaFoto] = useState<string | null>(null);
  const [pesanFoto, setPesanFoto] = useState<string | null>(null);
  const [layanan, setLayanan] = useState<Layanan[]>(() =>
    LAYANAN_AWAL.map((item) => ({ ...item, motor: { ...item.motor } })),
  );
  const [mekanik, setMekanik] = useState<Mekanik[]>([]);
  const [orderAktif, setOrderAktif] = useState<Order | null>(null);
  const [menyimpan, setMenyimpan] = useState(false);
  const [galatSync, setGalatSync] = useState<string | null>(null);
  const inputFoto = useRef<HTMLInputElement>(null);
  const versiDb = useRef<number | undefined>(undefined);
  const orderAktifIdRef = useRef<string | null>(null);

  useEffect(() => {
    orderAktifIdRef.current = orderAktif?.id ?? null;
  }, [orderAktif?.id]);

  useEffect(() => {
    let aktif = true;

    async function sinkron(awal = false) {
      try {
        const data = await muatDatabase(awal ? undefined : versiDb.current);
        if (!aktif || data.unchanged) return;
        versiDb.current = data.version;
        setLayanan(data.layanan);
        setMekanik(data.mekanik);
        setGalatSync(null);

        const idDipantau = awal ? ambilIdOrderPelanggan() : orderAktifIdRef.current;
        if (idDipantau) {
          const order = cariOrder(data.orders, idDipantau);
          if (order && (awal ? order.status !== "dibatalkan" : true)) {
            setOrderAktif(order);
            if (awal) {
              setKendaraan(order.kendaraan);
              setGejala(order.gejalaId);
              setLangkah("pesan");
            }
          } else if (awal) {
            hapusIdOrderPelanggan();
          }
        }
      } catch {
        if (aktif) setGalatSync("Tidak dapat terhubung ke database lokal.");
      }
    }

    void sinkron(true);
    const timer = window.setInterval(() => void sinkron(false), 2000);
    return () => {
      aktif = false;
      window.clearInterval(timer);
    };
  }, []);

  const estimasi = useMemo(
    () => (gejala ? hitungEstimasiDariLayanan(gejala, layanan, kendaraan) : null),
    [gejala, layanan, kendaraan],
  );
  const gejalaAktif = GEJALA.find((item) => item.id === gejala);

  const mekanikAktif = orderAktif?.mekanikId
    ? mekanik.find((item) => item.id === orderAktif.mekanikId)
    : undefined;

  const posisi: "bengkel" | "jalan" | "lokasi" =
    orderAktif?.status === "baru"
      ? "bengkel"
      : orderAktif?.status === "diterima"
        ? "jalan"
        : orderAktif
          ? "lokasi"
          : "jalan";

  const tahap =
    orderAktif?.status === "baru"
      ? 0
      : orderAktif?.status === "diterima"
        ? 1
        : orderAktif?.status === "dikerjakan"
          ? 2
          : orderAktif?.status === "selesai"
            ? 3
            : 0;

  function pilihGejala(id: GejalaId) {
    setGejala(id);
  }

  function ambilFoto(file: File | undefined) {
    if (!file) return;
    const salah = validasiFoto(file);
    setPesanFoto(salah);
    setNamaFoto(salah ? null : file.name);
  }

  function resetPesanan() {
    hapusIdOrderPelanggan();
    setOrderAktif(null);
    setLangkah("triage");
    setGejala(null);
    setNamaFoto(null);
    setPesanFoto(null);
  }

  async function bukaEstimasi() {
    if (!gejala) return;
    try {
      const data = await muatDatabase();
      if (!data.unchanged) {
        versiDb.current = data.version;
        setLayanan(data.layanan);
        setMekanik(data.mekanik);
      }
      setGalatSync(null);
    } catch {
      setGalatSync("Memakai tarif terakhir (gagal menyegarkan database).");
    }
    setLangkah("estimasi");
  }

  async function batalkan() {
    if (!orderAktif || menyimpan) return;
    setMenyimpan(true);
    try {
      const hasil = await ubahOrderApi(orderAktif.id, { status: "dibatalkan" });
      versiDb.current = hasil.version;
      setMekanik(hasil.mekanik);
      setGalatSync(null);
      resetPesanan();
    } catch {
      setGalatSync("Gagal membatalkan pesanan. Coba lagi.");
    } finally {
      setMenyimpan(false);
    }
  }

  async function pesanSekarang() {
    if (!gejala || !estimasi || menyimpan) return;
    setMenyimpan(true);

    const sekarang = new Date();
    const waktu = `${String(sekarang.getHours()).padStart(2, "0")}:${String(
      sekarang.getMinutes(),
    ).padStart(2, "0")}`;
    const order: Order = {
      id: `ORD-${String(sekarang.getTime()).slice(-6)}`,
      pelanggan: "Pelanggan Baru",
      kendaraan,
      gejalaId: gejala,
      lokasi: LOKASI,
      jarakKm: UNIT_TERDEKAT.jarakKm,
      etaMenit: UNIT_TERDEKAT.etaMenit,
      status: "baru",
      mekanikId: null,
      total: estimasi.skenarioTerburuk,
      waktu,
    };

    try {
      const hasil = await buatOrderApi(order);
      versiDb.current = hasil.version;
      simpanIdOrderPelanggan(hasil.order.id);
      setOrderAktif(hasil.order);
      setGalatSync(null);
      setLangkah("pesan");
    } catch {
      setGalatSync("Gagal mengirim pesanan ke database. Coba lagi.");
    } finally {
      setMenyimpan(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col bg-cream text-navy">
      <header className="flex items-center justify-between px-5 pt-6 pb-4">
        <div className="flex items-center gap-3">
          <span className="grid size-10 place-items-center rounded-xl bg-navy text-lg text-white">
            B
          </span>
          <span className="text-sm font-semibold leading-tight">
            Bengkel Darurat
            <br />
            Berjalan
          </span>
        </div>
        {langkah === "estimasi" ? (
          <button
            type="button"
            onClick={() => setLangkah("triage")}
            className="rounded-full border border-navy/15 px-3 py-1.5 text-xs font-medium"
          >
            Kembali
          </button>
        ) : (
          <span className="rounded-full bg-orange/10 px-3 py-1.5 text-xs font-semibold text-orange">
            Pelanggan
          </span>
        )}
      </header>

      {showPeranNav && <PeranNav aktif="pelanggan" />}

      {galatSync && (
        <div className="mx-5 mb-2 rounded-xl bg-red-600/10 px-3 py-2 text-xs font-medium text-red-700 ring-1 ring-red-600/20">
          {galatSync}
        </div>
      )}

      {showPeranNav && <div className="mb-2" />}

      {langkah === "triage" && (
        <section className="flex flex-1 flex-col gap-4 px-5 pb-4">
          <Peta />

          <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-navy/5">
            <p className="text-xs font-medium text-navy/50">Lokasi contoh dari GPS</p>
            <p className="mt-1 text-sm font-semibold">{LOKASI}</p>
          </div>

          <div>
            <h1 className="text-2xl font-bold leading-snug">
              Apa yang terjadi pada kendaraanmu?
            </h1>
            <p className="mt-1 text-sm text-navy/60">
              Cukup pilih yang paling mirip. Tidak perlu istilah teknis.
            </p>
            <KendaraanNav
              nilai={kendaraan}
              onPilih={setKendaraan}
              className="mt-3"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            {GEJALA.map((item) => {
              const aktif = item.id === gejala;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={aktif}
                  onClick={() => pilihGejala(item.id)}
                  className={`rounded-2xl p-4 text-left ring-1 transition ${
                    aktif
                      ? "bg-orange/10 ring-2 ring-orange"
                      : "bg-white ring-navy/10 hover:ring-navy/30"
                  }`}
                >
                  <span className="text-sm font-semibold">{item.label}</span>
                  <span className="mt-1 block text-xs text-navy/55">{item.detail}</span>
                </button>
              );
            })}
          </div>

          <input
            ref={inputFoto}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => ambilFoto(e.target.files?.[0])}
          />

          <div className="rounded-2xl bg-white p-4">
            {namaFoto ? (
              <div className="flex items-center justify-between gap-3">
                <p className="truncate text-sm font-medium">{namaFoto}</p>
                <button
                  type="button"
                  onClick={() => {
                    setNamaFoto(null);
                    setPesanFoto(null);
                    if (inputFoto.current) inputFoto.current.value = "";
                  }}
                  className="text-xs font-semibold text-orange"
                >
                  Hapus
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => inputFoto.current?.click()}
                className="w-full text-left"
              >
                <span className="text-sm font-semibold">Tambah 1 foto kendaraan</span>
                <span className="mt-1 block text-xs text-navy/55">
                  Membantu mekanik menyiapkan perkakas
                </span>
              </button>
            )}
            {pesanFoto && (
              <p role="alert" className="mt-2 text-xs font-medium text-red-600">
                {pesanFoto}
              </p>
            )}
          </div>
        </section>
      )}

      {langkah === "estimasi" && estimasi && gejalaAktif && (
        <section className="flex flex-1 flex-col gap-4 px-5 pb-4">
          <Peta />

          <div className="flex items-center justify-between rounded-2xl bg-navy px-4 py-3 text-white">
            <div>
              <p className="text-xs text-white/60">Perkiraan tiba</p>
              <p className="text-2xl font-bold">± {UNIT_TERDEKAT.etaMenit} menit</p>
            </div>
            <div className="text-right">
              <p className="text-xs text-white/60">Unit terdekat</p>
              <p className="text-sm font-semibold">{UNIT_TERDEKAT.jarakKm} km</p>
            </div>
          </div>

          <div className="flex items-center justify-between gap-3">
            <h2 className="text-xl font-bold">{gejalaAktif.label}</h2>
            <span className="rounded-full bg-navy/5 px-3 py-1 text-xs font-semibold text-navy">
              {LABEL_KENDARAAN[kendaraan]}
            </span>
          </div>

          <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-navy/5">
            <Baris label="Panggilan darurat on-site" nilai={rupiah(estimasi.tarifDasar)} />
            <Baris label={estimasi.jasa} nilai={rupiah(estimasi.jasaBiaya)} />
            <div className="mt-3 flex items-center justify-between border-t border-navy/10 pt-3">
              <span className="text-sm font-semibold">Perkiraan awal</span>
              <span className="text-lg font-bold">{rupiah(estimasi.skenarioTerburuk)}</span>
            </div>
          </div>
        </section>
      )}

      {langkah === "pesan" && orderAktif && (
        <section className="flex flex-1 flex-col gap-4 px-5 pb-4">
          <div className="flex items-center justify-between rounded-2xl bg-navy px-4 py-3 text-sm font-semibold text-white">
            <span>
              {orderAktif.status === "baru" && "Menunggu bengkel menerima order"}
              {orderAktif.status === "diterima" && "Mekanik dalam perjalanan"}
              {orderAktif.status === "dikerjakan" && "Mekanik sudah tiba & mengerjakan"}
              {orderAktif.status === "selesai" && "Pekerjaan selesai · bukti terkirim"}
              {orderAktif.status === "dibatalkan" && "Pesanan dibatalkan"}
            </span>
            <span className="shrink-0 rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-semibold">
              {LABEL_KENDARAAN[orderAktif.kendaraan]}
            </span>
          </div>

          <Peta posisi={posisi} />

          <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-navy/5">
            <div className="flex items-end justify-between">
              <div>
                <p className="text-xs text-navy/55">
                  {orderAktif.status === "selesai"
                    ? "Total dibayar"
                    : orderAktif.status === "dikerjakan"
                      ? "Pekerjaan"
                      : orderAktif.status === "dibatalkan"
                        ? "Status"
                        : "Mekanik tiba dalam"}
                </p>
                <p className="text-3xl font-bold">
                  {orderAktif.status === "selesai"
                    ? rupiah(orderAktif.total)
                    : orderAktif.status === "dikerjakan"
                      ? "On-site"
                      : orderAktif.status === "dibatalkan"
                        ? "Dibatalkan"
                        : `${orderAktif.etaMenit} menit`}
                </p>
              </div>
              <p className="text-right text-xs text-navy/55">
                {orderAktif.jarakKm} km
                <span className="mt-1 block text-sm font-semibold text-navy">
                  {orderAktif.status === "baru"
                    ? "Menunggu konfirmasi"
                    : orderAktif.status === "diterima"
                      ? "Dalam perjalanan"
                      : orderAktif.status === "dikerjakan"
                        ? "Dikerjakan"
                        : orderAktif.status === "dibatalkan"
                          ? "Dibatalkan"
                          : "Selesai"}
                </span>
              </p>
            </div>
            <ol className="mt-4 flex justify-between border-t border-navy/10 pt-3 text-[11px]">
              {["Dipesan", "Dalam perjalanan", "Tiba di lokasi"].map((label, i) => (
                <li key={label} className={i <= tahap ? "font-semibold text-navy" : "text-navy/40"}>
                  {label}
                </li>
              ))}
            </ol>
          </div>

          {mekanikAktif ? (
            <div className="flex items-center gap-3 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-navy/5">
              <span className="grid size-10 place-items-center rounded-full bg-cream font-semibold">
                {mekanikAktif.nama.charAt(0)}
              </span>
              <div>
                <p className="text-sm font-semibold">{mekanikAktif.nama}</p>
                <p className="text-xs text-navy/55">
                  Unit {mekanikAktif.unitKode} · Plat {mekanikAktif.plat}
                </p>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl bg-white p-4 text-sm text-navy/55 shadow-sm ring-1 ring-navy/5">
              Mencari mekanik terdekat…
            </div>
          )}

          {orderAktif.status === "selesai" && orderAktif.fotoBuktiUrl && (
            <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-navy/5">
              <p className="text-xs text-navy/55">Bukti dari mekanik</p>
              <div className="relative mt-2 aspect-video w-full overflow-hidden rounded-xl ring-1 ring-navy/10">
                <Image
                  src={orderAktif.fotoBuktiUrl}
                  alt="Bukti hasil perbaikan"
                  fill
                  unoptimized
                  className="object-cover"
                  sizes="100vw"
                />
              </div>
              {orderAktif.diagnosa && (
                <p className="mt-3 text-xs text-navy/65">Diagnosa: {orderAktif.diagnosa}</p>
              )}
            </div>
          )}

          <p className="text-xs text-navy/55">
            {orderAktif.status === "selesai"
              ? "Terima kasih. Pesanan ini tetap tersimpan di riwayat bengkel."
              : "Rincian biaya final dan persetujuan dikerjakan di kartu lain. Tidak ada komponen dibongkar sebelum kamu setuju."}
          </p>
        </section>
      )}

      <footer className="sticky bottom-0 mt-auto space-y-2 border-t border-navy/10 bg-cream/95 px-5 py-4 backdrop-blur">
        {langkah === "triage" && (
          <>
            {!gejala && (
              <p className="text-center text-xs text-navy/50">Pilih satu gejala dulu</p>
            )}
            <button
              type="button"
              disabled={!gejala}
              onClick={() => void bukaEstimasi()}
              className="w-full rounded-2xl bg-orange py-3.5 text-sm font-semibold text-navy disabled:cursor-not-allowed disabled:bg-navy/15 disabled:text-navy/40"
            >
              Lihat Estimasi
            </button>
          </>
        )}

        {langkah === "estimasi" && (
          <>
            <p className="text-center text-xs text-navy/50">
              Tidak ada pekerjaan dimulai tanpa persetujuanmu
            </p>
            <button
              type="button"
              disabled={menyimpan}
              onClick={() => void pesanSekarang()}
              className="w-full rounded-2xl bg-orange py-3.5 text-sm font-semibold text-navy disabled:opacity-60"
            >
              {menyimpan ? "Memesan…" : "Pesan Sekarang"}
            </button>
          </>
        )}

        {langkah === "pesan" && orderAktif && (
          <>
            {orderAktif.status === "selesai" || orderAktif.status === "dibatalkan" ? (
              <button
                type="button"
                onClick={resetPesanan}
                className="w-full rounded-2xl bg-orange py-3.5 text-sm font-semibold text-navy"
              >
                Pesan lagi
              </button>
            ) : (
              <button
                type="button"
                disabled={menyimpan}
                onClick={() => void batalkan()}
                className="w-full rounded-2xl border border-navy/15 py-3.5 text-sm font-semibold disabled:opacity-60"
              >
                {menyimpan ? "Membatalkan…" : "Batalkan pesanan"}
              </button>
            )}
          </>
        )}
      </footer>
    </main>
  );
}

function Baris({ label, nilai }: { label: string; nilai: string }) {
  return (
    <div className="flex items-center justify-between py-1 text-sm">
      <span className="text-navy/60">{label}</span>
      <span className="font-medium">{nilai}</span>
    </div>
  );
}

function Peta({ posisi = "jalan" }: { posisi?: "bengkel" | "jalan" | "lokasi" }) {
  return (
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

        {/* Titik lokasi pelanggan */}
        <circle cx="60" cy="118" r="5" fill="#10203C" />

        {posisi === "bengkel" && <circle cx="310" cy="48" r="7" fill="#F97316" />}

        {posisi === "lokasi" && (
          <>
            <circle cx="60" cy="118" r="11" fill="#F97316" opacity="0.22" />
            <circle cx="60" cy="118" r="6" fill="#F97316" />
          </>
        )}

        {posisi === "jalan" && (
          <circle r="7" fill="#F97316">
            <animateMotion
              dur="11s"
              repeatCount="indefinite"
              path="M310 48 C 280 44, 260 36, 215 66 C 170 96, 110 92, 60 118"
            />
          </circle>
        )}
      </svg>
    </div>
  );
}
