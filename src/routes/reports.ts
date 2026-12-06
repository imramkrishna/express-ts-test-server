import crypto from "crypto";
import { Router, Request, Response } from "express";

const router = Router();

const DAY_MS = 24 * 60 * 60 * 1000;
const ORDERS_PER_DAY = 8000;
const REGIONS = ["asia-south1", "europe-west1", "us-central1", "us-east4"];
const CHANNELS = ["web", "ios", "android", "partner"];
const CSV_HEADER =
  "order_date,order_id,customer_email,sku,product_name,quantity,unit_price,currency,region,channel\n";

interface SalesExport {
  id: string;
  days: number;
  rows: number;
  createdAt: string;
  body: Buffer;
}

// Kept so a finished export can be downloaded again without regenerating it.
const generatedExports: SalesExport[] = [];

function buildSalesCsv(days: number): { body: Buffer; rows: number } {
  const chunks: Buffer[] = [Buffer.from(CSV_HEADER)];
  const start = Date.now() - days * DAY_MS;
  let rows = 0;

  for (let d = 0; d < days; d++) {
    const date = new Date(start + d * DAY_MS).toISOString().slice(0, 10);
    const lines: string[] = [];
    for (let n = 0; n < ORDERS_PER_DAY; n++) {
      const sku = 1000 + ((d * 31 + n) % 240);
      lines.push(
        [
          date,
          `ord_${date.replace(/-/g, "")}_${String(n).padStart(5, "0")}`,
          `customer${(n * 7919) % 50000}@example.com`,
          `SKU-${sku}`,
          `"Product ${sku} - standard edition"`,
          1 + (n % 5),
          (4.99 + (sku % 40) * 1.25).toFixed(2),
          "USD",
          REGIONS[n % REGIONS.length],
          CHANNELS[(n + d) % CHANNELS.length],
        ].join(",")
      );
    }
    chunks.push(Buffer.from(lines.join("\n") + "\n"));
    rows += lines.length;
  }

  return { body: Buffer.concat(chunks), rows };
}

router.post("/reports/exports", (req: Request, res: Response) => {
  const requested = Number(req.body?.days ?? 30);
  const days = Number.isFinite(requested) ? Math.min(Math.max(Math.trunc(requested), 1), 90) : 30;

  const { body, rows } = buildSalesCsv(days);
  const salesExport: SalesExport = {
    id: crypto.randomUUID(),
    days,
    rows,
    createdAt: new Date().toISOString(),
    body,
  };
  generatedExports.push(salesExport);

  console.log(`Generated sales export ${salesExport.id}: ${rows} rows, ${body.length} bytes`);
  res.status(201).json({
    id: salesExport.id,
    days,
    rows,
    sizeBytes: body.length,
    downloadUrl: `/reports/exports/${salesExport.id}`,
  });
});

router.get("/reports/exports/:id", (req: Request, res: Response) => {
  const found = generatedExports.find((e) => e.id === req.params.id);
  if (!found) {
    res.status(404).json({ error: "Export not found" });
    return;
  }
  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader("Content-Disposition", `attachment; filename="sales-${found.days}d.csv"`);
  res.send(found.body);
});

export default router;
