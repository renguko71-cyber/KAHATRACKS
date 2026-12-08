import { Transaction, InventoryItem, ResearchErrorInsight } from '@/types';

export function isToday(dateStr: string): boolean {
  const d = new Date(dateStr);
  const now = new Date();
  return d.getDate() === now.getDate() && d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
}

export function isSameDay(d1: Date, d2: Date): boolean {
  return d1.getDate() === d2.getDate() && d1.getMonth() === d2.getMonth() && d1.getFullYear() === d2.getFullYear();
}

export function formatPeso(amount: number): string {
  return '₱' + Math.round(amount).toLocaleString('en-PH');
}

export function formatPesoDecimal(amount: number): string {
  return '₱' + amount.toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

// Cash on Hand = all cash/gcash/maya inflows minus all cash/gcash/maya outflows
// Utang sales do NOT add to cash. External utang (customer credit) leaves cash
// untouched; internal utang (cash/goods taken from the business) DOES reduce cash.
export function calculateCashOnHand(transactions: Transaction[]): number {
  let cash = 0;
  for (const t of transactions) {
    switch (t.type) {
      case 'sale_cash':
        cash += t.amount;
        break;
      case 'payment_utang':
        cash += t.amount;
        break;
      case 'sale_utang':
        // Internal utang: the business itself is shorted — cash leaves now.
        if (t.utangSource === 'internal') cash -= t.amount;
        break;
      case 'expense':
      case 'inventory_buy':
      case 'loan_payment':
      case 'owner_draw':
        cash -= t.amount;
        break;
    }
  }
  return cash;
}

// Cash by wallet: physical cash, gcash, maya
export function calculateWalletBreakdown(transactions: Transaction[]) {
  const wallets = { cash: 0, gcash: 0, maya: 0, bank: 0, utang: 0 };
  for (const t of transactions) {
    const method = t.paymentMethod;
    if (t.type === 'sale_cash' || t.type === 'payment_utang') {
      if (method === 'cash') wallets.cash += t.amount;
      else if (method === 'gcash') wallets.gcash += t.amount;
      else if (method === 'maya') wallets.maya += t.amount;
      else if (method === 'bank') wallets.bank += t.amount;
    } else if (t.type === 'expense' || t.type === 'inventory_buy' || t.type === 'loan_payment' || t.type === 'owner_draw') {
      if (method === 'cash') wallets.cash -= t.amount;
      else if (method === 'gcash') wallets.gcash -= t.amount;
      else if (method === 'maya') wallets.maya -= t.amount;
      else if (method === 'bank') wallets.bank -= t.amount;
    } else if (t.type === 'sale_utang') {
      if (t.utangSource === 'internal') {
        if (method === 'cash') wallets.cash -= t.amount;
        else if (method === 'gcash') wallets.gcash -= t.amount;
        else if (method === 'maya') wallets.maya -= t.amount;
        else if (method === 'bank') wallets.bank -= t.amount;
      } else {
        wallets.utang += t.amount;
      }
    }
  }
  return wallets;
}

// Gross profit = revenue from sold goods - cost of those goods
export function calculateGrossProfit(transactions: Transaction[]): number {
  let profit = 0;
  for (const t of transactions) {
    if (t.type === 'sale_cash' || t.type === 'sale_utang') {
      const cost = t.costPrice || 0;
      profit += t.amount - cost;
    }
  }
  return profit;
}

export function calculateTodayProfit(transactions: Transaction[]): number {
  return calculateGrossProfit(transactions.filter(t => isToday(t.date)));
}

export function calculateTodayInflow(transactions: Transaction[]): number {
  return transactions
    .filter(t => isToday(t.date) && (t.type === 'sale_cash' || t.type === 'payment_utang'))
    .reduce((sum, t) => sum + t.amount, 0);
}

export function calculateTodayOutflow(transactions: Transaction[]): number {
  return transactions
    .filter(t => isToday(t.date) && (
      t.type === 'expense' || t.type === 'inventory_buy' || t.type === 'loan_payment' || t.type === 'owner_draw' ||
      (t.type === 'sale_utang' && t.utangSource === 'internal')))
    .reduce((sum, t) => sum + t.amount, 0);
}

export function calculateTotalUncollectedUtang(transactions: Transaction[]): number {
  const utangSales = transactions.filter(t => t.type === 'sale_utang').reduce((s, t) => s + t.amount, 0);
  const utangPayments = transactions.filter(t => t.type === 'payment_utang').reduce((s, t) => s + t.amount, 0);
  return Math.max(0, utangSales - utangPayments);
}

export function calculateCapitalTiedInStock(inventory: InventoryItem[]): number {
  return inventory.reduce((sum, i) => sum + i.costPrice * i.stockQuantity, 0);
}

// Average daily net cash flow from past N days (excluding today)
export function calculateAvgDailyCashFlow(transactions: Transaction[], days: number): number {
  const now = new Date();
  const dailyNet: number[] = [];
  for (let d = 1; d <= days; d++) {
    const day = new Date(now);
    day.setDate(day.getDate() - d);
    const dayTxns = transactions.filter(t => isSameDay(new Date(t.date), day));
    const inflow = dayTxns.filter(t => t.type === 'sale_cash' || t.type === 'payment_utang').reduce((s, t) => s + t.amount, 0);
    const outflow = dayTxns.filter(t => t.type === 'expense' || t.type === 'inventory_buy' || t.type === 'loan_payment' || t.type === 'owner_draw').reduce((s, t) => s + t.amount, 0);
    dailyNet.push(inflow - outflow);
  }
  if (dailyNet.length === 0) return 0;
  return dailyNet.reduce((a, b) => a + b, 0) / dailyNet.length;
}

function calculateAvgDailyInflow(transactions: Transaction[], days: number): number {
  const now = new Date();
  let total = 0;
  let count = 0;
  for (let d = 1; d <= days; d++) {
    const day = new Date(now);
    day.setDate(day.getDate() - d);
    const dayTxns = transactions.filter(t => isSameDay(new Date(t.date), day));
    const inflow = dayTxns.filter(t => t.type === 'sale_cash' || t.type === 'payment_utang').reduce((s, t) => s + t.amount, 0);
    total += inflow;
    count++;
  }
  return count > 0 ? total / count : 0;
}

function calculateAvgDailyOutflow(transactions: Transaction[], days: number): number {
  const now = new Date();
  let total = 0;
  let count = 0;
  for (let d = 1; d <= days; d++) {
    const day = new Date(now);
    day.setDate(day.getDate() - d);
    const dayTxns = transactions.filter(t => isSameDay(new Date(t.date), day));
    const outflow = dayTxns.filter(t => t.type === 'expense' || t.type === 'inventory_buy' || t.type === 'loan_payment' || t.type === 'owner_draw').reduce((s, t) => s + t.amount, 0);
    total += outflow;
    count++;
  }
  return count > 0 ? total / count : 0;
}

// Error detector: identify cash traps
export function detectErrors(
  transactions: Transaction[],
  inventory: InventoryItem[],
  customers: { name: string; totalUtang: number; lastPurchaseDate: string }[]
): ResearchErrorInsight[] {
  const errors: ResearchErrorInsight[] = [];
  const cashOnHand = calculateCashOnHand(transactions);
  const grossProfit = calculateGrossProfit(transactions);
  const uncollectedUtang = calculateTotalUncollectedUtang(transactions);
  const capitalTied = calculateCapitalTiedInStock(inventory);
  const lowStockItems = inventory.filter(i => i.stockQuantity <= i.minThreshold);

  // Error 1: Profit > Cash (classic MSME trap)
  if (grossProfit > cashOnHand * 1.5 && uncollectedUtang > cashOnHand * 0.5) {
    errors.push({
      id: 'err_profit_cash_confusion',
      severity: 'critical',
      title: 'Profitable but Cash-Starved',
      description: `Your gross profit is ₱${Math.round(grossProfit).toLocaleString()} but actual cash on hand is only ₱${Math.round(cashOnHand).toLocaleString()}. ₱${Math.round(uncollectedUtang).toLocaleString()} is trapped in customer utang. This is the #1 cause of MSME closure (Erram 2026).`,
      researchBasis: 'Erram (2026); Borromeo & Cervantes (2024) — 73% of MSME failures stem from confusing profit with cash availability.',
      actionLabel: 'Collect Outstanding Utang',
      actionRoute: 'utang',
    });
  }

  // Error 2: Capital tied in slow-moving inventory
  if (capitalTied > cashOnHand * 2 && lowStockItems.length === 0) {
    errors.push({
      id: 'err_overstock',
      severity: 'warning',
      title: 'Overstocked: Capital Trapped in Inventory',
      description: `₱${Math.round(capitalTied).toLocaleString()} is tied up in unsold inventory. Consider running a "buy 1 take 1" promo to convert stock back to cash before expiry.`,
      researchBasis: 'Santos et al. (2024) — Overstocking reduces inventory turnover ratio, a predictor of MSME distress.',
      actionLabel: 'Review Inventory',
      actionRoute: 'inventory',
    });
  }

  // Error 3: Low stock on fast-moving items
  if (lowStockItems.length > 0) {
    const names = lowStockItems.map(i => i.name).slice(0, 3).join(', ');
    errors.push({
      id: 'err_low_stock',
      severity: 'warning',
      title: `${lowStockItems.length} Items Need Restocking`,
      description: `${names} ${lowStockItems.length > 3 ? 'and others' : ''} are at or below minimum stock level. Restock soon to avoid lost sales.`,
      researchBasis: 'Lamatao & Sanchez (2025) — Stockouts cause 18% of lost monthly revenue in sari-sari stores.',
      actionLabel: 'Restock Now',
      actionRoute: 'inventory',
    });
  }

  // Error 4: Overdue utang customers
  const overdueCustomers = customers.filter(c => {
    if (c.totalUtang <= 0) return false;
    const daysSince = (Date.now() - new Date(c.lastPurchaseDate).getTime()) / 86400000;
    return daysSince > 14;
  });
  if (overdueCustomers.length > 0) {
    errors.push({
      id: 'err_overdue_utang',
      severity: 'critical',
      title: `${overdueCustomers.length} Suki with Overdue Utang (>14 days)`,
      description: `${overdueCustomers.map(c => c.name).join(', ')} haven't paid their utang in over 2 weeks. The longer utang stays uncollected, the lower the recovery rate (Borromeo & Cervantes 2024: recovery drops below 40% after 30 days).`,
      researchBasis: 'Borromeo & Cervantes (2024) — Utang recovery rate drops to 40% after 30 days and 15% after 60 days.',
      actionLabel: 'Send Reminders',
      actionRoute: 'utang',
    });
  }

  // Error 5: Cash runway < 3 days
  const avgDaily = calculateAvgDailyCashFlow(transactions, 7);
  if (cashOnHand > 0 && avgDaily < 0) {
    const runwayDays = Math.abs(Math.round(cashOnHand / avgDaily));
    if (runwayDays < 7) {
      errors.push({
        id: 'err_short_runway',
        severity: 'critical',
        title: `Cash Runway: Only ${runwayDays} Days Left`,
        description: `At current spending rate, you'll run out of cash in ${runwayDays} days. Cut non-essential expenses and prioritize collecting utang.`,
        researchBasis: 'Erram (2026) — MSMEs with <7 days cash runway have 85% probability of closure within 60 days.',
        actionLabel: 'View Cash Forecast',
        actionRoute: 'forecast',
      });
    }
  }

  return errors;
}

// Last 14-day summary for reports
export function calculatePeriodSummary(transactions: Transaction[], days: number) {
  const now = new Date();
  const cutoff = new Date(now);
  cutoff.setDate(cutoff.getDate() - days);

  const periodTxns = transactions.filter(t => new Date(t.date) >= cutoff);

  const totalSales = periodTxns.filter(t => t.type === 'sale_cash' || t.type === 'sale_utang').reduce((s, t) => s + t.amount, 0);
  const totalCashIn = periodTxns.filter(t => t.type === 'sale_cash' || t.type === 'payment_utang').reduce((s, t) => s + t.amount, 0);
  const totalCashOut = periodTxns.filter(t => t.type === 'expense' || t.type === 'inventory_buy' || t.type === 'loan_payment' || t.type === 'owner_draw').reduce((s, t) => s + t.amount, 0);
  const grossProfit = calculateGrossProfit(periodTxns);
  const utangSales = periodTxns.filter(t => t.type === 'sale_utang').reduce((s, t) => s + t.amount, 0);
  const utangCollected = periodTxns.filter(t => t.type === 'payment_utang').reduce((s, t) => s + t.amount, 0);

  return {
    totalSales,
    totalCashIn,
    totalCashOut,
    netCashFlow: totalCashIn - totalCashOut,
    grossProfit,
    utangSales,
    utangCollected,
    transactionCount: periodTxns.length,
  };
}
