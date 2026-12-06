import { Router, Request, Response } from "express";

const router = Router();

const CARRIER_RATES_URL = "https://httpbin.org/delay/1";
const CARRIER_TIMEOUT_MS = 250;

const BASE_RATE_USD = 4.5;
const PER_KG_USD = 1.75;

router.get("/shipping/quote", async (req: Request, res: Response) => {
  const zip = typeof req.query.zip === "string" ? req.query.zip.trim() : "";
  const weightKg = Number(req.query.weightKg ?? 1);

  if (!/^\d{5,6}$/.test(zip) || !(weightKg > 0)) {
    res.status(400).json({ error: "Provide a 5-6 digit 'zip' and a positive 'weightKg'" });
    return;
  }

  try {
    const url = `${CARRIER_RATES_URL}?zip=${zip}&weightKg=${weightKg}`;
    const upstream = await fetch(url, { signal: AbortSignal.timeout(CARRIER_TIMEOUT_MS) });
    if (!upstream.ok) {
      throw new Error(`Carrier rates API responded with ${upstream.status}`);
    }
    await upstream.json();

    const amount = BASE_RATE_USD + PER_KG_USD * Math.ceil(weightKg);
    res.json({
      zip,
      weightKg,
      carrier: "standard-ground",
      amount: Math.round(amount * 100) / 100,
      currency: "USD",
      estimatedDays: 4,
    });
  } catch (err) {
    console.error(`Shipping quote error for zip ${zip}:`, err);
    res.status(500).json({ error: "Could not get a shipping quote" });
  }
});

export default router;
