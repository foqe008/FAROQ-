
import React, { useState } from 'react';
import { db } from '../services/db';
import { Currency, SystemSettings, User, TransactionType } from '../types';
import { MAIN_BOX_ID } from '../constants';
import { Save, DollarSign, Euro, Landmark, Download, Trash2, UserCheck, Eye, EyeOff, Briefcase, AlertTriangle, TrendingUp, ArrowLeftRight } from 'lucide-react';
import AmountInput from './AmountInput';
import ConfirmModal from './ConfirmModal';
import { useToast } from './Toast';

interface Props {
  onUpdate: () => void;
  currentUser: User;
}

const Settings: React.FC<Props> = ({ onUpdate, currentUser }) => {
  const isAdmin = currentUser.role === 'ADMIN';
  const { showToast } = useToast();
  const [settings, setSettings] = useState<SystemSettings | null>(null);
  const [mainBalances, setMainBalances] = useState<Record<string, number>>({
    [Currency.IQD]: 0, [Currency.USD]: 0, [Currency.EUR]: 0
  });
  const [loading, setLoading] = useState(true);
  
  // الحالة المحلية لأرصدة رأس المال المطلوب إدخالها
  const [capitalForm, setCapitalForm] = useState({ IQD: '', USD: '', EUR: '' });

  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    type: 'CAPITAL' | 'RESET' | null;
    currency?: Currency;
    diff?: number;
  }>({
    isOpen: false,
    type: null
  });

  const loadData = async () => {
    setLoading(true);
    const [s, iqd, usd, eur] = await Promise.all([
      db.getSettings(),
      db.getAccountBalance(MAIN_BOX_ID, Currency.IQD),
      db.getAccountBalance(MAIN_BOX_ID, Currency.USD),
      db.getAccountBalance(MAIN_BOX_ID, Currency.EUR)
    ]);
    setSettings(s);
    setMainBalances({ [Currency.IQD]: iqd, [Currency.USD]: usd, [Currency.EUR]: eur });
    setLoading(false);
  };

  React.useEffect(() => {
    loadData();
  }, []);

  const handleSaveSettings = async () => {
    if (!settings) return;
    await db.saveSettings(settings);
    onUpdate();
    showToast('تم حفظ إعدادات النظام بنجاح');
  };

  const updateRate = (cur: Currency, field: 'buy' | 'sell' | 'official', val: string) => {
    if (!settings) return;
    const num = parseFloat(val) || 0;
    setSettings({
      ...settings,
      rates: {
        ...settings.rates,
        [cur]: { ...settings.rates[cur], [field]: num }
      }
    });
  };

  const toggleShowAccountant = () => {
    if (!settings) return;
    setSettings({ ...settings, showAccountantName: !settings.showAccountantName });
  };

  // معالجة تعديل رأس المال (تعديل مباشر على أرصدة الصندوق الرئيسي)
  const handleAdjustCapital = (cur: Currency) => {
    const targetAmount = parseFloat(capitalForm[cur].replace(/,/g, ''));
    if (isNaN(targetAmount)) return showToast("يرجى إدخال مبلغ صحيح", 'error');

    const currentBalance = mainBalances[cur];
    const diff = targetAmount - currentBalance;

    if (diff === 0) return showToast("المبلغ المدخل مطابق للرصيد الحالي", 'info');

    setConfirmModal({
      isOpen: true,
      type: 'CAPITAL',
      currency: cur,
      diff
    });
  };

  const executeCapitalAdjustment = async () => {
    const { currency: cur, diff } = confirmModal;
    if (!cur || diff === undefined) return;

    await db.addTransaction({
      date: new Date().toISOString().split('T')[0],
      type: TransactionType.OPENING,
      accountId: MAIN_BOX_ID,
      amount: Math.abs(diff),
      currency: cur,
      description: `تعديل رأس مال إداري - ${diff > 0 ? 'إيداع/زيادة' : 'سحب/تخفيض'}`,
      createdBy: currentUser.username
    });
    
    setCapitalForm({ ...capitalForm, [cur]: '' });
    await loadData();
    onUpdate();
    showToast("تم تحديث رأس مال المؤسسة (رصيد الصندوق الرئيسي) بنجاح");
  };

  const executeReset = () => {
    localStorage.clear();
    window.location.reload();
  };

  if (loading || !settings) {
    return (
      <div className="max-w-4xl mx-auto p-12 text-center animate-pulse">
         <div className="w-12 h-12 border-4 border-emerald-500/20 border-t-emerald-600 rounded-full animate-spin mx-auto mb-4" />
         <p className="text-slate-400 font-black text-xs uppercase tracking-widest">جاري تحميل إعدادات الأمان والسيولة...</p>
      </div>
    );
  }

  return (
    <div className="animate-fadeIn max-w-5xl mx-auto space-y-6 pb-10 font-tajawal">
      <div className="flex items-center gap-3 mb-4">
        <div className="p-3 bg-slate-900 dark:bg-slate-800 text-white rounded-2xl shadow-lg"><Landmark size={24} /></div>
        <div>
          <h2 className="text-xl font-black text-slate-900 dark:text-white">إعدادات النظام</h2>
          <p className="text-slate-400 font-bold text-[10px]">إدارة السيولة والخصوصية والميزانية</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        
        {/* بوابة تعديل رأس المال */}
        {isAdmin ? (
          <div className="bg-emerald-950 dark:bg-emerald-900/60 text-white rounded-[2rem] p-8 space-y-6 shadow-xl lg:col-span-2 relative overflow-hidden group border border-white/5 transition-colors">
            <div className="relative z-10 flex justify-between items-center gap-4">
              <div>
                <h3 className="text-xl font-black flex items-center gap-3 dark:text-emerald-300">
                  <Briefcase size={24} className="text-emerald-400" /> ميزانية الصندوق الرئيسي
                </h3>
              </div>
              <div className="bg-emerald-800/50 dark:bg-emerald-500/10 backdrop-blur-md px-3 py-1 rounded-lg border border-emerald-700 dark:border-emerald-500/20 flex items-center gap-2">
                 <AlertTriangle size={14} className="text-amber-400" />
                 <p className="text-[8px] font-black uppercase text-emerald-200">المدير فقط</p>
              </div>
            </div>

            <div className="relative z-10 grid grid-cols-1 md:grid-cols-3 gap-4">
               {Object.values(Currency).map(cur => {
                 const currentBal = mainBalances[cur];
                 return (
                   <div key={cur} className="bg-white/5 p-4 rounded-[1.5rem] border border-white/10 space-y-3 hover:bg-white/10 transition-all">
                     <div className="flex justify-between items-center">
                        <span className="text-[9px] font-black uppercase text-emerald-400">{cur}</span>
                        <span className="text-[9px] font-bold text-emerald-500/80">حالي: {new Intl.NumberFormat('en-US').format(currentBal)}</span>
                     </div>
                     <AmountInput 
                       className="w-full p-2.5 bg-emerald-900/30 dark:bg-emerald-950/40 border border-emerald-800 dark:border-emerald-500/20 rounded-xl font-black text-sm text-white placeholder:text-emerald-700"
                       placeholder="المبلغ الجديد..."
                       value={capitalForm[cur]}
                       onChange={v => setCapitalForm({...capitalForm, [cur]: v})}
                     />
                     <button 
                       onClick={() => handleAdjustCapital(cur)}
                       className="w-full bg-emerald-500 text-emerald-950 py-2.5 rounded-lg font-black text-[10px] hover:bg-white transition-all shadow-lg active:scale-95"
                     >
                       تثبيت {cur}
                     </button>
                   </div>
                 );
               })}
            </div>
          </div>
        ) : (
          <div className="bg-slate-100 dark:bg-slate-800 rounded-[2rem] p-10 lg:col-span-2 flex flex-col items-center justify-center text-slate-400 border-2 border-dashed border-slate-200 dark:border-slate-700">
             <ArrowLeftRight size={32} className="mb-2 opacity-20" />
             <p className="font-black text-sm">بوابة رأس المال مقيدة</p>
          </div>
        )}

        {/* Currency Rates Card */}
        <div className="bg-white dark:bg-slate-900 rounded-[2rem] border border-slate-100 dark:border-slate-800 shadow-sm p-8 space-y-6 transition-colors">
          <h3 className="text-lg font-black flex items-center gap-2 dark:text-white"><DollarSign className="text-sky-500" size={20} /> أسعار الصرف</h3>
          
          <div className="space-y-4">
            <p className="text-[9px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest px-1">USD مقابل IQD</p>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-[9px] font-bold text-slate-500 px-1">شراء</label>
                <input type="number" className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700 rounded-xl font-black text-sm dark:text-white" value={settings.rates.USD.buy} onChange={e => updateRate(Currency.USD, 'buy', e.target.value)} />
              </div>
              <div className="space-y-1">
                <label className="text-[9px] font-bold text-slate-500 px-1">بيع</label>
                <input type="number" className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700 rounded-xl font-black text-sm dark:text-white" value={settings.rates.USD.sell} onChange={e => updateRate(Currency.USD, 'sell', e.target.value)} />
              </div>
            </div>
            <div className="space-y-1">
              <label className="text-[9px] font-black text-emerald-600 dark:text-emerald-400 px-1">سعر التقييم (رسمي)</label>
              <input type="number" className="w-full p-2.5 bg-emerald-50 dark:bg-emerald-500/5 border border-emerald-100 dark:border-emerald-500/20 rounded-xl font-black text-sm text-emerald-900 dark:text-emerald-300" value={settings.rates.USD.official} onChange={e => updateRate(Currency.USD, 'official', e.target.value)} />
            </div>
          </div>

          <div className="space-y-4 pt-4 border-t border-slate-50 dark:border-slate-800">
            <p className="text-[9px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest px-1">EUR مقابل IQD</p>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-[9px] font-bold text-slate-500 px-1">شراء</label>
                <input type="number" className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700 rounded-xl font-black text-sm dark:text-white" value={settings.rates.EUR.buy} onChange={e => updateRate(Currency.EUR, 'buy', e.target.value)} />
              </div>
              <div className="space-y-1">
                <label className="text-[9px] font-bold text-slate-500 px-1">بيع</label>
                <input type="number" className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700 rounded-xl font-black text-sm dark:text-white" value={settings.rates.EUR.sell} onChange={e => updateRate(Currency.EUR, 'sell', e.target.value)} />
              </div>
            </div>
            <div className="space-y-1">
              <label className="text-[9px] font-black text-emerald-600 dark:text-emerald-400 px-1">سعر التقييم (رسمي)</label>
              <input type="number" className="w-full p-2.5 bg-emerald-50 dark:bg-emerald-500/5 border border-emerald-100 dark:border-emerald-500/20 rounded-xl font-black text-sm text-emerald-900 dark:text-emerald-300" value={settings.rates.EUR.official} onChange={e => updateRate(Currency.EUR, 'official', e.target.value)} />
            </div>
          </div>

          <button onClick={handleSaveSettings} className="w-full bg-emerald-900 text-white py-4 rounded-xl font-black text-xs shadow-lg hover:bg-black transition-all flex items-center justify-center gap-2">
            <Save size={16} /> حفظ الأسعار
          </button>
        </div>

        {/* Global UI Settings */}
        <div className="bg-white dark:bg-slate-900 rounded-[2rem] border border-slate-100 dark:border-slate-800 shadow-sm p-8 space-y-6 transition-colors">
          <h3 className="text-lg font-black flex items-center gap-2 dark:text-white"><UserCheck className="text-blue-500" size={20} /> الخصوصية والمظهر</h3>
          
          <div className="space-y-3">
            <div className="p-4 bg-blue-50 dark:bg-blue-500/10 rounded-2xl border border-blue-100 dark:border-blue-500/20 flex items-center justify-between">
              <div>
                <p className="text-xs font-black text-blue-900 dark:text-blue-300">إظهار المحاسب</p>
                <p className="text-[9px] text-blue-600 dark:text-blue-400">إظهار اسم مدخل العملية في الكشوفات</p>
              </div>
              <button 
                onClick={toggleShowAccountant}
                className={`w-12 h-6 rounded-full p-1 transition-all ${settings.showAccountantName ? 'bg-emerald-500' : 'bg-slate-300 dark:bg-slate-700'}`}
              >
                <div className={`w-4 h-4 bg-white rounded-full shadow transform transition-transform ${settings.showAccountantName ? 'translate-x-[-24px]' : 'translate-x-0'}`} />
              </button>
            </div>

            <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <div>
                <p className="text-xs font-black text-slate-900 dark:text-white">الوضع الليلي (Dark Mode)</p>
                <p className="text-[9px] text-slate-500 dark:text-slate-400">تطبيق المظهر الداكن على واجهات النظام</p>
              </div>
              <button 
                onClick={() => {
                   const newVal = !settings.darkMode;
                   setSettings({ ...settings, darkMode: newVal });
                   db.saveSettings({ ...settings, darkMode: newVal });
                   if (newVal) document.body.classList.add('dark');
                   else document.body.classList.remove('dark');
                   onUpdate();
                }}
                className={`w-12 h-6 rounded-full p-1 transition-all ${settings.darkMode ? 'bg-emerald-500' : 'bg-slate-300 dark:bg-slate-700'}`}
              >
                <div className={`w-4 h-4 bg-white rounded-full shadow transform transition-transform ${settings.darkMode ? 'translate-x-[-24px]' : 'translate-x-0'}`} />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <button onClick={() => db.exportData()} className="p-4 bg-amber-50 dark:bg-amber-500/10 rounded-2xl border border-amber-100 dark:border-amber-500/20 text-amber-900 dark:text-amber-300 text-[10px] font-black flex flex-col items-center gap-2 hover:bg-amber-100 transition-all">
              <Download size={18} /> تصدير نسخة
            </button>
            <button 
              onClick={() => setConfirmModal({ isOpen: true, type: 'RESET' })} 
              className="p-4 bg-rose-50 dark:bg-rose-500/10 rounded-2xl border border-rose-100 dark:border-rose-500/20 text-rose-600 dark:text-rose-300 text-[10px] font-black flex flex-col items-center gap-2 hover:bg-rose-900 hover:text-white transition-all"
            >
              <Trash2 size={18} /> تصفير النظام
            </button>
          </div>
        </div>
      </div>

      <ConfirmModal
        isOpen={confirmModal.isOpen}
        onClose={() => setConfirmModal({ ...confirmModal, isOpen: false })}
        onConfirm={confirmModal.type === 'CAPITAL' ? executeCapitalAdjustment : executeReset}
        title={confirmModal.type === 'CAPITAL' ? 'تأكيد تسوية رأس المال' : 'تصفير كافة البيانات'}
        message={
          confirmModal.type === 'CAPITAL' 
            ? `سيتم إجراء تسوية مالية (تعديل رأس مال) بقيمة ${new Intl.NumberFormat('en-US').format(Math.abs(confirmModal.diff || 0))} ${confirmModal.currency} على الصندوق الرئيسي. هل أنت متأكد؟`
            : 'تنبيه خطير جداً: هل أنت متأكد من حذف كافة البيانات وتفريغ النظام نهائياً؟ لا يمكن التراجع عن هذه العملية.'
        }
      />
    </div>
  );
};

export default Settings;
