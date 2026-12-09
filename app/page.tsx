"use client";

import { useMemo, useRef, useState } from "react";
import {
  GEJALA,
  LOKASI,
  UNIT_TERDEKAT,
  hitungEstimasi,
  rupiah,
  validasiFoto,
  type GejalaId,
} from "@/lib/gejala";

type Langkah = "triage" | "estimasi" | "pesan";

export default function Home() {
  const [langkah, setLangkah] = useState<Langkah>("triage");
  const [gejala, setGejala] = useState<GejalaId | null>(null);
  const [namaFoto, setNamaFoto] = useState<string | null>(null);
  const [pesanFoto, setPesanFoto] = useState<string | null>(null);
  const inputFoto = useRef<HTMLInputElement>(null);

  const estimasi = useMemo(() => (gejala ? hitungEstimasi(gejala) : null), [gejala]);
  const gejalaAktif = GEJALA.find((item) => item.id === gejala);

  function pilihGejala(id: GejalaId) {
    setGejala(id);
  }

  function ambilFoto(file: File | undefined) {
    if (!file) return;
    const salah = validasiFoto(file);
    setPesanFoto(salah);
    setNamaFoto(salah ? null : file.name);
  }

  function batalkan() {
    setLangkah("triage");
    setGejala(null);
    setNamaFoto(null);
    setPesanFoto(null);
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
        {langkah !== "triage" && (
          <button
            type="button"
            onClick={() => setLangkah(langkah === "pesan" ? "estimasi" : "triage")}
            className="rounded-full border border-navy/15 px-3 py-1.5 text-xs font-medium"
          >
            Kembali
          </button>
        )}
      </header>

      {langkah === "triage" && (
        <section className="flex flex-1 flex-col gap-4 px-5">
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

          <div className="rounded-2xl border border-dashed border-navy/25 bg-white/60 p-4">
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
        <section className="flex flex-1 flex-col gap-4 px-5">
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

          <h2 className="text-xl font-bold">{gejalaAktif.label}</h2>

          <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-navy/5">
            <Baris label="Panggilan darurat on-site" nilai={rupiah(estimasi.tarifDasar)} />
            <Baris label={estimasi.jasa} nilai={rupiah(estimasi.jasaBiaya)} />
            <div className="mt-3 flex items-center justify-between border-t border-navy/10 pt-3">
              <span className="text-sm font-semibold">Perkiraan awal</span>
              <span className="text-lg font-bold">{rupiah(estimasi.perkiraan)}</span>
            </div>
          </div>

          <div className="rounded-2xl bg-orange/10 p-4 ring-1 ring-orange/30">
            <p className="text-sm font-semibold">
              Skenario terburuk: hingga {rupiah(estimasi.skenarioTerburuk)}
            </p>
            <p className="mt-1 text-xs text-navy/70">
              Jika ternyata ada kerusakan lebih serius, sudah termasuk biaya layanan dan suku
              cadang. Kamu tetap harus menyetujui rinciannya dulu.
            </p>
          </div>
        </section>
      )}

      {langkah === "pesan" && (
        <section className="flex flex-1 flex-col gap-4 px-5">
          <div className="rounded-2xl bg-navy px-4 py-3 text-sm font-semibold text-white">
            Unit terdekat sudah ditugaskan
          </div>

          <Peta />

          <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-navy/5">
            <div className="flex items-end justify-between">
              <div>
                <p className="text-xs text-navy/55">Mekanik tiba dalam</p>
                <p className="text-3xl font-bold">{UNIT_TERDEKAT.etaMenit} menit</p>
              </div>
              <p className="text-right text-xs text-navy/55">
                {UNIT_TERDEKAT.jarakKm} km lagi
                <span className="mt-1 block text-sm font-semibold text-navy">
                  Dalam perjalanan
                </span>
              </p>
            </div>
            <ol className="mt-4 flex justify-between border-t border-navy/10 pt-3 text-[11px] text-navy/45">
              <li>Ditugaskan</li>
              <li className="font-semibold text-navy">Dalam perjalanan</li>
              <li>Tiba di lokasi</li>
            </ol>
          </div>

          <div className="flex items-center gap-3 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-navy/5">
            <span className="grid size-10 place-items-center rounded-full bg-cream font-semibold">
              {UNIT_TERDEKAT.mekanik.charAt(0)}
            </span>
            <div>
              <p className="text-sm font-semibold">{UNIT_TERDEKAT.mekanik}</p>
              <p className="text-xs text-navy/55">
                Minibus Unit {UNIT_TERDEKAT.kode} · Plat {UNIT_TERDEKAT.plat}
              </p>
            </div>
          </div>

          <p className="text-xs text-navy/55">
            Rincian biaya final dan persetujuan dikerjakan di kartu lain. Tidak ada komponen
            dibongkar sebelum kamu setuju.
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
              onClick={() => setLangkah("estimasi")}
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
              onClick={() => setLangkah("pesan")}
              className="w-full rounded-2xl bg-orange py-3.5 text-sm font-semibold text-navy"
            >
              Pesan Sekarang
            </button>
          </>
        )}

        {langkah === "pesan" && (
          <button
            type="button"
            onClick={batalkan}
            className="w-full rounded-2xl border border-navy/15 py-3.5 text-sm font-semibold"
          >
            Batalkan pesanan
          </button>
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

function Peta() {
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
        <circle cx="310" cy="48" r="7" fill="#F97316" />
        <circle cx="60" cy="118" r="5" fill="#10203C" />
      </svg>
    </div>
  );
}
