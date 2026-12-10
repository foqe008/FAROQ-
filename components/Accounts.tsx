
import React, { useState } from 'react';
import { db } from '../services/db';
import { Account, AccountType, Currency, User } from '../types';
import { UI, MAIN_BOX_ID } from '../constants';
import { Plus, UserPlus, Search, Landmark, Trash2, Filter } from 'lucide-react';

interface Props {
  onUpdate: () => void;
  currentUser: User;
}

const Accounts: React.FC<Props> = ({ onUpdate, currentUser }) => {
  const [accounts, setAccounts] = useState(db.getAccounts());
  const [showAdd, setShowAdd] = useState(false);
  const [search, setSearch] = useState('');
  
  const [formData, setFormData] = useState({
    name: '',
    type: 'CUSTOMER' as AccountType,
    description: ''
  });

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name) return;
    // Added currentUser.username to fulfill the required second argument 'createdBy' for db.saveAccount
    db.saveAccount(formData, currentUser.username);
    setAccounts(db.getAccounts());
    setShowAdd(false);
    setFormData({ name: '', type: 'CUSTOMER', description: '' });
    onUpdate();
  };

  const filtered = accounts.filter(a => a.type !== 'EMPLOYEE_BOX' && a.name.includes(search));

  return (
    <div className="animate-fadeIn space-y-8">
      <div className="flex flex-col md:flex-row justify-between items-center gap-4">
        <div>
           <h2 className="text-3xl font-black text-slate-900 flex items-center gap-3">
             <Landmark className="text-emerald-600" /> دليل الحسابات
           </h2>
           <p className="text-slate-400 font-bold mt-1">إدارة الصناديق والعملاء والمصاريف</p>
        </div>
        <div className="flex gap-4 w-full md:w-auto">
          <div className="relative flex-1 md:w-80">
            <Search className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-300" size={18} />
            <input 
              type="text" 
              placeholder={UI.SEARCH} 
              className="w-full pr-12 pl-4 py-4 bg-white border border-slate-100 rounded-2xl outline-none focus:ring-2 focus:ring-emerald-500 font-bold text-sm shadow-sm"
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
          <button 
            onClick={() => setShowAdd(true)}
            className="bg-emerald-900 text-white px-8 py-4 rounded-2xl font-black flex items-center gap-2 hover:bg-black transition-all shadow-xl shadow-emerald-900/10"
          >
            <Plus size={20} /> حساب جديد
          </button>
        </div>
      </div>

      <div className="bg-white rounded-[3rem] border border-slate-100 shadow-sm overflow-hidden">
        <table className="w-full text-right border-collapse">
          <thead>
            <tr className="bg-slate-50 text-[10px] font-black uppercase text-slate-400 tracking-widest">
              <th className="px-8 py-6">الاسم</th>
              <th className="px-8 py-6">النوع</th>
              <th className="px-8 py-6">تاريخ الإنشاء</th>
              <th className="px-8 py-6">الملاحظات</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50 font-bold text-slate-700">
            {filtered.map(acc => (
              <tr key={acc.id} className="hover:bg-slate-50/50 transition-colors group">
                <td className="px-8 py-6 font-black text-slate-900">{acc.name}</td>
                <td className="px-8 py-6">
                  <span className={`px-4 py-1.5 rounded-full text-[9px] font-black tracking-widest ${
                    acc.type === 'CASH_BOX' ? 'bg-blue-100 text-blue-700' :
                    acc.type === 'CUSTOMER' ? 'bg-emerald-100 text-emerald-700' :
                    'bg-amber-100 text-amber-700'
                  }`}>
                    {acc.type}
                  </span>
                </td>
                <td className="px-8 py-6 text-xs text-slate-400">{new Date(acc.createdAt).toLocaleDateString('ar-IQ')}</td>
                <td className="px-8 py-6 text-xs text-slate-400">{acc.description || '-'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showAdd && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-md flex items-center justify-center z-50 p-6">
           <div className="bg-white rounded-[3.5rem] w-full max-w-xl p-12 shadow-2xl animate-scaleIn">
              <h3 className="text-3xl font-black mb-10 text-slate-900">فتح حساب جديد</h3>
              <form onSubmit={handleAdd} className="space-y-6">
                <div className="space-y-2">
                  <label className="text-xs font-black text-slate-400 uppercase tracking-widest px-2">اسم الحساب</label>
                  <input required autoFocus className="w-full px-6 py-4 bg-slate-50 border border-slate-100 rounded-2xl font-bold" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-black text-slate-400 uppercase tracking-widest px-2">تصنيف الحساب</label>
                  <select className="w-full px-6 py-4 bg-slate-50 border border-slate-100 rounded-2xl font-bold" value={formData.type} onChange={e => setFormData({...formData, type: e.target.value as AccountType})}>
                    <option value="CUSTOMER">عميل / زبون</option>
                    <option value="EXPENSE">مصاريف عامة</option>
                    <option value="CASH_BOX">صندوق نقد إضافي</option>
                    <option value="PROFIT">حساب أرباح</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-black text-slate-400 uppercase tracking-widest px-2">ملاحظات</label>
                  <textarea className="w-full px-6 py-4 bg-slate-50 border border-slate-100 rounded-2xl font-bold h-32" value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})} />
                </div>
                <div className="flex gap-4 pt-4">
                  <button type="submit" className="flex-1 bg-emerald-700 text-white py-5 rounded-2xl font-black shadow-xl shadow-emerald-700/20 active:scale-95 transition-all">تأكيد الإضافة</button>
                  <button type="button" onClick={() => setShowAdd(false)} className="flex-1 bg-slate-100 text-slate-400 py-5 rounded-2xl font-black active:scale-95 transition-all">إلغاء</button>
                </div>
              </form>
           </div>
        </div>
      )}
    </div>
  );
};

export default Accounts;
