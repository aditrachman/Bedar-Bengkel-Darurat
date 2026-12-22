"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  LABEL_STATUS_MEKANIK,
  LABEL_STATUS_ORDER,
  LAYANAN_AWAL,
  bisaTanganiKendaraan,
  filterMekanikByKendaraan,
  filterOrder,
  filterOrderByKendaraan,
  labelLayananKendaraan,
  rekapPerGejala,
  rekapPerKendaraan,
  ringkasanOrder,
  salinLayanan,
  type Layanan,
  type Mekanik,
  type Order,
  type StatusMekanik,
  type StatusOrder,
} from "@/lib/bengkel";
import {
  KENDARAAN,
  LABEL_KENDARAAN,
  rupiah,
  type KendaraanId,
  type TarifKendaraan,
} from "@/lib/gejala";
import {
  muatDatabase,
  simpanLayananApi,
  ubahMekanikApi,
  ubahOrderApi,
} from "@/lib/api";
import { PeranNav } from "@/components/PeranNav";
import { KendaraanNav, type FilterKendaraan } from "@/components/KendaraanNav";

type Tab = "beranda" | "order" | "tim" | "tarif" | "laporan";

const TAB: { id: Tab; label: string }[] = [
  { id: "beranda", label: "Beranda" },
  { id: "order", label: "Order" },
  { id: "tim", label: "Tim" },
  { id: "tarif", label: "Tarif" },
  { id: "laporan", label: "Laporan" },
];

