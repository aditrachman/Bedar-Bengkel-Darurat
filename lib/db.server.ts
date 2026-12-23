import {
  closeSync,
  mkdirSync,
  openSync,
  readFileSync,
  renameSync,
  statSync,
  unlinkSync,
  writeFileSync,
} from "node:fs";
import os from "node:os";
import path from "node:path";
import {
  buatSeedState,
  normalisasiDatabaseState,
  terapkanBuatOrder,
  terapkanSimpanLayanan,
  terapkanUbahMekanik,
  terapkanUbahOrder,
  type DatabaseState,
  type Layanan,
  type Mekanik,
  type Order,
  type PatchMekanikInput,
  type PatchOrderInput,
} from "./bengkel";

export type { DatabaseState, PatchMekanikInput, PatchOrderInput };

export type StorageMode = "file" | "tmp" | "memory";

type StorageTarget = {
  mode: StorageMode;
  dbPath: string | null;
  persistent: boolean;
  envKey: string;
};

const LOCK_STALE_MS = 5000;
const LOCK_TIMEOUT_MS = 5000;
const FS_FALLBACK_CODES = new Set(["EROFS", "EACCES", "EPERM", "ENOENT", "ENOTDIR"]);

const globalStore = globalThis as typeof globalThis & {
  __bengkelMemoryDb?: DatabaseState;
  __bengkelStorageTarget?: StorageTarget;
};

function apakahLingkunganServerless(): boolean {
  return Boolean(
    process.env.VERCEL ||
      process.env.NETLIFY ||
      process.env.AWS_LAMBDA_FUNCTION_NAME,
  );
}

function cobaSiapkanFolder(filePath: string): boolean {
  const dir = path.dirname(filePath);
  const probe = path.join(
    dir,
    `.probe.${process.pid}.${Date.now()}.${Math.random().toString(36).slice(2, 8)}`,
  );
  try {
    mkdirSync(dir, { recursive: true });
    writeFileSync(probe, "", "utf8");
    unlinkSync(probe);
    return true;
  } catch {
    return false;
  }
}

function resolveStorageTarget(): StorageTarget {
  const envPath = process.env.BENGKEL_DB_PATH?.trim() ?? "";
  const envKey = `${envPath}|${apakahLingkunganServerless() ? "1" : "0"}`;
  const cached = globalStore.__bengkelStorageTarget;
  if (cached && cached.envKey === envKey) {
    return cached;
  }

  let resolved: StorageTarget;

  if (envPath) {
    const customPath = path.resolve(envPath);
    if (cobaSiapkanFolder(customPath)) {
      resolved = {
        mode: "file",
        dbPath: customPath,
        persistent: true,
        envKey,
      };
      globalStore.__bengkelStorageTarget = resolved;
      return resolved;
    }
  }

  if (!apakahLingkunganServerless()) {
    const localPath = path.join(process.cwd(), "data", "bengkel-db.json");
    if (cobaSiapkanFolder(localPath)) {
      resolved = {
        mode: "file",
        dbPath: localPath,
        persistent: true,
        envKey,
      };
      globalStore.__bengkelStorageTarget = resolved;
      return resolved;
    }
  }

  const tmpPath = path.join(os.tmpdir(), "bengkel-darurat-berjalan", "bengkel-db.json");
  if (cobaSiapkanFolder(tmpPath)) {
    resolved = {
      mode: "tmp",
      dbPath: tmpPath,
      persistent: false,
      envKey,
    };
    globalStore.__bengkelStorageTarget = resolved;
    return resolved;
  }

  resolved = {
    mode: "memory",
    dbPath: null,
    persistent: false,
    envKey,
  };
  globalStore.__bengkelStorageTarget = resolved;
  return resolved;
}

