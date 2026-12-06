import { Router, Request, Response } from "express";
import { log } from "../lib/log";

const router = Router();

const articles = [
  { slug: "payment-error", title: "What to do when you see a payment error", tags: ["payments", "error"] },
  { slug: "order-status", title: "Tracking your order status", tags: ["orders", "shipping"] },
  { slug: "export-reports", title: "Exporting sales reports to CSV", tags: ["reports", "csv"] },
  { slug: "error-codes", title: "Common error codes and what they mean", tags: ["error", "api"] },
  { slug: "returns", title: "Returns and refunds", tags: ["orders", "refunds"] },
];

router.get("/help/search", (req: Request, res: Response) => {
  const q = typeof req.query.q === "string" ? req.query.q.trim().toLowerCase() : "";
  if (!q) {
    res.status(400).json({ error: "Provide a search term in 'q'" });
    return;
  }

  const results = articles.filter((a) => a.title.toLowerCase().includes(q) || a.tags.includes(q));
  log.info(`user searched for "${q}"`, { results: results.length });
  res.json({ query: q, results });
});

export default router;
