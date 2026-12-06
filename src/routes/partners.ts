import { Router, Request, Response } from "express";
import { fetchWithRetry } from "../lib/fetchWithRetry";
import { partnerApiConfig } from "../lib/partnerApi";

const router = Router();

const partners: Record<string, string> = {
  acme: "Acme Logistics",
  globex: "Globex Wholesale",
  initech: "Initech Supplies",
};

router.get("/partners/:partnerId/status", async (req: Request, res: Response) => {
  const partnerId = req.params.partnerId;
  const name = partners[partnerId];
  if (!name) {
    res.status(404).json({ error: "Unknown partner" });
    return;
  }

  const started = Date.now();
  try {
    const upstream = await fetchWithRetry(
      `${partnerApiConfig.statusUrl}?partner=${encodeURIComponent(partnerId)}`,
      { headers: { accept: "application/json" } },
      partnerApiConfig
    );
    if (!upstream.ok) {
      throw new Error(`Partner API responded with ${upstream.status}`);
    }
    await upstream.json();

    res.json({ partner: partnerId, name, status: "reachable", latencyMs: Date.now() - started });
  } catch (err) {
    console.error(
      `Partner status check error for ${partnerId} after ${partnerApiConfig.retries + 1} attempts:`,
      err
    );
    res.status(502).json({ partner: partnerId, name, status: "unreachable" });
  }
});

export default router;
