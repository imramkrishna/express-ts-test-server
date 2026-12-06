export interface StockLevel {
  sku: string;
  onHand: number;
  updatedAt: string;
}

const initialStock: Array<[string, number]> = [
  ["SKU-1001", 40],
  ["SKU-1002", 12],
  ["SKU-1003", 0],
  ["SKU-1004", 125],
];

const stock = new Map<string, StockLevel>(
  initialStock.map(([sku, onHand]) => [sku, { sku, onHand, updatedAt: new Date().toISOString() }])
);

const auditLog: { sku: string; delta: number; at: string }[] = [];

function recordAudit(sku: string, delta: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(() => {
      auditLog.push({ sku, delta, at: new Date().toISOString() });
      resolve();
    }, 25);
  });
}

export function getStockLevel(sku: string): StockLevel | undefined {
  return stock.get(sku);
}

export async function applyStockAdjustment(sku: string, delta: number): Promise<StockLevel> {
  await recordAudit(sku, delta);

  const level = stock.get(sku);
  if (!level) {
    throw new Error(`Unknown SKU ${sku} in inventory adjustment`);
  }

  level.onHand = Math.max(0, level.onHand + delta);
  level.updatedAt = new Date().toISOString();
  console.log(`Inventory updated: ${sku} onHand=${level.onHand}`);
  return level;
}