export function BengkelApp({ showPeranNav = false }: { showPeranNav?: boolean }) {
  const [tab, setTab] = useState<Tab>("beranda");
  const [filterKendaraan, setFilterKendaraan] = useState<FilterKendaraan>("semua");
  const [tarifKendaraan, setTarifKendaraan] = useState<KendaraanId>("mobil");
  const [siap, setSiap] = useState(false);
  const [orders, setOrders] = useState<Order[]>([]);
  const [mekanik, setMekanik] = useState<Mekanik[]>([]);
  const [layanan, setLayanan] = useState<Layanan[]>([]);
  const [drafLayanan, setDrafLayanan] = useState<Layanan[]>([]);
  const [orderAktifId, setOrderAktifId] = useState<string | null>(null);
  const [filterStatus, setFilterStatus] = useState<StatusOrder | "semua">("semua");
  const [pesan, setPesan] = useState<string | null>(null);
  const [galatSync, setGalatSync] = useState<string | null>(null);
  const versiDb = useRef<number | undefined>(undefined);
  const sedangEditTarifRef = useRef(false);

  useEffect(() => {
    sedangEditTarifRef.current = tab === "tarif";
  }, [tab]);

  useEffect(() => {
    let aktif = true;

    async function segarkan(awal = false) {
      try {
        const data = await muatDatabase(awal ? undefined : versiDb.current);
        if (!aktif || data.unchanged) return;
        versiDb.current = data.version;
        setOrders(data.orders);
        setMekanik(data.mekanik);
        setLayanan(data.layanan);
        if (awal || !sedangEditTarifRef.current) {
          setDrafLayanan(salinLayanan(data.layanan));
        }
        setGalatSync(null);
        if (awal) setSiap(true);
      } catch {
        if (aktif) {
          setGalatSync("Tidak dapat terhubung ke database lokal.");
          if (awal) setSiap(true);
        }
      }
    }

    void segarkan(true);
    const timer = window.setInterval(() => void segarkan(false), 2000);
    return () => {
      aktif = false;
      window.clearInterval(timer);
    };
  }, []);

  const ordersKendaraan = useMemo(
    () => filterOrderByKendaraan(orders, filterKendaraan),
    [orders, filterKendaraan],
  );
  const mekanikKendaraan = useMemo(
    () => filterMekanikByKendaraan(mekanik, filterKendaraan),
    [mekanik, filterKendaraan],
  );
  const ringkasan = useMemo(() => ringkasanOrder(ordersKendaraan), [ordersKendaraan]);
  const orderAktif = orders.find((item) => item.id === orderAktifId) ?? null;
  const daftarTampil = filterOrder(ordersKendaraan, filterStatus);

  function pilihFilterKendaraan(nilai: FilterKendaraan) {
    setFilterKendaraan(nilai);
    if (nilai !== "semua") {
      setTarifKendaraan(nilai);
    }
  }

  async function gantiStatusOrder(idOrder: string, status: StatusOrder) {
    try {
      const hasil = await ubahOrderApi(idOrder, { status });
      versiDb.current = hasil.version;
      setOrders((lama) =>
        lama.map((item) => (item.id === idOrder ? hasil.order : item)),
      );
      setMekanik(hasil.mekanik);
      setGalatSync(null);
      setPesan(`Order ${idOrder} diperbarui: ${LABEL_STATUS_ORDER[status]}.`);
    } catch {
      setGalatSync("Gagal memperbarui status order.");
    }
  }

  async function tugaskanOrder(idOrder: string, idMekanik: string) {
    const order = orders.find((item) => item.id === idOrder);
    if (!order) return;
    const statusBaru: StatusOrder = order.status === "baru" ? "diterima" : order.status;

    try {
      const hasil = await ubahOrderApi(idOrder, {
        mekanikId: idMekanik,
        status: statusBaru,
      });
      versiDb.current = hasil.version;
      setOrders((lama) =>
        lama.map((item) => (item.id === idOrder ? hasil.order : item)),
      );
      setMekanik(hasil.mekanik);
      setGalatSync(null);
      const nama = mekanik.find((item) => item.id === idMekanik)?.nama ?? idMekanik;
      setPesan(`${nama} ditugaskan ke order ${idOrder}.`);
    } catch {
      setGalatSync("Gagal menugaskan mekanik.");
    }
  }

  async function gantiStatusMekanik(idMekanik: string, status: StatusMekanik) {
    try {
      const hasil = await ubahMekanikApi(idMekanik, { status });
      versiDb.current = hasil.version;
      setMekanik((lama) =>
        lama.map((item) => (item.id === idMekanik ? hasil.mekanik : item)),
      );
      setGalatSync(null);
    } catch {
      setGalatSync("Gagal memperbarui status mekanik.");
    }
  }

  async function toggleLayananMekanik(idMekanik: string, kendaraan: KendaraanId) {
    const target = mekanik.find((item) => item.id === idMekanik);
    if (!target) return;
    const sudahAda = target.layananKendaraan.includes(kendaraan);
    if (sudahAda && target.layananKendaraan.length === 1) return;
    const berikut = sudahAda
      ? target.layananKendaraan.filter((k) => k !== kendaraan)
      : [...target.layananKendaraan, kendaraan];

    try {
      const hasil = await ubahMekanikApi(idMekanik, { layananKendaraan: berikut });
      versiDb.current = hasil.version;
      setMekanik((lama) =>
        lama.map((item) => (item.id === idMekanik ? hasil.mekanik : item)),
      );
      setGalatSync(null);
    } catch {
      setGalatSync("Gagal memperbarui kategori layanan mekanik.");
    }
  }

  function ubahDrafTarif(index: number, patch: Partial<TarifKendaraan>) {
    setDrafLayanan((lama) =>
      lama.map((item, i) => {
        if (i !== index) return item;
        if (tarifKendaraan === "motor") {
          return { ...item, motor: { ...item.motor, ...patch } };
        }
        return { ...item, ...patch };
      }),
    );
  }

  async function simpanTarif() {
    try {
      const hasil = await simpanLayananApi(drafLayanan);
      versiDb.current = hasil.version;
      setLayanan(hasil.layanan);
      setDrafLayanan(salinLayanan(hasil.layanan));
      setGalatSync(null);
      setPesan(
        `Tarif ${LABEL_KENDARAAN[tarifKendaraan]} disimpan. Estimasi pelanggan ikut menyesuaikan.`,
      );
    } catch {
      setGalatSync("Gagal menyimpan tarif layanan.");
    }
  }

  async function kembalikanTarif() {
    try {
      const hasil = await simpanLayananApi(LAYANAN_AWAL);
      versiDb.current = hasil.version;
      setLayanan(hasil.layanan);
      setDrafLayanan(salinLayanan(hasil.layanan));
      setGalatSync(null);
      setPesan("Tarif dikembalikan ke nilai awal.");
    } catch {
      setGalatSync("Gagal mengembalikan tarif layanan.");
    }
  }

  function bukaOrder(idOrder: string) {
    setOrderAktifId(idOrder);
    setTab("order");
  }

  function pilihTab(berikut: Tab) {
    setTab(berikut);
    setOrderAktifId(null);
    if (berikut === "tarif") {
      setDrafLayanan(salinLayanan(layanan));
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
            Dashboard
            <br />
            Bengkel
          </span>
        </div>
        <span className="rounded-full bg-orange/10 px-3 py-1.5 text-xs font-semibold text-orange">
          Admin
        </span>
      </header>

      {showPeranNav && <PeranNav aktif="bengkel" />}

      {galatSync && (
        <div className="mx-5 mb-2 rounded-xl bg-red-600/10 px-3 py-2 text-xs font-medium text-red-700 ring-1 ring-red-600/20">
          {galatSync}
        </div>
      )}

      {siap && tab === "tarif" && (
        <KendaraanNav
          nilai={tarifKendaraan}
          onPilih={setTarifKendaraan}
          className="mx-5 mt-1 mb-3"
        />
      )}

      {siap && tab !== "tarif" && !(tab === "order" && orderAktif) && (
        <KendaraanNav
          nilai={filterKendaraan}
          onPilih={pilihFilterKendaraan}
          sertakanSemua
          className="mx-5 mt-1 mb-3"
        />
      )}

      {siap && tab === "order" && orderAktif && <div className="mb-2" />}

      {!siap && (
        <div className="flex flex-1 items-center justify-center text-sm text-navy/50">
          Memuat data bengkel…
        </div>
      )}

      {siap && (
        <section className="flex flex-1 flex-col gap-4 px-5 pb-6">
          {pesan && (
            <div className="flex items-start justify-between gap-3 rounded-2xl bg-navy px-4 py-3 text-xs font-medium text-white">
              <span>{pesan}</span>
              <button
                type="button"
                onClick={() => setPesan(null)}
                className="shrink-0 text-white/60"
                aria-label="Tutup pesan"
              >
                ✕
              </button>
            </div>
          )}

          {tab === "beranda" && (
            <Beranda
              orders={ordersKendaraan}
              mekanik={mekanikKendaraan}
              ringkasan={ringkasan}
              onBukaOrder={bukaOrder}
              onLihatOrder={() => pilihTab("order")}
            />
          )}

          {tab === "order" && !orderAktif && (
            <DaftarOrder
              daftar={daftarTampil}
              filter={filterStatus}
              onFilter={setFilterStatus}
              onBuka={bukaOrder}
            />
          )}

          {tab === "order" && orderAktif && (
            <DetailOrder
              order={orderAktif}
              mekanik={mekanik}
              onTugaskan={(idOrder, idMekanik) => void tugaskanOrder(idOrder, idMekanik)}
              onStatus={(idOrder, status) => void gantiStatusOrder(idOrder, status)}
              onKembali={() => setOrderAktifId(null)}
            />
          )}

          {tab === "tim" && (
            <Tim
              mekanik={mekanikKendaraan}
              onStatus={(idMekanik, status) => void gantiStatusMekanik(idMekanik, status)}
              onToggleKendaraan={(idMekanik, kendaraan) =>
                void toggleLayananMekanik(idMekanik, kendaraan)
              }
            />
          )}

          {tab === "tarif" && (
            <Tarif
              kendaraan={tarifKendaraan}
              draf={drafLayanan}
              onUbah={ubahDrafTarif}
              onSimpan={() => void simpanTarif()}
              onKembalikan={() => void kembalikanTarif()}
            />
          )}

          {tab === "laporan" && (
            <Laporan
              orders={ordersKendaraan}
              semuaOrders={orders}
              filterKendaraan={filterKendaraan}
              layanan={layanan}
              ringkasan={ringkasan}
            />
          )}
        </section>
      )}

      <nav className="sticky bottom-0 mt-auto grid grid-cols-5 border-t border-navy/10 bg-cream/95 px-2 backdrop-blur">
        {TAB.map((item) => {
          const aktif = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => pilihTab(item.id)}
              aria-current={aktif ? "page" : undefined}
              className={`flex flex-col items-center gap-1 py-3 text-[11px] font-medium transition ${
                aktif ? "text-navy" : "text-navy/40"
              }`}
            >
              <span
                className={`size-1.5 rounded-full ${aktif ? "bg-orange" : "bg-transparent"}`}
              />
              {item.label}
            </button>
          );
        })}
      </nav>
    </main>
  );
}

