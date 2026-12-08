import { useState } from 'react';
import { ShoppingCart, CreditCard, HandCoins, Receipt, PackagePlus, Landmark, Check, X } from 'lucide-react';
import { Transaction, TransactionType, PaymentMethod, InventoryItem, Language } from '@/types';
import { translations } from '@/i18n/translations';

interface QuickAddProps {
  onAdd: (t: Omit<Transaction, 'id'>) => void;
  inventory: InventoryItem[];
  language: Language;
}

export default function QuickAdd({ onAdd, inventory, language }: QuickAddProps) {
  const t = translations[language];
  const [selectedType, setSelectedType] = useState<TransactionType>('sale_cash');
  const [amount, setAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash');
  const [note, setNote] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [productName, setProductName] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [utangSource, setUtangSource] = useState<'external' | 'internal'>('external');
  const [showSuccess, setShowSuccess] = useState(false);

  const typeButtons: { type: TransactionType; label: string; icon: React.ReactNode; activeClass: string; activeText: string; activeIcon: string }[] = [
    { type: 'sale_cash', label: t.quickAdd.saleCash, icon: <ShoppingCart size={22} />, activeClass: 'border-emerald-500 bg-emerald-50', activeText: 'text-emerald-900', activeIcon: 'text-emerald-600' },
    { type: 'sale_utang', label: t.quickAdd.saleUtang, icon: <CreditCard size={22} />, activeClass: 'border-orange-500 bg-orange-50', activeText: 'text-orange-900', activeIcon: 'text-orange-600' },
    { type: 'payment_utang', label: t.quickAdd.paymentUtang, icon: <HandCoins size={22} />, activeClass: 'border-teal-500 bg-teal-50', activeText: 'text-teal-900', activeIcon: 'text-teal-600' },
    { type: 'expense', label: t.quickAdd.expense, icon: <Receipt size={22} />, activeClass: 'border-red-500 bg-red-50', activeText: 'text-red-900', activeIcon: 'text-red-600' },
    { type: 'inventory_buy', label: t.quickAdd.inventoryBuy, icon: <PackagePlus size={22} />, activeClass: 'border-blue-500 bg-blue-50', activeText: 'text-blue-900', activeIcon: 'text-blue-600' },
    { type: 'loan_payment', label: t.quickAdd.loanPayment, icon: <Landmark size={22} />, activeClass: 'border-violet-500 bg-violet-50', activeText: 'text-violet-900', activeIcon: 'text-violet-600' },
  ];

  const isUtangSale = selectedType === 'sale_utang';
  const isPaymentUtang = selectedType === 'payment_utang';
  const isSale = selectedType === 'sale_cash' || isUtangSale;
  const isRestock = selectedType === 'inventory_buy';
  const isCashOut = selectedType === 'expense' || isRestock || selectedType === 'loan_payment';
  const selectedItem = inventory.find(i => i.name === productName);
  const overselling = isSale && selectedItem ? quantity > selectedItem.stockQuantity : false;

  const handleRestockItemSelect = (name: string) => {
    setProductName(name);
    const item = inventory.find(i => i.name === name);
    if (item && item.costPrice > 0) {
      setQuantity(Math.max(1, Math.floor(parseFloat(amount) / item.costPrice) || 1));
    }
  };

  const handleRestockQty = (q: number) => {
    setQuantity(q);
    const item = inventory.find(i => i.name === productName);
    if (item && item.costPrice > 0) {
      setAmount(String(item.costPrice * q));
    }
  };

  const handleSubmit = () => {
    const amt = parseFloat(amount) || 0;
    if (amt <= 0) return;
    if (overselling) return;
    if (isRestock && !productName) return;

    // Auto-calculate cost price for sales
    let costPrice: number | undefined;
    if (isSale && productName) {
      const item = inventory.find(i => i.name === productName);
      if (item) {
        costPrice = item.costPrice * quantity;
      }
    }

    const txn: Omit<Transaction, 'id'> = {
      date: new Date().toISOString(),
      type: selectedType,
      amount: amt,
      paymentMethod: isUtangSale ? 'utang' : paymentMethod,
      category: selectedType,
      note: note || (productName ? `${quantity}x ${productName}` : ''),
      customerName: (isUtangSale || isPaymentUtang) ? customerName : undefined,
      productName: isSale || isRestock ? productName : undefined,
      quantity: isSale || isRestock ? quantity : undefined,
      costPrice,
      isPaid: !isUtangSale,
      utangSource: isUtangSale ? utangSource : undefined,
    };

    onAdd(txn);
    setShowSuccess(true);
    setAmount('');
    setNote('');
    setCustomerName('');
    setProductName('');
    setQuantity(1);
    setUtangSource('external');

    setTimeout(() => setShowSuccess(false), 2500);
  };

  // If product selected for sale, auto-fill amount
  const handleProductSelect = (name: string) => {
    setProductName(name);
    const item = inventory.find(i => i.name === name);
    if (item) {
      setAmount(String(item.sellingPrice * quantity));
    }
  };

  const handleQtyChange = (q: number) => {
    setQuantity(q);
    const item = inventory.find(i => i.name === productName);
    if (item) {
      setAmount(String(item.sellingPrice * q));
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-slate-900">{t.quickAdd.title}</h1>
        <p className="text-slate-500 mt-1">{t.quickAdd.subtitle}</p>
      </div>

      {showSuccess && (
        <div className="bg-emerald-50 border-2 border-emerald-300 rounded-xl p-4 flex items-center gap-3 animate-[fadeIn_0.3s_ease]">
          <div className="w-10 h-10 rounded-full bg-emerald-500 flex items-center justify-center">
            <Check className="text-white" size={20} />
          </div>
          <p className="font-semibold text-emerald-800">{t.quickAdd.successMsg}</p>
        </div>
      )}

      {/* Type selection */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
        {typeButtons.map(btn => (
          <button
            key={btn.type}
            onClick={() => {
              setSelectedType(btn.type);
              setPaymentMethod(btn.type === 'sale_utang' ? 'utang' : 'cash');
            }}
            className={`
              p-4 rounded-2xl border-2 transition-all flex flex-col items-center gap-2
              ${selectedType === btn.type
                ? `${btn.activeClass} shadow-md`
                : 'border-slate-200 bg-white hover:border-slate-300'}
            `}
          >
            <div className={selectedType === btn.type ? btn.activeIcon : 'text-slate-400'}>
              {btn.icon}
            </div>
            <span className={`text-xs font-medium text-center ${selectedType === btn.type ? btn.activeText : 'text-slate-600'}`}>
              {btn.label}
            </span>
          </button>
        ))}
      </div>

      {/* Form */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 space-y-5">
        {/* Product selection for restock */}
        {isRestock && (
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">Which product did you buy?</label>
            {inventory.length === 0 ? (
              <p className="text-sm text-slate-400">No products in inventory yet. Add products in the Inventory page first.</p>
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-3 gap-2 max-h-48 overflow-y-auto">
                {inventory.map(item => (
                  <button
                    key={item.id}
                    onClick={() => handleRestockItemSelect(item.name)}
                    className={`
                      p-2 rounded-lg border text-xs text-left transition-all
                      ${productName === item.name
                        ? 'border-blue-500 bg-blue-50'
                        : 'border-slate-200 hover:border-slate-300'}
                    `}
                  >
                    <p className="font-medium text-slate-800 truncate">{item.name}</p>
                    <p className="text-slate-500">₱{item.costPrice}/{item.unit} · {item.stockQuantity} in stock</p>
                  </button>
                ))}
              </div>
            )}
            {productName && (
              <div className="mt-3 flex items-center gap-3">
                <label className="text-sm font-medium text-slate-700">Qty bought:</label>
                <input
                  type="number"
                  min="1"
                  value={quantity}
                  onChange={e => handleRestockQty(parseInt(e.target.value) || 1)}
                  className="w-20 px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:border-blue-500"
                />
                <p className="text-xs text-slate-500">Stock goes {selectedItem ? selectedItem.stockQuantity : 0} → {selectedItem ? selectedItem.stockQuantity + quantity : quantity}</p>
              </div>
            )}
            {(() => {
              if (!selectedItem) return null;
              const plan = calculateStockPlan(selectedItem);
              const after = selectedItem.stockQuantity + quantity;
              if (after > plan.reorderPoint * 3 && selectedItem.avgDailySales > 0) {
                const coverDays = selectedItem.avgDailySales > 0 ? Math.round(after / selectedItem.avgDailySales) : Infinity;
                return (
                  <div className="mt-3 bg-amber-50 border border-amber-300 rounded-xl p-3">
                    <p className="text-xs font-bold text-amber-800 flex items-center gap-1">
                      <AlertTriangle size={13} /> Buying a lot — cash warning
                    </p>
                    <p className="text-xs text-amber-700 mt-1">
                      After this restock you'd hold <b>{after} {selectedItem.unit}</b>, about <b>{coverDays} days</b> of sales
                      (typical reorder level is {plan.reorderPoint}). This ties up <b>₱{(selectedItem.costPrice * quantity).toFixed(0)}</b> of cash.
                      Consider a smaller order.
                    </p>
                  </div>
                );
              }
              return null;
            })()}
          </div>
        )}

        {/* Product selection for sales */}
        {isSale && (
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">Select Product</label>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-2 max-h-48 overflow-y-auto">
              {inventory.map(item => (
                <button
                  key={item.id}
                  onClick={() => handleProductSelect(item.name)}
                  className={
                    item.stockQuantity <= 0
                      ? 'p-2 rounded-lg border text-xs text-left border-slate-100 opacity-40'
                      : `
                    p-2 rounded-lg border text-xs text-left transition-all
                    ${productName === item.name
                      ? 'border-emerald-500 bg-emerald-50'
                      : 'border-slate-200 hover:border-slate-300'}
                  `
                  }
                >
                  <p className="font-medium text-slate-800 truncate">{item.name}</p>
                  <p className={item.stockQuantity <= 0 ? 'text-red-400' : 'text-slate-500'}>₱{item.sellingPrice} · {item.stockQuantity} left</p>
                </button>
              ))}
            </div>
            {productName && (
              <div className="mt-3 flex items-center gap-3">
                <label className="text-sm font-medium text-slate-700">Qty:</label>
                <input
                  type="number"
                  min="1"
                  max={selectedItem?.stockQuantity || undefined}
                  value={quantity}
                  onChange={e => handleQtyChange(parseInt(e.target.value) || 1)}
                  className="w-20 px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:border-emerald-500"
                />
                {selectedItem && (
                  <span className="text-xs text-slate-500">{selectedItem.stockQuantity} in stock</span>
                )}
              </div>
            )}
            {overselling && (
              <p className="text-xs text-red-500 mt-2 font-medium">
                You only have {selectedItem?.stockQuantity} {selectedItem?.unit} in stock. Lower the quantity or restock first.
              </p>
            )}
          </div>
        )}

        {/* Utang source: external customer credit vs internal cash taken */}
        {isUtangSale && (
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">Where does this utang come from?</label>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => setUtangSource('external')}
                className={`p-3 rounded-xl border-2 text-left transition-all ${utangSource === 'external' ? 'border-orange-500 bg-orange-50' : 'border-slate-200 hover:border-slate-300'}`}
              >
                <p className="text-sm font-bold text-slate-800">External (suki credit)</p>
                <p className="text-xs text-slate-500 mt-0.5">Goods given on credit. Cash on hand is NOT reduced.</p>
              </button>
              <button
                onClick={() => setUtangSource('internal')}
                className={`p-3 rounded-xl border-2 text-left transition-all ${utangSource === 'internal' ? 'border-red-500 bg-red-50' : 'border-slate-200 hover:border-slate-300'}`}
              >
                <p className="text-sm font-bold text-slate-800">Internal (cash taken)</p>
                <p className="text-xs text-slate-500 mt-0.5">Cash or goods taken from the business. Cash on hand IS reduced.</p>
              </button>
            </div>
          </div>
        )}

        {/* Amount */}
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-2">{t.quickAdd.amountLabel}</label>
          <div className="relative">
            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-2xl font-bold text-slate-400">₱</span>
            <input
              type="number"
              inputMode="decimal"
              value={amount}
              onChange={e => setAmount(e.target.value)}
              placeholder={t.quickAdd.amountPlaceholder}
              className="w-full pl-10 pr-4 py-4 text-2xl font-bold border-2 border-slate-200 rounded-xl focus:outline-none focus:border-emerald-500 transition-colors"
              autoFocus
            />
          </div>
        </div>

        {/* Payment method (hidden for utang sales) */}
        {!isUtangSale && !isPaymentUtang && (
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">{t.quickAdd.paymentMethod}</label>
            <div className="grid grid-cols-4 gap-2">
              {(['cash', 'gcash', 'maya', 'bank'] as PaymentMethod[]).map(m => (
                <button
                  key={m}
                  onClick={() => setPaymentMethod(m)}
                  className={`
                    py-2 rounded-lg text-sm font-medium capitalize border-2 transition-all
                    ${paymentMethod === m
                      ? 'border-emerald-500 bg-emerald-50 text-emerald-700'
                      : 'border-slate-200 text-slate-600 hover:border-slate-300'}
                  `}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Customer name for utang */}
        {(isUtangSale || isPaymentUtang) && (
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">{t.quickAdd.customerName}</label>
            <input
              type="text"
              value={customerName}
              onChange={e => setCustomerName(e.target.value)}
              placeholder="e.g., Aling Nena"
              className="w-full px-4 py-3 border border-slate-300 rounded-lg text-sm focus:outline-none focus:border-emerald-500"
            />
          </div>
        )}

        {/* Note */}
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-2">{t.quickAdd.note}</label>
          <input
            type="text"
            value={note}
            onChange={e => setNote(e.target.value)}
            placeholder="e.g., 3x Lucky Me Canton, ice, plastic bag..."
            className="w-full px-4 py-3 border border-slate-300 rounded-lg text-sm focus:outline-none focus:border-emerald-500"
          />
        </div>

        {/* Submit */}
        <button
          onClick={handleSubmit}
          disabled={!amount || parseFloat(amount) <= 0 || overselling || (isRestock && !productName)}
          className={`
            w-full py-4 rounded-xl text-lg font-bold transition-all
            ${(!amount || parseFloat(amount) <= 0 || overselling || (isRestock && !productName))
              ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
              : 'bg-gradient-to-r from-emerald-500 to-teal-600 text-white hover:shadow-lg hover:shadow-emerald-500/30'}
          `}
        >
          {overselling ? 'Not enough stock' : isRestock && !productName ? 'Pick a product' : t.quickAdd.recordButton}
        </button>
      </div>
    </div>
  );
}
