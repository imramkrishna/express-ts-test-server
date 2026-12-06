import { Router, Request, Response } from "express";
import { applyStockAdjustment, getStockLevel } from "../services/inventory";

const router = Router();

router.get("/inventory/:sku", (req: Request, res: Response) => {
  const level = getStockLevel(req.params.sku);
  if (!level) {
    res.status(404).json({ error: "SKU not found" });
    return;
  }
  res.json(level);
});

// Warehouse system pushes stock changes here. We acknowledge immediately so the
// sender doesn't time out and resend while the adjustment is being applied.
router.post("/webhooks/inventory", (req: Request, res: Response) => {
  const { sku, delta } = req.body ?? {};
  if (typeof sku !== "string" || typeof delta !== "number") {
    res.status(400).json({ error: "Expected JSON body with string 'sku' and numeric 'delta'" });
    return;
  }

  res.status(202).json({ accepted: true });
  applyStockAdjustment(sku, delta);
});

export default router;