function Beranda({
  orders,
  mekanik,
  ringkasan,
  onBukaOrder,
  onLihatOrder,
}: {
  orders: Order[];
  mekanik: Mekanik[];
  ringkasan: ReturnType<typeof ringkasanOrder>;
  onBukaOrder: (id: string) => void;
  onLihatOrder: () => void;
}) {
  const armada = {
    siaga: mekanik.filter((item) => item.status === "siaga").length,
    sibuk: mekanik.filter((item) => item.status === "sibuk").length,
    off: mekanik.filter((item) => item.status === "off").length,
  };
  const terbaru = orders.slice(0, 3);

  return (
    <>
      <div className="grid grid-cols-2 gap-3">
        <KartuRingkasan label="Order baru" nilai={ringkasan.masuk} aksen="orange" />
        <KartuRingkasan label="Dikerjakan" nilai={ringkasan.dikerjakan} />
        <KartuRingkasan label="Selesai" nilai={ringkasan.selesai} />
        <KartuRingkasan label="Pendapatan" nilai={rupiah(ringkasan.pendapatan)} aksen="hijau" />
      </div>

      <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-navy/5">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold">Status armada</h2>
          <span className="text-xs text-navy/45">{mekanik.length} unit</span>
        </div>
        <div className="mt-3 grid grid-cols-3 gap-2 text-center">
          <ArmadaItem label="Siaga" nilai={armada.siaga} kelas="bg-green-600/10 text-green-700" />
          <ArmadaItem label="Sibuk" nilai={armada.sibuk} kelas="bg-orange/10 text-orange" />
          <ArmadaItem label="Off" nilai={armada.off} kelas="bg-navy/5 text-navy/50" />
        </div>
      </div>

      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold">Order terbaru</h2>
        <button
          type="button"
          onClick={onLihatOrder}
          className="text-xs font-semibold text-orange"
        >
          Lihat semua
        </button>
      </div>

      {terbaru.length === 0 ? (
        <div className="rounded-2xl bg-white p-6 text-center text-sm text-navy/50 ring-1 ring-navy/5">
          Belum ada order hari ini.
        </div>
      ) : (
        <div className="space-y-3">
          {terbaru.map((order) => (
            <button
              key={order.id}
              type="button"
              onClick={() => onBukaOrder(order.id)}
              className="w-full rounded-2xl bg-white p-4 text-left shadow-sm ring-1 ring-navy/5 transition hover:ring-navy/20"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-semibold">{order.pelanggan}</p>
                    <BadgeKendaraan kendaraan={order.kendaraan} />
                  </div>
                  <p className="mt-0.5 text-xs text-navy/55">{order.lokasi}</p>
                </div>
                <BadgeStatus status={order.status} />
              </div>
              <div className="mt-3 flex items-center justify-between text-[11px] text-navy/45">
                <span>
                  {order.id} · {order.waktu}
                </span>
                <span className="font-semibold text-navy">{rupiah(order.total)}</span>
              </div>
            </button>
          ))}
        </div>
      )}
    </>
  );
}

