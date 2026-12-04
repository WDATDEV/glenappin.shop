import "dotenv/config";

import { runCatalogSync } from "../src/lib/sync/run";

const args = process.argv.slice(2);
const known = new Set(["--full", "--dry-run"]);
const unknown = args.filter((arg) => !known.has(arg));

if (unknown.length > 0) {
  console.error(`Unknown arguments: ${unknown.join(" ")}`);
  process.exit(2);
}

const results = await runCatalogSync({
  full: args.includes("--full"),
  dryRun: args.includes("--dry-run"),
});

const failed = results.reduce((total, result) => total + result.failed, 0);
process.exit(failed > 0 ? 1 : 0);
