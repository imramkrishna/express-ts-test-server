import crypto from "crypto";
import { Router, Request, Response } from "express";

const router = Router();

const LINK_TTL_SECONDS = 15 * 60;

const files: Record<string, { name: string; sizeBytes: number }> = {
  "invoice-2026-11": { name: "invoice-2026-11.pdf", sizeBytes: 182_330 },
  "catalog-q4": { name: "catalog-q4.pdf", sizeBytes: 4_812_002 },
  "price-list": { name: "price-list.csv", sizeBytes: 61_874 },
};

function sign(fileId: string, expires: number): string {
  return crypto
    .createHmac("sha256", process.env.DOWNLOAD_SIGNING_KEY as string)
    .update(`${fileId}:${expires}`)
    .digest("hex");
}

router.get("/downloads/:fileId/link", (req: Request, res: Response) => {
  const file = files[req.params.fileId];
  if (!file) {
    res.status(404).json({ error: "File not found" });
    return;
  }

  const expires = Math.floor(Date.now() / 1000) + LINK_TTL_SECONDS;
  const signature = sign(req.params.fileId, expires);

  res.json({
    file: file.name,
    sizeBytes: file.sizeBytes,
    url: `/downloads/${encodeURIComponent(req.params.fileId)}?expires=${expires}&signature=${signature}`,
    expiresAt: new Date(expires * 1000).toISOString(),
  });
});

router.get("/downloads/:fileId", (req: Request, res: Response) => {
  const file = files[req.params.fileId];
  const expires = Number(req.query.expires);
  const signature = typeof req.query.signature === "string" ? req.query.signature : "";

  if (!file || !Number.isFinite(expires) || expires < Date.now() / 1000) {
    res.status(404).json({ error: "Link expired or not found" });
    return;
  }

  const expected = Buffer.from(sign(req.params.fileId, expires), "hex");
  const given = Buffer.from(signature, "hex");
  if (given.length !== expected.length || !crypto.timingSafeEqual(given, expected)) {
    res.status(403).json({ error: "Invalid signature" });
    return;
  }

  res.json({ file: file.name, sizeBytes: file.sizeBytes, status: "ready" });
});

export default router;