function KartuRingkasan({
  label,
  nilai,
  aksen,
}: {
  label: string;
  nilai: number | string;
  aksen?: "orange" | "hijau";
}) {
  return (
    <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-navy/5">
      <p className="text-xs text-navy/55">{label}</p>
      <p
        className={`mt-1 text-2xl font-bold ${
          aksen === "orange" ? "text-orange" : aksen === "hijau" ? "text-green-700" : "text-navy"
        }`}
      >
        {nilai}
      </p>
    </div>
  );
}

function ArmadaItem({
  label,
  nilai,
  kelas,
}: {
  label: string;
  nilai: number;
  kelas: string;
}) {
  return (
    <div className={`rounded-xl px-2 py-3 ${kelas}`}>
      <p className="text-xl font-bold">{nilai}</p>
      <p className="text-[11px] font-medium">{label}</p>
    </div>
  );
}

function BadgeKendaraan({ kendaraan }: { kendaraan: KendaraanId }) {
  return (
    <span className="shrink-0 rounded-full bg-navy/5 px-2 py-0.5 text-[10px] font-semibold text-navy/70">
      {LABEL_KENDARAAN[kendaraan]}
    </span>
  );
}

function BadgeStatus({ status }: { status: StatusOrder }) {
  const kelas: Record<StatusOrder, string> = {
    baru: "bg-orange/10 text-orange ring-orange/30",
    diterima: "bg-navy/10 text-navy ring-navy/15",
    dikerjakan: "bg-navy text-white ring-navy",
    selesai: "bg-green-600/10 text-green-700 ring-green-600/30",
    dibatalkan: "bg-red-600/10 text-red-600 ring-red-600/30",
  };
  return (
    <span
      className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ${kelas[status]}`}
    >
      {LABEL_STATUS_ORDER[status]}
    </span>
  );
}

function DaftarOrder({
  daftar,
  filter,
  onFilter,
  onBuka,
}: {
  daftar: Order[];
  filter: StatusOrder | "semua";
  onFilter: (status: StatusOrder | "semua") => void;
  onBuka: (id: string) => void;
}) {
  const pilihan: (StatusOrder | "semua")[] = [
    "semua",
    "baru",
    "diterima",
    "dikerjakan",
    "selesai",
    "dibatalkan",
  ];

  return (
    <>
      <h1 className="text-2xl font-bold">Kelola Order</h1>

      <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
        {pilihan.map((status) => {
          const aktif = filter === status;
          return (
            <button
              key={status}
              type="button"
              onClick={() => onFilter(status)}
              className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-medium ring-1 transition ${
                aktif
                  ? "bg-navy text-white ring-navy"
                  : "bg-white text-navy/60 ring-navy/10 hover:ring-navy/25"
              }`}
            >
              {status === "semua" ? "Semua" : LABEL_STATUS_ORDER[status]}
            </button>
          );
        })}
      </div>

      {daftar.length === 0 ? (
        <div className="flex flex-1 items-center justify-center rounded-2xl bg-white p-8 text-center text-sm text-navy/50 ring-1 ring-navy/5">
          Tidak ada order dengan status ini.
        </div>
      ) : (
        <div className="space-y-3">
          {daftar.map((order) => (
            <button
              key={order.id}
              type="button"
              onClick={() => onBuka(order.id)}
              className="w-full rounded-2xl bg-white p-4 text-left shadow-sm ring-1 ring-navy/5 transition hover:ring-navy/20"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <p className="text-sm font-semibold">{order.pelanggan}</p>
                    <BadgeKendaraan kendaraan={order.kendaraan} />
                    <span className="text-[11px] font-normal text-navy/40">{order.id}</span>
                  </div>
                  <p className="mt-1 text-xs text-navy/55">{order.lokasi}</p>
                </div>
                <BadgeStatus status={order.status} />
              </div>
              <div className="mt-3 flex items-center justify-between text-[11px] text-navy/45">
                <span>
                  {order.jarakKm} km · ± {order.etaMenit} menit · {order.waktu}
                </span>
                <span className="font-semibold text-navy">{rupiah(order.total)}</span>
              </div>
            </button>
          ))}
        </div>
      )}
    </>
  );
}

