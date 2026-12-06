import { Router, Request, Response } from "express";

const router = Router();

interface OrderLine {
  sku: string;
  quantity: number;
  unitPrice: number;
}

interface Order {
  id: string;
  customerId: string;
  status: "pending" | "paid" | "shipped" | "delivered";
  placedAt: string;
  items: OrderLine[];
  shippingAddress: { city: string; country: string };
}

const ordersById: Record<string, Order> = {
  ord_1001: {
    id: "ord_1001",
    customerId: "cus_201",
    status: "shipped",
    placedAt: "2026-11-28T10:15:00Z",
    items: [
      { sku: "SKU-1001", quantity: 2, unitPrice: 19.99 },
      { sku: "SKU-1004", quantity: 1, unitPrice: 54.5 },
    ],
    shippingAddress: { city: "Pune", country: "IN" },
  },
  ord_1002: {
    id: "ord_1002",
    customerId: "cus_202",
    status: "paid",
    placedAt: "2026-12-01T08:42:00Z",
    items: [{ sku: "SKU-1002", quantity: 3, unitPrice: 7.25 }],
    shippingAddress: { city: "Berlin", country: "DE" },
  },
  ord_1003: {
    id: "ord_1003",
    customerId: "cus_201",
    status: "delivered",
    placedAt: "2026-11-15T17:05:00Z",
    items: [{ sku: "SKU-1003", quantity: 1, unitPrice: 129.0 }],
    shippingAddress: { city: "Austin", country: "US" },
  },
};

function toOrderSummary(order: Order) {
  const total = order.items.reduce((sum, line) => sum + line.quantity * line.unitPrice, 0);
  return {
    id: order.id,
    customerId: order.customerId,
    status: order.status,
    placedAt: order.placedAt,
    itemCount: order.items.length,
    total: Math.round(total * 100) / 100,
    shipTo: `${order.shippingAddress.city}, ${order.shippingAddress.country}`,
  };
}

router.get("/orders/:id", (req: Request, res: Response) => {
  try {
    const order = ordersById[req.params.id];
    res.json(toOrderSummary(order));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to load order" });
  }
});

export default router;
