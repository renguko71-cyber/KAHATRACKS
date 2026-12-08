import { useState } from 'react';
import { Users, Phone, HandCoins, MessageSquare, Copy, Check, Plus, AlertTriangle, X, Trash2, ShieldCheck } from 'lucide-react';
import { SukiCustomer, Language } from '@/types';
import { translations } from '@/i18n/translations';
import { formatPeso } from '@/utils/finance';

interface UtangLedgerProps {
  customers: SukiCustomer[];
  onCollectPayment: (customerId: string, amount: number) => void;
  onAddCustomer: (cust: Omit<SukiCustomer, 'id' | 'lastPurchaseDate'>) => void;
  onDeleteCustomers: (customerIds: string[]) => Promise<void>;
  onGrantConsent: (customerId: string) => Promise<void>;
  language: Language;
}

export default function UtangLedger({ customers, onCollectPayment, onAddCustomer, onDeleteCustomers, onGrantConsent, language }: UtangLedgerProps) {
  const t = translations[language];
  const [collectModal, setCollectModal] = useState<SukiCustomer | null>(null);
  const [collectAmount, setCollectAmount] = useState('');
  const [reminderModal, setReminderModal] = useState<SukiCustomer | null>(null);
  const [copied, setCopied] = useState(false);
  const [showAddForm, setShowAddForm] = useState(false);
  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newUtang, setNewUtang] = useState('');
  const [newUtangSource, setNewUtangSource] = useState<'external' | 'internal'>('external');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [consentFor, setConsentFor] = useState<SukiCustomer | null>(null);
  const [pendingCustomer, setPendingCustomer] = useState<Omit<SukiCustomer, 'id' | 'lastPurchaseDate'> | null>(null);

  const visibleCustomers = customers.filter(c => c.totalUtang > 0);
  const allVisibleSelected = visibleCustomers.length > 0 && visibleCustomers.every(c => selectedIds.includes(c.id));

  const toggleCustomer = (customerId: string) => {
    setSelectedIds(prev => prev.includes(customerId) ? prev.filter(id => id !== customerId) : [...prev, customerId]);
  };

  const toggleAllCustomers = () => {
    setSelectedIds(allVisibleSelected ? [] : visibleCustomers.map(c => c.id));
  };

  const handleDeleteSelected = async () => {
    if (selectedIds.length === 0) return;
    setDeleting(true);
    await onDeleteCustomers(selectedIds);
    setDeleting(false);
    setSelectedIds([]);
    setShowDeleteConfirm(false);
  };

  const totalUncollected = customers.reduce((s, c) => s + c.totalUtang, 0);
  const overdueCustomers = customers.filter(c => {
    if (c.totalUtang <= 0) return false;
    const daysSince = (Date.now() - new Date(c.lastPurchaseDate).getTime()) / 86400000;
    return daysSince > 14;
  });

  const handleCollect = () => {
    if (!collectModal || !collectAmount) return;
    onCollectPayment(collectModal.id, parseFloat(collectAmount));
    setCollectModal(null);
    setCollectAmount('');
  };

  const handleAddCustomer = () => {
    if (!newName) return;
    setPendingCustomer({ name: newName, phone: newPhone, totalUtang: parseFloat(newUtang) || 0, notes: '' });
    setNewName('');
    setNewPhone('');
    setNewUtang('');
    setShowAddForm(false);
  };

  const handleConsentAccept = async () => {
    if (!consentFor) return;
    if (pendingCustomer) {
      await onAddCustomer(pendingCustomer);
      setPendingCustomer(null);
    } else if (consentFor.id) {
      await onGrantConsent(consentFor.id);
    }
    setConsentFor(null);
  };

  const generateReminder = (c: SukiCustomer) => {
    const name = c.name;
    const amount = formatPeso(c.totalUtang);
    return `Maayong adlaw ${name}! Buhi pa ang imong utang sa amo nga ${amount}. Palihug bayad kon duna oras. Salamat! - KahaTrack Store`;
  };

  const copyReminder = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">{t.utang.title}</h1>
          <p className="text-slate-500 mt-1">{t.utang.subtitle}</p>
        </div>
        <div className="flex items-center gap-2">
          {selectedIds.length > 0 && (
            <button
              onClick={() => setShowDeleteConfirm(true)}
              className="flex items-center gap-2 px-4 py-2 bg-red-500 text-white rounded-xl text-sm font-semibold hover:bg-red-600 transition"
            >
              <Trash2 size={17} /> Remove {selectedIds.length}
            </button>
          )}
          <button
            onClick={() => setShowAddForm(true)}
            className="flex items-center gap-2 px-4 py-2 bg-emerald-500 text-white rounded-xl text-sm font-semibold hover:bg-emerald-600 transition"
          >
            <Plus size={18} /> {t.utang.addCustomer}
          </button>
        </div>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 gap-4">
        <div className="bg-gradient-to-br from-orange-500 to-amber-600 rounded-2xl p-6 text-white shadow-lg">
          <p className="text-sm text-orange-100">{t.utang.totalUncollected}</p>
          <p className="text-3xl font-bold mt-2">{formatPeso(totalUncollected)}</p>
        </div>
        <div className={`rounded-2xl p-6 shadow-lg ${overdueCustomers.length > 0 ? 'bg-gradient-to-br from-red-500 to-rose-600 text-white' : 'bg-white border border-slate-200'}`}>
          <p className={`text-sm ${overdueCustomers.length > 0 ? 'text-red-100' : 'text-slate-500'}`}>{t.utang.overdueCount}</p>
          <p className={`text-3xl font-bold mt-2 ${overdueCustomers.length > 0 ? 'text-white' : 'text-slate-900'}`}>{overdueCustomers.length}</p>
        </div>
      </div>

      {/* Customer list */}
      {visibleCustomers.length > 0 && (
        <div className="flex items-center justify-between bg-slate-100 rounded-xl px-4 py-3">
          <label className="flex items-center gap-3 text-sm font-medium text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={allVisibleSelected}
              onChange={toggleAllCustomers}
              className="w-4 h-4 accent-emerald-500"
            />
            Select all suki
          </label>
          {selectedIds.length > 0 && <span className="text-xs text-slate-500">{selectedIds.length} selected</span>}
        </div>
      )}
      {visibleCustomers.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
          <Users size={48} className="mx-auto text-slate-300 mb-3" />
          <p className="text-slate-400">{t.utang.noUtang}</p>
        </div>
      ) : (
        <div className="space-y-3">
          {visibleCustomers
            .sort((a, b) => b.totalUtang - a.totalUtang)
            .map(c => {
              const daysSince = Math.floor((Date.now() - new Date(c.lastPurchaseDate).getTime()) / 86400000);
              const isOverdue = daysSince > 14;
              return (
                <div key={c.id} className={`bg-white rounded-2xl border p-5 hover:shadow-md transition-shadow ${selectedIds.includes(c.id) ? 'border-emerald-400 ring-2 ring-emerald-100' : 'border-slate-200'}`}>
                  <div className="flex items-center justify-between flex-wrap gap-3">
                    <div className="flex items-center gap-3">
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(c.id)}
                        onChange={() => toggleCustomer(c.id)}
                        aria-label={`Select ${c.name}`}
                        className="w-4 h-4 accent-emerald-500"
                      />
                      <div className="flex items-center gap-4">
                      <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${isOverdue ? 'bg-red-100' : 'bg-orange-100'}`}>
                        <Users size={22} className={isOverdue ? 'text-red-600' : 'text-orange-600'} />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="font-bold text-slate-900">{c.name}</h3>
                          {isOverdue && (
                            <span className="text-xs font-bold text-red-600 bg-red-100 px-2 py-0.5 rounded-full flex items-center gap-1">
                              <AlertTriangle size={10} /> {daysSince}d overdue
                            </span>
                          )}
                        </div>
                        {c.phone && (
                          <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                            <Phone size={12} /> {c.phone}
                          </p>
                        )}
                        {c.notes && <p className="text-xs text-slate-400 mt-1 max-w-xs truncate">{c.notes}</p>}
                        {c.consentGiven ? (
                          <p className="text-xs text-emerald-600 flex items-center gap-1 mt-1">
                            <ShieldCheck size={12} /> Data shared for utang tracking · erased when paid
                          </p>
                        ) : (
                          <button
                            onClick={() => setConsentFor(c)}
                            className="text-xs text-blue-600 font-semibold hover:text-blue-700 mt-1"
                          >
                            Ask for data consent →
                          </button>
                        )}
                      </div>
                    </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="text-right">
                        <p className="text-xs text-slate-400">Utang</p>
                        <p className="text-xl font-bold text-orange-600">{formatPeso(c.totalUtang)}</p>
                      </div>
                      <div className="flex flex-col gap-2">
                        <button
                          onClick={() => { setCollectModal(c); setCollectAmount(String(c.totalUtang)); }}
                          className="flex items-center gap-1 px-3 py-2 bg-emerald-500 text-white rounded-lg text-xs font-semibold hover:bg-emerald-600 transition"
                        >
                          <HandCoins size={14} /> Collect
                        </button>
                        <button
                          onClick={() => setReminderModal(c)}
                          className="flex items-center gap-1 px-3 py-2 bg-blue-100 text-blue-600 rounded-lg text-xs font-semibold hover:bg-blue-200 transition"
                        >
                          <MessageSquare size={14} /> Remind
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
        </div>
      )}

      {/* Delete customers confirmation */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => !deleting && setShowDeleteConfirm(false)}>
          <div className="bg-white rounded-2xl p-6 max-w-sm w-full" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-slate-900">Remove selected suki?</h3>
              <button onClick={() => setShowDeleteConfirm(false)} disabled={deleting}><X size={20} className="text-slate-400" /></button>
            </div>
            <p className="text-sm text-slate-600">
              This removes {selectedIds.length} {selectedIds.length === 1 ? 'person' : 'people'} from the utang list. Their sales history stays saved.
            </p>
            <div className="flex gap-3 mt-6">
              <button onClick={() => setShowDeleteConfirm(false)} disabled={deleting} className="flex-1 py-3 border border-slate-200 text-slate-700 rounded-xl font-semibold hover:bg-slate-50 transition disabled:opacity-50">Cancel</button>
              <button onClick={handleDeleteSelected} disabled={deleting} className="flex-1 py-3 bg-red-500 text-white rounded-xl font-bold hover:bg-red-600 transition disabled:opacity-50">
                {deleting ? 'Removing...' : 'Remove'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Collect payment modal */}
      {collectModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setCollectModal(null)}>
          <div className="bg-white rounded-2xl p-6 max-w-sm w-full" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-slate-900">{t.utang.collectModalTitle} {collectModal.name}</h3>
              <button onClick={() => setCollectModal(null)}><X size={20} className="text-slate-400" /></button>
            </div>
            <p className="text-sm text-slate-500 mb-1">Current utang: <span className="font-bold text-orange-600">{formatPeso(collectModal.totalUtang)}</span></p>
            <label className="block text-sm font-medium text-slate-700 mt-4 mb-2">{t.utang.amountCollected}</label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xl font-bold text-slate-400">₱</span>
              <input
                type="number"
                value={collectAmount}
                onChange={e => setCollectAmount(e.target.value)}
                className="w-full pl-8 pr-4 py-3 text-xl font-bold border-2 border-slate-200 rounded-xl focus:outline-none focus:border-emerald-500"
                autoFocus
              />
            </div>
            <button
              onClick={handleCollect}
              disabled={!collectAmount || parseFloat(collectAmount) <= 0}
              className="w-full mt-4 py-3 bg-gradient-to-r from-emerald-500 to-teal-600 text-white rounded-xl font-bold hover:shadow-lg transition disabled:opacity-50"
            >
              {t.utang.confirmCollection}
            </button>
          </div>
        </div>
      )}

      {/* Data privacy consent modal */}
      {consentFor && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => { setConsentFor(null); setPendingCustomer(null); }}>
          <div className="bg-white rounded-2xl p-6 max-w-md w-full" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <div className="w-10 h-10 rounded-xl bg-emerald-100 flex items-center justify-center">
                  <ShieldCheck size={20} className="text-emerald-600" />
                </div>
                <h3 className="text-lg font-bold text-slate-900">Your customer's data privacy</h3>
              </div>
              <button onClick={() => { setConsentFor(null); setPendingCustomer(null); }}><X size={20} className="text-slate-400" /></button>
            </div>
            <div className="text-sm text-slate-600 space-y-3">
              <p>
                Before storing <b>{pendingCustomer ? pendingCustomer.name : consentFor.name}</b>'s name and phone number for the utang (credit) system,
                please ask for their permission.
              </p>
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2">
                <p className="font-semibold text-slate-800">What we store:</p>
                <ul className="list-disc list-inside text-xs space-y-1">
                  <li>Name and phone number (for reminders)</li>
                  <li>Outstanding utang balance and payment history</li>
                </ul>
                <p className="font-semibold text-slate-800">How long we keep it:</p>
                <p className="text-xs">Temporary only — their data is <b>erased promptly and automatically</b> once their utang is fully paid.</p>
              </div>
              <p className="text-xs text-slate-500">
                Confirm below only after the customer has agreed. If they decline, remove their entry from the list instead.
              </p>
            </div>
            <div className="flex gap-3 mt-6">
              <button
                onClick={() => { setConsentFor(null); setPendingCustomer(null); }}
                className="flex-1 py-3 border border-slate-200 text-slate-700 rounded-xl font-semibold hover:bg-slate-50 transition"
              >
                Customer declined
              </button>
              <button
                onClick={handleConsentAccept}
                className="flex-1 py-3 bg-emerald-500 text-white rounded-xl font-bold hover:bg-emerald-600 transition"
              >
                They agreed — save
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reminder modal */}
      {reminderModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setReminderModal(null)}>
          <div className="bg-white rounded-2xl p-6 max-w-md w-full" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-slate-900">{t.utang.sendReminder}</h3>
              <button onClick={() => setReminderModal(null)}><X size={20} className="text-slate-400" /></button>
            </div>
            <textarea
              readOnly
              value={generateReminder(reminderModal)}
              className="w-full h-32 p-4 bg-slate-50 rounded-xl text-sm text-slate-700 border border-slate-200 resize-none"
            />
            <button
              onClick={() => copyReminder(generateReminder(reminderModal))}
              className="w-full mt-4 py-3 bg-blue-500 text-white rounded-xl font-bold hover:bg-blue-600 transition flex items-center justify-center gap-2"
            >
              {copied ? <><Check size={18} /> {t.utang.reminderCopied}</> : <><Copy size={18} /> {t.utang.reminderCopy}</>}
            </button>
          </div>
        </div>
      )}

      {/* Add customer modal */}
      {showAddForm && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setShowAddForm(false)}>
          <div className="bg-white rounded-2xl p-6 max-w-sm w-full" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-slate-900">{t.utang.addCustomer}</h3>
              <button onClick={() => setShowAddForm(false)}><X size={20} className="text-slate-400" /></button>
            </div>
            <div className="space-y-3">
              <input
                type="text"
                placeholder={t.utang.customerName}
                value={newName}
                onChange={e => setNewName(e.target.value)}
                className="w-full px-4 py-3 border border-slate-300 rounded-lg text-sm focus:outline-none focus:border-emerald-500"
              />
              <input
                type="text"
                placeholder={t.utang.phone}
                value={newPhone}
                onChange={e => setNewPhone(e.target.value)}
                className="w-full px-4 py-3 border border-slate-300 rounded-lg text-sm focus:outline-none focus:border-emerald-500"
              />
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-lg font-bold text-slate-400">₱</span>
                <input
                  type="number"
                  placeholder="Initial utang amount"
                  value={newUtang}
                  onChange={e => setNewUtang(e.target.value)}
                  className="w-full pl-8 pr-4 py-3 border border-slate-300 rounded-lg text-sm focus:outline-none focus:border-emerald-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1">Type of utang</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setNewUtangSource('external')}
                    className={`p-2.5 rounded-lg border-2 text-left transition-all ${newUtangSource === 'external' ? 'border-orange-500 bg-orange-50' : 'border-slate-200 hover:border-slate-300'}`}
                  >
                    <p className="text-xs font-bold text-slate-800">External</p>
                    <p className="text-[11px] text-slate-500">Suki credit — cash untouched</p>
                  </button>
                  <button
                    type="button"
                    onClick={() => setNewUtangSource('internal')}
                    className={`p-2.5 rounded-lg border-2 text-left transition-all ${newUtangSource === 'internal' ? 'border-red-500 bg-red-50' : 'border-slate-200 hover:border-slate-300'}`}
                  >
                    <p className="text-xs font-bold text-slate-800">Internal</p>
                    <p className="text-[11px] text-slate-500">Cash taken — reduces cash</p>
                  </button>
                </div>
              </div>
              <button
                onClick={() => {
                  if (!newName) return;
                  setConsentFor({ id: '', name: newName, phone: newPhone, totalUtang: parseFloat(newUtang) || 0, lastPurchaseDate: '', consentGiven: false, utangSource: newUtangSource });
                  setPendingCustomer({ name: newName, phone: newPhone, totalUtang: parseFloat(newUtang) || 0, notes: '', utangSource: newUtangSource });
                  setNewName('');
                  setNewPhone('');
                  setNewUtang('');
                  setNewUtangSource('external');
                  setShowAddForm(false);
                }}
                disabled={!newName}
                className="w-full py-3 bg-emerald-500 text-white rounded-xl font-bold hover:bg-emerald-600 transition disabled:opacity-50"
              >
                Next: Ask Consent
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
