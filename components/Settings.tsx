
import React, { useState } from 'react';
import { db } from '../services/db';
import { Currency, SystemSettings, User, TransactionType } from '../types';
import { MAIN_BOX_ID } from '../constants';
import { Save, DollarSign, Euro, Landmark, Download, Trash2, UserCheck, Eye, EyeOff, Briefcase, AlertTriangle, TrendingUp, ArrowLeftRight } from 'lucide-react';
import AmountInput from './AmountInput';

interface Props {
  onUpdate: () => void;
  currentUser: User;
}

const Settings: React.FC<Props> = ({ onUpdate, currentUser }) => {
  const isAdmin = currentUser.role === 'ADMIN';
  const [settings, setSettings] = useState<SystemSettings>(db.getSettings());
  
  // الحالة المحلية لأرصدة رأس المال المطلوب إدخالها
  const [capitalForm, setCapitalForm] = useState({ IQD: '', USD: '', EUR: '' });

  const handleSaveSettings = () => {
    db.saveSettings(settings);
    onUpdate();
    alert('تم حفظ إعدادات النظام بنجاح');
  };

  const updateRate = (cur: Currency, field: 'buy' | 'sell' | 'official', val: string) => {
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
    setSettings({ ...settings, showAccountantName: !settings.showAccountantName });
  };

  // معالجة تعديل رأس المال (تعديل مباشر على أرصدة الصندوق الرئيسي)
  const handleAdjustCapital = (cur: Currency) => {
    const targetAmount = parseFloat(capitalForm[cur].replace(/,/g, ''));
    if (isNaN(targetAmount)) return alert("يرجى إدخال مبلغ صحيح");

    const currentBalance = db.getAccountBalance(MAIN_BOX_ID, cur);
    const diff = targetAmount - currentBalance;

    if (diff === 0) return alert("المبلغ المدخل مطابق للرصيد الحالي");

    if (confirm(`سيتم إجراء تسوية مالية (تعديل رأس مال) بقيمة ${new Intl.NumberFormat('en-US').format(Math.abs(diff))} ${cur} على الصندوق الرئيسي. هل أنت متأكد؟`)) {
      db.addTransaction({
        date: new Date().toISOString().split('T')[0],
        type: TransactionType.OPENING,
        accountId: MAIN_BOX_ID,
        amount: Math.abs(diff),
        currency: cur,
        description: `تعديل رأس مال إداري - ${diff > 0 ? 'إيداع/زيادة' : 'سحب/تخفيض'}`,
        createdBy: currentUser.username
      });
      
      setCapitalForm({ ...capitalForm, [cur]: '' });
      onUpdate();
      alert("تم تحديث رأس مال المؤسسة (رصيد الصندوق الرئيسي) بنجاح");
    }
  };

  return (
    <div className="animate-fadeIn max-w-6xl mx-auto space-y-12 pb-20">
      <div className="flex items-center gap-4 mb-8">
        <div className="p-4 bg-slate-900 text-white rounded-3xl shadow-xl"><Landmark size={32} /></div>
        <div>
          <h2 className="text-3xl font-black text-slate-900">إعدادات النظام المتطورة</h2>
          <p className="text-slate-400 font-bold">إدارة السيولة، الخصوصية، ورأس مال المؤسسة</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        
        {/* بوابة تعديل رأس المال - الصندوق الرئيسي هو رأس المال */}
        {isAdmin ? (
          <div className="bg-emerald-950 text-white rounded-[3.5rem] p-12 space-y-10 shadow-2xl shadow-emerald-900/30 lg:col-span-2 relative overflow-hidden group">
            <div className="absolute top-0 right-0 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl -mr-20 -mt-20 group-hover:bg-emerald-500/20 transition-all duration-700" />
            
            <div className="relative z-10 flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
              <div>
                <h3 className="text-3xl font-black flex items-center gap-4">
                  <Briefcase size={36} className="text-emerald-400" /> إدارة رأس مال الشركة (الصندوق الرئيسي)
                </h3>
                <p className="text-emerald-500/60 font-bold mt-2">تعديل السيولة النقدية والميزانية التشغيلية</p>
              </div>
              <div className="bg-emerald-800/50 backdrop-blur-md p-4 rounded-2xl border border-emerald-700 flex items-center gap-3">
                 <AlertTriangle size={20} className="text-amber-400" />
                 <p className="text-[10px] font-black uppercase tracking-widest text-emerald-200">صلاحية المدير فقط</p>
              </div>
            </div>

            <div className="relative z-10 grid grid-cols-1 md:grid-cols-3 gap-8">
               {Object.values(Currency).map(cur => {
                 const currentBal = db.getAccountBalance(MAIN_BOX_ID, cur);
                 return (
                   <div key={cur} className="bg-white/5 p-8 rounded-[2.5rem] border border-white/10 space-y-6 hover:bg-white/10 transition-all">
                     <div className="flex justify-between items-center">
                        <span className="text-[10px] font-black uppercase text-emerald-400">{cur}</span>
                        <div className="flex items-center gap-2 text-emerald-500">
                          <TrendingUp size={12} />
                          <span className="text-[10px] font-bold">الحالي: {new Intl.NumberFormat('en-US').format(currentBal)}</span>
                        </div>
                     </div>
                     <AmountInput 
                       className="w-full p-4 bg-emerald-900/30 border border-emerald-800 rounded-2xl font-black text-xl text-white placeholder:text-emerald-700"
                       placeholder="إدخال رأس المال الجديد..."
                       value={capitalForm[cur]}
                       onChange={v => setCapitalForm({...capitalForm, [cur]: v})}
                     />
                     <button 
                       onClick={() => handleAdjustCapital(cur)}
                       className="w-full bg-emerald-500 text-emerald-950 py-4 rounded-xl font-black text-xs hover:bg-white transition-all shadow-lg active:scale-95"
                     >
                       تثبيت رأس مال {cur}
                     </button>
                   </div>
                 );
               })}
            </div>
          </div>
        ) : (
          <div className="bg-slate-100 rounded-[3.5rem] p-12 lg:col-span-2 flex flex-col items-center justify-center text-slate-400 border-2 border-dashed border-slate-200">
             {/* Fix: corrected ArrowRightLeft to ArrowLeftRight to match lucide-react exports */}
             <ArrowLeftRight size={48} className="mb-4 opacity-20" />
             <p className="font-black text-lg">بوابة رأس المال مقيدة</p>
             <p className="text-xs font-bold">يرجى تسجيل الدخول كمدير لتعديل السيولة النقدية الأساسية</p>
          </div>
        )}

        {/* Currency Rates Card */}
        <div className="bg-white rounded-[3.5rem] border border-slate-100 shadow-sm p-12 space-y-10">
          <h3 className="text-xl font-black flex items-center gap-3"><DollarSign className="text-sky-500" /> أسعار صرف العملات</h3>
          
          <div className="space-y-6">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-2">الدولار الأمريكي مقابل الدينار</p>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-[10px] font-bold text-slate-500 mr-2">سعر الشراء</label>
                <input type="number" className="w-full p-4 bg-slate-50 border border-slate-100 rounded-2xl font-black" value={settings.rates.USD.buy} onChange={e => updateRate(Currency.USD, 'buy', e.target.value)} />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-bold text-slate-500 mr-2">سعر البيع</label>
                <input type="number" className="w-full p-4 bg-slate-50 border border-slate-100 rounded-2xl font-black" value={settings.rates.USD.sell} onChange={e => updateRate(Currency.USD, 'sell', e.target.value)} />
              </div>
            </div>
          </div>

          <div className="space-y-6 pt-6 border-t border-slate-50">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-2">اليورو مقابل الدينار</p>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-[10px] font-bold text-slate-500 mr-2">سعر الشراء</label>
                <input type="number" className="w-full p-4 bg-slate-50 border border-slate-100 rounded-2xl font-black" value={settings.rates.EUR.buy} onChange={e => updateRate(Currency.EUR, 'buy', e.target.value)} />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-bold text-slate-500 mr-2">سعر البيع</label>
                <input type="number" className="w-full p-4 bg-slate-50 border border-slate-100 rounded-2xl font-black" value={settings.rates.EUR.sell} onChange={e => updateRate(Currency.EUR, 'sell', e.target.value)} />
              </div>
            </div>
          </div>

          <button onClick={handleSaveSettings} className="w-full bg-emerald-900 text-white py-5 rounded-2xl font-black shadow-xl hover:bg-black transition-all active:scale-95 flex items-center justify-center gap-3">
            <Save size={20} /> حفظ التعديلات المالية
          </button>
        </div>

        {/* Global UI Settings */}
        <div className="bg-white rounded-[3.5rem] border border-slate-100 shadow-sm p-12 space-y-10">
          <h3 className="text-xl font-black flex items-center gap-3"><UserCheck className="text-blue-500" /> إعدادات التقارير والخصوصية</h3>
          
          <div className="p-8 bg-blue-50 rounded-3xl border border-blue-100 space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-black text-blue-900">إظهار اسم المحاسب</p>
                <p className="text-xs text-blue-600 mt-1">تحديد ما إذا كان يظهر اسم مدخل العملية في الكشوفات</p>
              </div>
              <button 
                onClick={toggleShowAccountant}
                className={`w-14 h-8 rounded-full p-1 transition-all duration-300 ${settings.showAccountantName ? 'bg-emerald-500' : 'bg-slate-300'}`}
              >
                <div className={`w-6 h-6 bg-white rounded-full shadow-md transform transition-transform duration-300 ${settings.showAccountantName ? 'translate-x-[-24px]' : 'translate-x-0'}`} />
              </button>
            </div>
            <div className="flex items-center gap-3 text-blue-400">
               {settings.showAccountantName ? <Eye size={18} /> : <EyeOff size={18} />}
               <span className="text-[10px] font-black uppercase tracking-widest">{settings.showAccountantName ? 'الحالة: مرئي للجميع' : 'الحالة: مخفي في الكشوفات'}</span>
            </div>
          </div>

          <div className="p-8 bg-amber-50 rounded-3xl border border-amber-100 space-y-4">
            <p className="text-xs font-bold text-amber-800 leading-relaxed">
              إدارة النسخ الاحتياطي للبيانات لضمان عدم ضياع السجلات المالية.
            </p>
            <button onClick={() => db.exportData()} className="w-full bg-white text-amber-900 py-4 rounded-xl font-black text-sm flex items-center justify-center gap-2 border border-amber-200 hover:bg-amber-100 transition-all">
              <Download size={18} /> تصدير نسخة احتياطية (JSON)
            </button>
          </div>

          <div className="p-8 bg-rose-50 rounded-3xl border border-rose-100 space-y-4">
            <button 
              onClick={() => {if(confirm('هل أنت متأكد من حذف كافة البيانات؟')){localStorage.clear(); window.location.reload();}}} 
              className="w-full bg-rose-600 text-white py-4 rounded-xl font-black text-sm flex items-center justify-center gap-2 hover:bg-rose-900 transition-all"
            >
              <Trash2 size={18} /> تصفير قاعدة البيانات
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Settings;
