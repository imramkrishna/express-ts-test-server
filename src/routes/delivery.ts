import { Router, Request, Response } from "express";

const router = Router();

interface Delivery {
  orderId: string;
  carrier: string;
  hours: number;
}

const deliveryHours = [18, 36, 7, 52, 120, 9, 26, 64, 4, 30, 96, 12, 41, 150, 22];
const carriers = ["standard-ground", "express-air", "regional-courier"];

const deliveries: Delivery[] = deliveryHours.map((hours, i) => ({
  orderId: `ord_${2001 + i}`,
  carrier: carriers[i % carriers.length],
  hours,
}));

function percentile(sorted: number[], p: number): number {
  return sorted[Math.floor(p * (sorted.length - 1))];
}

router.get("/delivery/stats", (_req: Request, res: Response) => {
  const hours = deliveries.map((d) => d.hours).sort();
  const average = hours.reduce((sum, h) => sum + h, 0) / hours.length;

  res.json({
    deliveries: hours.length,
    fastestHours: hours[0],
    slowestHours: hours[hours.length - 1],
    medianHours: percentile(hours, 0.5),
    p90Hours: percentile(hours, 0.9),
    averageHours: Math.round(average * 10) / 10,
  });
});

export default router;
