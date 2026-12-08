import { Transaction, InventoryItem, SukiCustomer } from '@/types';
import { isToday, isSameDay } from '@/utils/finance';

export interface BusinessHealth {
  stars: number; // 0-5
  label: string;
  reasons: string[];
}

export function calculateBusinessHealth(
  transactions: Transaction[],
  inventory: InventoryItem[],
  customers: SukiCustomer[]
): BusinessHealth {
  const reasons: string[] = [];
  let stars = 0;

  const todayProfitDays = countRecentProfitableDays(transactions, 7);
  if (todayProfitDays >= 5) {
    stars += 2;
    reasons.push(`Profitable on ${todayProfitDays} of the last 7 days`);
  } else if (todayProfitDays >= 3) {
    stars += 1;
    reasons.push(`Profitable on ${todayProfitDays} of the last 7 days — aim for 5+`);
  } else {
    reasons.push(`Only ${todayProfitDays} profitable day(s) in the last 7`);
  }

  const cashShare = collectRate(transactions);
  if (cashShare >= 0.7) {
    stars += 1;
    reasons.push(`${Math.round(cashShare * 100)}% of sales are collected as cash`);
  } else {
    reasons.push(`Only ${Math.round(cashShare * 100)}% of sales collected as cash — collect utang`);
  }

  const outOfStock = inventory.filter(i => i.stockQuantity <= 0).length;
  if (inventory.length > 0 && outOfStock === 0) {
    stars += 1;
    reasons.push('No products are out of stock');
  } else if (inventory.length > 0) {
    reasons.push(`${outOfStock} product(s) out of stock`);
  }

  const overdue = customers.filter(c => {
    if (c.totalUtang <= 0) return false;
    return (Date.now() - new Date(c.lastPurchaseDate).getTime()) / 86400000 > 14;
  }).length;
  if (overdue === 0) {
    stars += 1;
    reasons.push('No utang is overdue beyond 14 days');
  } else {
    reasons.push(`${overdue} suki with utang overdue beyond 14 days`);
  }

  return { stars: Math.min(5, stars), label: starLabel(stars), reasons };
}

function starLabel(stars: number): string {
  if (stars >= 5) return 'Outstanding';
  if (stars >= 4) return 'Strong';
  if (stars >= 3) return 'Steady';
  if (stars >= 2) return 'Needs Work';
  return 'At Risk';
}

function countRecentProfitableDays(transactions: Transaction[], days: number): number {
  let count = 0;
  const now = new Date();
  for (let d = 0; d < days; d++) {
    const day = new Date(now);
    day.setDate(day.getDate() - d);
    const dayTxns = transactions.filter(t => isSameDay(new Date(t.date), day));
    const profit = dayTxns
      .filter(t => t.type === 'sale_cash' || t.type === 'sale_utang')
      .reduce((s, t) => s + t.amount - (t.costPrice || 0), 0);
    if (profit > 0) count++;
  }
  return count;
}

function collectRate(transactions: Transaction[]): number {
  const sales = transactions.filter(t => t.type === 'sale_cash' || t.type === 'sale_utang');
  if (sales.length === 0) return 1;
  const cashSales = sales.filter(t => t.type === 'sale_cash').length;
  const paidUtang = sales.filter(t => t.type === 'sale_utang' && t.isPaid).length;
  return (cashSales + paidUtang) / sales.length;
}

// Recording streak: consecutive days (ending today or yesterday) with at least
// one transaction recorded.
export function calculateRecordStreak(transactions: Transaction[]): { streak: number; recordedToday: boolean } {
  const recordedToday = transactions.some(t => isToday(t.date));
  const daysWithRecords = new Set(
    transactions.map(t => {
      const d = new Date(t.date);
      return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
    })
  );
  let streak = 0;
  const cursor = new Date();
  if (!recordedToday) cursor.setDate(cursor.getDate() - 1);
  for (let i = 0; i < 365; i++) {
    const key = `${cursor.getFullYear()}-${cursor.getMonth()}-${cursor.getDate()}`;
    if (daysWithRecords.has(key)) {
      streak++;
      cursor.setDate(cursor.getDate() - 1);
    } else {
      break;
    }
  }
  return { streak, recordedToday };
}