function DetailOrder({
  order,
  mekanik,
  onTugaskan,
  onStatus,
  onKembali,
}: {
  order: Order;
  mekanik: Mekanik[];
  onTugaskan: (idOrder: string, idMekanik: string) => void;
  onStatus: (idOrder: string, status: StatusOrder) => void;
  onKembali: () => void;
}) {
  const terpilih = mekanik.find((item) => item.id === order.mekanikId);
  const bisaDitugaskan = mekanik.filter(
    (item) =>
      (item.status === "siaga" || item.id === order.mekanikId) &&
      bisaTanganiKendaraan(item, order.kendaraan),
  );
  const sudahTutup = order.status === "selesai" || order.status === "dibatalkan";

  return (
    <>
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={onKembali}
          className="text-xs font-semibold text-navy/55"
        >
          ← Semua order
        </button>
        <BadgeStatus status={order.status} />
      </div>

      <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-navy/5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs text-navy/55">{order.id}</p>
            <p className="text-lg font-bold">{order.pelanggan}</p>
          </div>
          <p className="text-right text-sm font-semibold">{rupiah(order.total)}</p>
        </div>
        <div className="mt-3 space-y-1.5 text-sm">
          <Baris label="Kendaraan" nilai={LABEL_KENDARAAN[order.kendaraan]} />
          <Baris label="Lokasi" nilai={order.lokasi} />
          <Baris label="Jarak" nilai={`${order.jarakKm} km · ± ${order.etaMenit} menit`} />
          <Baris label="Waktu masuk" nilai={order.waktu} />
          <Baris label="Gejala" nilai={order.gejalaId.replace("-", " ")} />
        </div>
        {order.diagnosa && (
          <p className="mt-3 rounded-xl bg-cream px-3 py-2 text-xs text-navy/65">
            Diagnosa: {order.diagnosa}
          </p>
        )}
      </div>

      <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-navy/5">
        <h2 className="text-sm font-semibold">Mekanik & unit</h2>
        {terpilih ? (
          <div className="mt-3 flex items-center gap-3">
            <span className="grid size-10 place-items-center rounded-full bg-cream font-semibold">
              {terpilih.nama.charAt(0)}
            </span>
            <div>
              <p className="text-sm font-semibold">{terpilih.nama}</p>
              <p className="text-xs text-navy/55">
                Unit {terpilih.unitKode} · {terpilih.plat}
              </p>
            </div>
          </div>
        ) : (
          <p className="mt-2 text-xs text-navy/50">Belum ada mekanik yang ditugaskan.</p>
        )}

        {!sudahTutup && (
          <label className="mt-3 block">
            <span className="text-xs font-medium text-navy/55">
              {terpilih ? "Ganti mekanik" : "Pilih mekanik siaga"}
            </span>
            <select
              value={order.mekanikId ?? ""}
              onChange={(e) => {
                if (e.target.value) onTugaskan(order.id, e.target.value);
              }}
              className="mt-1 w-full rounded-xl border border-navy/20 bg-cream px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange"
            >
              <option value="">— Pilih mekanik —</option>
              {bisaDitugaskan.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.nama} · {item.unitKode} ({labelLayananKendaraan(item.layananKendaraan)} ·{" "}
                  {LABEL_STATUS_MEKANIK[item.status]})
                </option>
              ))}
            </select>
            {bisaDitugaskan.length === 0 && (
              <p className="mt-1.5 text-[11px] text-orange">
                Belum ada mekanik siaga untuk kategori {LABEL_KENDARAAN[order.kendaraan]}.
              </p>
            )}
          </label>
        )}
      </div>

      <div className="mt-auto space-y-2 pt-2">
        {(order.status === "baru" || order.status === "diterima") && (
          <button
            type="button"
            onClick={() => onStatus(order.id, "dikerjakan")}
            className="w-full rounded-2xl bg-orange py-3.5 text-sm font-semibold text-navy"
          >
            Mulai kerjakan
          </button>
        )}
        {order.status === "dikerjakan" && (
          <button
            type="button"
            onClick={() => onStatus(order.id, "selesai")}
            className="w-full rounded-2xl bg-orange py-3.5 text-sm font-semibold text-navy"
          >
            Tandai selesai
          </button>
        )}
        {!sudahTutup && (
          <button
            type="button"
            onClick={() => onStatus(order.id, "dibatalkan")}
            className="w-full rounded-2xl border border-navy/15 py-3.5 text-sm font-semibold"
          >
            Batalkan order
          </button>
        )}
        {sudahTutup && (
          <button
            type="button"
            onClick={onKembali}
            className="w-full rounded-2xl border border-navy/15 py-3.5 text-sm font-semibold"
          >
            Kembali ke daftar
          </button>
        )}
      </div>
    </>
  );
}

