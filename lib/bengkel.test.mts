import assert from "node:assert/strict";
import test from "node:test";
import {
  LAYANAN_AWAL,
  ORDER_AWAL,
  cariOrder,
  filterOrder,
  hitungEstimasiDariLayanan,
  rekapPerGejala,
  ringkasanOrder,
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

test("cari order berdasarkan id pelanggan", () => {
  assert.equal(cariOrder(ORDER_AWAL, "ORD-001")?.pelanggan, "Rina");
  assert.equal(cariOrder(ORDER_AWAL, "ORD-TIDAK-ADA"), null);
  assert.equal(cariOrder(ORDER_AWAL, null), null);
});
