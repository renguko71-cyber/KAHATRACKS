import { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from '@/lib/supabaseClient';
import { Transaction, InventoryItem, RecurringBill, SukiCustomer } from '@/types';

const demoLoadedKey = (userId: string) => `kahatrack_demo_loaded_${userId}`;

function inventoryToRow(item: Partial<InventoryItem>) {
  const row: Record<string, unknown> = {};
  if (item.name !== undefined) row.name = item.name;
  if (item.category !== undefined) row.category = item.category;
  if (item.costPrice !== undefined) row.cost_price = item.costPrice;
  if (item.sellingPrice !== undefined) row.selling_price = item.sellingPrice;
  if (item.stockQuantity !== undefined) row.stock_quantity = item.stockQuantity;
  if (item.unit !== undefined) row.unit = item.unit;
  if (item.minThreshold !== undefined) row.min_threshold = item.minThreshold;
  if (item.lastRestocked !== undefined) row.last_restocked = item.lastRestocked;
  if (item.avgDailySales !== undefined) row.avg_daily_sales = item.avgDailySales;
  if (item.leadTimeDays !== undefined) row.lead_time_days = item.leadTimeDays;
  if (item.safetyStock !== undefined) row.safety_stock = item.safetyStock;
  if (item.reorderPoint !== undefined) row.reorder_point = item.reorderPoint;
  if (item.reorderQuantity !== undefined) row.reorder_quantity = item.reorderQuantity;
  return row;
}

function customerToRow(cust: Partial<SukiCustomer>) {
  const row: Record<string, unknown> = {};
  if (cust.name !== undefined) row.name = cust.name;
  if (cust.phone !== undefined) row.phone = cust.phone || null;
  if (cust.totalUtang !== undefined) row.total_utang = cust.totalUtang;
  if (cust.lastPurchaseDate !== undefined) row.last_purchase_date = cust.lastPurchaseDate;
  if (cust.notes !== undefined) row.notes = cust.notes || null;
  if (cust.consentGiven !== undefined) row.consent_given = cust.consentGiven;
  if (cust.consentAt !== undefined) row.consent_at = cust.consentAt || null;
  if (cust.utangSource !== undefined) row.utang_source = cust.utangSource;
  return row;
}

function transactionToRow(t: Partial<Transaction>) {
  const row: Record<string, unknown> = {};
  if (t.id !== undefined) row.id = t.id;
  if (t.date !== undefined) row.date = t.date;
  if (t.type !== undefined) row.type = t.type;
  if (t.amount !== undefined) row.amount = t.amount;
  if (t.paymentMethod !== undefined) row.payment_method = t.paymentMethod;
  if (t.category !== undefined) row.category = t.category;
  if (t.note !== undefined) row.note = t.note;
  if (t.customerName !== undefined) row.customer_name = t.customerName || null;
  if (t.productName !== undefined) row.product_name = t.productName || null;
  if (t.quantity !== undefined) row.quantity = t.quantity || null;
  if (t.costPrice !== undefined) row.cost_price = t.costPrice || null;
  if (t.isPaid !== undefined) row.is_paid = t.isPaid;
  if (t.dueDate !== undefined) row.due_date = t.dueDate || null;
  if (t.utangSource !== undefined) row.utang_source = t.utangSource;
  return row;
}

function billToRow(bill: Partial<RecurringBill>) {
  const row: Record<string, unknown> = {};
  if (bill.title !== undefined) row.title = bill.title;
  if (bill.amount !== undefined) row.amount = bill.amount;
  if (bill.dueDayOfMonth !== undefined) row.due_day_of_month = bill.dueDayOfMonth;
  if (bill.category !== undefined) row.category = bill.category;
  if (bill.frequency !== undefined) row.frequency = bill.frequency;
  if (bill.weeklyDay !== undefined) row.weekly_day = bill.weeklyDay ?? null;
  if (bill.notes !== undefined) row.notes = bill.notes || null;
  return row;
}

function assertNoError(error: { message: string } | null) {
  if (error) throw new Error(error.message);
}

// Check if Supabase is actually configured
const isSupabaseConfigured = (() => {
  const url = import.meta.env.VITE_SUPABASE_URL;
  const key = import.meta.env.VITE_SUPABASE_ANON_KEY;
  return !!(url && key && url.startsWith('http'));
})();

export function useStore(userId: string) {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [customers, setCustomers] = useState<SukiCustomer[]>([]);
  const [recurringBills, setRecurringBills] = useState<RecurringBill[]>([]);
  const [loading, setLoading] = useState(true);
  const [demoLoaded, setDemoLoaded] = useState(false);
  const demoSeedStarted = useRef(false);

  const loadDemoData = useCallback(async () => {
    if (demoSeedStarted.current || localStorage.getItem(demoLoadedKey(userId)) === 'true') return;
    demoSeedStarted.current = true;

    const allT = generateLapuLapuTransactions();
    const allInv = generateDemoInventory();
    const allCust = generateDemoCustomers();
    const allBills = generateDemoBills();

    // Always set local state immediately so the UI renders
    setTransactions(allT);
    setInventory(allInv);
    setCustomers(allCust);
    setRecurringBills(allBills);
    localStorage.setItem(demoLoadedKey(userId), 'true');
    setDemoLoaded(true);
    setLoading(false);

    // Sync to Supabase in the background (non-blocking, best-effort)
    if (isSupabaseConfigured) {
      try {
        const txRows = allT.map(t => ({
          id: t.id, session_id: userId, date: t.date, type: t.type,
          amount: t.amount, payment_method: t.paymentMethod, category: t.category,
          note: t.note, customer_name: t.customerName || null, product_name: t.productName || null,
          quantity: t.quantity || null, cost_price: t.costPrice || null,
          is_paid: t.isPaid ?? true, due_date: t.dueDate || null, utang_source: t.utangSource || null,
        }));
        const invRows = allInv.map(i => ({
          id: i.id, session_id: userId, name: i.name, category: i.category,
          cost_price: i.costPrice, selling_price: i.sellingPrice,
          stock_quantity: i.stockQuantity, unit: i.unit, min_threshold: i.minThreshold,
          last_restocked: i.lastRestocked || null, avg_daily_sales: i.avgDailySales || 0,
          lead_time_days: i.leadTimeDays || 3, safety_stock: i.safetyStock || null,
          reorder_point: i.reorderPoint || null, reorder_quantity: i.reorderQuantity || null,
        }));
        const custRows = allCust.map(c => ({
          id: c.id, session_id: userId, name: c.name, phone: c.phone || null,
          total_utang: c.totalUtang, last_purchase_date: c.lastPurchaseDate, notes: c.notes || null,
          utang_source: c.utangSource || null,
        }));
        const billRows = allBills.map(b => ({
          id: b.id, session_id: userId, title: b.title, amount: b.amount,
          due_day_of_month: b.dueDayOfMonth, category: b.category,
          frequency: b.frequency, weekly_day: b.weeklyDay ?? null, notes: b.notes || null,
        }));

        await Promise.all([
          supabase.from('transactions').upsert(txRows),
          supabase.from('inventory').upsert(invRows),
          supabase.from('customers').upsert(custRows),
          supabase.from('recurring_bills').upsert(billRows),
        ]);
      } catch (e) {
        // Non-fatal: local state is already set
        console.warn('Supabase sync failed, using local data:', e);
      }
    }
  }, [userId]);

  const refresh = useCallback(async () => {
    if (!isSupabaseConfigured) {
      setLoading(false);
      return;
    }
    setLoading(true);
    const [tRes, iRes, cRes, bRes] = await Promise.all([
      supabase.from('transactions').select('*').eq('session_id', userId).order('date', { ascending: false }),
      supabase.from('inventory').select('*').eq('session_id', userId),
      supabase.from('customers').select('*').eq('session_id', userId),
      supabase.from('recurring_bills').select('*').eq('session_id', userId),
    ]);
    if (tRes.data) setTransactions(tRes.data.map((r: any) => ({
      id: r.id, date: r.date, type: r.type, amount: Number(r.amount),
      paymentMethod: r.payment_method, category: r.category, note: r.note,
      customerName: r.customer_name || undefined, productName: r.product_name || undefined,
      quantity: r.quantity || undefined, costPrice: r.cost_price ? Number(r.cost_price) : undefined,
      isPaid: r.is_paid, dueDate: r.due_date || undefined,
      utangSource: r.utang_source || undefined,
    })));
    if (iRes.data) setInventory(iRes.data.map((r: any) => ({
      id: r.id, name: r.name, category: r.category, costPrice: Number(r.cost_price),
      sellingPrice: Number(r.selling_price), stockQuantity: r.stock_quantity,
      unit: r.unit, minThreshold: r.min_threshold, lastRestocked: r.last_restocked || undefined,
      avgDailySales: Number(r.avg_daily_sales || 0), leadTimeDays: r.lead_time_days || 3,
      safetyStock: r.safety_stock != null ? Number(r.safety_stock) : undefined,
      reorderPoint: r.reorder_point != null ? Number(r.reorder_point) : undefined,
      reorderQuantity: r.reorder_quantity != null ? Number(r.reorder_quantity) : undefined,
    })));
    if (cRes.data) setCustomers(cRes.data.map((r: any) => ({
      id: r.id, name: r.name, phone: r.phone || undefined,
      totalUtang: Number(r.total_utang), lastPurchaseDate: r.last_purchase_date, notes: r.notes || undefined,
      consentGiven: r.consent_given || false, consentAt: r.consent_at || undefined,
      utangSource: r.utang_source || undefined,
    })));
    if (bRes.data) setRecurringBills(bRes.data.map((r: any) => ({
      id: r.id, title: r.title, amount: Number(r.amount), dueDayOfMonth: r.due_day_of_month,
      category: r.category, frequency: r.frequency, weeklyDay: r.weekly_day || undefined, notes: r.notes || undefined,
    })));
    setLoading(false);
  }, [userId]);

  const addTransaction = useCallback(async (t: Omit<Transaction, 'id'>) => {
    const newT: Transaction = { ...t, id: crypto.randomUUID() };
    if (isSupabaseConfigured) {
      assertNoError((await supabase.from('transactions').insert({ ...transactionToRow(newT), session_id: userId })).error);
      // Update customer utang if sale_utang
      if (t.type === 'sale_utang' && t.customerName) {
        const cust = customers.find(c => c.name === t.customerName);
        if (cust) {
          await supabase.from('customers').update({ total_utang: cust.totalUtang + t.amount, last_purchase_date: new Date().toISOString() }).eq('id', cust.id);
        } else {
          const newCust: SukiCustomer = { id: crypto.randomUUID(), name: t.customerName, phone: '', totalUtang: t.amount, lastPurchaseDate: new Date().toISOString() };
          assertNoError((await supabase.from('customers').insert({ id: newCust.id, ...customerToRow(newCust), session_id: userId })).error);
        }
      }
      // Reduce customer utang if payment_utang
      if (t.type === 'payment_utang' && t.customerName) {
        const cust = customers.find(c => c.name === t.customerName);
        if (cust) {
          const newBal = Math.max(0, cust.totalUtang - t.amount);
          if (newBal === 0) {
            // Utang fully paid: erase the suki's personal data promptly.
            await supabase.from('customers').update({
              total_utang: 0, name: 'Paid suki', phone: null, notes: null,
              consent_given: false, consent_at: null,
            }).eq('id', cust.id);
          } else {
            await supabase.from('customers').update({ total_utang: newBal }).eq('id', cust.id);
          }
        }
      }
      // Reduce inventory if cash sale or utang sale with product
      if ((t.type === 'sale_cash' || t.type === 'sale_utang') && t.productName) {
        const item = inventory.find(i => i.name === t.productName);
        if (item) {
          const newQty = Math.max(0, item.stockQuantity - (t.quantity || 1));
          await supabase.from('inventory').update({ stock_quantity: newQty }).eq('id', item.id);
        }
      }
      // Increase inventory when stock is bought (with product selected)
      if (t.type === 'inventory_buy' && t.productName) {
        const item = inventory.find(i => i.name === t.productName);
        if (item) {
          const newQty = item.stockQuantity + (t.quantity || 1);
          await supabase.from('inventory').update({ stock_quantity: newQty, last_restocked: t.date }).eq('id', item.id);
        }
      }
      await refresh();
    } else {
      setTransactions(prev => [newT, ...prev]);
      // Local customer update
      if (t.type === 'sale_utang' && t.customerName) {
        setCustomers(prev => {
          const existing = prev.find(c => c.name === t.customerName);
          if (existing) {
            return prev.map(c => c.id === existing.id ? { ...c, totalUtang: c.totalUtang + t.amount, lastPurchaseDate: new Date().toISOString() } : c);
          }
          return [...prev, { id: crypto.randomUUID(), name: t.customerName, phone: '', totalUtang: t.amount, lastPurchaseDate: new Date().toISOString() }];
        });
      }
      if (t.type === 'payment_utang' && t.customerName) {
        setCustomers(prev => prev.map(c => c.name === t.customerName
          ? { ...c, totalUtang: Math.max(0, c.totalUtang - t.amount), ...(c.totalUtang - t.amount <= 0 ? { name: 'Paid suki', phone: undefined, notes: undefined, consentGiven: false, consentAt: undefined } : {}) }
          : c));
      }
      // Local inventory update
      if ((t.type === 'sale_cash' || t.type === 'sale_utang') && t.productName) {
        setInventory(prev => prev.map(i => i.name === t.productName ? { ...i, stockQuantity: Math.max(0, i.stockQuantity - (t.quantity || 1)) } : i));
      }
      if (t.type === 'inventory_buy' && t.productName) {
        setInventory(prev => prev.map(i => i.name === t.productName ? { ...i, stockQuantity: i.stockQuantity + (t.quantity || 1), lastRestocked: t.date } : i));
      }
    }
  }, [customers, inventory, refresh, userId]);

  const addInventoryItem = useCallback(async (item: Omit<InventoryItem, 'id'>) => {
    const newItem: InventoryItem = { ...item, id: crypto.randomUUID() };
    if (isSupabaseConfigured) {
      assertNoError((await supabase.from('inventory').insert({ id: newItem.id, ...inventoryToRow(newItem), session_id: userId })).error);
      await refresh();
    } else {
      setInventory(prev => [...prev, newItem]);
    }
  }, [refresh, userId]);

  const updateInventoryItem = useCallback(async (id: string, updates: Partial<InventoryItem>) => {
    if (isSupabaseConfigured) {
      assertNoError((await supabase.from('inventory').update(inventoryToRow(updates)).eq('id', id)).error);
      await refresh();
    } else {
      setInventory(prev => prev.map(i => i.id === id ? { ...i, ...updates } : i));
    }
  }, [refresh]);

  // Restock from the inventory screen: raises stock and records it in recent activity.
  const restockItem = useCallback(async (item: InventoryItem, qty: number) => {
    await addTransaction({
      date: new Date().toISOString(),
      type: 'inventory_buy',
      amount: item.costPrice * qty,
      paymentMethod: 'cash',
      category: 'restock',
      note: `${qty}x ${item.name} restock`,
      productName: item.name,
      quantity: qty,
      isPaid: true,
    });
  }, [addTransaction]);

  const deleteInventoryItem = useCallback(async (id: string) => {
    if (isSupabaseConfigured) {
      await supabase.from('inventory').delete().eq('id', id);
      await refresh();
    } else {
      setInventory(prev => prev.filter(i => i.id !== id));
    }
  }, [refresh]);

  const deleteCustomers = useCallback(async (customerIds: string[]) => {
    if (customerIds.length === 0) return;
    if (isSupabaseConfigured) {
      assertNoError((await supabase.from('customers').delete().in('id', customerIds).eq('session_id', userId)).error);
      await refresh();
    } else {
      setCustomers(prev => prev.filter(customer => !customerIds.includes(customer.id)));
    }
  }, [refresh, userId]);

  const addCustomer = useCallback(async (cust: Omit<SukiCustomer, 'id' | 'lastPurchaseDate'>) => {
    const newCust: SukiCustomer = { ...cust, id: crypto.randomUUID(), lastPurchaseDate: new Date().toISOString() };
    if (isSupabaseConfigured) {
      assertNoError((await supabase.from('customers').insert({ id: newCust.id, ...customerToRow(newCust), session_id: userId })).error);
      await refresh();
    } else {
      setCustomers(prev => [...prev, newCust]);
    }
  }, [refresh, userId]);

  const addRecurringBill = useCallback(async (bill: Omit<RecurringBill, 'id'>) => {
    const newBill: RecurringBill = { ...bill, id: crypto.randomUUID() };
    if (isSupabaseConfigured) {
      assertNoError((await supabase.from('recurring_bills').insert({ id: newBill.id, ...billToRow(newBill), session_id: userId })).error);
      await refresh();
    } else {
      setRecurringBills(prev => [...prev, newBill]);
    }
  }, [refresh, userId]);

  const updateRecurringBill = useCallback(async (id: string, updates: Partial<RecurringBill>) => {
    if (isSupabaseConfigured) {
      assertNoError((await supabase.from('recurring_bills').update(billToRow(updates)).eq('id', id).eq('session_id', userId)).error);
      await refresh();
    } else {
      setRecurringBills(prev => prev.map(b => b.id === id ? { ...b, ...updates } : b));
    }
  }, [refresh, userId]);

  const deleteRecurringBill = useCallback(async (id: string) => {
    if (isSupabaseConfigured) {
      assertNoError((await supabase.from('recurring_bills').delete().eq('id', id).eq('session_id', userId)).error);
      await refresh();
    } else {
      setRecurringBills(prev => prev.filter(b => b.id !== id));
    }
  }, [refresh, userId]);

  const recordUtangPayment = useCallback(async (customerId: string, amount: number) => {
    const cust = customers.find(c => c.id === customerId);
    if (!cust) return;
    const newT: Omit<Transaction, 'id'> = {
      date: new Date().toISOString(),
      type: 'payment_utang',
      amount,
      paymentMethod: 'cash',
      category: 'debt_collection',
      note: `Bayad sa Utang ni ${cust.name}`,
      customerName: cust.name,
    };
    await addTransaction(newT);
  }, [customers, addTransaction]);

  const grantConsent = useCallback(async (customerId: string) => {
    const now = new Date().toISOString();
    if (isSupabaseConfigured) {
      assertNoError((await supabase.from('customers').update({ consent_given: true, consent_at: now }).eq('id', customerId).eq('session_id', userId)).error);
      await refresh();
    } else {
      setCustomers(prev => prev.map(c => c.id === customerId ? { ...c, consentGiven: true, consentAt: now } : c));
    }
  }, [refresh, userId]);

  useEffect(() => {
    const alreadyLoaded = localStorage.getItem(demoLoadedKey(userId)) === 'true';
    if (isSupabaseConfigured && !alreadyLoaded) {
      loadDemoData();
    } else if (isSupabaseConfigured) {
      refresh();
    } else if (!alreadyLoaded) {
      loadDemoData();
    } else {
      // Local mode already loaded: restore from state is lost, reload demo
      loadDemoData();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return {
    transactions,
    inventory,
    customers,
    recurringBills,
    loading,
    demoLoaded,
    isSupabaseConfigured,
    addTransaction,
    addInventoryItem,
    updateInventoryItem,
    deleteInventoryItem,
    restockItem,
    addCustomer,
    deleteCustomers,
    grantConsent,
    addRecurringBill,
    updateRecurringBill,
    deleteRecurringBill,
    recordUtangPayment,
    loadDemoData,
  };
}

// === LAPU-LAPU RESEARCH CASE STUDY DATA ===
// 2-week dataset modeling authentic sari-sari store operations in Lapu-Lapu City, Cebu.
// Products, pricing, and daily patterns reflect actual research observations.
function generateLapuLapuTransactions(): Transaction[] {
  const txns: Transaction[] = [];
  const now = new Date();
  const products = [
    { name: 'Lucky Me Pancit Canton', cost: 11, sell: 15, unit: 'pcs' },
    { name: 'Coke Mismo 230ml', cost: 15, sell: 20, unit: 'bottle' },
    { name: 'Mang Juan Chips', cost: 5, sell: 8, unit: 'pcs' },
    { name: 'President Evap 370ml', cost: 32, sell: 38, unit: 'can' },
    { name: 'Lucky Me Beef Mami', cost: 11, sell: 15, unit: 'pcs' },
    { name: 'Piattos Cheese', cost: 6, sell: 10, unit: 'pcs' },
    { name: 'Cobra Energy Drink', cost: 18, sell: 25, unit: 'bottle' },
    { name: 'Camel Red 1s', cost: 95, sell: 110, unit: 'pack' },
    { name: 'Vaseline Men 70ml', cost: 52, sell: 65, unit: 'pcs' },
    { name: 'Datu Puti Soy 200ml', cost: 18, sell: 25, unit: 'bottle' },
    { name: 'Selecta Ice Cream Solero', cost: 22, sell: 30, unit: 'pcs' },
    { name: 'Bottled Water 350ml', cost: 4, sell: 8, unit: 'bottle' },
  ];

  const sukiNames = ['Aling Nena', 'Tatay Rudy', 'Maam Beth', 'Kap. Jun', 'Jhayson', 'Ate Mildred', 'Tita Norma', 'Mang Tomas'];

  for (let d = 13; d >= 0; d--) {
    const day = new Date(now);
    day.setDate(day.getDate() - d);
    const dateStr = day.toISOString();

    // Morning sales: 6-10 cash transactions
    const morningCount = 3 + Math.floor(Math.random() * 6);
    for (let i = 0; i < morningCount; i++) {
      const p = products[Math.floor(Math.random() * 8)]; // mostly food/drink
      const qty = 1 + Math.floor(Math.random() * 3);
      const isUtang = Math.random() < 0.2;
      const time = new Date(day);
      time.setHours(7 + Math.floor(Math.random() * 4));
      txns.push({
        id: crypto.randomUUID(),
        date: time.toISOString(),
        type: isUtang ? 'sale_utang' : 'sale_cash',
        amount: p.sell * qty,
        paymentMethod: isUtang ? 'utang' : Math.random() < 0.7 ? 'cash' : 'gcash',
        category: 'food_drink',
        note: `${qty}x ${p.name}`,
        productName: p.name,
        quantity: qty,
        costPrice: p.cost * qty,
        customerName: isUtang ? sukiNames[Math.floor(Math.random() * sukiNames.length)] : undefined,
        isPaid: !isUtang,
      });
    }

    // Afternoon sales: 8-14 transactions
    const afterCount = 5 + Math.floor(Math.random() * 8);
    for (let i = 0; i < afterCount; i++) {
      const p = products[Math.floor(Math.random() * products.length)];
      const qty = 1 + Math.floor(Math.random() * 4);
      const isUtang = Math.random() < 0.25;
      const time = new Date(day);
      time.setHours(13 + Math.floor(Math.random() * 4));
      txns.push({
        id: crypto.randomUUID(),
        date: time.toISOString(),
        type: isUtang ? 'sale_utang' : 'sale_cash',
        amount: p.sell * qty,
        paymentMethod: isUtang ? 'utang' : Math.random() < 0.8 ? 'cash' : 'gcash',
        category: p.name.includes('Coke') || p.name.includes('Cobra') || p.name.includes('Water') ? 'beverages' : 'food_drink',
        note: `${qty}x ${p.name}`,
        productName: p.name,
        quantity: qty,
        costPrice: p.cost * qty,
        customerName: isUtang ? sukiNames[Math.floor(Math.random() * sukiNames.length)] : undefined,
        isPaid: !isUtang,
      });
    }

    // Evening sales: 3-7
    const eveCount = 2 + Math.floor(Math.random() * 5);
    for (let i = 0; i < eveCount; i++) {
      const p = products[Math.floor(Math.random() * 10)];
      const qty = 1 + Math.floor(Math.random() * 2);
      const isUtang = Math.random() < 0.15;
      const time = new Date(day);
      time.setHours(18 + Math.floor(Math.random() * 3));
      txns.push({
        id: crypto.randomUUID(),
        date: time.toISOString(),
        type: isUtang ? 'sale_utang' : 'sale_cash',
        amount: p.sell * qty,
        paymentMethod: isUtang ? 'utang' : 'cash',
        category: 'evening_sales',
        note: `${qty}x ${p.name}`,
        productName: p.name,
        quantity: qty,
        costPrice: p.cost * qty,
        customerName: isUtang ? sukiNames[Math.floor(Math.random() * sukiNames.length)] : undefined,
        isPaid: !isUtang,
      });
    }

    // Utang payment: 30% chance per day
    if (Math.random() < 0.3) {
      const time = new Date(day);
      time.setHours(10 + Math.floor(Math.random() * 8));
      const cust = sukiNames[Math.floor(Math.random() * sukiNames.length)];
      txns.push({
        id: crypto.randomUUID(),
        date: time.toISOString(),
        type: 'payment_utang',
        amount: 50 + Math.floor(Math.random() * 200),
        paymentMethod: Math.random() < 0.8 ? 'cash' : 'gcash',
        category: 'debt_collection',
        note: `Bayad sa Utang ni ${cust}`,
        customerName: cust,
        isPaid: true,
      });
    }

    // Restock: every 3 days
    if (d % 3 === 0 && d !== 13) {
      const time = new Date(day);
      time.setHours(9);
      const stockCost = 300 + Math.floor(Math.random() * 500);
      txns.push({
        id: crypto.randomUUID(),
        date: time.toISOString(),
        type: 'inventory_buy',
        amount: stockCost,
        paymentMethod: 'cash',
        category: 'restock',
        note: `Palit stock sa Carbon Market (Kang Mang Berting)`,
        isPaid: true,
      });
    }

    // Expenses: ice, plastic bags
    if (Math.random() < 0.5) {
      const time = new Date(day);
      time.setHours(6);
      txns.push({
        id: crypto.randomUUID(),
        date: time.toISOString(),
        type: 'expense',
        amount: 20 + Math.floor(Math.random() * 50),
        paymentMethod: 'cash',
        category: 'supplies',
        note: 'Palit yelo ug plastic bag',
        isPaid: true,
      });
    }
  }

  // Sort newest first
  return txns.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
}

function generateDemoInventory(): InventoryItem[] {
  return [
    { id: crypto.randomUUID(), name: 'Lucky Me Pancit Canton', category: 'Noodles', costPrice: 11, sellingPrice: 15, stockQuantity: 48, unit: 'pcs', minThreshold: 12, lastRestocked: new Date().toISOString() },
    { id: crypto.randomUUID(), name: 'Coke Mismo 230ml', category: 'Beverages', costPrice: 15, sellingPrice: 20, stockQuantity: 8, unit: 'bottle', minThreshold: 10, lastRestocked: new Date().toISOString() },
    { id: crypto.randomUUID(), name: 'Mang Juan Chips', category: 'Snacks', costPrice: 5, sellingPrice: 8, stockQuantity: 30, unit: 'pcs', minThreshold: 10, lastRestocked: new Date().toISOString() },
    { id: crypto.randomUUID(), name: 'President Evap 370ml', category: 'Canned Goods', costPrice: 32, sellingPrice: 38, stockQuantity: 15, unit: 'can', minThreshold: 5, lastRestocked: new Date().toISOString() },
    { id: crypto.randomUUID(), name: 'Cobra Energy Drink', category: 'Beverages', costPrice: 18, sellingPrice: 25, stockQuantity: 4, unit: 'bottle', minThreshold: 6, lastRestocked: new Date().toISOString() },
    { id: crypto.randomUUID(), name: 'Camel Red 1s', category: 'Tobacco', costPrice: 95, sellingPrice: 110, stockQuantity: 22, unit: 'pack', minThreshold: 5, lastRestocked: new Date().toISOString() },
    { id: crypto.randomUUID(), name: 'Piattos Cheese', category: 'Snacks', costPrice: 6, sellingPrice: 10, stockQuantity: 18, unit: 'pcs', minThreshold: 8, lastRestocked: new Date().toISOString() },
    { id: crypto.randomUUID(), name: 'Bottled Water 350ml', category: 'Beverages', costPrice: 4, sellingPrice: 8, stockQuantity: 2, unit: 'bottle', minThreshold: 10, lastRestocked: new Date().toISOString() },
    { id: crypto.randomUUID(), name: 'Datu Puti Soy 200ml', category: 'Condiments', costPrice: 18, sellingPrice: 25, stockQuantity: 12, unit: 'bottle', minThreshold: 4, lastRestocked: new Date().toISOString() },
    { id: crypto.randomUUID(), name: 'Selecta Ice Cream Solero', category: 'Frozen', costPrice: 22, sellingPrice: 30, stockQuantity: 6, unit: 'pcs', minThreshold: 5, lastRestocked: new Date().toISOString() },
  ];
}

function generateDemoCustomers(): SukiCustomer[] {
  return [
    { id: crypto.randomUUID(), name: 'Aling Nena', phone: '0917-234-5678', totalUtang: 185, lastPurchaseDate: new Date(Date.now() - 2 * 86400000).toISOString(), notes: 'Suki sa pancit canton, bayad kada 15 ug 30.' },
    { id: crypto.randomUUID(), name: 'Tatay Rudy', phone: '0922-111-3344', totalUtang: 340, lastPurchaseDate: new Date(Date.now() - 5 * 86400000).toISOString(), notes: 'Utang sa camel red, dako ug utang karon.' },
    { id: crypto.randomUUID(), name: 'Maam Beth', phone: '0918-555-7788', totalUtang: 75, lastPurchaseDate: new Date(Date.now() - 1 * 86400000).toISOString(), notes: 'Bayad nga tarung.' },
    { id: crypto.randomUUID(), name: 'Kap. Jun', phone: '0932-888-1212', totalUtang: 220, lastPurchaseDate: new Date(Date.now() - 8 * 86400000).toISOString(), notes: 'Suki sa cobra energy. Pabayaran sa sweldo.' },
    { id: crypto.randomUUID(), name: 'Jhayson', phone: '0915-444-9090', totalUtang: 95, lastPurchaseDate: new Date(Date.now() - 3 * 86400000).toISOString(), notes: 'Utang sa snacks.' },
    { id: crypto.randomUUID(), name: 'Tita Norma', phone: '0919-333-5656', totalUtang: 0, lastPurchaseDate: new Date(Date.now() - 4 * 86400000).toISOString(), notes: 'Nabayaran na ang utang. Suki nga dako. Kusog mo baligya sa evaporada.' },
  ];
}

function generateDemoBills(): RecurringBill[] {
  return [
    { id: crypto.randomUUID(), title: 'Abang sa Tindahan', amount: 5000, dueDayOfMonth: 5, category: 'rent', frequency: 'monthly', notes: 'Kang Manong Danny, pwesto sapong' },
    { id: crypto.randomUUID(), title: 'Kuryente (VEC)', amount: 1800, dueDayOfMonth: 15, category: 'electricity', frequency: 'monthly', notes: 'Bureau of Internal Revenue deadline' },
    { id: crypto.randomUUID(), title: 'Tubig (MCWD)', amount: 350, dueDayOfMonth: 20, category: 'wages', frequency: 'monthly', notes: 'MCWD billing' },
    { id: crypto.randomUUID(), title: 'Bayad sa 5-6 (Aling Maria)', amount: 500, dueDayOfMonth: 1, category: 'loan', frequency: 'monthly', notes: 'Puhunang gi-abono, binulan bayad' },
    { id: crypto.randomUUID(), title: 'Sahod kang Bunsod (tabang)', amount: 200, dueDayOfMonth: 15, category: 'wages', frequency: 'weekly', weeklyDay: 6, notes: 'Sahod kada Sabado' },
  ];
}
