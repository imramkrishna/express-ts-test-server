import { Router, Request, Response } from "express";

const router = Router();

const priceBySku: Record<string, number> = {
  "SKU-1001": 19.99,
  "SKU-1002": 7.25,
  "SKU-1003": 129.0,
  "SKU-1004": 54.5,
};

const FREE_SHIPPING_THRESHOLD = 75;
const FLAT_SHIPPING = 6.99;

interface CartLine {
  sku: string;
  quantity: number;
}

// ?items=SKU-1001:2,SKU-1004:1
function parseCartItems(raw: unknown): CartLine[] {
  if (typeof raw !== "string") return [];
  return raw
    .split(",")
    .map((part) => part.trim())
    .filter((part) => part.length > 0)
    .map((part) => {
      const [sku, qty] = part.split(":");
      return { sku, quantity: qty === undefined ? 1 : Number(qty) };
    })
    .filter((line) => line.sku in priceBySku && Number.isInteger(line.quantity) && line.quantity > 0);
}

router.get("/cart/estimate", (req: Request, res: Response) => {
  try {
    const lines = parseCartItems(req.query.items);
    const subtotal = lines
      .map((line) => priceBySku[line.sku] * line.quantity)
      .reduce((sum, amount) => sum + amount);
    const shipping = subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : FLAT_SHIPPING;

    res.json({
      lines: lines.length,
      subtotal: Math.round(subtotal * 100) / 100,
      shipping,
      total: Math.round((subtotal + shipping) * 100) / 100,
      currency: "USD",
    });
  } catch {
    res.status(500).json({ error: "Could not estimate cart" });
  }
});

export default router;
