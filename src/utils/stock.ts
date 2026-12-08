import { InventoryItem } from '@/types';

export interface StockPlan {
  safetyStock: number;
  reorderPoint: number;
  reorderQuantity: number;
}

// Classic inventory planning:
//   safety stock    ≈ 1.5 x sqrt(lead time) x daily variability proxy
//   reorder point   = (avg daily sales x lead time) + safety stock
//   reorder quantity ≈ 14 days of cover
export function calculateStockPlan(item: InventoryItem): StockPlan {
  const d = Math.max(0, item.avgDailySales);
  const lead = Math.max(1, item.leadTimeDays);
  const safety = Math.max(item.minThreshold, Math.ceil(1.5 * Math.sqrt(lead) * Math.max(1, d * 0.5)));
  const reorderPoint = Math.ceil(d * lead) + safety;
  const reorderQuantity = Math.max(1, Math.ceil(d * 14));
  return { safetyStock: safety, reorderPoint, reorderQuantity };
}

export function suggestedReorderItems(inventory: InventoryItem[]): { item: InventoryItem; plan: StockPlan }[] {
  return inventory
    .filter(i => {
      const plan = calculateStockPlan(i);
      return i.reorderPoint != null ? i.stockQuantity <= i.reorderPoint : i.stockQuantity <= plan.reorderPoint;
    })
    .map(item => ({ item, plan: calculateStockPlan(item) }));
}