function turunkanKeMemory(target: StorageTarget, seedJikaKosong?: DatabaseState): StorageTarget {
  if (!globalStore.__bengkelMemoryDb) {
    globalStore.__bengkelMemoryDb = seedJikaKosong ?? buatSeedState();
  }
  const fallback: StorageTarget = {
    mode: "memory",
    dbPath: null,
    persistent: false,
    envKey: target.envKey,
  };
  globalStore.__bengkelStorageTarget = fallback;
  return fallback;
}

function tidurSinkron(ms: number) {
  const buf = new SharedArrayBuffer(4);
  const view = new Int32Array(buf);
  Atomics.wait(view, 0, 0, ms);
}

function tulisAtomik(dbPath: string, state: DatabaseState) {
  mkdirSync(path.dirname(dbPath), { recursive: true });
  const tmpPath = `${dbPath}.${process.pid}.${Date.now()}.${Math.random()
    .toString(36)
    .slice(2, 8)}.tmp`;
  writeFileSync(tmpPath, JSON.stringify(state, null, 2), "utf8");

  let percobaan = 0;
  while (true) {
    try {
      renameSync(tmpPath, dbPath);
      return;
    } catch (err) {
      percobaan += 1;
      const kode = (err as NodeJS.ErrnoException).code;
      if (percobaan >= 10 || (kode !== "EPERM" && kode !== "EBUSY" && kode !== "EACCES")) {
        try {
          unlinkSync(tmpPath);
        } catch {
          // abaikan error cleanup
        }
        throw err;
      }
      tidurSinkron(25);
    }
  }
}

function denganLock<T>(dbPath: string, aksi: () => T): T {
  const lockPath = `${dbPath}.lock`;
  mkdirSync(path.dirname(dbPath), { recursive: true });
  const batas = Date.now() + LOCK_TIMEOUT_MS;
  let fd: number | null = null;

  while (fd === null) {
    try {
      fd = openSync(lockPath, "wx");
    } catch (err) {
      const kode = (err as NodeJS.ErrnoException).code;
      if (kode !== "EEXIST") throw err;
      try {
        const info = statSync(lockPath);
        if (Date.now() - info.mtimeMs > LOCK_STALE_MS) {
          unlinkSync(lockPath);
          continue;
        }
      } catch {
        continue;
      }
      if (Date.now() > batas) {
        throw new Error("Database sedang sibuk, coba lagi sebentar.");
      }
      tidurSinkron(20);
    }
  }

  try {
    return aksi();
  } finally {
    try {
      closeSync(fd);
    } catch {
      // abaikan
    }
    try {
      unlinkSync(lockPath);
    } catch {
      // abaikan
    }
  }
}

function bacaMentahDariFile(dbPath: string): DatabaseState {
  try {
    const teks = readFileSync(dbPath, "utf8");
    const parsed = JSON.parse(teks) as Partial<DatabaseState>;
    const state = normalisasiDatabaseState(parsed);
    globalStore.__bengkelMemoryDb = state;
    return state;
  } catch (err) {
    const kode = (err as NodeJS.ErrnoException).code;
    if (kode === "ENOENT" || err instanceof SyntaxError) {
      const seed = globalStore.__bengkelMemoryDb ?? buatSeedState();
      tulisAtomik(dbPath, seed);
      globalStore.__bengkelMemoryDb = seed;
      return seed;
    }
    throw err;
  }
}

function bacaDariMemory(): DatabaseState {
  if (!globalStore.__bengkelMemoryDb) {
    globalStore.__bengkelMemoryDb = buatSeedState();
  }
  return globalStore.__bengkelMemoryDb;
}

export function apakahDbPersisten(): boolean {
  return resolveStorageTarget().persistent;
}

export function modePenyimpananDb(): StorageMode {
  return resolveStorageTarget().mode;
}

