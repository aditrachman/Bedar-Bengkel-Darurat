import assert from "node:assert/strict";
import test from "node:test";
import { GEJALA, TARIF_DASAR, hitungEstimasi, rupiah, validasiFoto } from "./gejala.ts";

test("perkiraan = tarif dasar + jasa gejala", () => {
  const hasil = hitungEstimasi("ban-bocor");
  assert.equal(hasil.perkiraan, TARIF_DASAR + 35_000);
  assert.equal(hasil.perkiraan, 85_000);
});

test("setiap gejala punya skenario terburuk di atas perkiraan awal", () => {
  for (const gejala of GEJALA) {
    const hasil = hitungEstimasi(gejala.id);
    assert.ok(hasil.skenarioTerburuk > hasil.perkiraan, gejala.id);
  }
});

test("gejala asing ditolak", () => {
  assert.throws(() => hitungEstimasi("mesin-meledak" as never), /gejala tidak dikenal/);
});

test("foto harus gambar maksimal 5 MB", () => {
  assert.equal(validasiFoto({ type: "image/jpeg", size: 1024 }), null);
  assert.match(validasiFoto({ type: "application/pdf", size: 1024 }) ?? "", /gambar/);
  assert.match(validasiFoto({ type: "image/png", size: 6 * 1024 * 1024 }) ?? "", /5 MB/);
});

test("format rupiah", () => {
  assert.equal(rupiah(170_000), "Rp 170.000");
});
