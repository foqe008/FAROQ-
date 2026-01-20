
import React, { useState } from 'react';
import { db } from '../services/db';
import { Account, AccountType, User, Currency } from '../types';
import { UserPlus, Trash2, ShieldCheck, Landmark, Edit3, Save, X, Key, UserCheck, AlertCircle } from 'lucide-react';
import AmountInput from './AmountInput';

interface Props {
  currentUser: User;
  onUpdate: () => void;
}

const AccountManager: React.FC<Props> = ({ currentUser, onUpdate }) => {
  const isAdmin = currentUser.role === 'ADMIN';
  const [tab, setTab] = useState<'acc' | 'usr'>('acc');
  const [accounts, setAccounts] = useState(db.getAccounts());
  const [users, setUsers] = useState(db.getUsers());
  
  const [showAdd, setShowAdd] = useState(false);
  const [showAddUser, setShowAddUser] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState<any>({ name: '', type: 'CUSTOMER' as AccountType, openingBalances: { IQD: '', USD: '', EUR: '' } });
  const [userFormData, setUserFormData] = useState({ username: '', password: '', role: 'USER' as 'ADMIN' | 'USER' });
  const [userError, setUserError] = useState('');

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name) return;
    db.saveAccount(formData, currentUser.username);
    setAccounts(db.getAccounts());
    setShowAdd(false);
    setEditingId(null);
    onUpdate();
  };

  const handleSaveUser = (e: React.FormEvent) => {
    e.preventDefault();
    setUserError('');
    if (!userFormData.username || !userFormData.password) return;
    
    try {
      db.saveUser(userFormData);
      setUsers(db.getUsers());
      setShowAddUser(false);
      setUserFormData({ username: '', password: '', role: 'USER' });
      alert("تمت إضافة الموظف بنجاح لنظام الصلاحيات");
    } catch (error: any) {
      setUserError(error.message);
    }
  };

  const handleDelete = (id: string) => {
    if (confirm("هل أنت متأكد من حذف الحساب؟ لن يتم حذف العمليات المالية المرتبطة به.")) {
      db.deleteAccount(id);
      setAccounts(db.getAccounts());
      onUpdate();
    }
  };

  const handleDeleteUser = (id: string) => {
    if (id === '1') return alert("لا يمكن حذف المدير الرئيسي للنظام");
    if (confirm("هل أنت متأكد من سحب صلاحيات هذا الموظف؟")) {
      db.deleteUser(id);
      setUsers(db.getUsers());
    }
  };

  const startEdit = (acc: Account) => {
    setFormData(acc);
    setEditingId(acc.id);
    setShowAdd(true);
  };

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* Tab Switcher */}
      <div className="flex gap-4 p-1.5 bg-slate-100 rounded-2xl w-fit no-print">
        <button onClick={() => setTab('acc')} className={`px-8 py-3 rounded-xl font-black text-xs transition-all ${tab === 'acc' ? 'bg-white text-emerald-700 shadow-sm' : 'text-slate-400'}`}>إدارة الحسابات والدليل</button>
        {isAdmin && <button onClick={() => setTab('usr')} className={`px-8 py-3 rounded-xl font-black text-xs transition-all ${tab === 'usr' ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-400'}`}>الموظفين والمدراء</button>}
      </div>

      {tab === 'acc' ? (
        <div className="bg-white rounded-[3rem] p-10 border border-slate-100 shadow-sm">
          <div className="flex justify-between items-center mb-10">
            <div>
              <h3 className="text-2xl font-black flex items-center gap-3"><Landmark className="text-emerald-600" /> دليل الحسابات</h3>
              <p className="text-slate-400 font-bold text-xs mt-1">عرض وتعديل كافة الحسابات المفتوحة في النظام</p>
            </div>
            <button onClick={() => { setFormData({ name: '', type: 'CUSTOMER', openingBalances: { IQD: '', USD: '', EUR: '' } }); setEditingId(null); setShowAdd(true); }} className="bg-emerald-900 text-white px-8 py-4 rounded-2xl font-black text-sm flex items-center gap-2 shadow-xl shadow-emerald-900/20 hover:bg-black transition-all"><UserPlus size={18} /> فتح حساب جديد</button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-right">
              <thead className="text-[10px] font-black text-slate-400 uppercase border-b border-slate-100">
                <tr>
                  <th className="px-8 py-5">اسم الحساب</th>
                  <th className="px-8 py-5">التصنيف المحاسبي</th>
                  <th className="px-8 py-5">تاريخ الفتح</th>
                  {isAdmin && <th className="px-8 py-5">التحكم</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50 text-sm font-bold">
                {accounts.map(a => (
                  <tr key={a.id} className="hover:bg-slate-50 group transition-all">
                    <td className="px-8 py-6 font-black text-slate-900">{a.name}</td>
                    <td className="px-8 py-6">
                      <span className={`px-4 py-1.5 rounded-xl text-[10px] font-black ${
                        a.type === 'CASH_BOX' ? 'bg-blue-50 text-blue-600' : 
                        a.type === 'CUSTOMER' ? 'bg-emerald-50 text-emerald-600' : 
                        'bg-slate-100 text-slate-500'
                      }`}>{a.type}</span>
                    </td>
                    <td className="px-8 py-6 text-slate-400">{new Date(a.createdAt).toLocaleDateString('ar-IQ')}</td>
                    {isAdmin && (
                      <td className="px-8 py-6">
                        <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button onClick={() => startEdit(a)} className="p-3 bg-blue-50 text-blue-600 hover:bg-blue-600 hover:text-white rounded-xl transition-all"><Edit3 size={16}/></button>
                          {a.id !== 'MAIN_CASH_001' && (
                            <button onClick={() => handleDelete(a.id)} className="p-3 bg-rose-50 text-rose-600 hover:bg-rose-600 hover:text-white rounded-xl transition-all"><Trash2 size={16}/></button>
                          )}
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {users.map(u => (
            <div key={u.id} className="bg-white p-8 rounded-[3rem] border border-slate-100 shadow-sm space-y-6 group hover:border-blue-500/30 transition-all">
              <div className="flex justify-between items-start">
                <div className={`p-5 rounded-[1.5rem] ${u.role === 'ADMIN' ? 'bg-purple-100 text-purple-700' : 'bg-blue-100 text-blue-700'}`}>
                  <ShieldCheck size={32} />
                </div>
                <span className={`px-3 py-1 rounded-full text-[9px] font-black tracking-widest uppercase ${u.role === 'ADMIN' ? 'bg-purple-900 text-white' : 'bg-blue-900 text-white'}`}>{u.role}</span>
              </div>
              <div>
                <p className="text-2xl font-black text-slate-900">{u.username}</p>
                <p className="text-xs text-slate-400 font-bold mt-1 uppercase tracking-tighter">Account Status: Active</p>
              </div>
              <div className="flex gap-2 pt-4 border-t border-slate-50">
                 <button className="flex-1 py-4 bg-slate-50 text-slate-600 rounded-2xl text-[11px] font-black flex items-center justify-center gap-2 hover:bg-slate-100 transition-all"><Key size={14}/> إعادة تعيين</button>
                 {u.id !== '1' && (
                   <button onClick={() => handleDeleteUser(u.id)} className="p-4 bg-rose-50 text-rose-600 hover:bg-rose-600 hover:text-white rounded-2xl transition-all"><Trash2 size={18}/></button>
                 )}
              </div>
            </div>
          ))}
          <button onClick={() => {setShowAddUser(true); setUserError('');}} className="border-2 border-dashed border-slate-200 rounded-[3rem] p-12 text-slate-400 font-black flex flex-col items-center justify-center gap-6 hover:bg-blue-50 hover:border-blue-200 hover:text-blue-600 transition-all group">
            <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center group-hover:bg-blue-100 transition-all"><UserPlus size={40} /></div>
            <div className="text-center">
              <p className="text-xl">إضافة موظف جديد</p>
              <p className="text-xs font-bold mt-1 opacity-60">تعيين صلاحيات وكلمة مرور</p>
            </div>
          </button>
        </div>
      )}

      {/* Account Modal */}
      {showAdd && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-xl z-50 flex items-center justify-center p-6">
          <div className="bg-white rounded-[4rem] p-14 w-full max-w-2xl shadow-2xl animate-scaleIn border border-white/20">
            <div className="flex justify-between items-center mb-12">
              <h3 className="text-4xl font-black tracking-tight">{editingId ? 'تعديل الحساب' : 'فتح حساب مالي'}</h3>
              <button onClick={() => setShowAdd(false)} className="p-4 bg-slate-50 rounded-full text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition-all"><X size={28}/></button>
            </div>
            <form onSubmit={handleSave} className="space-y-8">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 px-4 uppercase tracking-widest">اسم الحساب الكامل</label>
                  <input required autoFocus className="w-full p-6 bg-slate-50 border border-slate-100 rounded-3xl font-bold text-lg focus:ring-4 focus:ring-emerald-500/10 outline-none transition-all" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 px-4 uppercase tracking-widest">تصنيف الحساب</label>
                  <select className="w-full p-6 bg-slate-50 border border-slate-100 rounded-3xl font-bold text-lg outline-none" value={formData.type} onChange={e => setFormData({...formData, type: e.target.value as AccountType})}>
                    <option value="CUSTOMER">عميل / زبون</option>
                    <option value="EXPENSE">مصاريف عامة</option>
                    <option value="PROFIT">حساب أرباح</option>
                    {/* تم حذف خيار رأس المال من هنا بناءً على التوجيهات الجديدة */}
                  </select>
                </div>
              </div>
              {!editingId && (
                <div className="p-10 bg-emerald-50/50 rounded-[2.5rem] border border-emerald-100/50 space-y-8">
                  <div className="text-center">
                    <p className="text-[10px] font-black text-emerald-600 uppercase tracking-widest">Initial Opening Balances</p>
                    <p className="text-xs font-bold text-slate-400 mt-1">تثبيت الأرصدة الافتتاحية عند فتح الحساب</p>
                  </div>
                  <div className="grid grid-cols-3 gap-4">
                    {Object.values(Currency).map(c => (
                      <div key={c} className="space-y-3">
                        <p className="text-center text-[11px] font-black text-slate-600">{c}</p>
                        <AmountInput className="w-full p-4 bg-white border border-emerald-100 rounded-2xl font-black text-center shadow-sm" value={formData.openingBalances[c]} onChange={v => setFormData({...formData, openingBalances: {...formData.openingBalances, [c]: v}})} />
                      </div>
                    ))}
                  </div>
                </div>
              )}
              <button type="submit" className="w-full bg-emerald-900 text-white py-8 rounded-[2rem] font-black text-2xl shadow-2xl shadow-emerald-900/40 hover:bg-black hover:scale-[1.02] transition-all flex items-center justify-center gap-4 group">
                <Save size={28} className="group-hover:rotate-12 transition-transform" /> {editingId ? 'حفظ التغييرات' : 'تثبيت الحساب في النظام'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* User Modal */}
      {showAddUser && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-xl z-50 flex items-center justify-center p-6">
          <div className="bg-white rounded-[4rem] p-14 w-full max-w-xl shadow-2xl animate-scaleIn border border-white/20">
            <div className="flex justify-between items-center mb-12">
              <h3 className="text-4xl font-black tracking-tight text-blue-900">إضافة موظف</h3>
              <button onClick={() => setShowAddUser(false)} className="p-4 bg-slate-50 rounded-full text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition-all"><X size={28}/></button>
            </div>
            
            <form onSubmit={handleSaveUser} className="space-y-8">
              {userError && (
                <div className="bg-rose-50 border border-rose-100 text-rose-600 p-6 rounded-3xl flex items-center gap-4 animate-pulse">
                   <AlertCircle size={24} />
                   <p className="font-black text-sm">{userError}</p>
                </div>
              )}
              
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 px-4 uppercase tracking-widest">اسم المستخدم (Username)</label>
                <input required className="w-full p-6 bg-slate-50 border border-slate-100 rounded-3xl font-black text-lg focus:ring-4 focus:ring-blue-500/10 outline-none" value={userFormData.username} onChange={e => setUserFormData({...userFormData, username: e.target.value.toUpperCase()})} />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 px-4 uppercase tracking-widest">كلمة المرور</label>
                <input required type="password" className="w-full p-6 bg-slate-50 border border-slate-100 rounded-3xl font-black text-lg focus:ring-4 focus:ring-blue-500/10 outline-none" value={userFormData.password} onChange={e => setUserFormData({...userFormData, password: e.target.value})} />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 px-4 uppercase tracking-widest">مستوى الصلاحية</label>
                <select className="w-full p-6 bg-slate-50 border border-slate-100 rounded-3xl font-black text-lg outline-none" value={userFormData.role} onChange={e => setUserFormData({...userFormData, role: e.target.value as any})}>
                  <option value="USER">موظف (USER) - صلاحيات إدخال فقط</option>
                  <option value="ADMIN">مدير نظام (ADMIN) - كامل الصلاحيات</option>
                </select>
              </div>
              <button type="submit" className="w-full bg-blue-900 text-white py-8 rounded-[2rem] font-black text-2xl shadow-2xl shadow-blue-900/40 hover:bg-black hover:scale-[1.02] transition-all flex items-center justify-center gap-4 group">
                <UserCheck size={28} className="group-hover:rotate-12 transition-transform" /> حفظ بيانات الموظف
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AccountManager;
