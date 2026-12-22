import { spawn } from "node:child_process";
import path from "node:path";

const ROLES = [
  { name: "pelanggan", label: "PELANGGAN :3000", port: 3000 },
  { name: "mekanik", label: "MEKANIK   :3001", port: 3001 },
  { name: "bengkel", label: "BENGKEL   :3002", port: 3002 },
];

const mode = process.argv[2] ?? "dev";
if (!["dev", "build", "start"].includes(mode)) {
  console.error("Pemakaian: node scripts/run-all.mjs <dev|build|start>");
  process.exit(1);
}

const runRoleScript = path.join(process.cwd(), "scripts", "run-role.mjs");

function prefixStream(stream, prefix, target) {
  let buffer = "";
  stream.on("data", (chunk) => {
    buffer += chunk.toString();
    const lines = buffer.split(/\r?\n/);
    buffer = lines.pop() ?? "";
    for (const line of lines) {
      target.write(`[${prefix}] ${line}\n`);
    }
  });
  stream.on("end", () => {
    if (buffer.length > 0) {
      target.write(`[${prefix}] ${buffer}\n`);
    }
  });
}

function runSequentialBuild() {
  let idx = 0;
  function next() {
    if (idx >= ROLES.length) {
      console.log("\nSemua build selesai (pelanggan, mekanik, bengkel).");
      process.exit(0);
    }
    const role = ROLES[idx++];
    console.log(`\n=== Building ${role.name} ===`);
    const child = spawn(process.execPath, [runRoleScript, "build", role.name], {
      stdio: "inherit",
    });
    child.on("exit", (code) => {
      if (code !== 0) {
        process.exit(code ?? 1);
      }
      next();
    });
  }
  next();
}

if (mode === "build") {
  runSequentialBuild();
} else {
  console.log("Menjalankan 3 layanan Bengkel Darurat dengan database bersama:");
  for (const role of ROLES) {
    console.log(`  - ${role.name.padEnd(10)} : http://localhost:${role.port}`);
  }
  console.log("Database bersama: data/bengkel-db.json\n");

  const children = ROLES.map((role) => {
    const child = spawn(process.execPath, [runRoleScript, mode, role.name, String(role.port)], {
      stdio: ["ignore", "pipe", "pipe"],
    });
    prefixStream(child.stdout, role.label, process.stdout);
    prefixStream(child.stderr, role.label, process.stderr);
    return child;
  });

  let shuttingDown = false;
  function shutdown() {
    if (shuttingDown) return;
    shuttingDown = true;
    for (const child of children) {
      if (!child.killed) {
        child.kill("SIGTERM");
      }
    }
  }

  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);

  let exited = 0;
  for (const child of children) {
    child.on("exit", () => {
      exited += 1;
      if (exited >= children.length) {
        process.exit(0);
      }
    });
  }
}
