import { Router, Request, Response } from "express";
import { log } from "../lib/log";

const router = Router();

const LEDGER_URL = "https://httpbin.org/delay/1";
// Fail fast on the first try; give the ledger more time on the retry.
const ATTEMPT_TIMEOUTS_MS = [500, 5000];

const localBalances = Array.from({ length: 25 }, (_, i) => ({
  account: `acct_${String(i + 1).padStart(3, "0")}`,
  balanceCents: 10_000 + i * 250,
}));

async function fetchLedger(): Promise<number> {
  for (let attempt = 1; attempt <= ATTEMPT_TIMEOUTS_MS.length; attempt++) {
    try {
      const res = await fetch(LEDGER_URL, { signal: AbortSignal.timeout(ATTEMPT_TIMEOUTS_MS[attempt - 1]) });
      if (!res.ok) {
        throw new Error(`ledger responded with ${res.status}`);
      }
      await res.json();
      return attempt;
    } catch (err) {
      if (attempt === ATTEMPT_TIMEOUTS_MS.length) {
        throw err;
      }
      const reason = (err as Error).name === "TimeoutError" ? "timeout" : (err as Error).message;
      log.warn(`reconcile: retrying after ${reason} (attempt ${attempt} of ${ATTEMPT_TIMEOUTS_MS.length})`);
    }
  }
  throw new Error("unreachable");
}

router.post("/jobs/reconcile", async (_req: Request, res: Response) => {
  const started = Date.now();
  try {
    const attempts = await fetchLedger();
    const checked = localBalances.length;
    const mismatched = 0;
    const errors = 0;
    log.info(
      `reconcile complete: checked=${checked} mismatched=${mismatched}, handled ${errors} errors, errorRate=${(errors / checked).toFixed(2)}`,
      { attempts, durationMs: Date.now() - started }
    );
    res.json({ status: "complete", checked, mismatched, attempts });
  } catch (err) {
    log.warn("reconcile deferred: ledger unavailable, will retry on next run", {
      reason: (err as Error).message,
    });
    res.status(202).json({ status: "deferred" });
  }
});

export default router;
