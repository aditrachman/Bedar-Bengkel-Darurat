import assert from "node:assert/strict";
import test from "node:test";
import { totalBiaya, JASA_DASAR } from "./mekanik.ts";

test("total jasa dasar", () => {
  assert.equal(totalBiaya(JASA_DASAR), 180_000);
});

test("array kosong total nol", () => {
  assert.equal(totalBiaya([]), 0);
});