import { useState, useMemo } from 'react';
import { TrendingUp, Calendar, AlertTriangle, Sparkles, Plus, X, Pencil, Trash2 } from 'lucide-react';
import { ComposedChart, Line, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts';
import { Transaction, RecurringBill, Language } from '@/types';
import { translations } from '@/i18n/translations';
import { generateForecast, calculateCashOnHand, formatPeso } from '@/utils/statForecast';

interface ForecastProps {
  transactions: Transaction[];
  recurringBills: RecurringBill[];
  onAddBill: (bill: Omit<RecurringBill, 'id'>) => void;
  onUpdateBill: (id: string, updates: Partial<RecurringBill>) => void;
  onDeleteBill: (id: string) => void;
  language: Language;
}

const HORIZON_OPTIONS = [
  { days: 7, label: '1 Week' },
  { days: 30, label: '30 Days' },
  { days: 90, label: '3 Months' },
  { days: 180, label: '6 Months' },
  { days: 365, label: '1 Year' },
];

export default function Forecast({ transactions, recurringBills, onAddBill, onUpdateBill, onDeleteBill, language }: ForecastProps) {
  const t = translations[language];
  const [viewDays, setViewDays] = useState(7);
  const [simAmount, setSimAmount] = useState('');
  const [showBillForm, setShowBillForm] = useState(false);
  const [editingBill, setEditingBill] = useState<RecurringBill | null>(null);
  const [billForm, setBillForm] = useState({ title: '', amount: '', dueDay: '1', category: 'rent', frequency: 'monthly' });

  const currentCash = calculateCashOnHand(transactions);
  const forecast = useMemo(
    () => generateForecast(transactions, recurringBills, viewDays),
    [transactions, recurringBills, viewDays]
  );

  // Simulated forecast
  const simForecast = useMemo(() => {
    const amt = parseFloat(simAmount) || 0;
    if (amt <= 0) return null;
    return forecast.map(p => ({ ...p, closingCash: p.closingCash - amt }));
  }, [forecast, simAmount]);

  const chartData = (simForecast || forecast).map(p => ({
    date: viewDays > 30
      ? new Date(p.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
      : p.displayDate.split(',')[0],
    closingCash: Math.round(p.closingCash),
    projectedInflow: Math.round(p.projectedInflow),
    projectedOutflow: Math.round(p.projectedOutflow),
  }));

  const firstWarningDay = forecast.find(p => p.isWarning);
  const projectedEnd = forecast[forecast.length - 1]?.closingCash ?? 0;
  const simDay7 = simForecast && simForecast.length >= 7 ? simForecast[6].closingCash : 0;

  const handleAddBill = () => {
    if (!billForm.title || !billForm.amount) return;
    onAddBill({
      title: billForm.title,
      amount: parseFloat(billForm.amount),
      dueDayOfMonth: parseInt(billForm.dueDay) || 1,
      category: billForm.category as any,
      frequency: billForm.frequency as any,
    });
    setBillForm({ title: '', amount: '', dueDay: '1', category: 'rent', frequency: 'monthly' });
    setShowBillForm(false);
  };

  const openEditBill = (bill: RecurringBill) => {
    setEditingBill(bill);
    setBillForm({
      title: bill.title,
      amount: String(bill.amount),
      dueDay: String(bill.dueDayOfMonth),
      category: bill.category,
      frequency: bill.frequency,
    });
  };

  const handleUpdateBill = () => {
    if (!editingBill || !billForm.title || !billForm.amount) return;
    onUpdateBill(editingBill.id, {
      title: billForm.title,
      amount: parseFloat(billForm.amount),
      dueDayOfMonth: parseInt(billForm.dueDay) || 1,
      category: billForm.category as any,
      frequency: billForm.frequency as any,
    });
    setEditingBill(null);
    setBillForm({ title: '', amount: '', dueDay: '1', category: 'rent', frequency: 'monthly' });
  };

  const handleDeleteBill = () => {
    if (!editingBill) return;
    onDeleteBill(editingBill.id);
    setEditingBill(null);
    setBillForm({ title: '', amount: '', dueDay: '1', category: 'rent', frequency: 'monthly' });
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-slate-900">{t.forecast.title}</h1>
        <p className="text-slate-500 mt-1">{t.forecast.subtitle}</p>
      </div>

      {/* View toggle */}
      <div className="flex flex-wrap gap-2">
        {HORIZON_OPTIONS.map(o => (
          <button
            key={o.days}
            onClick={() => setViewDays(o.days)}
            className={`px-5 py-2 rounded-xl text-sm font-semibold transition ${viewDays === o.days ? 'bg-emerald-500 text-white' : 'bg-white border border-slate-200 text-slate-600'}`}
          >
            {o.label}
          </button>
        ))}
      </div>

      {/* Runway alert */}
      <div className={`rounded-2xl p-5 ${firstWarningDay ? 'bg-gradient-to-r from-red-50 to-orange-50 border-2 border-red-200' : 'bg-gradient-to-r from-emerald-50 to-teal-50 border border-emerald-200'}`}>
        <div className="flex items-start gap-4">
          <div className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 ${firstWarningDay ? 'bg-red-500' : 'bg-emerald-500'}`}>
            {firstWarningDay ? <AlertTriangle className="text-white" size={24} /> : <TrendingUp className="text-white" size={24} />}
          </div>
          <div>
            <h3 className="text-lg font-bold text-slate-900">{t.forecast.runwayTitle}</h3>
            <p className="text-sm text-slate-700 mt-1">
              {firstWarningDay
                ? `${t.forecast.runwayWarning} ${firstWarningDay.displayDate}. Current cash: ${formatPeso(currentCash)}`
                : t.forecast.runwaySafe}
            </p>
          </div>
        </div>
      </div>

      {/* Chart */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6">
        <h3 className="text-lg font-bold text-slate-900 mb-4">
          {simForecast ? 'Simulated Cash Balance' : 'Projected Cash Balance'}
        </h3>
        <ResponsiveContainer width="100%" height={300}>
          <ComposedChart data={chartData}>
            <defs>
              <linearGradient id="cashGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
            <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#64748b' }} interval="preserveStartEnd" minTickGap={40} />
            <YAxis tick={{ fontSize: 11, fill: '#64748b' }} tickFormatter={v => '₱' + (v >= 1000 ? (v / 1000).toFixed(0) + 'k' : v)} />
            <Tooltip
              formatter={(value: any) => formatPeso(Number(value))}
              contentStyle={{ borderRadius: '12px', border: '1px solid #e2e8f0', fontSize: '12px' }}
            />
            <ReferenceLine y={0} stroke="#ef4444" strokeWidth={2} strokeDasharray="5 5" />
            <Area type="monotone" dataKey="closingCash" stroke="#10b981" strokeWidth={2} fill="url(#cashGradient)" />
            {simForecast && (
              <Line type="monotone" dataKey="projectedInflow" stroke="#3b82f6" strokeWidth={1} strokeDasharray="4 4" />
            )}
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      {/* What-if simulator */}
      <div className="bg-gradient-to-br from-slate-900 to-slate-800 rounded-2xl p-6 text-white">
        <div className="flex items-center gap-2 mb-3">
          <Sparkles size={20} className="text-emerald-400" />
          <h3 className="text-lg font-bold">{t.forecast.simulationTitle}</h3>
        </div>
        <p className="text-sm text-slate-300 mb-4">{t.forecast.simulationDesc}</p>
        <div className="flex items-center gap-3 flex-wrap">
          <label className="text-sm text-slate-300">{t.forecast.testPurchaseAmount}</label>
          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-lg font-bold text-slate-400">₱</span>
            <input
              type="number"
              value={simAmount}
              onChange={e => setSimAmount(e.target.value)}
              placeholder="0"
              className="pl-8 pr-4 py-2 bg-slate-700 border border-slate-600 rounded-xl text-white text-lg font-bold w-40 focus:outline-none focus:border-emerald-400"
            />
          </div>
        </div>
        {simAmount && parseFloat(simAmount) > 0 && (
          <div className="mt-4 p-4 bg-slate-700/50 rounded-xl">
            <p className="text-sm text-slate-300">{t.forecast.projectedBalance}:</p>
            <p className={`text-2xl font-bold mt-1 ${simDay7 < 0 ? 'text-red-400' : 'text-emerald-400'}`}>
              {formatPeso(simDay7)}
            </p>
            {simDay7 < 0 && (
              <p className="text-xs text-red-300 mt-2">Warning: This purchase would put your cash balance negative! Consider delaying or buying smaller quantities.</p>
            )}
          </div>
        )}
      </div>

      {/* Recurring bills */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Calendar size={20} className="text-slate-600" />
            <h3 className="text-lg font-bold text-slate-900">{t.forecast.recurringBills}</h3>
          </div>
          <button onClick={() => setShowBillForm(true)} className="flex items-center gap-1 px-3 py-2 bg-emerald-100 text-emerald-600 rounded-lg text-sm font-semibold hover:bg-emerald-200 transition">
            <Plus size={16} /> {t.forecast.addBill}
          </button>
        </div>
        <div className="space-y-2">
          {recurringBills.map(bill => {
            const nextDate = new Date();
            if (bill.frequency === 'monthly') {
              nextDate.setDate(bill.dueDayOfMonth);
              if (nextDate.getDate() < new Date().getDate()) {
                nextDate.setMonth(nextDate.getMonth() + 1);
              }
            } else if (bill.frequency === 'weekly' && bill.weeklyDay !== undefined) {
              const diff = (bill.weeklyDay - nextDate.getDay() + 7) % 7;
              nextDate.setDate(nextDate.getDate() + diff);
            }
            return (
              <div key={bill.id} className="flex items-center justify-between py-3 border-b border-slate-100 last:border-0">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-orange-100 flex items-center justify-center">
                    <Calendar size={16} className="text-orange-600" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-slate-900">{bill.title}</p>
                    <p className="text-xs text-slate-400 capitalize">{bill.frequency} · {bill.category}</p>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <p className="text-xs text-slate-400">Next due</p>
                    <p className="text-xs font-medium text-slate-600">{nextDate.toLocaleDateString('en-PH', { month: 'short', day: 'numeric' })}</p>
                  </div>
                  <p className="text-lg font-bold text-red-600">{formatPeso(bill.amount)}</p>
                  <div className="flex flex-col gap-1">
                    <button onClick={() => openEditBill(bill)} className="p-1.5 rounded-lg bg-slate-100 text-slate-500 hover:bg-slate-200 transition" aria-label={`Edit ${bill.title}`}>
                      <Pencil size={13} />
                    </button>
                    <button onClick={() => onDeleteBill(bill.id)} className="p-1.5 rounded-lg bg-red-50 text-red-500 hover:bg-red-100 transition" aria-label={`Remove ${bill.title}`}>
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* AI Insight */}
      <div className="bg-gradient-to-r from-purple-50 to-indigo-50 border border-purple-200 rounded-2xl p-5">
        <div className="flex items-center gap-2 mb-2">
          <Sparkles size={18} className="text-purple-600" />
          <h3 className="font-bold text-purple-900">{t.forecast.aiInsightTitle}</h3>
        </div>
        <p className="text-sm text-purple-700">{t.forecast.recommendation1}</p>
      </div>

      {/* Edit/remove bill modal */}
      {editingBill && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setEditingBill(null)}>
          <div className="bg-white rounded-2xl p-6 max-w-sm w-full" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-slate-900">Edit Bill</h3>
              <button onClick={() => setEditingBill(null)}><X size={20} className="text-slate-400" /></button>
            </div>
            <div className="space-y-3">
              <input type="text" placeholder="Bill title" value={billForm.title} onChange={e => setBillForm({ ...billForm, title: e.target.value })}
                className="w-full px-4 py-3 border border-slate-300 rounded-lg text-sm focus:outline-none focus:border-emerald-500" />
              <input type="number" placeholder="Amount" value={billForm.amount} onChange={e => setBillForm({ ...billForm, amount: e.target.value })}
                className="w-full px-4 py-3 border border-slate-300 rounded-lg text-sm focus:outline-none focus:border-emerald-500" />
              {billForm.frequency === 'monthly' ? (
                <div>
                  <label className="block text-xs font-medium text-slate-500 mb-1">Due day of month (1-31)</label>
                  <input type="number" min="1" max="31" value={billForm.dueDay} onChange={e => setBillForm({ ...billForm, dueDay: e.target.value })}
                    className="w-full px-4 py-3 border border-slate-300 rounded-lg text-sm focus:outline-none focus:border-emerald-500" />
                </div>
              ) : (
                <div>
                  <label className="block text-xs font-medium text-slate-500 mb-1">Due day of week</label>
                  <select
                    value={billForm.dueDay}
                    onChange={e => setBillForm({ ...billForm, dueDay: e.target.value })}
                    className="w-full px-3 py-3 border border-slate-300 rounded-lg text-sm focus:outline-none focus:border-emerald-500"
                  >
                    {['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'].map((d, i) => (
                      <option key={d} value={String(i)}>{d}</option>
                    ))}
                  </select>
                </div>
              )}
              <div className="grid grid-cols-2 gap-3">
                <select value={billForm.category} onChange={e => setBillForm({ ...billForm, category: e.target.value })}
                  className="px-3 py-3 border border-slate-300 rounded-lg text-sm focus:outline-none focus:border-emerald-500">
                  <option value="rent">Rent</option>
                  <option value="electricity">Electricity</option>
                  <option value="water">Water</option>
                  <option value="loan">Loan</option>
                  <option value="wages">Wages</option>
                  <option value="supplier">Supplier</option>
                  <option value="other">Other</option>
                </select>
                <select value={billForm.frequency} onChange={e => setBillForm({ ...billForm, frequency: e.target.value })}
                  className="px-3 py-3 border border-slate-300 rounded-lg text-sm focus:outline-none focus:border-emerald-500">
                  <option value="monthly">Monthly</option>
                  <option value="weekly">Weekly</option>
                </select>
              </div>
              <div className="flex gap-3 pt-2">
                <button onClick={handleDeleteBill}
                  className="flex-1 py-3 bg-red-500 text-white rounded-xl font-bold hover:bg-red-600 transition">
                  Remove Bill
                </button>
                <button onClick={handleUpdateBill} disabled={!billForm.title || !billForm.amount}
                  className="flex-1 py-3 bg-emerald-500 text-white rounded-xl font-bold hover:bg-emerald-600 transition disabled:opacity-50">
                  Save Changes
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add bill modal */}
      {showBillForm && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setShowBillForm(false)}>
          <div className="bg-white rounded-2xl p-6 max-w-sm w-full" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-slate-900">{t.forecast.addBill}</h3>
              <button onClick={() => setShowBillForm(false)}><X size={20} className="text-slate-400" /></button>
            </div>
            <div className="space-y-3">
              <input type="text" placeholder="Bill title (e.g., Rent)" value={billForm.title} onChange={e => setBillForm({ ...billForm, title: e.target.value })}
                className="w-full px-4 py-3 border border-slate-300 rounded-lg text-sm focus:outline-none focus:border-emerald-500" />
              <input type="number" placeholder="Amount" value={billForm.amount} onChange={e => setBillForm({ ...billForm, amount: e.target.value })}
                className="w-full px-4 py-3 border border-slate-300 rounded-lg text-sm focus:outline-none focus:border-emerald-500" />
              {billForm.frequency === 'monthly' && (
                <input type="number" min="1" max="31" placeholder="Due day of month (1-31)" value={billForm.dueDay} onChange={e => setBillForm({ ...billForm, dueDay: e.target.value })}
                  className="w-full px-4 py-3 border border-slate-300 rounded-lg text-sm focus:outline-none focus:border-emerald-500" />
              )}
              <div className="grid grid-cols-2 gap-3">
                <select value={billForm.category} onChange={e => setBillForm({ ...billForm, category: e.target.value })}
                  className="px-3 py-3 border border-slate-300 rounded-lg text-sm focus:outline-none focus:border-emerald-500">
                  <option value="rent">Rent</option>
                  <option value="electricity">Electricity</option>
                  <option value="water">Water</option>
                  <option value="loan">Loan</option>
                  <option value="wages">Wages</option>
                  <option value="supplier">Supplier</option>
                  <option value="other">Other</option>
                </select>
                <select value={billForm.frequency} onChange={e => setBillForm({ ...billForm, frequency: e.target.value })}
                  className="px-3 py-3 border border-slate-300 rounded-lg text-sm focus:outline-none focus:border-emerald-500">
                  <option value="monthly">Monthly</option>
                  <option value="weekly">Weekly</option>
                </select>
              </div>
              <button onClick={handleAddBill} disabled={!billForm.title || !billForm.amount}
                className="w-full py-3 bg-emerald-500 text-white rounded-xl font-bold hover:bg-emerald-600 transition disabled:opacity-50">
                Save Bill
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
