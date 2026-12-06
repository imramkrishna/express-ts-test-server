import { Router, Request, Response } from "express";

const router = Router();

interface Item {
  id: number;
  sku: string;
  name: string;
  priceCents: number;
}

const CATEGORIES = ["Mug", "Notebook", "Sticker", "Hoodie", "Tote"];

const items: Item[] = Array.from({ length: 45 }, (_, i) => ({
  id: i + 1,
  sku: `ITM-${String(i + 1).padStart(4, "0")}`,
  name: `${CATEGORIES[i % CATEGORIES.length]} #${Math.floor(i / CATEGORIES.length) + 1}`,
  priceCents: 499 + ((i * 137) % 4000),
}));

const DEFAULT_PAGE_SIZE = 10;
const MAX_PAGE_SIZE = 50;

function toListItem(item: Item) {
  return {
    id: item.id,
    sku: item.sku,
    name: item.name,
    price: (item.priceCents / 100).toFixed(2),
  };
}

router.get("/items", (req: Request, res: Response) => {
  const page = Number(req.query.page ?? 1);
  const pageSize = Math.min(Number(req.query.pageSize ?? DEFAULT_PAGE_SIZE), MAX_PAGE_SIZE);

  if (!Number.isInteger(page) || !Number.isInteger(pageSize) || pageSize < 1) {
    res.status(400).json({ error: "page and pageSize must be integers" });
    return;
  }

  const totalPages = Math.ceil(items.length / pageSize);
  const start = (page - 1) * pageSize;
  const end = Math.min(start + pageSize, items.length);

  const results = [];
  for (let i = start; i <= end; i++) {
    results.push(toListItem(items[i]));
  }

  res.json({
    page,
    pageSize,
    totalPages,
    totalItems: items.length,
    items: results,
  });
});

export default router;
