
import React, { useState } from 'react';
import { db } from '../services/db';
import { Account, AccountType, User, Currency } from '../types';
import { UserPlus, Trash2, ShieldCheck, Landmark, Edit3, Save, X, Key, UserCheck, AlertCircle } from 'lucide-react';
import AmountInput from './AmountInput';
import ConfirmModal from './ConfirmModal';
import { useToast } from './Toast';

interface Props {
  currentUser: User;
  onUpdate: () => void;
}

const AccountManager: React.FC<Props> = ({ currentUser, onUpdate }) => {
  const isAdmin = currentUser.role === 'ADMIN';
  const { showToast } = useToast();
  const [tab, setTab] = useState<'acc' | 'usr'>('acc');
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  
  const [showAdd, setShowAdd] = useState(false);

  React.useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      const [accs, usrs] = await Promise.all([db.getAccounts(), db.getUsers()]);
      setAccounts(accs);
      setUsers(usrs);
      setLoading(false);
    };
    fetchData();
  }, []);
  const [showAddUser, setShowAddUser] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingUserId, setEditingUserId] = useState<string | null>(null);
  const [formData, setFormData] = useState<any>({ name: '', type: 'CUSTOMER' as AccountType, openingBalances: { IQD: '', USD: '', EUR: '' } });
  const [userFormData, setUserFormData] = useState({ id: '', username: '', password: '', role: 'USER' as 'ADMIN' | 'USER', createBox: true });
  const [userError, setUserError] = useState('');

  const [confirmDelete, setConfirmDelete] = useState<{
    isOpen: boolean;
    type: 'ACCOUNT' | 'USER' | null;
    id: string | null;
    title: string;
    message: string;
  }>({
    isOpen: false,
    type: null,
    id: null,
    title: '',
    message: ''
  });

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name) return;
    await db.saveAccount(formData, currentUser.username);
    setAccounts(await db.getAccounts());
    setShowAdd(false);
    setEditingId(null);
    onUpdate();
  };

  const handleSaveUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setUserError('');
    if (!userFormData.username) return;
    if (!editingUserId && !userFormData.password) return; // Password only required for new users
    
    try {
      await db.saveUser(userFormData, currentUser.username);
      const [u, a] = await Promise.all([db.getUsers(), db.getAccounts()]);
      setUsers(u);
      setAccounts(a);
      setShowAddUser(false);
      setEditingUserId(null);
      setUserFormData({ id: '', username: '', password: '', role: 'USER', createBox: true });
      showToast(editingUserId ? "تم تحديث بيانات الموظف" : (userFormData.createBox ? "تمت إضافة الموظف بنجاح وتم إنشاء صندوقه الفرعي تلقائياً" : "تمت إضافة الموظف بنجاح"));
      onUpdate();
    } catch (error: any) {
      setUserError(error.message);
    }
  };

  const handleDelete = (id: string) => {
    if (!isAdmin) return;
    setConfirmDelete({
      isOpen: true,
      type: 'ACCOUNT',
      id,
      title: 'حذف الحساب',
      message: 'هل أنت متأكد من حذف الحساب؟ لن يتم حذف العمليات المالية المرتبطة به وسيبقى مضافاً للأرشفة.'
    });
  };

  const handleDeleteUser = (id: string) => {
    if (!isAdmin) return;
    if (id === '1') return showToast("لا يمكن حذف المدير الرئيسي للنظام", 'error');
    setConfirmDelete({
      isOpen: true,
      type: 'USER',
      id,
      title: 'سحب صلاحيات الموظف',
      message: 'تنبيه: هل أنت متأكد من سحب صلاحيات هذا الموظف؟ سيتم حذف بيانات الدخول فقط مع الاحتفاظ بكافة العمليات المالية وصندوقه المرتبط به للأرشفة.'
    });
  };

  const executeDelete = async () => {
    if (!isAdmin) return;
    const { type, id } = confirmDelete;
    if (!id) return;

    if (type === 'ACCOUNT') {
      await db.deleteAccount(id);
      setAccounts(await db.getAccounts());
    } else if (type === 'USER') {
      await db.deleteUser(id);
      const [u, a] = await Promise.all([db.getUsers(), db.getAccounts()]);
      setUsers(u);
      setAccounts(a);
    }
    setConfirmDelete({ ...confirmDelete, isOpen: false });
    onUpdate();
  };

  const startEdit = (acc: Account) => {
    setFormData(acc);
    setEditingId(acc.id);
    setShowAdd(true);
  };

  const startEditUser = (u: any) => {
    setUserFormData({ ...u, password: '' }); // Don't show password for security
    setEditingUserId(u.id);
    setShowAddUser(true);
    setUserError('');
  };

  return (
    <div className="space-y-4 animate-fadeIn min-h-[70vh] flex flex-col justify-center py-8">
      {/* Tab Switcher */}
      <div className="flex gap-2 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl w-fit mx-auto no-print transition-colors">
        <button onClick={() => setTab('acc')} className={`px-4 py-2 rounded-lg font-black text-[10px] transition-all ${tab === 'acc' ? 'bg-white dark:bg-slate-900 text-emerald-700 dark:text-emerald-400 shadow-sm' : 'text-slate-400 dark:text-slate-500'}`}>إدارة الحسابات والدليل</button>
        {isAdmin && <button onClick={() => setTab('usr')} className={`px-4 py-2 rounded-lg font-black text-[10px] transition-all ${tab === 'usr' ? 'bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-400 shadow-sm' : 'text-slate-400 dark:text-slate-500'}`}>الموظفين والمدراء</button>}
      </div>
 
      {tab === 'acc' ? (
        <div className="bg-white dark:bg-slate-900 rounded-[2rem] p-6 border border-slate-100 dark:border-slate-800 shadow-sm transition-colors">
          <div className="flex justify-between items-center mb-6">
            <div>
              <h3 className="text-xl font-black flex items-center gap-2 dark:text-white"><Landmark className="text-emerald-600" size={20} /> دليل الحسابات</h3>
              <p className="text-slate-400 dark:text-slate-500 font-bold text-[10px] mt-1">عرض وتعديل كافة الحسابات المفتوحة في النظام</p>
            </div>
            <button onClick={() => { setFormData({ name: '', type: 'CUSTOMER', openingBalances: { IQD: '', USD: '', EUR: '' } }); setEditingId(null); setShowAdd(true); }} className="bg-emerald-900 dark:bg-emerald-800 text-white px-5 py-2.5 rounded-xl font-black text-xs flex items-center gap-2 shadow-lg shadow-emerald-900/20 hover:bg-black transition-all"><UserPlus size={16} /> فتح حساب جديد</button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-right">
              <thead className="text-[9px] font-black text-slate-400 dark:text-slate-500 uppercase border-b border-slate-100 dark:border-slate-800">
                <tr>
                  <th className="px-4 py-3">اسم الحساب</th>
                  <th className="px-4 py-3 text-emerald-600/50">التصنيف</th>
                  <th className="px-4 py-3 text-center">التحكم</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50 dark:divide-slate-800 text-[11px] font-bold">
                {accounts.map(a => (
                  <tr key={a.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 group transition-all">
                    <td className="px-4 py-3 font-black text-slate-900 dark:text-slate-100 leading-none">
                      {a.name}
                      {a.type === 'EMPLOYEE_BOX' && <span className="block text-[7px] text-slate-300 dark:text-slate-600 mt-1 uppercase tracking-tighter">صندوق فرعي</span>}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-0.5 rounded-lg text-[8px] font-black ${
                        a.type === 'CASH_BOX' ? 'bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400' : 
                        a.type === 'EMPLOYEE_BOX' ? 'bg-amber-50 dark:bg-amber-500/10 text-amber-600 dark:text-amber-400' :
                        a.type === 'CUSTOMER' ? 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400' : 
                        'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                      }`}>{a.type}</span>
                    </td>
                    <td className="px-4 py-3">
                      {isAdmin && (
                        <div className="flex gap-1 justify-center transition-all">
                          <button onClick={() => startEdit(a)} className="p-1.5 bg-blue-50 dark:bg-blue-500/10 text-blue-400 dark:text-blue-400 hover:bg-blue-600 hover:text-white rounded-lg transition-all" title="تعديل"><Edit3 size={12}/></button>
                          {a.id !== 'MAIN_CASH_001' && a.id !== 'POS_BOX_001' && (
                            <button onClick={() => handleDelete(a.id)} className="p-1.5 bg-rose-50 dark:bg-rose-500/10 text-rose-300 dark:text-rose-400 hover:bg-rose-600 hover:text-white rounded-lg transition-all" title="حذف"><Trash2 size={12}/></button>
                          )}
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {users.map(u => (
            <div key={u.id} className="bg-white dark:bg-slate-900 p-5 rounded-[1.5rem] border border-slate-100 dark:border-slate-800 shadow-sm space-y-4 group hover:border-blue-500/30 transition-all">
              <div className="flex justify-between items-start">
                <div className={`p-3 rounded-xl ${u.role === 'ADMIN' ? 'bg-purple-100 dark:bg-purple-500/10 text-purple-700 dark:text-purple-400' : 'bg-blue-100 dark:bg-blue-500/10 text-blue-700 dark:text-blue-400'}`}>
                  <ShieldCheck size={24} />
                </div>
                <span className={`px-2 py-0.5 rounded-full text-[8px] font-black tracking-widest uppercase ${u.role === 'ADMIN' ? 'bg-purple-900 text-white' : 'bg-blue-900 text-white'}`}>{u.role}</span>
              </div>
              <div>
                <p className="text-lg font-black text-slate-900 dark:text-white">{u.username}</p>
              </div>
              <div className="flex gap-2 pt-3 border-t border-slate-50 dark:border-slate-800">
                 <button onClick={() => startEditUser(u)} className="flex-1 py-2 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-400 rounded-xl text-[10px] font-black flex items-center justify-center gap-2 hover:bg-slate-100 dark:hover:bg-slate-700 transition-all"><Edit3 size={12}/> تعديل بيانات</button>
                 {isAdmin && u.id !== '1' && (
                   <button onClick={() => handleDeleteUser(u.id)} className="p-2 bg-rose-50 dark:bg-rose-500/10 text-rose-600 dark:text-rose-400 hover:bg-rose-600 hover:text-white rounded-xl transition-all"><Trash2 size={14}/></button>
                 )}
              </div>
            </div>
          ))}
          <button onClick={() => {setEditingUserId(null); setUserFormData({ id: '', username: '', password: '', role: 'USER' }); setShowAddUser(true); setUserError('');}} className="border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-[3rem] p-12 text-slate-400 dark:text-slate-600 font-black flex flex-col items-center justify-center gap-6 hover:bg-blue-50 dark:hover:bg-blue-950/20 hover:border-blue-200 dark:hover:border-blue-800 hover:text-blue-600 dark:hover:text-blue-400 transition-all group">
            <div className="w-20 h-20 bg-slate-50 dark:bg-slate-800 rounded-full flex items-center justify-center group-hover:bg-blue-100 transition-all transition-colors"><UserPlus size={40} /></div>
            <div className="text-center">
              <p className="text-xl">إضافة موظف جديد</p>
              <p className="text-xs font-bold mt-1 opacity-60">تعيين صلاحيات وكلمة مرور</p>
            </div>
          </button>
        </div>
      )}

      {/* Account Modal */}
      {showAdd && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-xl z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-3xl w-full max-w-xl shadow-2xl animate-scaleIn border border-white/20 dark:border-white/5 flex flex-col max-h-[90vh] transition-colors">
            <div className="p-6 border-b border-slate-50 dark:border-slate-800 flex justify-between items-center shrink-0">
              <h3 className="text-xl font-black tracking-tight dark:text-white">{editingId ? 'تعديل الحساب' : 'فتح حساب مالي'}</h3>
              <button onClick={() => setShowAdd(false)} className="p-3 bg-slate-50 dark:bg-slate-800 rounded-full text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition-all"><X size={20}/></button>
            </div>
            <div className="flex-1 overflow-y-auto p-6">
              <form onSubmit={handleSave} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-400 dark:text-slate-500 px-4 uppercase tracking-widest">اسم الحساب الكامل</label>
                    <input required autoFocus className="w-full p-4 bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700 dark:text-white rounded-2xl font-bold text-base focus:ring-4 focus:ring-emerald-500/10 outline-none transition-all" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-400 dark:text-slate-500 px-4 uppercase tracking-widest">تصنيف الحساب</label>
                    <select className="w-full p-4 bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700 dark:text-white rounded-2xl font-bold text-base outline-none transition-all" value={formData.type} onChange={e => setFormData({...formData, type: e.target.value as AccountType})}>
                      <option value="CUSTOMER">عميل / زبون</option>
                      <option value="EXPENSE">مصاريف عامة</option>
                      <option value="PROFIT">حساب أرباح</option>
                    </select>
                  </div>
                </div>
                {!editingId && (
                  <div className="p-6 bg-emerald-50/50 dark:bg-emerald-500/5 rounded-3xl border border-emerald-100/50 dark:border-emerald-500/10 space-y-6">
                    <div className="text-center">
                      <p className="text-[9px] font-black text-emerald-600 dark:text-emerald-400 uppercase tracking-widest">Initial Opening Balances</p>
                      <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500 mt-0.5">تثبيت الأرصدة الافتتاحية</p>
                    </div>
                    <div className="grid grid-cols-3 gap-3">
                      {Object.values(Currency).map(c => (
                        <div key={c} className="space-y-2">
                          <p className="text-center text-[10px] font-black text-slate-600 dark:text-slate-400">{c}</p>
                          <AmountInput className="w-full p-3 bg-white dark:bg-slate-800 border border-emerald-100 dark:border-emerald-800 rounded-xl font-black text-center text-sm shadow-sm dark:text-white" value={formData.openingBalances[c]} onChange={v => setFormData({...formData, openingBalances: {...formData.openingBalances, [c]: v}})} />
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                <button type="submit" className="w-full bg-emerald-900 dark:bg-emerald-800 text-white py-5 rounded-2xl font-black text-xl shadow-xl shadow-emerald-900/40 dark:shadow-none hover:bg-black hover:scale-[1.01] transition-all flex items-center justify-center gap-3 group">
                  <Save size={24} className="group-hover:rotate-12 transition-transform" /> {editingId ? 'حفظ التغييرات' : 'تثبيت الحساب في النظام'}
                </button>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* User Modal */}
      {showAddUser && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-xl z-[300] flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-3xl w-full max-w-xl shadow-2xl animate-scaleIn border border-white/20 dark:border-white/5 flex flex-col max-h-[90vh] transition-colors">
            <div className="p-6 border-b border-slate-50 dark:border-slate-800 flex justify-between items-center shrink-0">
              <h3 className="text-xl font-black tracking-tight dark:text-white">{editingUserId ? 'تعديل بيانات موظف' : 'إضافة موظف جديد'}</h3>
              <button onClick={() => setShowAddUser(false)} className="p-3 bg-slate-50 dark:bg-slate-800 rounded-full text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition-all"><X size={20}/></button>
            </div>
            
            <div className="flex-1 overflow-y-auto p-6">
              <form onSubmit={handleSaveUser} className="space-y-6">
                {userError && (
                  <div className="bg-rose-50 dark:bg-rose-500/10 border border-rose-100 dark:border-rose-500/20 text-rose-600 dark:text-rose-400 p-4 rounded-2xl flex items-center gap-3 animate-pulse">
                     <AlertCircle size={20} />
                     <p className="font-black text-xs">{userError}</p>
                  </div>
                )}
                
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 dark:text-slate-500 px-4 uppercase tracking-widest">اسم المستخدم (Username)</label>
                  <input required className="w-full p-4 bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700 dark:text-white rounded-2xl font-black text-base focus:ring-4 focus:ring-blue-500/10 outline-none transition-all" value={userFormData.username} onChange={e => setUserFormData({...userFormData, username: e.target.value.toUpperCase()})} />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 dark:text-slate-500 px-4 uppercase tracking-widest">كلمة المرور {editingUserId && '(اتركه فارغاً)'}</label>
                  <input required={!editingUserId} type="password" className="w-full p-4 bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700 dark:text-white rounded-2xl font-black text-base focus:ring-4 focus:ring-blue-500/10 outline-none transition-all" value={userFormData.password} onChange={e => setUserFormData({...userFormData, password: e.target.value})} />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 dark:text-slate-500 px-4 uppercase tracking-widest">مستوى الصلاحية</label>
                  <select className="w-full p-4 bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700 dark:text-white rounded-2xl font-black text-base outline-none transition-all" value={userFormData.role} onChange={e => setUserFormData({...userFormData, role: e.target.value as any})} disabled={editingUserId === '1'}>
                    <option value="USER">موظف - صلاحيات إدخال</option>
                    <option value="ADMIN">مدير نظام - كامل الصلاحيات</option>
                  </select>
                </div>
                {!editingUserId && (
                  <div className="flex items-center gap-3 px-4 py-3 bg-slate-50 dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-800 transition-colors">
                    <input
                      type="checkbox"
                      id="createBox"
                      className="w-5 h-5 rounded border-slate-300 dark:border-slate-700 text-slate-900 focus:ring-slate-500 cursor-pointer accent-slate-950 dark:accent-slate-100"
                      checked={!!userFormData.createBox}
                      onChange={e => setUserFormData({...userFormData, createBox: e.target.checked})}
                    />
                    <label htmlFor="createBox" className="text-sm font-bold text-slate-700 dark:text-slate-300 cursor-pointer select-none">
                      إنشاء صندوق فرعي لهذا الموظف تلقائياً
                    </label>
                  </div>
                )}
                <button type="submit" className="w-full bg-slate-900 dark:bg-slate-800 text-white py-5 rounded-2xl font-black text-xl shadow-xl shadow-slate-900/40 dark:shadow-none hover:bg-black hover:scale-[1.01] transition-all flex items-center justify-center gap-3 group">
                  <UserCheck size={24} className="group-hover:rotate-12 transition-transform" /> {editingUserId ? 'حفظ التعديلات' : 'حفظ بيانات الموظف'}
                </button>
              </form>
            </div>
          </div>
        </div>
      )}
      <ConfirmModal
        isOpen={confirmDelete.isOpen}
        onClose={() => setConfirmDelete({ ...confirmDelete, isOpen: false })}
        onConfirm={executeDelete}
        title={confirmDelete.title}
        message={confirmDelete.message}
      />
    </div>
  );
};

export default AccountManager;
