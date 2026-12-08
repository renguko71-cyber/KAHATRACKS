import { useState } from 'react';
import { Package, Plus, X, TrendingUp, AlertTriangle, ShoppingCart, BarChart3 } from 'lucide-react';
import { InventoryItem, Language } from '@/types';
import { translations } from '@/i18n/translations';
import { formatPeso, calculateCapitalTiedInStock } from '@/utils/finance';
import { calculateStockPlan, suggestedReorderItems } from '@/utils/stock';

interface InventoryProps {
  inventory: InventoryItem[];
  onAdd: (item: Omit<InventoryItem, 'id'>) => void;
  onUpdate: (id: string, updates: Partial<InventoryItem>) => void;
  onSell: (item: InventoryItem, qty: number, buyer?: string) => void;
  onRestock: (item: InventoryItem, qty: number, opts?: { unitCost?: number; paymentMethod?: string; note?: string }) => void;
  language: Language;
}

export default function Inventory({ inventory, onAdd, onUpdate, onSell, onRestock, language }: InventoryProps) {
  const t = translations[language];
  const [showForm, setShowForm] = useState(false);
  const [restockItem, setRestockItem] = useState<InventoryItem | null>(null);
  const [restockQty, setRestockQty] = useState('');
  const [restockCost, setRestockCost] = useState('');
  const [restockNote, setRestockNote] = useState('');
  const [restockPaidWith, setRestockPaidWith] = useState<'cash' | 'gcash' | 'maya' | 'bank' | 'utang'>('cash');
  const [sellItem, setSellItem] = useState<InventoryItem | null>(null);
  const [sellQty, setSellQty] = useState('1');
  const [sellBuyer, setSellBuyer] = useState('');
  const [form, setForm] = useState({
    name: '', category: '', costPrice: '', sellingPrice: '', stockQuantity: '', unit: 'pcs', minThreshold: '5',
    avgDailySales: '2', leadTimeDays: '3',
  });
  const [planItemId, setPlanItemId] = useState<string | null>(null);

  const capitalTied = calculateCapitalTiedInStock(inventory);
  const lowStockItems = inventory.filter(i => i.stockQuantity <= i.minThreshold);
  const reorderSuggestions = suggestedReorderItems(inventory);

  const handleAdd = () => {
    if (!form.name) return;
    onAdd({
      name: form.name,
      category: form.category || 'General',
      costPrice: parseFloat(form.costPrice) || 0,
      sellingPrice: parseFloat(form.sellingPrice) || 0,
      stockQuantity: parseInt(form.stockQuantity) || 0,
      unit: form.unit,
      minThreshold: parseInt(form.minThreshold) || 5,
      avgDailySales: parseFloat(form.avgDailySales) || 0,
      leadTimeDays: parseInt(form.leadTimeDays) || 3,
    });
    setForm({ name: '', category: '', costPrice: '', sellingPrice: '', stockQuantity: '', unit: 'pcs', minThreshold: '5', avgDailySales: '2', leadTimeDays: '3' });
    setShowForm(false);
  };

  const applyRestockSuggestion = () => {
    if (!restockItem) return;
    const plan = calculateStockPlan(restockItem);
    setRestockQty(String(plan.reorderQuantity));
  };

  const handleRestock = () => {
    if (!restockItem || !restockQty) return;
    const qty = parseInt(restockQty);
    if (!qty || qty <= 0) return;
    onRestock(restockItem, qty, {
      unitCost: parseFloat(restockCost) || undefined,
      paymentMethod: restockPaidWith,
      note: restockNote || undefined,
    });
    setRestockItem(null);
    setRestockQty('');
    setRestockCost('');
    setRestockNote('');
    setRestockPaidWith('cash');
  };

  const handleSell = () => {
    if (!sellItem || !sellQty) return;
    const qty = parseInt(sellQty);
    if (!qty || qty <= 0 || qty > sellItem.stockQuantity) return;
    onSell(sellItem, qty, sellBuyer || undefined);
    setSellItem(null);
    setSellQty('1');
    setSellBuyer('');
  };

  // Warn when a restock would leave far more stock than the reorder plan needs.
  const restockWarning = (() => {
    if (!restockItem) return null;
    const qty = parseInt(restockQty) || 0;
    if (qty <= 0) return null;
    const plan = calculateStockPlan(restockItem);
    const after = restockItem.stockQuantity + qty;
    if (after <= plan.reorderPoint * 3) return null;
    const coverDays = restockItem.avgDailySales > 0 ? Math.round(after / restockItem.avgDailySales) : null;
    const cost = (parseFloat(restockCost) || restockItem.costPrice) * qty;
    return { after, coverDays, cost, plan };
  })();

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">{t.inventory.title}</h1>
          <p className="text-slate-500 mt-1">{t.inventory.subtitle}</p>
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="flex items-center gap-2 px-4 py-2 bg-emerald-500 text-white rounded-xl text-sm font-semibold hover:bg-emerald-600 transition"
        >
          <Plus size={18} /> {t.inventory.addProduct}
        </button>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-2 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-100 flex items-center justify-center">
              <Package className="text-blue-600" size={20} />
            </div>
            <div>
              <p className="text-xs text-slate-500">{t.inventory.stockTiedUp}</p>
              <p className="text-xl font-bold text-blue-600">{formatPeso(capitalTied)}</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-orange-100 flex items-center justify-center">
              <AlertTriangle className="text-orange-600" size={20} />
            </div>
            <div>
              <p className="text-xs text-slate-500">{t.inventory.lowStockCount}</p>
              <p className="text-xl font-bold text-orange-600">{lowStockItems.length}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Reorder suggestions */}
      {reorderSuggestions.length > 0 && (
        <div className="bg-white rounded-2xl border-2 border-orange-200 p-5">
          <div className="flex items-center gap-2 mb-3">
            <BarChart3 size={18} className="text-orange-600" />
            <h3 className="font-bold text-slate-900">Reorder Plan</h3>
          </div>
          <p className="text-xs text-slate-500 mb-3">Based on daily sales speed and delivery lead time. Reorder when stock hits the reorder point.</p>
          <div className="space-y-2">
            {reorderSuggestions.map(({ item, plan }) => (
              <div key={item.id} className="flex items-center justify-between flex-wrap gap-2 bg-orange-50 rounded-xl px-4 py-3">
                <div>
                  <p className="text-sm font-bold text-slate-900">{item.name}</p>
                  <p className="text-xs text-slate-500">
                    Reorder at {plan.reorderPoint} {item.unit} · Safety stock {plan.safetyStock} · Order {plan.reorderQuantity} {item.unit}
                  </p>
                </div>
                <span className="text-xs font-bold text-orange-600">Now: {item.stockQuantity} {item.unit}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Inventory list */}
      <div className="space-y-3">
        {inventory.map(item => {
          const isLow = item.stockQuantity <= item.minThreshold;
          const profit = item.sellingPrice - item.costPrice;
          const profitMargin = item.sellingPrice > 0 ? ((profit / item.sellingPrice) * 100).toFixed(0) : '0';
          return (
            <div key={item.id} className="bg-white rounded-2xl border border-slate-200 p-5 hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between flex-wrap gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="font-bold text-slate-900 truncate">{item.name}</h3>
                    {isLow && (
                      <span className="text-xs font-bold text-white bg-red-500 px-2 py-0.5 rounded-full">
                        {t.inventory.needRestockBadge}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-400 mt-0.5">{item.category}</p>
                  <div className="flex items-center gap-4 mt-2">
                    <div className="flex items-center gap-1 text-xs text-slate-600">
                      <span>Puhunan: <span className="font-semibold">₱{item.costPrice}</span></span>
                    </div>
                    <div className="flex items-center gap-1 text-xs text-slate-600">
                      <span>Benta: <span className="font-semibold">₱{item.sellingPrice}</span></span>
                    </div>
                    <div className="flex items-center gap-1 text-xs text-emerald-600">
                      <TrendingUp size={12} />
                      <span className="font-semibold">+₱{profit} ({profitMargin}%)</span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <div className="text-center">
                    <p className="text-xs text-slate-400">Stock</p>
                    <p className={`text-2xl font-bold ${isLow ? 'text-red-500' : 'text-slate-900'}`}>
                      {item.stockQuantity}
                    </p>
                    <p className="text-xs text-slate-400">{item.unit}</p>
                  </div>
                  <div className="flex flex-col gap-2">
                    <button
                      onClick={() => { setSellItem(item); setSellQty('1'); setSellBuyer(''); }}
                      disabled={item.stockQuantity <= 0}
                      className="flex items-center gap-1 px-3 py-2 bg-emerald-500 text-white rounded-lg text-xs font-semibold hover:bg-emerald-600 transition disabled:opacity-50"
                    >
                      <ShoppingCart size={14} /> {t.inventory.quickSell}
                    </button>
                    <button
                      onClick={() => { setRestockItem(item); setRestockQty('10'); }}
                      className="flex items-center gap-1 px-3 py-2 bg-blue-100 text-blue-600 rounded-lg text-xs font-semibold hover:bg-blue-200 transition"
                    >
                      <Plus size={14} /> {t.inventory.restockBtn}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Add product modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setShowForm(false)}>
          <div className="bg-white rounded-2xl p-6 max-w-md w-full max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-slate-900">{t.inventory.addProduct}</h3>
              <button onClick={() => setShowForm(false)}><X size={20} className="text-slate-400" /></button>
            </div>
            <div className="space-y-3">
              <input type="text" placeholder={t.inventory.productName} value={form.name} onChange={e => setForm({ ...form, name: e.target.value })}
                className="w-full px-4 py-3 border border-slate-300 rounded-lg text-sm focus:outline-none focus:border-emerald-500" />
              <input type="text" placeholder="Category (e.g., Snacks, Beverages)" value={form.category} onChange={e => setForm({ ...form, category: e.target.value })}
                className="w-full px-4 py-3 border border-slate-300 rounded-lg text-sm focus:outline-none focus:border-emerald-500" />
              <div className="grid grid-cols-2 gap-3">
                <input type="number" placeholder={t.inventory.costPrice} value={form.costPrice} onChange={e => setForm({ ...form, costPrice: e.target.value })}
                  className="w-full px-4 py-3 border border-slate-300 rounded-lg text-sm focus:outline-none focus:border-emerald-500" />
                <input type="number" placeholder={t.inventory.sellingPrice} value={form.sellingPrice} onChange={e => setForm({ ...form, sellingPrice: e.target.value })}
                  className="w-full px-4 py-3 border border-slate-300 rounded-lg text-sm focus:outline-none focus:border-emerald-500" />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <input type="number" placeholder={t.inventory.stockQty} value={form.stockQuantity} onChange={e => setForm({ ...form, stockQuantity: e.target.value })}
                  className="w-full px-4 py-3 border border-slate-300 rounded-lg text-sm focus:outline-none focus:border-emerald-500" />
                <select value={form.unit} onChange={e => setForm({ ...form, unit: e.target.value })}
                  className="w-full px-3 py-3 border border-slate-300 rounded-lg text-sm focus:outline-none focus:border-emerald-500">
                  <option value="pcs">pcs</option>
                  <option value="pack">pack</option>
                  <option value="kg">kg</option>
                  <option value="sachet">sachet</option>
                  <option value="bottle">bottle</option>
                  <option value="can">can</option>
                </select>
                <input type="number" placeholder={t.inventory.minThreshold} value={form.minThreshold} onChange={e => setForm({ ...form, minThreshold: e.target.value })}
                  className="w-full px-4 py-3 border border-slate-300 rounded-lg text-sm focus:outline-none focus:border-emerald-500" />
                <input type="number" step="0.1" placeholder="Avg daily sales" value={form.avgDailySales} onChange={e => setForm({ ...form, avgDailySales: e.target.value })}
                  className="w-full px-4 py-3 border border-slate-300 rounded-lg text-sm focus:outline-none focus:border-emerald-500" />
                <input type="number" placeholder="Lead time (days)" value={form.leadTimeDays} onChange={e => setForm({ ...form, leadTimeDays: e.target.value })}
                  className="w-full px-4 py-3 border border-slate-300 rounded-lg text-sm focus:outline-none focus:border-emerald-500" />
              </div>
              <button onClick={handleAdd} disabled={!form.name}
                className="w-full py-3 bg-emerald-500 text-white rounded-xl font-bold hover:bg-emerald-600 transition disabled:opacity-50">
                Save Product
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Sell modal */}
      {sellItem && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setSellItem(null)}>
          <div className="bg-white rounded-2xl p-6 max-w-sm w-full" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-slate-900">Sell: {sellItem.name}</h3>
              <button onClick={() => setSellItem(null)}><X size={20} className="text-slate-400" /></button>
            </div>
            <p className="text-sm text-slate-500 mb-2">Available stock: <span className="font-bold">{sellItem.stockQuantity} {sellItem.unit}</span></p>
            <label className="block text-sm font-medium text-slate-700 mb-2">Quantity to sell</label>
            <div className="flex items-center gap-2 mb-3">
              <button onClick={() => setSellQty(String(Math.max(1, (parseInt(sellQty) || 1) - 1)))} className="w-11 h-11 rounded-xl bg-slate-100 text-slate-600 text-xl font-bold hover:bg-slate-200 transition">−</button>
              <input
                type="number"
                min="1"
                max={sellItem.stockQuantity}
                value={sellQty}
                onChange={e => setSellQty(e.target.value)}
                className="flex-1 px-4 py-3 text-lg font-bold border-2 border-slate-200 rounded-xl focus:outline-none focus:border-emerald-500"
                autoFocus
              />
              <button onClick={() => setSellQty(String((parseInt(sellQty) || 0) + 1))} className="w-11 h-11 rounded-xl bg-slate-100 text-slate-600 text-xl font-bold hover:bg-slate-200 transition">+</button>
            </div>
            <div className="flex gap-2 mb-3">
              {[5, 10].map(n => sellItem.stockQuantity >= n && (
                <button key={n} onClick={() => setSellQty(String(n))} className="flex-1 py-2 bg-slate-100 text-slate-600 rounded-lg text-xs font-semibold hover:bg-slate-200 transition">{n}</button>
              ))}
              <button onClick={() => setSellQty(String(sellItem.stockQuantity))} className="flex-1 py-2 bg-slate-100 text-slate-600 rounded-lg text-xs font-semibold hover:bg-slate-200 transition">All ({sellItem.stockQuantity})</button>
            </div>
            <p className="text-sm text-slate-600 mb-3">Total: <span className="font-bold text-emerald-600">₱{(sellItem.sellingPrice * (parseInt(sellQty) || 0)).toFixed(2)}</span></p>
            <input
              type="text"
              value={sellBuyer}
              onChange={e => setSellBuyer(e.target.value)}
              placeholder="Buyer name (optional)"
              className="w-full px-4 py-3 border border-slate-300 rounded-lg text-sm focus:outline-none focus:border-emerald-500"
            />
            {parseInt(sellQty) > sellItem.stockQuantity && (
              <p className="text-xs text-red-500 mt-2">Only {sellItem.stockQuantity} {sellItem.unit} in stock.</p>
            )}
            <button
              onClick={handleSell}
              disabled={!sellQty || parseInt(sellQty) <= 0 || parseInt(sellQty) > sellItem.stockQuantity}
              className="w-full mt-4 py-3 bg-emerald-500 text-white rounded-xl font-bold hover:bg-emerald-600 transition disabled:opacity-50"
            >
              Confirm Sale
            </button>
          </div>
        </div>
      )}

      {/* Restock modal */}
      {restockItem && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setRestockItem(null)}>
          <div className="bg-white rounded-2xl p-6 max-w-sm w-full" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-slate-900">Restock: {restockItem.name}</h3>
              <button onClick={() => setRestockItem(null)}><X size={20} className="text-slate-400" /></button>
            </div>
            <p className="text-sm text-slate-500 mb-2">Current stock: <span className="font-bold">{restockItem.stockQuantity} {restockItem.unit}</span></p>
            {(() => {
              const plan = calculateStockPlan(restockItem);
              return (
                <div className="flex items-center justify-between bg-blue-50 rounded-xl px-4 py-2.5 mb-3 text-xs">
                  <span className="text-slate-600">Reorder at <b>{plan.reorderPoint}</b> · Safety <b>{plan.safetyStock}</b></span>
                  <button onClick={applyRestockSuggestion} className="font-bold text-blue-600 hover:text-blue-700">Suggest {plan.reorderQuantity} {restockItem.unit}</button>
                </div>
              );
            })()}
            <label className="block text-sm font-medium text-slate-700 mb-2">Quantity to add</label>
            <input
              type="number"
              value={restockQty}
              onChange={e => setRestockQty(e.target.value)}
              placeholder="Quantity to add"
              className="w-full px-4 py-3 text-lg font-bold border-2 border-slate-200 rounded-xl focus:outline-none focus:border-emerald-500"
              autoFocus
            />
            <div className="grid grid-cols-2 gap-3 mt-3">
              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1">Cost per {restockItem.unit} (₱)</label>
                <input
                  type="number"
                  value={restockCost}
                  onChange={e => setRestockCost(e.target.value)}
                  placeholder={String(restockItem.costPrice)}
                  className="w-full px-3 py-2.5 border border-slate-300 rounded-lg text-sm focus:outline-none focus:border-emerald-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1">Paid with</label>
                <select value={restockPaidWith} onChange={e => setRestockPaidWith(e.target.value as typeof restockPaidWith)}
                  className="w-full px-3 py-2.5 border border-slate-300 rounded-lg text-sm capitalize focus:outline-none focus:border-emerald-500">
                  <option value="cash">Cash</option>
                  <option value="gcash">GCash</option>
                  <option value="maya">Maya</option>
                  <option value="bank">Bank</option>
                  <option value="utang">Utang (supplier credit)</option>
                </select>
              </div>
            </div>
            <input
              type="text"
              value={restockNote}
              onChange={e => setRestockNote(e.target.value)}
              placeholder="Note (e.g., sa Carbon Market)"
              className="w-full mt-3 px-4 py-3 border border-slate-300 rounded-lg text-sm focus:outline-none focus:border-emerald-500"
            />
            {parseFloat(restockCost) > 0 && parseInt(restockQty) > 0 && (
              <p className="text-xs text-slate-500 mt-2">Total cost: <b>₱{(parseFloat(restockCost) * parseInt(restockQty)).toFixed(2)}</b></p>
            )}
            {restockWarning && (
              <div className="mt-3 bg-amber-50 border border-amber-300 rounded-xl p-3">
                <p className="text-xs font-bold text-amber-800 flex items-center gap-1">
                  <AlertTriangle size={13} /> Buying a lot — cash warning
                </p>
                <p className="text-xs text-amber-700 mt-1">
                  After this restock you'd hold <b>{restockWarning.after} {restockItem.unit}</b>
                  {restockWarning.coverDays ? `, about <b>${restockWarning.coverDays} days</b> of sales` : ''}
                  {' '}(typical reorder level is {restockWarning.plan.reorderPoint}). This ties up <b>₱{restockWarning.cost.toFixed(0)}</b> of cash.
                  Consider a smaller order.
                </p>
              </div>
            )}
            <button onClick={handleRestock} disabled={!restockQty || parseInt(restockQty) <= 0}
              className="w-full mt-4 py-3 bg-blue-500 text-white rounded-xl font-bold hover:bg-blue-600 transition disabled:opacity-50">
              Confirm Restock
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