export function bacaDatabase(): DatabaseState {
  const target = resolveStorageTarget();
  if (target.mode === "memory" || !target.dbPath) {
    return bacaDariMemory();
  }

  try {
    return denganLock(target.dbPath, () => bacaMentahDariFile(target.dbPath!));
  } catch (err) {
    const kode = (err as NodeJS.ErrnoException).code ?? "";
    if (FS_FALLBACK_CODES.has(kode)) {
      turunkanKeMemory(target);
      return bacaDariMemory();
    }
    throw err;
  }
}

function ubahDatabase<T>(ubah: (state: DatabaseState) => { state: DatabaseState; hasil: T }): T {
  const target = resolveStorageTarget();
  if (target.mode === "memory" || !target.dbPath) {
    const sekarang = bacaDariMemory();
    const { state, hasil } = ubah(sekarang);
    globalStore.__bengkelMemoryDb = state;
    return hasil;
  }

  try {
    return denganLock(target.dbPath, () => {
      const sekarang = bacaMentahDariFile(target.dbPath!);
      const { state, hasil } = ubah(sekarang);
      tulisAtomik(target.dbPath!, state);
      globalStore.__bengkelMemoryDb = state;
      return hasil;
    });
  } catch (err) {
    const kode = (err as NodeJS.ErrnoException).code ?? "";
    if (FS_FALLBACK_CODES.has(kode)) {
      turunkanKeMemory(target);
      const sekarang = bacaDariMemory();
      const { state, hasil } = ubah(sekarang);
      globalStore.__bengkelMemoryDb = state;
      return hasil;
    }
    throw err;
  }
}

export function buatOrderDb(orderBaru: Order): { order: Order; version: number } {
  return ubahDatabase((state) => {
    const res = terapkanBuatOrder(state, orderBaru);
    return { state: res.state, hasil: { order: res.order, version: res.version } };
  });
}

export function ubahOrderDb(
  idOrder: string,
  patch: PatchOrderInput,
): { order: Order; mekanik: Mekanik[]; version: number } | null {
  return ubahDatabase((state) => {
    const res = terapkanUbahOrder(state, idOrder, patch);
    if (!res) return { state, hasil: null };
    return {
      state: res.state,
      hasil: { order: res.order, mekanik: res.mekanik, version: res.version },
    };
  });
}

export function ubahMekanikDb(
  idMekanik: string,
  patch: PatchMekanikInput,
): { mekanik: Mekanik; version: number } | null {
  return ubahDatabase((state) => {
    const res = terapkanUbahMekanik(state, idMekanik, patch);
    if (!res) return { state, hasil: null };
    return {
      state: res.state,
      hasil: { mekanik: res.mekanik, version: res.version },
    };
  });
}

export function simpanLayananDb(
  daftar: Layanan[],
): { layanan: Layanan[]; version: number } {
  return ubahDatabase((state) => {
    const res = terapkanSimpanLayanan(state, daftar);
    return { state: res.state, hasil: { layanan: res.layanan, version: res.version } };
  });
}

export function pulihkanDatabaseDb(mentah: Partial<DatabaseState>): DatabaseState {
  return ubahDatabase((sekarang) => {
    const kandidat = normalisasiDatabaseState(mentah);
    // Hanya pulihkan state dari klien pada server ephemeral yang masih baru (version === 1).
    if (sekarang.version > 1 || kandidat.version <= 1) {
      return { state: sekarang, hasil: sekarang };
    }
    return { state: kandidat, hasil: kandidat };
  });
}

export function resetDatabaseDb(): DatabaseState {
  const target = resolveStorageTarget();
  const seed = buatSeedState();
  globalStore.__bengkelMemoryDb = seed;

  if (target.mode === "memory" || !target.dbPath) {
    return seed;
  }

  try {
    return denganLock(target.dbPath, () => {
      tulisAtomik(target.dbPath!, seed);
      return seed;
    });
  } catch (err) {
    const kode = (err as NodeJS.ErrnoException).code ?? "";
    if (FS_FALLBACK_CODES.has(kode)) {
      turunkanKeMemory(target, seed);
      return seed;
    }
    throw err;
  }
}
