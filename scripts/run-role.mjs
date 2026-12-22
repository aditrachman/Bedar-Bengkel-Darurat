import { spawn } from "node:child_process";
import path from "node:path";

const PORTS = {
  pelanggan: 3000,
  mekanik: 3001,
  bengkel: 3002,
};

const [, , mode, role, customPort] = process.argv;

if (!["dev", "build", "start"].includes(mode ?? "") || !(role in PORTS)) {
  console.error("Pemakaian: node scripts/run-role.mjs <dev|build|start> <pelanggan|mekanik|bengkel> [port]");
  process.exit(1);
}

const port = customPort || String(PORTS[role]);
const nextBin = path.join(process.cwd(), "node_modules", "next", "dist", "bin", "next");

const args = [nextBin, mode];
if (mode === "dev" || mode === "build") {
  args.push("--turbopack");
}
if (mode === "dev" || mode === "start") {
  args.push("-p", port);
}

const child = spawn(process.execPath, args, {
  stdio: "inherit",
  env: {
    ...process.env,
    APP_ROLE: role,
    NEXT_PUBLIC_APP_ROLE: role,
  },
});

const stop = (signal) => {
  if (!child.killed) {
    child.kill(signal);
  }
};

process.on("SIGINT", () => stop("SIGINT"));
process.on("SIGTERM", () => stop("SIGTERM"));

child.on("exit", (code, signal) => {
  if (signal) {
    process.kill(process.pid, signal);
    return;
  }
  process.exit(code ?? 0);
});
