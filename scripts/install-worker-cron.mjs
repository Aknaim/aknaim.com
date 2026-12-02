/**
 * OpenNext regenerates `.open-next/worker.js` on every build and that file is
 * the Worker entry. Append the chess-peaks scheduled handler after the build,
 * before `wrangler deploy`, without replacing the fetch handler.
 */
import fs from "node:fs";
import path from "node:path";

const workerPath = path.join(process.cwd(), ".open-next", "worker.js");
const marker = "storeRefreshedChessPeaks";

const source = fs.readFileSync(workerPath, "utf8");
if (source.includes(marker)) {
  console.log("Chess peaks cron already attached.");
  process.exit(0);
}

if (!source.includes("export default {")) {
  throw new Error("OpenNext worker.js has no default export; cron was not attached.");
}

const closing = "\n};";
const closingAt = source.lastIndexOf(closing);
if (closingAt === -1) {
  throw new Error("OpenNext worker.js closing brace was not found; cron was not attached.");
}

const scheduled = `
    async scheduled(_controller, env, ctx) {
        ctx.waitUntil(storeRefreshedChessPeaks(env.INTEREST_SETTINGS));
    },`;

const next = `import { storeRefreshedChessPeaks } from "../src/lib/chess/refresh-peaks.ts";
${source.slice(0, closingAt)}${scheduled}${source.slice(closingAt)}`;

fs.writeFileSync(workerPath, next);
console.log("Attached chess peaks cron to .open-next/worker.js");
