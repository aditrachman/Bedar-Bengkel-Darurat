import assert from "node:assert/strict";
import test from "node:test";
import {
  LAYANAN_AWAL,
  MEKANIK_AWAL,
  ORDER_AWAL,
  bisaTanganiKendaraan,
  buatSeedState,
  cariOrder,
  filterMekanikByKendaraan,
  filterOrder,
  filterOrderByKendaraan,
  hitungEstimasiDariLayanan,
  normalisasiDatabaseState,
  rekapPerGejala,
  rekapPerKendaraan,
  ringkasanOrder,
  terapkanBuatOrder,
  terapkanSimpanLayanan,
  terapkanUbahMekanik,
  terapkanUbahOrder,
  totalPendapatan,
} from "./bengkel.ts";

test("estimasi dari layanan bengkel sama dengan tarif gejala", () => {
  const hasil = hitungEstimasiDariLayanan("ban-bocor", LAYANAN_AWAL);
  assert.equal(hasil.perkiraan, 85_000);
  assert.equal(hasil.skenarioTerburuk, 450_000);
});

test("layanan asing ditolak", () => {
  assert.throws(
    () => hitungEstimasiDariLayanan("mesin-meledak" as never, LAYANAN_AWAL),
    /gejala tidak dikenal/,
  );
});

test("ringkasan menghitung status dan pendapatan selesai", () => {
  const hasil = ringkasanOrder(ORDER_AWAL);
  assert.equal(hasil.masuk, 2);
  assert.equal(hasil.dikerjakan, 1);
  assert.equal(hasil.selesai, 1);
  assert.equal(hasil.pendapatan, 95_000);
});

test("total pendapatan hanya dari order selesai", () => {
  assert.equal(totalPendapatan(ORDER_AWAL), 95_000);
  assert.equal(totalPendapatan([]), 0);
});

test("filter order per status", () => {
  assert.equal(filterOrder(ORDER_AWAL, "baru").length, 2);
  assert.equal(filterOrder(ORDER_AWAL, "selesai").length, 1);
  assert.equal(filterOrder(ORDER_AWAL, "semua").length, ORDER_AWAL.length);
});

test("rekap per gejala menghitung seluruh order", () => {
  const rekap = rekapPerGejala(ORDER_AWAL, LAYANAN_AWAL);
  assert.equal(rekap.find((item) => item.id === "ban-bocor")?.jumlah, 1);
  assert.equal(rekap.find((item) => item.id === "overheat")?.jumlah, 1);
  assert.equal(rekap.reduce((total, item) => total + item.jumlah, 0), ORDER_AWAL.length);
});

test("estimasi layanan bengkel mendukung motor dan mobil", () => {
  const mobil = hitungEstimasiDariLayanan("aki-soak", LAYANAN_AWAL, "mobil");
  const motor = hitungEstimasiDariLayanan("aki-soak", LAYANAN_AWAL, "motor");
  assert.equal(mobil.perkiraan, 90_000);
  assert.equal(motor.perkiraan, 50_000);
  assert.equal(motor.skenarioTerburuk, 300_000);
});

test("filter order dan mekanik berdasarkan kategori kendaraan", () => {
  assert.equal(filterOrderByKendaraan(ORDER_AWAL, "motor").length, 1);
  assert.equal(filterOrderByKendaraan(ORDER_AWAL, "mobil").length, 3);
  assert.equal(filterOrderByKendaraan(ORDER_AWAL, "semua").length, ORDER_AWAL.length);

  assert.equal(filterMekanikByKendaraan(MEKANIK_AWAL, "mobil").length, 2);
  assert.equal(filterMekanikByKendaraan(MEKANIK_AWAL, "motor").length, 2);
  assert.equal(bisaTanganiKendaraan(MEKANIK_AWAL[0], "mobil"), true);
  assert.equal(bisaTanganiKendaraan(MEKANIK_AWAL[0], "motor"), true);
  assert.equal(bisaTanganiKendaraan(MEKANIK_AWAL[1], "motor"), false);
  assert.equal(bisaTanganiKendaraan(MEKANIK_AWAL[2], "mobil"), false);
});

test("rekap per kendaraan menghitung order dan pendapatan", () => {
  const rekap = rekapPerKendaraan(ORDER_AWAL);
  const mobil = rekap.find((item) => item.id === "mobil");
  const motor = rekap.find((item) => item.id === "motor");
  assert.equal(mobil?.jumlah, 3);
  assert.equal(mobil?.pendapatan, 95_000);
  assert.equal(motor?.jumlah, 1);
  assert.equal(motor?.pendapatan, 0);
});

test("cari order berdasarkan id pelanggan", () => {
  assert.equal(cariOrder(ORDER_AWAL, "ORD-001")?.pelanggan, "Rina");
  assert.equal(cariOrder(ORDER_AWAL, "ORD-TIDAK-ADA"), null);
  assert.equal(cariOrder(ORDER_AWAL, null), null);
});

test("transisi state database membuat dan memperbarui order serta mekanik", () => {
  const seed = buatSeedState();
  assert.equal(seed.version, 1);

  const dibuat = terapkanBuatOrder(seed, {
    id: "ORD-999",
    pelanggan: "Budi",
    kendaraan: "motor",
    gejalaId: "ban-bocor",
    lokasi: "Jl. Magelang",
    jarakKm: 1.5,
    etaMenit: 8,
    status: "baru",
    mekanikId: null,
    total: 45_000,
    waktu: "09:00",
  });
  assert.equal(dibuat.version, 2);
  assert.equal(dibuat.state.orders[0]?.id, "ORD-999");

  const ditugaskan = terapkanUbahOrder(dibuat.state, "ORD-999", {
    mekanikId: "M-01",
    status: "diterima",
  });
  assert.ok(ditugaskan);
  assert.equal(ditugaskan.version, 3);
  assert.equal(ditugaskan.mekanik.find((m) => m.id === "M-01")?.status, "sibuk");

  const selesai = terapkanUbahOrder(ditugaskan.state, "ORD-999", {
    status: "selesai",
    total: 60_000,
  });
  assert.ok(selesai);
  assert.equal(selesai.version, 4);
  assert.equal(selesai.mekanik.find((m) => m.id === "M-01")?.status, "siaga");
  assert.equal(selesai.order.total, 60_000);
});

test("transisi state mekanik dan layanan serta normalisasi state mentah", () => {
  const seed = buatSeedState();
  const ubahMek = terapkanUbahMekanik(seed, "M-01", { status: "off" });
  assert.ok(ubahMek);
  assert.equal(ubahMek.mekanik.status, "off");

  const layananBaru = terapkanSimpanLayanan(ubahMek.state, [
    { ...LAYANAN_AWAL[0], tarifDasar: 60_000 },
  ]);
  assert.equal(layananBaru.layanan[0]?.tarifDasar, 60_000);

  const ternormalisasi = normalisasiDatabaseState({ version: 0, orders: undefined });
  assert.equal(ternormalisasi.version, 1);
  assert.equal(ternormalisasi.orders.length, ORDER_AWAL.length);
});
