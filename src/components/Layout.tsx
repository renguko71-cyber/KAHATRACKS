import { useState } from 'react';
import {
  Wallet, Plus, Users, Package, TrendingUp, AlertTriangle, FileText, Menu, X, Globe, LogOut,
} from 'lucide-react';
import { Language } from '@/types';
import { translations } from '@/i18n/translations';

export type PageId = 'dashboard' | 'quickAdd' | 'utang' | 'inventory' | 'forecast' | 'lessons' | 'reports';

interface LayoutProps {
  current: PageId;
  onNavigate: (page: PageId) => void;
  language: Language;
  onLanguageChange: (lang: Language) => void;
  userEmail: string;
  onSignOut: () => void;
  children: React.ReactNode;
}

export default function Layout({ current, onNavigate, language, onLanguageChange, userEmail, onSignOut, children }: LayoutProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const t = translations[language];

  const navItems: { id: PageId; label: string; icon: React.ReactNode }[] = [
    { id: 'dashboard', label: t.nav.dashboard, icon: <Wallet size={20} /> },
    { id: 'quickAdd', label: t.nav.quickAdd, icon: <Plus size={20} /> },
    { id: 'utang', label: t.nav.utang, icon: <Users size={20} /> },
    { id: 'inventory', label: t.nav.inventory, icon: <Package size={20} /> },
    { id: 'forecast', label: t.nav.forecast, icon: <TrendingUp size={20} /> },
    { id: 'lessons', label: t.nav.lessons, icon: <AlertTriangle size={20} /> },
    { id: 'reports', label: t.nav.reports, icon: <FileText size={20} /> },
  ];

  const handleNav = (id: PageId) => {
    onNavigate(id);
    setMobileOpen(false);
  };

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Sidebar */}
      <aside className={`
        fixed lg:static inset-y-0 left-0 z-50 w-72 bg-slate-900 text-slate-100 flex flex-col
        transform transition-transform duration-300 lg:translate-x-0
        ${mobileOpen ? 'translate-x-0' : '-translate-x-full'}
      `}>
        <div className="p-6 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-400 to-teal-600 flex items-center justify-center shadow-lg">
              <Wallet className="text-white" size={22} />
            </div>
            <div>
              <h1 className="text-xl font-bold text-white">KahaTrack</h1>
              <p className="text-xs text-slate-400">{t.appSubtitle}</p>
            </div>
          </div>
        </div>

        <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
          {navItems.map(item => (
            <button
              key={item.id}
              onClick={() => handleNav(item.id)}
              className={`
                w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all
                ${current === item.id
                  ? 'bg-gradient-to-r from-emerald-500 to-teal-600 text-white shadow-lg shadow-emerald-500/20'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white'}
              `}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="p-4 border-t border-slate-800">
          <div className="flex items-center justify-between gap-2 mb-4">
            <p className="text-xs text-slate-400 truncate" title={userEmail}>{userEmail}</p>
            <button
              onClick={onSignOut}
              className="flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-semibold text-slate-300 hover:bg-slate-800 hover:text-white transition"
            >
              <LogOut size={14} /> Sign out
            </button>
          </div>
          <div className="flex items-center gap-2 mb-2 text-slate-400 text-xs">
            <Globe size={14} />
            <span>Language / Lengwahe / Pinulongan</span>
          </div>
          <div className="flex gap-2">
            {(['ceb', 'tl', 'en'] as Language[]).map(l => (
              <button
                key={l}
                onClick={() => onLanguageChange(l)}
                className={`
                  flex-1 py-2 rounded-lg text-xs font-semibold uppercase transition-all
                  ${language === l
                    ? 'bg-emerald-500 text-white'
                    : 'bg-slate-800 text-slate-400 hover:bg-slate-700'}
                `}
              >
                {l === 'ceb' ? 'Bisaya' : l === 'tl' ? 'Tagalog' : 'English'}
              </button>
            ))}
          </div>
        </div>
      </aside>

      {/* Mobile overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 bg-black/50 z-40 lg:hidden" onClick={() => setMobileOpen(false)} />
      )}

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Mobile header */}
        <header className="lg:hidden bg-slate-900 text-white p-4 flex items-center justify-between sticky top-0 z-30">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-emerald-400 to-teal-600 flex items-center justify-center">
              <Wallet size={18} />
            </div>
            <span className="font-bold">KahaTrack</span>
          </div>
          <button onClick={() => setMobileOpen(!mobileOpen)} className="p-2">
            {mobileOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </header>

        <main className="flex-1 p-4 lg:p-8 overflow-x-hidden">
          {children}
        </main>
      </div>
    </div>
  );
}
