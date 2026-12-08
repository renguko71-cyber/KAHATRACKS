import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import Layout, { PageId } from '@/components/Layout';
import Dashboard from '@/components/Dashboard';
import QuickAdd from '@/components/QuickAdd';
import UtangLedger from '@/components/UtangLedger';
import Inventory from '@/components/Inventory';
import Forecast from '@/components/Forecast';
import Lessons from '@/components/Lessons';
import Reports from '@/components/Reports';
import { useStore } from '@/hooks/useStore';
import { Language } from '@/types';

interface WorkspaceProps {
  userId: string;
  userEmail: string;
  onSignOut: () => void;
}

export default function Workspace({ userId, userEmail, onSignOut }: WorkspaceProps) {
  const [page, setPage] = useState<PageId>('dashboard');
  const [language, setLanguage] = useState<Language>('ceb');
  const store = useStore(userId);

  // Sell from inventory: records the sale and reduces stock, blocking overselling.
  const handleQuickSell = (item: any, qty: number = 1, buyer?: string) => {
    const quantity = Math.max(1, Math.min(qty, item.stockQuantity));
    store.addTransaction({
      date: new Date().toISOString(),
      type: 'sale_cash',
      amount: item.sellingPrice * quantity,
      paymentMethod: 'cash',
      category: item.category,
      note: `${quantity}x ${item.name}${buyer ? ` - ${buyer}` : ''}`,
      productName: item.name,
      quantity,
      costPrice: item.costPrice * quantity,
      isPaid: true,
    });
  };

  if (store.loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="animate-spin mx-auto text-emerald-500 mb-3" size={40} />
          <p className="text-slate-500">Loading your Kaha...</p>
        </div>
      </div>
    );
  }

  return (
    <Layout
      current={page}
      onNavigate={setPage}
      language={language}
      onLanguageChange={setLanguage}
      userEmail={userEmail}
      onSignOut={onSignOut}
    >
      {page === 'dashboard' && (
        <Dashboard
          transactions={store.transactions}
          inventory={store.inventory}
          customers={store.customers}
          language={language}
          onNavigate={setPage}
        />
      )}
      {page === 'quickAdd' && (
        <QuickAdd
          onAdd={store.addTransaction}
          inventory={store.inventory}
          language={language}
        />
      )}
      {page === 'utang' && (
        <UtangLedger
          customers={store.customers}
          onCollectPayment={store.recordUtangPayment}
          onAddCustomer={store.addCustomer}
          onDeleteCustomers={store.deleteCustomers}
          onGrantConsent={store.grantConsent}
          language={language}
        />
      )}
      {page === 'inventory' && (
        <Inventory
          inventory={store.inventory}
          onAdd={store.addInventoryItem}
          onUpdate={store.updateInventoryItem}
          onSell={handleQuickSell}
          onRestock={store.restockItem}
          language={language}
        />
      )}
      {page === 'forecast' && (
        <Forecast
          transactions={store.transactions}
          recurringBills={store.recurringBills}
          onAddBill={store.addRecurringBill}
          onUpdateBill={store.updateRecurringBill}
          onDeleteBill={store.deleteRecurringBill}
          language={language}
        />
      )}
      {page === 'lessons' && (
        <Lessons
          transactions={store.transactions}
          inventory={store.inventory}
          customers={store.customers}
          language={language}
          onNavigate={setPage}
        />
      )}
      {page === 'reports' && (
        <Reports
          transactions={store.transactions}
          inventory={store.inventory}
          customers={store.customers}
          recurringBills={store.recurringBills}
          language={language}
          onLoadDemo={store.loadDemoData}
        />
      )}
    </Layout>
  );
}
