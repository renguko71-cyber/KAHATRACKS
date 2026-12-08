import { FileText, Download, Database, TrendingUp, TrendingDown, Wallet, Award } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { Transaction, InventoryItem, SukiCustomer, RecurringBill, Language } from '@/types';
import { translations } from '@/i18n/translations';
import { calculatePeriodSummary, calculateCashOnHand, calculateGrossProfit, calculateTotalUncollectedUtang, formatPeso } from '@/utils/finance';
import jsPDF from 'jspdf';

interface ReportsProps {
  transactions: Transaction[];
  inventory: InventoryItem[];
  customers: SukiCustomer[];
  recurringBills: RecurringBill[];
  language: Language;
  onLoadDemo: () => void;
}

export default function Reports({ transactions, inventory, customers, recurringBills, language, onLoadDemo }: ReportsProps) {
  const t = translations[language];
  const summary = calculatePeriodSummary(transactions, 14);
  const cashOnHand = calculateCashOnHand(transactions);
  const totalProfit = calculateGrossProfit(transactions);
  const uncollectedUtang = calculateTotalUncollectedUtang(transactions);

  // Daily breakdown chart for last 14 days
  const dailyData: { date: string; inflow: number; outflow: number; profit: number }[] = [];
  const now = new Date();
  for (let d = 13; d >= 0; d--) {
    const day = new Date(now);
    day.setDate(day.getDate() - d);
    const dayTxns = transactions.filter(t => {
      const td = new Date(t.date);
      return td.getDate() === day.getDate() && td.getMonth() === day.getMonth() && td.getFullYear() === day.getFullYear();
    });
    const inflow = dayTxns.filter(t => t.type === 'sale_cash' || t.type === 'payment_utang').reduce((s, t) => s + t.amount, 0);
    const outflow = dayTxns.filter(t => t.type === 'expense' || t.type === 'inventory_buy' || t.type === 'loan_payment').reduce((s, t) => s + t.amount, 0);
    const profit = dayTxns.filter(t => t.type === 'sale_cash' || t.type === 'sale_utang').reduce((s, t) => s + (t.amount - (t.costPrice || 0)), 0);
    dailyData.push({
      date: day.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      inflow: Math.round(inflow),
      outflow: Math.round(outflow),
      profit: Math.round(profit),
    });
  }

  const handleExportPDF = () => {
    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();

    // Header
    doc.setFillColor(15, 23, 42);
    doc.rect(0, 0, pageWidth, 30, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(18);
    doc.setFont('helvetica', 'bold');
    doc.text('KahaTrack - Store Financial Report', 14, 15);
    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    doc.text(`Generated: ${new Date().toLocaleDateString('en-PH')}`, 14, 23);

    // Summary section
    doc.setTextColor(15, 23, 42);
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.text('14-Day Performance Summary', 14, 42);

    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    let y = 52;
    const lines = [
      `Total Sales (Halin):          ${formatPeso(summary.totalSales)}`,
      `Total Cash In:                ${formatPeso(summary.totalCashIn)}`,
      `Total Cash Out:               ${formatPeso(summary.totalCashOut)}`,
      `Net Cash Flow:                ${formatPeso(summary.netCashFlow)}`,
      `Gross Profit (Paper):         ${formatPeso(summary.grossProfit)}`,
      `Utang Sales:                  ${formatPeso(summary.utangSales)}`,
      `Utang Collected:              ${formatPeso(summary.utangCollected)}`,
      `Total Transactions:           ${summary.transactionCount}`,
      ``,
      `Current Cash on Hand:         ${formatPeso(cashOnHand)}`,
      `Total Uncollected Utang:      ${formatPeso(uncollectedUtang)}`,
      `Lifetime Gross Profit:        ${formatPeso(totalProfit)}`,
    ];
    for (const line of lines) {
      doc.text(line, 14, y);
      y += 6;
    }

    // Inventory section
    y += 6;
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.text('Inventory Summary', 14, y);
    y += 8;
    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    for (const item of inventory) {
      doc.text(`${item.name.padEnd(30)} Stock: ${item.stockQuantity} ${item.unit}  Profit/unit: P${item.sellingPrice - item.costPrice}`, 14, y);
      y += 5;
      if (y > 270) break;
    }

    // Research attribution
    y += 10;
    doc.setFontSize(8);
    doc.setFont('helvetica', 'italic');
    doc.setTextColor(100, 100, 100);
    doc.text('Research basis: Erram (2026), Borromeo & Cervantes (2024), Santos et al. (2024), Lamatao & Sanchez (2025)', 14, y);
    doc.text('SDG 1, 8 & 9: Built to support MSME financial resilience in the Philippines', 14, y + 4);

    doc.save('KahaTrack_Report.pdf');
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-slate-900">{t.reports.title}</h1>
        <p className="text-slate-500 mt-1">{t.reports.subtitle}</p>
      </div>

      {/* Action buttons */}
      <div className="flex flex-wrap gap-3">
        <button
          onClick={handleExportPDF}
          className="flex items-center gap-2 px-5 py-3 bg-gradient-to-r from-emerald-500 to-teal-600 text-white rounded-xl font-semibold hover:shadow-lg transition"
        >
          <Download size={18} /> {t.reports.exportPdf}
        </button>
        <button
          onClick={onLoadDemo}
          className="flex items-center gap-2 px-5 py-3 bg-white border border-slate-200 text-slate-700 rounded-xl font-semibold hover:bg-slate-50 transition"
        >
          <Database size={18} /> {t.reports.loadLapuLapuCase}
        </button>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <div className="w-10 h-10 rounded-xl bg-emerald-100 flex items-center justify-center mb-2">
            <TrendingUp className="text-emerald-600" size={20} />
          </div>
          <p className="text-xs text-slate-500">{t.reports.totalSales}</p>
          <p className="text-xl font-bold text-emerald-600">{formatPeso(summary.totalSales)}</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <div className="w-10 h-10 rounded-xl bg-blue-100 flex items-center justify-center mb-2">
            <Wallet className="text-blue-600" size={20} />
          </div>
          <p className="text-xs text-slate-500">{t.reports.totalCashIn}</p>
          <p className="text-xl font-bold text-blue-600">{formatPeso(summary.totalCashIn)}</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <div className="w-10 h-10 rounded-xl bg-red-100 flex items-center justify-center mb-2">
            <TrendingDown className="text-red-600" size={20} />
          </div>
          <p className="text-xs text-slate-500">{t.reports.totalCashOut}</p>
          <p className="text-xl font-bold text-red-600">{formatPeso(summary.totalCashOut)}</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <div className="w-10 h-10 rounded-xl bg-purple-100 flex items-center justify-center mb-2">
            <FileText className="text-purple-600" size={20} />
          </div>
          <p className="text-xs text-slate-500">{t.reports.totalPaperProfit}</p>
          <p className="text-xl font-bold text-purple-600">{formatPeso(summary.grossProfit)}</p>
        </div>
      </div>

      {/* Net cash flow */}
      <div className="bg-gradient-to-br from-slate-900 to-slate-800 rounded-2xl p-6 text-white">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-slate-300">{t.reports.netCashFlow} (14 days)</p>
            <p className={`text-3xl font-bold mt-1 ${summary.netCashFlow >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
              {summary.netCashFlow >= 0 ? '+' : ''}{formatPeso(summary.netCashFlow)}
            </p>
          </div>
          <div className="text-right">
            <p className="text-sm text-slate-300">Cash on Hand</p>
            <p className="text-2xl font-bold text-emerald-400">{formatPeso(cashOnHand)}</p>
          </div>
        </div>
      </div>

      {/* Daily chart */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6">
        <h3 className="text-lg font-bold text-slate-900 mb-4">{t.reports.weeklySummary}</h3>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={dailyData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
            <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#64748b' }} angle={-45} textAnchor="end" height={60} />
            <YAxis tick={{ fontSize: 11, fill: '#64748b' }} tickFormatter={v => '₱' + (v >= 1000 ? (v / 1000).toFixed(0) + 'k' : v)} />
            <Tooltip formatter={(value: any) => formatPeso(Number(value))} contentStyle={{ borderRadius: '12px', border: '1px solid #e2e8f0', fontSize: '12px' }} />
            <Legend wrapperStyle={{ fontSize: '12px' }} />
            <Bar dataKey="inflow" name="Cash In" fill="#10b981" radius={[4, 4, 0, 0]} />
            <Bar dataKey="outflow" name="Cash Out" fill="#ef4444" radius={[4, 4, 0, 0]} />
            <Bar dataKey="profit" name="Profit" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* SDG badge */}
      <div className="bg-gradient-to-r from-emerald-50 to-teal-50 border border-emerald-200 rounded-2xl p-5 flex items-center gap-3">
        <Award size={28} className="text-emerald-600 flex-shrink-0" />
        <div>
          <p className="text-sm font-semibold text-emerald-900">{t.reports.sdgBadge}</p>
          <p className="text-xs text-emerald-700 mt-1">
            Research dataset: Lapu-Lapu City, Cebu | 14-day observation | Authentic sari-sari store pricing & patterns
          </p>
        </div>
      </div>
    </div>
  );
}
