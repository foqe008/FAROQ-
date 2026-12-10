
import React, { useState, useEffect, useMemo } from 'react';
import { db } from '../services/db';
import { Account, TransactionType, Currency, User, Transaction, Jard } from '../types';
import { MAIN_BOX_ID, GENERAL_INCOME_ID, GENERAL_EXPENSE_ID } from '../constants';
import { 
  ArrowLeftRight, CheckCircle2, Wallet, User as UserIcon, 
  AlertCircle, Scale, ArrowDownToLine, ArrowUpFromLine, 
  Clock, Check, X as XIcon, Lock, EyeOff, Search, Eye, Edit3, Send
} from 'lucide-react';
import AmountInput from './AmountInput';
import { useToast } from './Toast';

interface Props {
  user: User;
  onUpdate: () => void;
}

const SubFundManager: React.FC<Props> = ({ user, onUpdate }) => {
  const isAdmin = user.role === 'ADMIN';
  const { showToast } = useToast();
  const [employeeBoxes, setEmployeeBoxes] = useState<Account[]>([]);
  const [selectedBoxId, setSelectedBoxId] = useState<string>('');
  const [balances, setBalances] = useState<Record<string, number>>({});
  const [pendingTxs, setPendingTxs] = useState<Transaction[]>([]);
  const [mode, setMode] = useState<'CUSTODY' | 'JARD' | 'REMIT'>('CUSTODY');
  const [loading, setLoading] = useState(true);
  
  const [custodyForm, setCustodyForm] = useState({
    [Currency.IQD]: '',
    [Currency.USD]: '',
    [Currency.EUR]: '',
    description: '',
    date: new Date().toISOString().split('T')[0]
  });

  const [jardForm, setJardForm] = useState({
    [Currency.IQD]: '',
    [Currency.USD]: '',
    [Currency.EUR]: '',
    note: ''
  });

  const [activeJard, setActiveJard] = useState<Jard | null>(null);
  const [allJards, setAllJards] = useState<Jard[]>([]);

  const [pendingConfirmJard, setPendingConfirmJard] = useState<Jard | null>(null);
  const [hasReviewedAdjustments, setHasReviewedAdjustments] = useState(false);

  const selectedBoxName = useMemo(() => {
    const box = employeeBoxes.find(b => b.id === selectedBoxId);
    return box ? box.name : '';
  }, [employeeBoxes, selectedBoxId]);

  useEffect(() => {
    const fetchInit = async () => {
      const allAccounts = await db.getAccounts();
      const boxes = allAccounts.filter(a => a.type === 'EMPLOYEE_BOX');
      
      if (isAdmin) {
        setEmployeeBoxes(boxes);
        if (boxes.length > 0 && !selectedBoxId) setSelectedBoxId(boxes[0].id);
      } else {
        const userBox = boxes.find(b => b.linkedUserId === user.id);
        if (userBox) {
          setEmployeeBoxes([userBox]);
          setSelectedBoxId(userBox.id);
          setMode('JARD');
        }
      }
    };
    fetchInit();
  }, [user.id, isAdmin]);

  useEffect(() => {
    if (selectedBoxId) {
      loadData();
    }
  }, [selectedBoxId]);

  const loadData = async () => {
    if (!selectedBoxId) return;
    setLoading(true);
    const [bals, txs, jards, lastJard] = await Promise.all([
      db.getAccountBalances(selectedBoxId),
      db.getTransactions(),
      db.getJards(),
      db.getAccountLastJard(selectedBoxId)
    ]);
    
    setBalances(bals);
    
    // Load Pending Transactions
    if (isAdmin) {
      setPendingTxs(txs.filter(t => 
        t.status === 'PENDING_ACCEPTANCE' && 
        ((t.accountId === MAIN_BOX_ID && t.relatedAccountId === selectedBoxId) || 
         (t.accountId === selectedBoxId && t.relatedAccountId === MAIN_BOX_ID))
      ));
    } else {
      setPendingTxs(txs.filter(t => 
        (t.status === 'PENDING_ACCEPTANCE' && t.relatedAccountId === selectedBoxId) ||
        (t.status === 'PENDING_ACCEPTANCE' && t.accountId === selectedBoxId)
      ));
    }

    setAllJards(jards.filter(j => j.accountId === selectedBoxId));
    
    if (lastJard && (lastJard.status === 'PENDING_APPROVAL' || lastJard.status === 'NEEDS_AUDIT')) {
       setActiveJard(lastJard);
       if (!isAdmin) {
         setJardForm({
           [Currency.IQD]: lastJard.counts[Currency.IQD].toString(),
           [Currency.USD]: lastJard.counts[Currency.USD].toString(),
           [Currency.EUR]: lastJard.counts[Currency.EUR].toString(),
           note: lastJard.note || ''
         });
       }
    } else {
       setActiveJard(null);
    }
    setLoading(false);
  };

  const handleSendCustody = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBoxId || !isAdmin) return;

    const box = employeeBoxes.find(b => b.id === selectedBoxId);
    let sent = false;

    for (const cur of Object.values(Currency)) {
      const amt = parseFloat(custodyForm[cur] || '0');
      if (amt > 0) {
        await db.addTransaction({
          date: custodyForm.date,
          type: TransactionType.TRANSFER,
          status: 'PENDING_ACCEPTANCE',
          accountId: MAIN_BOX_ID,
          relatedAccountId: selectedBoxId,
          amount: amt,
          currency: cur,
          description: `إرسال عهدة نقدية (${cur}) للموظف: ${box?.name}. ${custodyForm.description}`,
          createdBy: user.username
        });
        sent = true;
      }
    }

    if (sent) {
      showToast("تم إرسال العهدة. بانتظار قبول الموظف.");
      setCustodyForm({ ...custodyForm, [Currency.IQD]: '', [Currency.USD]: '', [Currency.EUR]: '', description: '' });
      await loadData();
      onUpdate();
    } else {
      showToast("يرجى إدخال مبلغ واحد على الأقل", 'error');
    }
  };

  const handleSubmitJard = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBoxId || isAdmin) return;

    const newJard: Jard = {
      id: activeJard?.id || `JARD_${Date.now()}`,
      accountId: selectedBoxId,
      date: new Date().toISOString().split('T')[0],
      counts: {
        [Currency.IQD]: parseFloat(jardForm[Currency.IQD] || '0'),
        [Currency.USD]: parseFloat(jardForm[Currency.USD] || '0'),
        [Currency.EUR]: parseFloat(jardForm[Currency.EUR] || '0'),
      },
      systemBalances: {
        [Currency.IQD]: balances[Currency.IQD] || 0,
        [Currency.USD]: balances[Currency.USD] || 0,
        [Currency.EUR]: balances[Currency.EUR] || 0,
      },
      status: 'PENDING_APPROVAL',
      createdAt: activeJard?.createdAt || Date.now(),
      note: jardForm.note
    };

    setPendingConfirmJard(newJard);
    setHasReviewedAdjustments(false);
  };

  const handleFinalConfirmJardSubmit = async () => {
    if (!pendingConfirmJard) return;
    await db.saveJard(pendingConfirmJard);
    showToast("تم إرسال الجرد للمدير للموافقة.");
    setPendingConfirmJard(null);
    setHasReviewedAdjustments(false);
    await loadData();
  };

  const handleJardAction = async (jardId: string, action: 'APPROVE' | 'AUDIT') => {
    const jards = await db.getJards();
    const jard = jards.find(j => j.id === jardId);
    if (!jard) return;

    if (action === 'APPROVE') {
      jard.status = 'APPROVED';
      jard.approvedBy = user.username;

      // Get box account details
      const accounts = await db.getAccounts();
      const box = accounts.find(a => a.id === jard.accountId);
      const boxName = box ? box.name : "صندوق فرعي";
      const linkedUserId = box ? (box.linkedUserId || null) : null;

      // Get or create specific companion shortage/surplus accounts
      const { shortageAcc, surplusAcc } = await db.getOrCreateShortageAndSurplusAccounts(
        jard.accountId,
        boxName,
        linkedUserId,
        user.username
      );

      for (const [cur, countAmt] of Object.entries(jard.counts)) {
        const sysBal = jard.systemBalances[cur as Currency] || 0;
        const diff = countAmt - sysBal;
        if (diff !== 0) {
          await db.addTransaction({
            date: jard.date,
            type: TransactionType.MATCHING,
            status: 'COMPLETED',
            accountId: diff > 0 ? surplusAcc.id : jard.accountId,
            relatedAccountId: diff > 0 ? jard.accountId : shortageAcc.id,
            amount: Math.abs(diff),
            currency: cur as Currency,
            description: `تسوية جرد (مطابقة): ${diff > 0 ? 'زيادة' : 'عجز'} في النقدية المكتشفة بالجرد للصندوق (${boxName}).`,
            createdBy: user.username
          });
        }
      }

      showToast("تم اعتماد الجرد وتسوية فروقات الأرصدة بنجاح.");
    } else {
      jard.status = 'NEEDS_AUDIT';
      showToast("تم طلب تدقيق الجرد من الموظف.");
    }

    await db.saveJard(jard);
    await loadData();
  };

  const handleAction = async (txId: string, action: 'ACCEPT' | 'REJECT') => {
    const tx = (await db.getTransactions()).find(t => t.id === txId);
    if (!tx) return;

    if (action === 'REJECT') {
      await db.updateTransaction(txId, { status: 'REJECTED' });
      showToast("تم رفض العملية.");
    } else {
      await db.updateTransaction(txId, { status: 'COMPLETED' });
      showToast("تم قبول العملية وإضافتها للرصيد.");
    }
    
    await loadData();
    onUpdate();
  };

  const handleFinalRemit = async () => {
    const lastApproved = allJards.filter(j => j.status === 'APPROVED').sort((a,b) => b.createdAt - a.createdAt)[0];
    if (!lastApproved) return showToast("لا يوجد جرد معتمد لإرسال نقدية", 'error');

    let remitted = false;
    for (const [cur, amt] of Object.entries(lastApproved.counts)) {
      const amount = Number(amt);
      if (amount > 0) {
        await db.addTransaction({
          date: new Date().toISOString().split('T')[0],
          type: TransactionType.TRANSFER,
          status: 'PENDING_ACCEPTANCE',
          accountId: selectedBoxId,
          relatedAccountId: MAIN_BOX_ID,
          amount: amount,
          currency: cur as Currency,
          description: `مناقلة النقدية المعتمدة في الجرد (تصفير العهدة) - تاريخ الجرد: ${lastApproved.date}`,
          createdBy: user.username
        });
        remitted = true;
      }
    }

    if (remitted) {
      showToast("تم إرسال مبالغ الجرد المعتمدة إلى المدير بنجاح.");
    } else {
      showToast("لا توجد مبالغ نقدية في الجرد لإرسالها.", 'info');
    }
    await loadData();
    onUpdate();
  };

  if (!isAdmin && employeeBoxes.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center p-20 bg-white dark:bg-slate-900 rounded-[3rem] border-2 border-dashed border-slate-100 dark:border-slate-800 space-y-6">
        <Lock size={60} className="text-slate-200 dark:text-slate-700" />
        <p className="text-xl font-black text-slate-400 dark:text-slate-500">عذراً، لم يتم ربط حسابك بأي صندوق فرعي بعد.</p>
      </div>
    );
  }

  if (loading && employeeBoxes.length > 0) {
    return (
      <div className="flex flex-col items-center justify-center p-20 animate-pulse bg-white dark:bg-slate-900 rounded-[3rem] border border-slate-100 dark:border-slate-800 transition-colors">
        <div className="w-16 h-16 border-4 border-indigo-500/20 border-t-indigo-600 rounded-full animate-spin mb-4" />
        <p className="text-slate-400 font-black text-xs uppercase tracking-widest leading-loose">جاري فحص أرصدة الصناديق والمطابقة...</p>
      </div>
    );
  }

  if (!isAdmin && employeeBoxes.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center p-20 bg-white rounded-[3rem] border-2 border-dashed border-slate-100 space-y-6">
        <Lock size={60} className="text-slate-200" />
        <p className="text-xl font-black text-slate-400">عذراً، لم يتم ربط حسابك بأي صندوق فرعي بعد.</p>
      </div>
    );
  }

  const isMatching = (j: Jard) => {
    return Object.values(Currency).every(cur => j.counts[cur] === j.systemBalances[cur]);
  };

  return (
    <div className="max-w-6xl mx-auto space-y-4 animate-fadeIn pb-10">
      <div className="flex justify-between items-center bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm transition-all">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-indigo-100 dark:bg-indigo-500/10 text-indigo-700 dark:text-indigo-400 rounded-xl">
            <Scale size={20} />
          </div>
          <div>
            <h2 className="text-lg font-black text-slate-900 dark:text-white tracking-tight">إدارة عهد وجرد الصناديق</h2>
            <p className="text-slate-400 dark:text-slate-500 font-bold text-[9px] uppercase tracking-wider">{isAdmin ? 'واجهة الرقابة والموافقة على الجرود' : 'واجهة استلام العهود وإدخال الجرد'}</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
        {/* Statistics & Pending Actions Sidebar */}
        <div className="lg:col-span-1 space-y-4">
           {isAdmin && (
             <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm space-y-3 transition-colors">
                <label className="text-[9px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest px-1 flex items-center gap-2">
                  <UserIcon size={12} className="text-blue-500" /> اختيار الموظف
                </label>
                <select 
                  className="w-full p-3 bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700 dark:text-white rounded-xl font-black text-xs outline-none focus:ring-2 focus:ring-indigo-500/20 transition-colors"
                  value={selectedBoxId}
                  onChange={e => setSelectedBoxId(e.target.value)}
                >
                  {employeeBoxes.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
                </select>
             </div>
           )}

           <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm space-y-4 transition-colors">
              <div className="flex justify-between items-center px-1">
                <p className="text-[9px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest">رصيد الصندوق (محاسبي)</p>
                {isAdmin ? <Eye size={12} className="text-emerald-500" /> : <EyeOff size={12} className="text-rose-400" />}
              </div>
              <div className="grid grid-cols-1 gap-2">
                {Object.values(Currency).map(c => (
                  <div key={c} className="flex justify-between items-center p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200/50 dark:border-slate-700 rounded-xl transition-colors">
                    <span className="font-black text-[10px] text-slate-400 dark:text-slate-500">{c}</span>
                    {isAdmin ? (
                      <span className="font-black text-sm text-slate-900 dark:text-white tabular-nums">{new Intl.NumberFormat().format(balances[c] || 0)}</span>
                    ) : (
                      <span className="text-[8px] font-black text-slate-300 dark:text-slate-600 italic">مخفي عن الموظف</span>
                    )}
                  </div>
                ))}
              </div>
           </div>

           {/* Pending Requests List */}
           <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm space-y-3 transition-colors">
              <div className="flex items-center justify-between px-1">
                <p className="text-[9px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest">طلبات بانتظار الإجراء</p>
                <span className="bg-indigo-100 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-400 px-2 py-0.5 rounded-full text-[8px] font-black">{pendingTxs.length}</span>
              </div>
              <div className="space-y-2 max-h-[400px] overflow-y-auto pr-1">
                {pendingTxs.length === 0 && (activeJard === null || (activeJard && activeJard.status === 'NEEDS_AUDIT' && !isAdmin)) && (
                  <div className="text-center py-6 opacity-40">
                    <Clock size={24} className="mx-auto mb-2 dark:text-slate-400" />
                    <p className="text-[8px] font-black uppercase dark:text-slate-400">لا توجد طلبات معلقة</p>
                  </div>
                )}
                
                {activeJard && activeJard.status === 'NEEDS_AUDIT' && !isAdmin && (
                   <div className="p-4 bg-rose-50 dark:bg-rose-500/10 border border-rose-100 dark:border-rose-500/20 rounded-xl space-y-2 animate-pulse transition-colors">
                     <div className="flex items-center gap-2 text-rose-600 dark:text-rose-400">
                        <AlertCircle size={14} />
                        <span className="text-[10px] font-black">يجب إعادة تدقيق الجرد</span>
                     </div>
                     <p className="text-[9px] font-bold text-rose-500 dark:text-rose-400/80">المدير يطلب إعادة الجرد لعدم المطابقة.</p>
                   </div>
                )}

                {pendingTxs.map(tx => (
                  <div key={tx.id} className="p-3 bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700 rounded-xl space-y-2 group hover:border-indigo-500/30 transition-all">
                    <div className="flex justify-between items-start">
                      <span className="text-[8px] font-black text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-500/10 px-1.5 py-0.5 rounded uppercase tracking-tighter">
                        {tx.accountId === MAIN_BOX_ID ? 'عهدة مستلمة' : 'مناقلة رصيد'}
                      </span>
                      <span className="text-[9px] font-black text-slate-900 dark:text-white tabular-nums">{new Intl.NumberFormat().format(tx.amount)} {tx.currency}</span>
                    </div>
                    <p className="text-[9px] font-bold text-slate-400 dark:text-slate-500 line-clamp-1">{tx.description}</p>
                    {((!isAdmin && tx.relatedAccountId === selectedBoxId) || (isAdmin && tx.relatedAccountId === MAIN_BOX_ID)) && (
                      <div className="flex gap-1">
                        <button onClick={() => handleAction(tx.id, 'ACCEPT')} className="flex-1 py-1.5 bg-emerald-600 text-white rounded-lg text-[8px] font-black flex items-center justify-center gap-1 hover:bg-black transition-all">
                          <Check size={10} /> قبول
                        </button>
                        <button onClick={() => handleAction(tx.id, 'REJECT')} className="p-1.5 bg-rose-50 dark:bg-rose-500/10 text-rose-500 dark:text-rose-400 rounded-lg hover:bg-rose-500 dark:hover:bg-rose-600 hover:text-white transition-all">
                          <XIcon size={10} />
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
           </div>
        </div>

        {/* Operations Form */}
        <div className="lg:col-span-3 space-y-4">
          <div className="bg-white dark:bg-slate-900 p-6 rounded-[2rem] border border-slate-100 dark:border-slate-800 shadow-xl space-y-6 transition-colors">
            <div className="flex p-1 bg-slate-100 dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 transition-colors">
              {isAdmin && (
                <button onClick={() => setMode('CUSTODY')} className={`flex-1 py-2.5 rounded-xl font-black text-[10px] flex items-center justify-center gap-2 transition-all ${mode === 'CUSTODY' ? 'bg-white dark:bg-slate-900 text-indigo-700 dark:text-indigo-400 shadow-sm' : 'text-slate-400 dark:text-slate-500'}`}>
                  <ArrowDownToLine size={14} /> إرسال عهدة (مدير)
                </button>
              )}
              <button onClick={() => setMode('JARD')} className={`flex-1 py-2.5 rounded-xl font-black text-[10px] flex items-center justify-center gap-2 transition-all ${mode === 'JARD' ? 'bg-white dark:bg-slate-900 text-emerald-700 dark:text-emerald-400 shadow-sm' : 'text-slate-400 dark:text-slate-500'}`}>
                <Scale size={14} /> جرد ومطابقة نهاية اليوم
              </button>
              <button onClick={() => setMode('REMIT')} className={`flex-1 py-2.5 rounded-xl font-black text-[10px] flex items-center justify-center gap-2 transition-all ${mode === 'REMIT' ? 'bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-400 shadow-sm' : 'text-slate-400 dark:text-slate-500'}`}>
                <ArrowUpFromLine size={14} /> تقرير الجرود والحركات
              </button>
            </div>

            {mode === 'CUSTODY' && isAdmin && (
              <form onSubmit={handleSendCustody} className="space-y-6 animate-scaleIn">
                 <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                   {Object.values(Currency).map(cur => (
                     <div key={cur} className="space-y-2">
                        <label className="text-[10px] font-black text-slate-400 dark:text-slate-500 px-4 uppercase tracking-widest">مبلغ العهدة ({cur})</label>
                        <AmountInput 
                          className="w-full p-4 bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700 rounded-2xl font-black text-xl text-center outline-none focus:ring-4 focus:ring-indigo-500/10 transition-all placeholder:text-slate-200 dark:text-white" 
                          placeholder="0.00"
                          value={custodyForm[cur]} 
                          onChange={v => setCustodyForm({...custodyForm, [cur]: v})} 
                        />
                     </div>
                   ))}
                 </div>
                 <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-400 dark:text-slate-500 px-4 uppercase tracking-widest">البيان / ملاحظات</label>
                    <input className="w-full p-4 bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700 rounded-2xl font-bold text-sm outline-none dark:text-white transition-colors" value={custodyForm.description} onChange={e => setCustodyForm({...custodyForm, description: e.target.value})} placeholder="اكتب سبباً للعهدة..." />
                 </div>
                 <button type="submit" className="w-full py-5 bg-indigo-900 dark:bg-indigo-800 text-white rounded-[2rem] font-black text-xl flex items-center justify-center gap-4 shadow-xl hover:bg-black transition-all">
                    <Send size={24} /> إرسال العهدة للموظف
                 </button>
              </form>
            )}

            {mode === 'JARD' && (
              <div className="space-y-6 animate-scaleIn">
                {isAdmin ? (
                   <div className="space-y-4">
                      {allJards.filter(j => j.status === 'PENDING_APPROVAL').length === 0 ? (
                        <div className="py-20 text-center space-y-4">
                           <div className="w-20 h-20 bg-emerald-50 dark:bg-emerald-500/10 text-emerald-500 dark:text-emerald-400 rounded-full flex items-center justify-center mx-auto shadow-inner"><CheckCircle2 size={40} /></div>
                           <p className="font-black text-slate-400 dark:text-slate-500 text-sm">لا توجد جرود معلقة بانتظار الموافقة لهذه الصندوق</p>
                        </div>
                      ) : (
                        allJards.filter(j => j.status === 'PENDING_APPROVAL').map(j => (
                          <div key={j.id} className="bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 p-6 rounded-3xl space-y-6 transition-colors">
                             <div className="flex justify-between items-center border-b dark:border-slate-700 pb-4">
                                <h4 className="font-black text-slate-900 dark:text-white text-lg">طلب جرد نقدية مقدم من الموظف</h4>
                                <span className="text-[10px] font-black text-slate-400 dark:text-slate-500 tabular-nums">تقديم: {new Date(j.createdAt).toLocaleString('ar-EG')}</span>
                             </div>

                             <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                {Object.values(Currency).map(cur => {
                                  const diff = j.counts[cur] - j.systemBalances[cur];
                                  return (
                                    <div key={cur} className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm space-y-3 transition-colors">
                                      <p className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest text-center border-b dark:border-slate-800 pb-2">{cur}</p>
                                      <div className="flex justify-between text-[10px] font-bold">
                                        <span className="text-slate-400 dark:text-slate-500">الرصيد المحاسبي:</span>
                                        <span className="text-slate-900 dark:text-slate-200">{new Intl.NumberFormat().format(j.systemBalances[cur])}</span>
                                      </div>
                                      <div className="flex justify-between text-[10px] font-bold">
                                        <span className="text-slate-400 dark:text-slate-500">الجرد الفعلي:</span>
                                        <span className="text-indigo-600 dark:text-indigo-400">{new Intl.NumberFormat().format(j.counts[cur])}</span>
                                      </div>
                                      <div className={`pt-2 border-t dark:border-slate-800 flex justify-between items-center ${diff === 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
                                        <span className="text-[9px] font-black uppercase">الفرق:</span>
                                        <span className="text-sm font-black italic">{new Intl.NumberFormat().format(diff)}</span>
                                      </div>
                                    </div>
                                  );
                                })}
                             </div>

                             <div className="flex gap-3">
                                <button onClick={() => handleJardAction(j.id, 'APPROVE')} className="flex-1 py-4 bg-emerald-600 text-white rounded-2xl font-black flex items-center justify-center gap-2 hover:bg-emerald-700 shadow-lg">
                                  <Check size={20} /> اعتماد الجرد وتصفية الصندوق
                                </button>
                                <button onClick={() => handleJardAction(j.id, 'AUDIT')} className="flex-1 py-4 bg-rose-50 dark:bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-500/20 rounded-2xl font-black flex items-center justify-center gap-2 hover:bg-rose-100 transition-colors">
                                  <Edit3 size={20} /> طلب إعادة التدقيق (غير مطابق)
                                </button>
                             </div>
                          </div>
                        ))
                      )}
                   </div>
                ) : (
                  <form onSubmit={handleSubmitJard} className="space-y-6">
                     <div className="bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/20 p-4 rounded-2xl flex gap-3 text-amber-700 dark:text-amber-400 transition-colors">
                        <AlertCircle size={20} className="shrink-0" />
                        <p className="text-[10px] font-bold leading-relaxed">يرجى عد النقد المتوفر في الصندوق يدوياً وإدخال القيم أدناه بكل دقة. ملاحظة: الأرصدة النظامية مخفية عنك طبقاً لتعليمات الرقابة.</p>
                     </div>

                     <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        {Object.values(Currency).map(cur => (
                          <div key={cur} className="space-y-2">
                             <label className="text-[10px] font-black text-slate-400 dark:text-slate-500 px-4 uppercase tracking-widest">الجرد الفعلي ({cur})</label>
                             <AmountInput 
                              className="w-full p-5 bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700 rounded-[1.5rem] font-black text-2xl text-center outline-none focus:ring-4 focus:ring-emerald-500/10 transition-all placeholder:text-slate-200 dark:text-white" 
                              placeholder="عد النقد اليدوي..."
                              value={jardForm[cur]} 
                              onChange={v => setJardForm({...jardForm, [cur]: v})} 
                             />
                          </div>
                        ))}
                     </div>

                     <div className="space-y-2">
                        <label className="text-[10px] font-black text-slate-400 dark:text-slate-500 px-4 uppercase tracking-widest">ملاحظات الجرد (اختياري)</label>
                        <input className="w-full p-4 bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700 rounded-2xl font-bold text-sm outline-none dark:text-white transition-colors" value={jardForm.note} onChange={e => setJardForm({...jardForm, note: e.target.value})} placeholder="اكتب أي ملاحظة عن فرق أو عجز النقد..." />
                     </div>

                     <button type="submit" disabled={activeJard?.status === 'PENDING_APPROVAL'} className={`w-full py-5 rounded-[2rem] font-black text-xl flex items-center justify-center gap-4 shadow-xl transition-all ${activeJard?.status === 'PENDING_APPROVAL' ? 'bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-600 grayscale cursor-not-allowed' : 'bg-emerald-900 dark:bg-emerald-800 text-white hover:bg-black'}`}>
                        {activeJard?.status === 'PENDING_APPROVAL' ? <Clock size={24} /> : <CheckCircle2 size={24} />}
                        {activeJard?.status === 'PENDING_APPROVAL' ? 'الجرد بانتظار موافقة المدير...' : 'تثبيت وإرسال الجرد للمدير'}
                     </button>

                     {/* Final Remit after approval - allows sending the actual counted cash */}
                     {allJards.some(j => j.status === 'APPROVED') && (
                       <div className="pt-6 border-t dark:border-slate-800 mt-6">
                          <button type="button" onClick={handleFinalRemit} className="w-full py-4 bg-indigo-50 dark:bg-indigo-500/10 text-indigo-700 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-500/20 rounded-2xl font-black flex items-center justify-center gap-2 hover:bg-indigo-600 dark:hover:bg-indigo-500 dark:hover:text-white transition-all">
                             <ArrowUpFromLine size={20} /> إرسال النقدية المعتمدة للجرد إلى المدير
                          </button>
                       </div>
                     )}
                  </form>
                )}
              </div>
            )}

            {mode === 'REMIT' && (
              <div className="space-y-4 animate-scaleIn">
                 <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl overflow-hidden shadow-sm transition-colors">
                    <table className="w-full text-right">
                      <thead className="bg-slate-50 dark:bg-slate-800/50 border-b border-slate-100 dark:border-slate-800">
                        <tr>
                          <th className="px-6 py-4 text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase">تاريخ الجرد</th>
                          <th className="px-6 py-4 text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase">حالة الجرد</th>
                          <th className="px-6 py-4 text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase">المبالغ (IQD / USD / EUR)</th>
                          <th className="px-6 py-4 text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase">النتيجة</th>
                        </tr>
                      </thead>
                      <tbody>
                        {allJards.length === 0 ? (
                          <tr><td colSpan={4} className="px-6 py-20 text-center text-slate-300 dark:text-slate-700 font-bold text-xs uppercase tracking-widest">لا توجد سجلات جرود حتى الآن</td></tr>
                        ) : (
                          allJards.sort((a,b) => b.createdAt - a.createdAt).map(j => (
                            <tr key={j.id} className="border-b border-slate-50 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                              <td className="px-6 py-4 font-bold text-xs tabular-nums text-slate-900 dark:text-slate-200">{new Date(j.createdAt).toLocaleDateString('ar-EG')}</td>
                              <td className="px-6 py-4">
                                <span className={`text-[8px] font-black px-2 py-1 rounded-full uppercase ${
                                  j.status === 'APPROVED' ? 'bg-emerald-100 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400' :
                                  j.status === 'PENDING_APPROVAL' ? 'bg-amber-100 dark:bg-amber-500/10 text-amber-700 dark:text-amber-400' : 'bg-rose-100 dark:bg-rose-500/10 text-rose-700 dark:text-rose-400'
                                }`}>
                                  {j.status === 'APPROVED' ? 'مقبول' : j.status === 'PENDING_APPROVAL' ? 'قيد المراجعة' : 'يحتاج تدقيق'}
                                </span>
                              </td>
                              <td className="px-6 py-4 text-[9px] font-bold text-slate-500 dark:text-slate-400 space-y-1">
                                {Object.values(Currency).map(cur => (
                                  <div key={cur} className="flex gap-2">
                                    <span className="w-8 opacity-50">{cur}:</span>
                                    <span className="text-slate-900 dark:text-slate-200 tabular-nums">{new Intl.NumberFormat().format(j.counts[cur])}</span>
                                  </div>
                                ))}
                              </td>
                              <td className="px-6 py-4">
                                <div className={`flex flex-col gap-1 ${isMatching(j) ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
                                  {isMatching(j) ? (
                                    <span className="flex items-center gap-1 font-black text-[10px] uppercase"><CheckCircle2 size={12} /> مطابق</span>
                                  ) : (
                                    <span className="flex items-center gap-1 font-black text-[10px] uppercase"><AlertCircle size={12} /> غير مطابق</span>
                                  )}
                                </div>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                 </div>
              </div>
            )}

            <div className="p-4 bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-800 rounded-2xl flex gap-4 transition-colors">
              <div className="text-indigo-500 dark:text-indigo-400"><AlertCircle size={20} /></div>
              <div className="text-[9px] font-bold text-slate-500 dark:text-slate-400 space-y-1">
                <p className="text-slate-900 dark:text-white font-black">قواعد الرقابة على الصناديق الفرعية:</p>
                <ul className="list-disc list-inside opacity-80 leading-relaxed">
                  <li>يبدأ صندوق الموظف برصيد اليوم السابق (القيمة التدويرية) إذا لم تتم المناقلة.</li>
                  <li>الموظف لا يرى الرصيد المحاسبي في جهازه، بل يقوم بالعد اليدوي وإدخاله للتفتيش.</li>
                  <li>في حال رفض المدير للجرد (غير مطابق)، يجب على الموظف إعادة فحص حركاته وتعديل مبالغ الجرد.</li>
                  <li>بعد موافقة المدير، يقوم الموظف يدوياً بإرسال النقد الذي تم جرده لتصفية ذمته اليومية.</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>

      {pendingConfirmJard && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-xl z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-[2.5rem] w-full max-w-2xl shadow-2xl border border-slate-100 dark:border-slate-800 overflow-hidden animate-scaleIn flex flex-col max-h-[90vh]">
            <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center bg-slate-50 dark:bg-slate-900/50">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-amber-100 dark:bg-amber-500/10 text-amber-600 rounded-xl">
                  <Scale size={24} />
                </div>
                <div>
                  <h3 className="text-xl font-black text-slate-950 dark:text-white">مراجعة وتأكيد قيود تسوية الجرد</h3>
                  <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500 mt-1">
                    يرجى مراجعة فروقات الأرصدة والقيود الناتجة عن الجرد الفعلي لصندوق ({selectedBoxName})
                  </p>
                </div>
              </div>
              <button 
                onClick={() => setPendingConfirmJard(null)} 
                className="p-2 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10 dark:hover:text-rose-400 rounded-full text-slate-400 transition-colors"
              >
                <XIcon size={20} />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-6" dir="rtl">
              <div className="bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/20 p-4 rounded-2xl flex gap-3 text-amber-800 dark:text-amber-400">
                <AlertCircle size={20} className="shrink-0 mt-0.5" />
                <div className="text-[10px] font-bold leading-relaxed space-y-1 text-right">
                  <p className="font-black">ملاحظة هامة للموظف:</p>
                  <p>تُظهر هذه الشاشة الأرصدة الدفترية (المحاسبية) والفرق الناتج عن الجرد الفعلي الذي قمت بإدخاله. يرجى مراجعة قيود التسوية (الزيادات أو النقوصات) التي سيتم إنشاؤها فور اعتماد هذا الجرد لضمان دقة العمليات.</p>
                </div>
              </div>

              <div className="space-y-4">
                {Object.values(Currency).map(cur => {
                  const actual = pendingConfirmJard.counts[cur];
                  const system = pendingConfirmJard.systemBalances[cur];
                  const diff = actual - system;

                  return (
                    <div key={cur} className="border border-slate-100 dark:border-slate-800 rounded-2xl p-4 bg-slate-50 dark:bg-slate-800/20 space-y-3 transition-colors text-right">
                      <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800/60 pb-2">
                        <span className="font-black text-xs text-slate-900 dark:text-white bg-indigo-50 dark:bg-indigo-500/10 text-indigo-700 dark:text-indigo-400 px-3 py-1 rounded-lg">
                          عملة {cur}
                        </span>
                        <div className="flex gap-4 text-[10px] font-bold">
                          <span className="text-slate-400 dark:text-slate-500">
                            الرصيد المحاسبي: <strong className="text-slate-900 dark:text-slate-300 tabular-nums">{new Intl.NumberFormat().format(system)}</strong>
                          </span>
                          <span className="text-slate-400 dark:text-slate-500">
                            العد الفعلي: <strong className="text-indigo-600 dark:text-indigo-400 tabular-nums">{new Intl.NumberFormat().format(actual)}</strong>
                          </span>
                        </div>
                      </div>

                      <div className="flex justify-between items-center text-xs">
                        <span className="font-bold text-slate-400 dark:text-slate-500 text-[10px]">الفرق الناتج وقيد التسوية:</span>
                        <div className={`flex items-center gap-2 font-black ${diff === 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
                          <span>الفرق:</span>
                          <span className="tabular-nums font-mono text-sm">{diff > 0 ? `+${new Intl.NumberFormat().format(diff)}` : new Intl.NumberFormat().format(diff)}</span>
                        </div>
                      </div>

                      <div className={`p-3 rounded-xl border text-[10px] font-bold leading-relaxed ${
                        diff > 0 
                          ? 'bg-emerald-50 dark:bg-emerald-500/5 text-emerald-800 dark:text-emerald-400 border-emerald-100 dark:border-emerald-500/10'
                          : diff < 0 
                            ? 'bg-rose-50 dark:bg-rose-500/5 text-rose-800 dark:text-rose-400 border-rose-100 dark:border-rose-500/10'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700'
                      }`}>
                        {diff > 0 ? (
                          <p>
                            ستؤدي هذه العملية إلى تسجيل <strong>قيد زيادة نقدية (فائض)</strong> بمقدار <strong className="font-mono">{new Intl.NumberFormat().format(Math.abs(diff))} {cur}</strong> لصالح حساب <strong>(زيادات - {selectedBoxName})</strong>.
                          </p>
                        ) : diff < 0 ? (
                          <p>
                            ستؤدي هذه العملية إلى تسجيل <strong>قيد نقص نقدي (عجز جرد)</strong> بمقدار <strong className="font-mono">{new Intl.NumberFormat().format(Math.abs(diff))} {cur}</strong> يُحمّل على حساب <strong>(نقوصات - {selectedBoxName})</strong>.
                          </p>
                        ) : (
                          <p>الرصيد مطابق تماماً. لن يتم إنشاء أي قيود تسوية لهذه العملة.</p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="flex items-start gap-3 p-4 bg-indigo-50/50 dark:bg-indigo-500/5 border border-indigo-100 dark:border-indigo-500/10 rounded-2xl text-right">
                <input 
                  type="checkbox" 
                  id="review-chk" 
                  checked={hasReviewedAdjustments}
                  onChange={e => setHasReviewedAdjustments(e.target.checked)}
                  className="w-5 h-5 rounded border-slate-300 dark:border-slate-700 text-indigo-600 focus:ring-indigo-500 mt-0.5 cursor-pointer"
                />
                <label htmlFor="review-chk" className="text-[11px] font-bold text-indigo-900 dark:text-indigo-400 leading-relaxed cursor-pointer select-none">
                  لقد راجعت قيود الزيادة والنقص المتوقعة الموضحة أعلاه للعملات كافة، وأؤكد دقة ومطابقة هذه المبالغ قبل الحفظ والإرسال النهائي للمدير.
                </label>
              </div>
            </div>

            <div className="p-6 border-t border-slate-100 dark:border-slate-800 flex gap-4 bg-slate-50 dark:bg-slate-900/50" dir="rtl">
              <button 
                onClick={handleFinalConfirmJardSubmit}
                disabled={!hasReviewedAdjustments}
                className={`flex-1 py-4 rounded-2xl font-black text-sm flex items-center justify-center gap-2 transition-all shadow-lg ${
                  hasReviewedAdjustments 
                    ? 'bg-emerald-950 dark:bg-emerald-800 text-white hover:bg-black' 
                    : 'bg-slate-200 dark:bg-slate-800 text-slate-400 dark:text-slate-600 cursor-not-allowed shadow-none'
                }`}
              >
                <CheckCircle2 size={18} /> تأكيد وإرسال الجرد النهائي
              </button>
              <button 
                onClick={() => setPendingConfirmJard(null)} 
                className="px-6 py-4 bg-white dark:bg-slate-900 text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-800 rounded-2xl font-black text-sm hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                إلغاء وتعديل الجرد
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SubFundManager;
