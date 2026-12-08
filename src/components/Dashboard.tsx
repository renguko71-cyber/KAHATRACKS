import { TrendingUp, TrendingDown, Wallet, AlertTriangle, CheckCircle, Info, ChevronDown, ChevronUp, Star, Flame } from 'lucide-react';
import { useState } from 'react';
import { Transaction, InventoryItem, SukiCustomer } from '@/types';
import { translations } from '@/i18n/translations';
import { Language } from '@/types';
import {
  calculateTodayProfit, calculateCashOnHand, calculateTodayInflow, calculateTodayOutflow,
  calculateTotalUncollectedUtang, calculateWalletBreakdown, formatPeso, isToday,
} from '@/utils/finance';
import { calculateBusinessHealth, calculateRecordStreak } from '@/utils/gamification';

interface DashboardProps {
  transactions: Transaction[];
  inventory: InventoryItem[];
  customers: SukiCustomer[];
  language: Language;
  onNavigate: (page: any) => void;
}

export default function Dashboard({ transactions, inventory, customers, language, onNavigate }: DashboardProps) {
  const t = translations[language];
  const [showExplain, setShowExplain] = useState(false);

  const todayProfit = calculateTodayProfit(transactions);
  const cashOnHand = calculateCashOnHand(transactions);
  const todayInflow = calculateTodayInflow(transactions);
  const todayOutflow = calculateTodayOutflow(transactions);
  const netToday = todayInflow - todayOutflow;
  const uncollectedUtang = calculateTotalUncollectedUtang(transactions);
  const wallets = calculateWalletBreakdown(transactions);

  const todayTxns = transactions.filter(t => isToday(t.date)).slice(0, 8);

  const isCritical = uncollectedUtang > cashOnHand * 0.5 && cashOnHand < todayProfit * 2;
  const isHealthy = !isCritical && cashOnHand > 0;

  const health = calculateBusinessHealth(transactions, inventory, customers);
  const { streak, recordedToday } = calculateRecordStreak(transactions);

  const cashVsProfitGap = Math.abs(todayProfit - netToday);

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Page title */}
      <div>
        <h1 className="text-3xl font-bold text-slate-900">{t.appName}</h1>
        <p className="text-slate-500 mt-1">{t.tagline}</p>
      </div>

      {/* Critical Alert */}
      {isCritical && (
        <div className="bg-gradient-to-r from-red-50 to-orange-50 border-2 border-red-200 rounded-2xl p-5 animate-[fadeIn_0.3s_ease]">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-xl bg-red-500 flex items-center justify-center flex-shrink-0">
              <AlertTriangle className="text-white" size={24} />
            </div>
            <div className="flex-1">
              <h3 className="text-lg font-bold text-red-900">{t.dashboard.criticalAlertTitle}</h3>
              <p className="text-sm text-red-700 mt-1">{t.dashboard.criticalAlertDesc}</p>
              <button
                onClick={() => onNavigate('forecast')}
                className="mt-3 px-4 py-2 bg-red-500 text-white rounded-lg text-sm font-semibold hover:bg-red-600 transition"
              >
                {t.nav.forecast} →
              </button>
            </div>
          </div>
        </div>
      )}

      {isHealthy && cashOnHand > 1000 && (
        <div className="bg-gradient-to-r from-emerald-50 to-teal-50 border border-emerald-200 rounded-2xl p-5">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-xl bg-emerald-500 flex items-center justify-center flex-shrink-0">
              <CheckCircle className="text-white" size={24} />
            </div>
            <div>
              <h3 className="text-lg font-bold text-emerald-900">{t.dashboard.healthyAlertTitle}</h3>
              <p className="text-sm text-emerald-700 mt-1">{t.dashboard.healthyAlertDesc}</p>
            </div>
          </div>
        </div>
      )}

      {/* Business health: stars + streak */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="md:col-span-2 bg-gradient-to-br from-amber-50 to-orange-50 border border-amber-200 rounded-2xl p-6">
          <div className="flex items-center justify-between flex-wrap gap-3">
            <div>
              <h3 className="text-lg font-bold text-slate-900">Business Health</h3>
              <p className="text-sm font-semibold text-amber-700">{health.label}</p>
            </div>
            <div className="flex items-center gap-1">
              {[1, 2, 3, 4, 5].map(n => (
                <Star
                  key={n}
                  size={28}
                  className={n <= health.stars ? 'text-amber-400 fill-amber-400' : 'text-slate-300'}
                />
              ))}
            </div>
          </div>
          <ul className="mt-3 space-y-1">
            {health.reasons.map((r, i) => (
              <li key={i} className="text-xs text-slate-600 flex items-start gap-1.5">
                <span className="text-amber-500 mt-0.5">•</span> {r}
              </li>
            ))}
          </ul>
        </div>
        <div className={`rounded-2xl p-6 flex flex-col justify-center ${recordedToday ? 'bg-gradient-to-br from-orange-500 to-red-500 text-white' : 'bg-white border border-slate-200'}`}>
          <div className="flex items-center gap-2">
            <Flame size={24} className={recordedToday ? 'text-yellow-300' : 'text-slate-400'} />
            <p className={`text-sm font-medium ${recordedToday ? 'text-orange-100' : 'text-slate-500'}`}>Recording Streak</p>
          </div>
          <p className={`text-4xl font-bold mt-2 ${recordedToday ? 'text-white' : 'text-slate-900'}`}>{streak} {streak === 1 ? 'day' : 'days'}</p>
          <p className={`text-xs mt-2 ${recordedToday ? 'text-orange-100' : 'text-slate-500'}`}>
            {recordedToday ? 'You logged transactions today. Keep it going!' : 'No records today yet — record a sale to continue your streak.'}
          </p>
        </div>
      </div>

      {/* Main metric cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Today Profit */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 rounded-xl bg-blue-100 flex items-center justify-center">
              <TrendingUp className="text-blue-600" size={20} />
            </div>
            <button onClick={() => setShowExplain(!showExplain)} className="text-slate-400 hover:text-slate-600">
              <Info size={18} />
            </button>
          </div>
          <p className="text-sm text-slate-500 font-medium">{t.dashboard.todayProfit}</p>
          <p className="text-3xl font-bold text-blue-600 mt-2">{formatPeso(todayProfit)}</p>
          <p className="text-xs text-slate-400 mt-2">{t.dashboard.profitExplanation}</p>

          {showExplain && (
            <div className="mt-4 bg-blue-50 rounded-xl p-4 border border-blue-100">
              <p className="text-xs font-semibold text-blue-900 mb-1">{t.dashboard.whyDifferent}</p>
              <p className="text-xs text-blue-700 leading-relaxed">{t.dashboard.whyDifferentExplanation}</p>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <div className="bg-white rounded-lg p-2">
                  <p className="text-xs text-slate-500">Kita (Profit)</p>
                  <p className="text-sm font-bold text-blue-600">{formatPeso(todayProfit)}</p>
                </div>
                <div className="bg-white rounded-lg p-2">
                  <p className="text-xs text-slate-500">Kaha (Cash)</p>
                  <p className="text-sm font-bold text-emerald-600">{formatPeso(cashOnHand)}</p>
                </div>
              </div>
              <div className="mt-2 text-xs text-slate-600 flex items-center gap-1">
                {cashVsProfitGap > 0 ? <ChevronUp size={14} className="text-orange-500" /> : <ChevronDown size={14} className="text-emerald-500" />}
                Gap: {formatPeso(cashVsProfitGap)} — {uncollectedUtang > 0 ? `₱${Math.round(uncollectedUtang)} in utang` : 'No utang gap'}
              </div>
            </div>
          )}
        </div>

        {/* Cash on Hand */}
        <div className={`bg-white rounded-2xl shadow-sm border-2 p-6 hover:shadow-md transition-shadow ${cashOnHand < 500 ? 'border-red-300' : 'border-emerald-200'}`}>
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-100 flex items-center justify-center">
              <Wallet className="text-emerald-600" size={20} />
            </div>
            {cashOnHand < 500 && (
              <span className="text-xs font-bold text-red-600 bg-red-100 px-2 py-1 rounded-full">LOW</span>
            )}
          </div>
          <p className="text-sm text-slate-500 font-medium">{t.dashboard.cashOnHand}</p>
          <p className={`text-3xl font-bold mt-2 ${cashOnHand < 0 ? 'text-red-600' : 'text-emerald-600'}`}>
            {formatPeso(cashOnHand)}
          </p>
          <p className="text-xs text-slate-400 mt-2">{t.dashboard.cashExplanation}</p>
        </div>
      </div>

      {/* Inflow / Outflow / Net */}
      <div className="grid grid-cols-3 gap-3">
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4">
          <div className="flex items-center gap-2 mb-1">
            <TrendingUp size={16} className="text-emerald-500" />
            <span className="text-xs font-medium text-slate-500">{t.dashboard.inflowToday}</span>
          </div>
          <p className="text-xl font-bold text-emerald-600">{formatPeso(todayInflow)}</p>
        </div>
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4">
          <div className="flex items-center gap-2 mb-1">
            <TrendingDown size={16} className="text-red-500" />
            <span className="text-xs font-medium text-slate-500">{t.dashboard.outflowToday}</span>
          </div>
          <p className="text-xl font-bold text-red-600">{formatPeso(todayOutflow)}</p>
        </div>
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4">
          <div className="flex items-center gap-2 mb-1">
            <Wallet size={16} className="text-blue-500" />
            <span className="text-xs font-medium text-slate-500">{t.dashboard.netToday}</span>
          </div>
          <p className={`text-xl font-bold ${netToday >= 0 ? 'text-blue-600' : 'text-red-600'}`}>
            {netToday >= 0 ? '+' : ''}{formatPeso(netToday)}
          </p>
        </div>
      </div>

      {/* Wallet breakdown */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
        <h3 className="text-lg font-bold text-slate-900 mb-4">{t.dashboard.walletBreakdown}</h3>
        <div className="space-y-3">
          {[
            { label: t.dashboard.cashDrawer, value: wallets.cash, color: 'bg-emerald-500', icon: '💵' },
            { label: 'GCash', value: wallets.gcash, color: 'bg-blue-500', icon: '📱' },
            { label: 'Maya', value: wallets.maya, color: 'bg-teal-500', icon: '💳' },
            { label: t.dashboard.uncollectedUtang, value: uncollectedUtang, color: 'bg-orange-500', icon: '🤝' },
          ].map(w => (
            <div key={w.label} className="flex items-center gap-4">
              <div className="w-10 h-10 rounded-lg bg-slate-100 flex items-center justify-center text-lg">
                {w.icon}
              </div>
              <div className="flex-1">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-sm font-medium text-slate-700">{w.label}</span>
                  <span className={`text-sm font-bold ${w.value < 0 ? 'text-red-600' : 'text-slate-900'}`}>
                    {formatPeso(w.value)}
                  </span>
                </div>
                <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full ${w.color} rounded-full transition-all duration-500`}
                    style={{ width: `${Math.min(100, Math.abs(w.value) / Math.max(1, Math.max(wallets.cash, uncollectedUtang)) * 100)}%` }}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Recent transactions */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-bold text-slate-900">{t.dashboard.recentTransactions}</h3>
          <button
            onClick={() => onNavigate('quickAdd')}
            className="text-sm text-emerald-600 font-medium hover:text-emerald-700"
          >
            {t.dashboard.viewAll} →
          </button>
        </div>
        {todayTxns.length === 0 ? (
          <div className="text-center py-8">
            <p className="text-slate-400 text-sm">{t.dashboard.emptyToday}</p>
          </div>
        ) : (
          <div className="space-y-2">
            {todayTxns.map(t => {
              const isInflow = t.type === 'sale_cash' || t.type === 'payment_utang';
              const time = new Date(t.date).toLocaleTimeString('en-PH', { hour: 'numeric', minute: '2-digit' });
              return (
                <div key={t.id} className="flex items-center justify-between py-3 border-b border-slate-100 last:border-0">
                  <div className="flex items-center gap-3">
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${isInflow ? 'bg-emerald-100' : 'bg-red-100'}`}>
                      {isInflow ? <TrendingUp size={16} className="text-emerald-600" /> : <TrendingDown size={16} className="text-red-600" />}
                    </div>
                    <div>
                      <p className="text-sm font-medium text-slate-900">{t.note || t.category}</p>
                      <p className="text-xs text-slate-400">{time} · {t.paymentMethod}</p>
                    </div>
                  </div>
                  <span className={`text-sm font-bold ${isInflow ? 'text-emerald-600' : 'text-red-600'}`}>
                    {isInflow ? '+' : '-'}{formatPeso(t.amount)}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
