export type Language = 'en' | 'tl' | 'ceb';

export type PaymentMethod = 'cash' | 'gcash' | 'maya' | 'bank' | 'utang';

export type TransactionType =
  | 'sale_cash'        // Halin (Cash/E-wallet)
  | 'sale_utang'       // Utang Customer (Credit Sale)
  | 'payment_utang'    // Bayad sa Utang (Customer pays credit)
  | 'expense'          // Gasto sa Negosyo (Store operating expense)
  | 'inventory_buy'    // Palit ug Tinda / Stock Buy
  | 'loan_payment'     // Bayad sa Loan / Microfinance / 5-6
  | 'owner_draw';      // Kuha sa Tag-iya / Personal

export interface Transaction {
  id: string;
  date: string; // ISO string YYYY-MM-DDTHH:mm:ss
  type: TransactionType;
  amount: number;
  paymentMethod: PaymentMethod;
  category: string;
  note: string;
  customerName?: string;
  productName?: string;
  quantity?: number;
  costPrice?: number; // for calculating gross profit
  receiptUrl?: string;
  isPaid?: boolean; // for utang
  dueDate?: string;
  utangSource?: 'external' | 'internal'; // external = customer credit (no cash move); internal = cash taken from business
}

export interface InventoryItem {
  id: string;
  name: string;
  category: string;
  costPrice: number;    // Presyo pagpalit
  sellingPrice: number; // Presyo pagbaligya
  stockQuantity: number;
  unit: string;         // 'pcs', 'pack', 'kg', 'sachet', 'bottle'
  minThreshold: number; // Warning level
  lastRestocked?: string;
  avgDailySales: number;
  leadTimeDays: number;
  safetyStock?: number;
  reorderPoint?: number;
  reorderQuantity?: number;
}

export interface RecurringBill {
  id: string;
  title: string;
  amount: number;
  dueDayOfMonth: number; // 1 - 31
  category: 'rent' | 'electricity' | 'water' | 'loan' | 'wages' | 'supplier' | 'other';
  frequency: 'weekly' | 'monthly';
  weeklyDay?: number; // 0=Sun, 1=Mon, etc.
  notes?: string;
}

export interface SukiCustomer {
  id: string;
  name: string;
  phone?: string;
  totalUtang: number;
  lastPurchaseDate: string;
  notes?: string;
  consentGiven?: boolean;
  consentAt?: string;
  utangSource?: 'external' | 'internal';
}

export interface CashForecastPoint {
  date: string;
  displayDate: string;
  projectedInflow: number;
  projectedOutflow: number;
  netCashFlow: number;
  closingCash: number;
  isWarning?: boolean;
  scheduledEvents?: string[];
}

export interface ResearchErrorInsight {
  id: string;
  severity: 'critical' | 'warning' | 'info';
  title: string;
  description: string;
  researchBasis: string; // e.g. "Erram (2026), Borromeo & Cervantes (2024)"
  actionLabel: string;
  actionRoute?: string;
  actionData?: any;
  metric?: string;
}
