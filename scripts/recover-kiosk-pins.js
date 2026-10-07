// One-time offline recovery: for every employee who has a bcrypt pin_hash
// but no plaintext `pin` yet, brute-forces the 10,000 possible 4-digit
// codes against their hash to recover the actual PIN, then writes it to
// the new `pin` column. Needed because bcrypt hashes can't be reversed —
// this is the only way to populate `pin` without resetting everyone.
//
// Run locally against the real DB (uses SUPABASE_URL +
// SUPABASE_SERVICE_ROLE_KEY from .env.local): node scripts/recover-kiosk-pins.js
//
// Splits employees across one worker thread per CPU core so the brute
// force actually uses all available cores — can still take a while
// (minutes, possibly over an hour for many employees on a modest machine)
// since this is bcrypt at full cost, just parallelized. Each worker reports
// (and this script saves) one employee at a time as it's found, rather than
// batching a whole worker's results until it finishes everything assigned
// to it — so progress is visible, and a crash partway through doesn't lose
// anything already found. Safe to re-run: already-recovered employees (pin
// already set) are skipped.

const { Worker, isMainThread, parentPort, workerData } = require("worker_threads");

if (isMainThread) {
  const fs = require("fs");
  const path = require("path");
  const os = require("os");

  function loadEnvLocal() {
    const envPath = path.join(__dirname, "..", ".env.local");
    const content = fs.readFileSync(envPath, "utf8");
    for (const line of content.split("\n")) {
      const match = line.match(/^([A-Z_0-9]+)=(.*)$/);
      if (match) {
        process.env[match[1]] = match[2].replace(/^['"]|['"]$/g, "");
      }
    }
  }

  async function main() {
    loadEnvLocal();
    const { createClient } = require("@supabase/supabase-js");

    const supabase = createClient(
      process.env.SUPABASE_URL,
      process.env.SUPABASE_SERVICE_ROLE_KEY,
      { auth: { persistSession: false, autoRefreshToken: false } }
    );

    const { data: employees, error } = await supabase
      .from("employees")
      .select("id, full_name, pin_hash")
      .not("pin_hash", "is", null)
      .is("pin", null);

    if (error) throw error;

    if (employees.length === 0) {
      console.log("Nothing to recover — every employee with a PIN already has `pin` set.");
      return;
    }

    const numWorkers = Math.max(1, Math.min(os.cpus().length, employees.length));
    console.log(
      `Recovering PINs for ${employees.length} employee(s) across ${numWorkers} worker thread(s)...`
    );

    const chunks = Array.from({ length: numWorkers }, () => []);
    employees.forEach((emp, i) => chunks[i % numWorkers].push(emp));

    const start = Date.now();
    let processedCount = 0;
    let recoveredCount = 0;

    async function handleResult(result) {
      processedCount++;
      if (!result.pin) {
        console.warn(
          `[${processedCount}/${employees.length}] No PIN found for ${result.full_name} (${result.id}).`
        );
        return;
      }
      const { error: updateError } = await supabase
        .from("employees")
        .update({ pin: result.pin })
        .eq("id", result.id);
      if (updateError) {
        console.error(
          `[${processedCount}/${employees.length}] Failed to save PIN for ${result.full_name}: ${updateError.message}`
        );
      } else {
        recoveredCount++;
        console.log(`[${processedCount}/${employees.length}] Saved PIN for ${result.full_name}.`);
      }
    }

    await Promise.all(
      chunks
        .filter((chunk) => chunk.length > 0)
        .map(
          (chunk) =>
            new Promise((resolve, reject) => {
              const worker = new Worker(__filename, { workerData: chunk });
              const pending = [];
              worker.on("message", (result) => {
                pending.push(handleResult(result));
              });
              worker.on("error", reject);
              worker.on("exit", () => {
                Promise.all(pending).then(resolve, reject);
              });
            })
        )
    );

    const elapsedSec = ((Date.now() - start) / 1000).toFixed(1);
    console.log(`Finished in ${elapsedSec}s — recovered ${recoveredCount}/${employees.length}.`);
  }

  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
} else {
  const bcrypt = require("bcryptjs");
  const employees = workerData;

  for (const employee of employees) {
    let found = null;
    for (let i = 0; i <= 9999; i++) {
      const candidate = String(i).padStart(4, "0");
      if (bcrypt.compareSync(candidate, employee.pin_hash)) {
        found = candidate;
        break;
      }
    }
    parentPort.postMessage({ id: employee.id, full_name: employee.full_name, pin: found });
  }
}
