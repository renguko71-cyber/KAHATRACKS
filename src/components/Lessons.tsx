import { AlertTriangle, CheckCircle, BookOpen, Lightbulb, ArrowRight } from 'lucide-react';
import { Transaction, InventoryItem, SukiCustomer, Language } from '@/types';
import { translations } from '@/i18n/translations';
import { detectErrors } from '@/utils/finance';

interface LessonsProps {
  transactions: Transaction[];
  inventory: InventoryItem[];
  customers: SukiCustomer[];
  language: Language;
  onNavigate: (page: any) => void;
}

const learningModules = [
  {
    title: 'Profit vs. Cash: The #1 MSME Trap',
    lesson: 'When a customer takes goods on credit (utang), your sales revenue goes up and so does your gross profit. But NO cash enters your drawer. You are "profitable on paper" but cannot pay your rent. This is why 73% of sari-sari stores close within 3 years.',
    source: 'Erram (2026); Borromeo & Cervantes (2024)',
    rule: 'Always track Cash on Hand separately from Profit. Cash pays bills, not profit.',
  },
  {
    title: 'The Utang Death Spiral',
    lesson: 'Allowing utang to accumulate beyond 14 days drops your recovery rate below 40%. Beyond 30 days, it drops to 15%. Many store owners are too shy to collect, but this "hiya" culture is financially devastating.',
    source: 'Borromeo & Cervantes (2024)',
    rule: 'Set a strict 7-day utang payment cycle. Send SMS reminders at day 5 and stop credit at day 14.',
  },
  {
    title: 'Inventory Overstocking',
    lesson: 'Buying too much stock ties up capital that could be used for daily operations. A store with ₱20,000 in inventory but ₱500 in cash cannot survive a bad week. Inventory turnover ratio matters more than inventory size.',
    source: 'Santos et al. (2024)',
    rule: 'Keep inventory value below 2x your monthly cash inflow. Run promos on slow-moving items.',
  },
  {
    title: 'No Cash Flow Forecasting',
    lesson: 'MSMEs that don\'t project cash needs 7-30 days ahead are caught off guard by recurring bills (rent, electricity, loan payments). They resort to expensive informal loans (5-6 schemes charging 20% monthly).',
    source: 'Lamatao & Sanchez (2025)',
    rule: 'Always know your cash runway. If less than 7 days, cut expenses and collect utang immediately.',
  },
  {
    title: 'Mixing Personal and Business Money',
    lesson: 'When owners dip into the cash drawer for personal expenses without recording it, they lose track of true business profitability. This "kuha sa kaha" habit masks financial problems until it\'s too late.',
    source: 'Erram (2026)',
    rule: 'Record every personal withdrawal as "Owner Draw." Pay yourself a fixed weekly salary instead.',
  },
];

export default function Lessons({ transactions, inventory, customers, language, onNavigate }: LessonsProps) {
  const t = translations[language];
  const errors = detectErrors(transactions, inventory, customers);

  const severityConfig = {
    critical: { bg: 'bg-red-50', border: 'border-red-300', icon: 'bg-red-500', text: 'text-red-900', label: 'CRITICAL' },
    warning: { bg: 'bg-orange-50', border: 'border-orange-300', icon: 'bg-orange-500', text: 'text-orange-900', label: 'WARNING' },
    info: { bg: 'bg-blue-50', border: 'border-blue-300', icon: 'bg-blue-500', text: 'text-blue-900', label: 'INFO' },
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-slate-900">{t.lessons.title}</h1>
        <p className="text-slate-500 mt-1">{t.lessons.subtitle}</p>
      </div>

      {/* Research quote */}
      <div className="bg-gradient-to-r from-slate-900 to-slate-800 rounded-2xl p-6 text-white">
        <div className="flex items-start gap-3">
          <BookOpen size={24} className="text-emerald-400 flex-shrink-0 mt-1" />
          <div>
            <p className="text-sm leading-relaxed text-slate-200">{t.lessons.researchQuote}</p>
            <p className="text-xs text-slate-400 mt-2 italic">
              Sources: Erram (2026), Borromeo & Cervantes (2024), Santos et al. (2024), Lamatao & Sanchez (2025)
            </p>
          </div>
        </div>
      </div>

      {/* Active errors */}
      <div>
        <h2 className="text-xl font-bold text-slate-900 mb-3">{t.lessons.activeErrors}</h2>
        {errors.length === 0 ? (
          <div className="bg-gradient-to-r from-emerald-50 to-teal-50 border border-emerald-200 rounded-2xl p-6">
            <div className="flex items-center gap-3">
              <CheckCircle size={28} className="text-emerald-600" />
              <p className="font-semibold text-emerald-800">{t.lessons.noErrorsDetected}</p>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {errors.map(err => {
              const cfg = severityConfig[err.severity];
              return (
                <div key={err.id} className={`${cfg.bg} border-2 ${cfg.border} rounded-2xl p-5`}>
                  <div className="flex items-start gap-4">
                    <div className={`w-10 h-10 rounded-xl ${cfg.icon} flex items-center justify-center flex-shrink-0`}>
                      <AlertTriangle className="text-white" size={20} />
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className={`text-xs font-bold ${cfg.text} bg-white px-2 py-0.5 rounded-full`}>{cfg.label}</span>
                        <h3 className={`font-bold ${cfg.text}`}>{err.title}</h3>
                      </div>
                      <p className="text-sm text-slate-700 mb-2">{err.description}</p>
                      <div className="bg-white/60 rounded-lg p-3 mt-2">
                        <p className="text-xs text-slate-600 italic">{err.researchBasis}</p>
                      </div>
                      {err.actionRoute && (
                        <button
                          onClick={() => onNavigate(err.actionRoute)}
                          className="mt-3 flex items-center gap-1 text-sm font-semibold text-slate-900 hover:gap-2 transition-all"
                        >
                          {err.actionLabel} <ArrowRight size={16} />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Learning modules */}
      <div>
        <h2 className="text-xl font-bold text-slate-900 mb-3">{t.lessons.learningModules}</h2>
        <div className="space-y-3">
          {learningModules.map((mod, i) => (
            <div key={i} className="bg-white rounded-2xl border border-slate-200 p-5 hover:shadow-md transition-shadow">
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-xl bg-emerald-100 flex items-center justify-center flex-shrink-0">
                  <Lightbulb size={18} className="text-emerald-600" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900">{mod.title}</h3>
                  <p className="text-sm text-slate-600 mt-1 leading-relaxed">{mod.lesson}</p>
                  <div className="mt-3 bg-amber-50 border border-amber-200 rounded-lg p-3">
                    <p className="text-xs font-semibold text-amber-900">Rule of Thumb:</p>
                    <p className="text-xs text-amber-700 mt-0.5">{mod.rule}</p>
                  </div>
                  <p className="text-xs text-slate-400 mt-2 italic">Source: {mod.source}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
