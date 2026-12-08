import { Transaction, RecurringBill, CashForecastPoint } from '@/types';
import { calculateCashOnHand, isSameDay, formatPeso } from '@/utils/finance';

export { calculateCashOnHand, formatPeso };

function buildDailyNetSeries(transactions: Transaction[], windowDays: number): number[] {
  const now = new Date();
  const series: number[] = [];
  for (let d = windowDays; d >= 1; d--) {
    const day = new Date(now);
    day.setDate(day.getDate() - d);
    const dayTxns = transactions.filter(t => isSameDay(new Date(t.date), day));
    const inflow = dayTxns
      .filter(t => t.type === 'sale_cash' || t.type === 'payment_utang')
      .reduce((s, t) => s + t.amount, 0);
    const outflow = dayTxns
      .filter(t =>
        t.type === 'expense' || t.type === 'inventory_buy' || t.type === 'loan_payment' || t.type === 'owner_draw' ||
        (t.type === 'sale_utang' && t.utangSource === 'internal'))
      .reduce((s, t) => s + t.amount, 0);
    series.push(inflow - outflow);
  }
  return series;
}

function mean(series: number[]): number {
  if (series.length === 0) return 0;
  return series.reduce((a, b) => a + b, 0) / series.length;
}

function difference(series: number[], lag: number): number[] {
  return series.slice(lag).map((v, i) => v - series[i]);
}

function autocorrelation(series: number[], lag: number): number {
  const n = series.length;
  if (n <= lag) return 0;
  const m = mean(series);
  let num = 0;
  let den = 0;
  for (let i = 0; i < n; i++) {
    const dev = series[i] - m;
    den += dev * dev;
    if (i < n - lag) num += dev * (series[i + lag] - m);
  }
  return den === 0 ? 0 : num / den;
}

// ARIMA(1,1,1): differences the series once, then forecasts with an AR(1) +
// MA(1) recursion on the differenced values.
export function arimaForecast(series: number[], horizon: number): number[] {
  if (series.length < 4) return Array(horizon).fill(mean(series));
  const d = difference(series, 1);
  const mu = mean(d);
  const phi = Math.max(-0.95, Math.min(0.95, autocorrelation(d, 1)));
  const residuals: number[] = d.map(v => v - (mu + phi * (v - mu)));
  const theta = Math.max(-0.95, Math.min(0.95, residuals.length > 1 ? autocorrelation(residuals, 1) : 0));

  const forecasts: number[] = [];
  let lastValue = series[series.length - 1];
  let prevDiff = mu;
  let prevResidual = mean(residuals);
  for (let h = 0; h < horizon; h++) {
    const nextDiff = mu + phi * (prevDiff - mu) + theta * prevResidual;
    const nextValue = lastValue + nextDiff;
    forecasts.push(nextValue);
    lastValue = nextValue;
    prevDiff = nextDiff;
    prevResidual = 0;
  }
  return forecasts;
}

function billsForDay(bills: RecurringBill[], date: Date): { amount: number; events: string[] } {
  let amount = 0;
  const events: string[] = [];
  for (const bill of bills) {
    if (bill.frequency === 'monthly' && date.getDate() === bill.dueDayOfMonth) {
      amount += bill.amount;
      events.push(`${bill.title}: ₱${bill.amount}`);
    } else if (bill.frequency === 'weekly' && bill.weeklyDay !== undefined && date.getDay() === bill.weeklyDay) {
      amount += bill.amount;
      events.push(`${bill.title}: ₱${bill.amount}`);
    }
  }
  return { amount, events };
}

export function generateForecast(
  transactions: Transaction[],
  bills: RecurringBill[],
  horizonDays: number
): CashForecastPoint[] {
  const windowDays = Math.min(120, Math.max(28, horizonDays * 2));
  const series = buildDailyNetSeries(transactions, windowDays);
  const rawForecasts = arimaForecast(series, horizonDays);

  // Damp the trend so long horizons converge toward the recent average
  // instead of compounding into an implausible drop/spike.
  const anchor = mean(series);
  const dailyNetForecasts = rawForecasts.map((v, i) => anchor + (v - anchor) * Math.pow(0.98, i + 1));

  const currentCash = calculateCashOnHand(transactions);
  const points: CashForecastPoint[] = [];
  let runningCash = currentCash;

  for (let d = 1; d <= horizonDays; d++) {
    const date = new Date();
    date.setDate(date.getDate() + d);
    const { amount: billOutflow, events } = billsForDay(bills, date);
    const projectedInflow = Math.max(0, dailyNetForecasts[d - 1]);
    const projectedOutflow = billOutflow;
    const netCashFlow = projectedInflow - projectedOutflow;
    runningCash += netCashFlow;
    points.push({
      date: date.toISOString(),
      displayDate: date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }),
      projectedInflow,
      projectedOutflow,
      netCashFlow,
      closingCash: runningCash,
      isWarning: runningCash < 0,
      scheduledEvents: events.length > 0 ? events : undefined,
    });
  }
  return points;
}