function Tim({
  mekanik,
  onStatus,
  onToggleKendaraan,
}: {
  mekanik: Mekanik[];
  onStatus: (idMekanik: string, status: StatusMekanik) => void;
  onToggleKendaraan: (idMekanik: string, kendaraan: KendaraanId) => void;
}) {
  return (
    <>
      <h1 className="text-2xl font-bold">Tim & Unit</h1>
      <p className="text-sm text-navy/60">
        Ubah status dan kategori kendaraan unit supaya order hanya masuk ke mekanik yang sesuai.
      </p>

      {mekanik.length === 0 ? (
        <div className="rounded-2xl bg-white p-6 text-center text-sm text-navy/50 ring-1 ring-navy/5">
          Belum ada unit mekanik untuk kategori ini.
        </div>
      ) : (
        <div className="space-y-3">
          {mekanik.map((item) => {
            const warna =
              item.status === "siaga"
                ? "bg-green-600"
                : item.status === "sibuk"
                  ? "bg-orange"
                  : "bg-navy/30";
            return (
              <div
                key={item.id}
                className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-navy/5"
              >
                <div className="flex items-center gap-3">
                  <span className="relative grid size-11 place-items-center rounded-full bg-cream font-semibold">
                    {item.nama.charAt(0)}
                    <span
                      className={`absolute -right-0.5 -bottom-0.5 size-3 rounded-full ring-2 ring-white ${warna}`}
                    />
                  </span>
                  <div className="flex-1">
                    <p className="text-sm font-semibold">{item.nama}</p>
                    <p className="text-xs text-navy/55">
                      Unit {item.unitKode} · {item.plat}
                    </p>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                      item.status === "siaga"
                        ? "bg-green-600/10 text-green-700"
                        : item.status === "sibuk"
                          ? "bg-orange/10 text-orange"
                          : "bg-navy/5 text-navy/50"
                    }`}
                  >
                    {LABEL_STATUS_MEKANIK[item.status]}
                  </span>
                </div>

                <div className="mt-3 grid grid-cols-3 gap-2">
                  {(["siaga", "sibuk", "off"] as StatusMekanik[]).map((status) => (
                    <button
                      key={status}
                      type="button"
                      onClick={() => onStatus(item.id, status)}
                      aria-pressed={item.status === status}
                      className={`rounded-xl py-2 text-xs font-semibold ring-1 transition ${
                        item.status === status
                          ? "bg-navy text-white ring-navy"
                          : "bg-cream text-navy/60 ring-navy/10 hover:ring-navy/25"
                      }`}
                    >
                      {LABEL_STATUS_MEKANIK[status]}
                    </button>
                  ))}
                </div>

                <div className="mt-3 flex items-center justify-between gap-2 border-t border-navy/10 pt-3">
                  <span className="text-[11px] font-medium text-navy/55">Kategori layanan</span>
                  <div className="flex gap-1.5">
                    {KENDARAAN.map((kategori) => {
                      const aktif = item.layananKendaraan.includes(kategori.id);
                      const terakhir = aktif && item.layananKendaraan.length === 1;
                      return (
                        <button
                          key={kategori.id}
                          type="button"
                          disabled={terakhir}
                          aria-pressed={aktif}
                          onClick={() => onToggleKendaraan(item.id, kategori.id)}
                          className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold ring-1 transition disabled:cursor-not-allowed ${
                            aktif
                              ? "bg-orange/15 text-navy ring-orange"
                              : "bg-cream text-navy/45 ring-navy/10 hover:text-navy"
                          }`}
                        >
                          {kategori.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}

function Tarif({
  kendaraan,
  draf,
  onUbah,
  onSimpan,
  onKembalikan,
}: {
  kendaraan: KendaraanId;
  draf: Layanan[];
  onUbah: (index: number, patch: Partial<TarifKendaraan>) => void;
  onSimpan: () => void;
  onKembalikan: () => void;
}) {
  return (
    <>
      <h1 className="text-2xl font-bold">Layanan & Tarif · {LABEL_KENDARAAN[kendaraan]}</h1>
      <p className="text-sm text-navy/60">
        Tarif yang disimpan langsung dipakai di estimasi pelanggan untuk kategori{" "}
        {LABEL_KENDARAAN[kendaraan]}.
      </p>

      <div className="space-y-3">
        {draf.map((item, index) => {
          const aktif: TarifKendaraan =
            kendaraan === "motor"
              ? item.motor
              : {
                  tarifDasar: item.tarifDasar,
                  jasaBiaya: item.jasaBiaya,
                  skenarioTerburuk: item.skenarioTerburuk,
                };
          return (
            <div
              key={item.id}
              className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-navy/5"
            >
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold">{item.label}</p>
                <span className="text-[11px] text-navy/40">{item.detail}</span>
              </div>

              <div className="mt-3 grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="text-[11px] font-medium text-navy/55">Tarif dasar</span>
                  <input
                    type="number"
                    min={0}
                    step={1000}
                    value={aktif.tarifDasar}
                    onChange={(e) => onUbah(index, { tarifDasar: Number(e.target.value) || 0 })}
                    className="mt-1 w-full rounded-xl border border-navy/20 bg-cream px-3 py-2 text-right text-sm focus:outline-none focus:ring-2 focus:ring-orange"
                  />
                </label>
                <label className="block">
                  <span className="text-[11px] font-medium text-navy/55">Biaya jasa</span>
                  <input
                    type="number"
                    min={0}
                    step={1000}
                    value={aktif.jasaBiaya}
                    onChange={(e) => onUbah(index, { jasaBiaya: Number(e.target.value) || 0 })}
                    className="mt-1 w-full rounded-xl border border-navy/20 bg-cream px-3 py-2 text-right text-sm focus:outline-none focus:ring-2 focus:ring-orange"
                  />
                </label>
              </div>

              <label className="mt-3 block">
                <span className="text-[11px] font-medium text-navy/55">Skenario terburuk</span>
                <input
                  type="number"
                  min={0}
                  step={1000}
                  value={aktif.skenarioTerburuk}
                  onChange={(e) =>
                    onUbah(index, { skenarioTerburuk: Number(e.target.value) || 0 })
                  }
                  className="mt-1 w-full rounded-xl border border-navy/20 bg-cream px-3 py-2 text-right text-sm focus:outline-none focus:ring-2 focus:ring-orange"
                />
              </label>

              <div className="mt-3 flex items-center justify-between border-t border-navy/10 pt-3 text-sm">
                <span className="text-navy/60">Perkiraan awal</span>
                <span className="font-bold">{rupiah(aktif.tarifDasar + aktif.jasaBiaya)}</span>
              </div>
            </div>
          );
        })}
      </div>

      <div className="space-y-2 pt-2">
        <button
          type="button"
          onClick={onSimpan}
          className="w-full rounded-2xl bg-orange py-3.5 text-sm font-semibold text-navy"
        >
          Simpan tarif
        </button>
        <button
          type="button"
          onClick={onKembalikan}
          className="w-full rounded-2xl border border-navy/15 py-3.5 text-sm font-semibold"
        >
          Kembalikan ke awal
        </button>
      </div>
    </>
  );
}

function Laporan({
  orders,
  semuaOrders,
  filterKendaraan,
  layanan,
  ringkasan,
}: {
  orders: Order[];
  semuaOrders: Order[];
  filterKendaraan: FilterKendaraan;
  layanan: Layanan[];
  ringkasan: ReturnType<typeof ringkasanOrder>;
}) {
  const rekap = rekapPerGejala(orders, layanan);
  const perKendaraan = rekapPerKendaraan(semuaOrders);
  const maksKendaraan = Math.max(1, ...perKendaraan.map((item) => item.jumlah));
  const maksimal = Math.max(1, ...rekap.map((item) => item.jumlah));
  const totalOrder = orders.length;
  const rataRata = ringkasan.selesai > 0 ? ringkasan.pendapatan / ringkasan.selesai : 0;

  return (
    <>
      <h1 className="text-2xl font-bold">
        Laporan
        {filterKendaraan !== "semua" && ` · ${LABEL_KENDARAAN[filterKendaraan]}`}
      </h1>

      <div className="rounded-2xl bg-navy p-5 text-white">
        <p className="text-xs text-white/60">Pendapatan dari order selesai</p>
        <p className="mt-1 text-3xl font-bold">{rupiah(ringkasan.pendapatan)}</p>
        <div className="mt-3 flex gap-4 text-xs text-white/70">
          <span>{ringkasan.selesai} selesai</span>
          <span>{totalOrder} total order</span>
          <span>Rata-rata {rupiah(Math.round(rataRata))}</span>
        </div>
      </div>

      {filterKendaraan === "semua" && (
        <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-navy/5">
          <h2 className="text-sm font-semibold">Order per kendaraan</h2>
          <div className="mt-3 space-y-3">
            {perKendaraan.map((item) => (
              <div key={item.id}>
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium">{item.label}</span>
                  <span className="text-navy/55">
                    {item.jumlah} order · {rupiah(item.pendapatan)}
                  </span>
                </div>
                <div className="mt-1 h-2 overflow-hidden rounded-full bg-cream">
                  <div
                    className="h-full rounded-full bg-navy"
                    style={{ width: `${(item.jumlah / maksKendaraan) * 100}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-navy/5">
        <h2 className="text-sm font-semibold">Order per gejala</h2>
        <div className="mt-3 space-y-3">
          {rekap.map((item) => (
            <div key={item.id}>
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium">{item.label}</span>
                <span className="text-navy/55">{item.jumlah}</span>
              </div>
              <div className="mt-1 h-2 overflow-hidden rounded-full bg-cream">
                <div
                  className="h-full rounded-full bg-orange"
                  style={{ width: `${(item.jumlah / maksimal) * 100}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-navy/5">
        <h2 className="text-sm font-semibold">Ringkasan status</h2>
        <div className="mt-2 space-y-2 text-sm">
          <Baris label="Order baru" nilai={String(ringkasan.masuk)} />
          <Baris label="Sedang dikerjakan" nilai={String(ringkasan.dikerjakan)} />
          <Baris label="Selesai" nilai={String(ringkasan.selesai)} />
          <Baris
            label="Dibatalkan"
            nilai={String(orders.filter((o) => o.status === "dibatalkan").length)}
          />
        </div>
      </div>
    </>
  );
}

function Baris({ label, nilai }: { label: string; nilai: string }) {
  return (
    <div className="flex items-start justify-between gap-4 py-1 text-sm">
      <span className="text-navy/55">{label}</span>
      <span className="text-right font-medium">{nilai}</span>
    </div>
  );
}
