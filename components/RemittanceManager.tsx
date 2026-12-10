
import React, { useState, useMemo, useEffect } from 'react';
import { db } from '../services/db';
import { Currency, TransactionType, User as UserType, Remittance, Account } from '../types';
import { 
  Send, 
  Download, 
  Plus, 
  Search, 
  Filter, 
  CheckCircle2, 
  Clock, 
  XCircle,
  TrendingUp,
  Coins,
  ArrowRightLeft,
  User as UserIcon,
  Hash,
  Contact,
  FileText,
  DollarSign,
  Briefcase,
  ExternalLink,
  ChevronDown,
  Building2,
  Edit2,
  Printer,
  X,
  Landmark,
  Loader2,
  FileDown
} from 'lucide-react';
import { MAIN_BOX_ID, GENERAL_INCOME_ID, UI, APP_LOGO } from '../constants';
import ConfirmModal from './ConfirmModal';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';

const RemittanceReceipt: React.FC<{ rem: Remittance; onClose: () => void }> = ({ rem, onClose }) => {
  const receiptRef = React.useRef<HTMLDivElement>(null);
  const [isExporting, setIsExporting] = useState(false);

  const handlePrint = () => {
    if (!receiptRef.current) return;
    
    // Create a temporary hidden iframe for printing
    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = 'none';
    iframe.style.visibility = 'hidden';
    document.body.appendChild(iframe);

    const doc = iframe.contentWindow?.document;
    if (!doc) return;

    // Get all stylesheets from the parent document to preserve styling
    const styles = Array.from(document.styleSheets)
      .map(sheet => {
        try {
          return Array.from(sheet.cssRules).map(rule => rule.cssText).join('');
        } catch (e) {
          return '';
        }
      })
      .join('');

    doc.open();
    doc.write(`
      <html dir="rtl">
        <head>
          <title>وصل حوالة - ${rem.referenceNumber || rem.id}</title>
          <style>
            ${styles}
            @media print {
              body { margin: 0; padding: 0; background: white; }
              .receipt-print-area { width: 100% !important; padding: 20px !important; margin: 0 !important; box-shadow: none !important; border: none !important; }
            }
            .receipt-print-area { 
              font-family: sans-serif;
              text-align: right;
              direction: rtl;
              padding: 20px;
              width: 100%;
              max-width: 400px;
              margin: 0 auto;
            }
          </style>
        </head>
        <body>
          <div class="receipt-print-area">
            ${receiptRef.current.innerHTML}
          </div>
          <script>
            window.onload = function() {
              window.focus();
              // Give extra time for images or fonts to load
              setTimeout(() => {
                window.print();
                setTimeout(() => {
                  window.parent.document.body.removeChild(window.frameElement);
                }, 1000);
              }, 500);
            };
          </script>
        </body>
      </html>
    `);
    doc.close();
  };

  const handleSavePDF = async () => {
    if (!receiptRef.current) return;
    setIsExporting(true);
    
    try {
      const canvas = await html2canvas(receiptRef.current, {
        scale: 4, // Higher scale for better print quality
        useCORS: true,
        logging: false,
        backgroundColor: '#ffffff'
      });
      
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('p', 'mm', 'a4');
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
      
      pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
      pdf.save(`حوالة_${rem.referenceNumber || rem.id.split('_')[1]}.pdf`);
    } catch (error) {
      console.error('PDF Export Error:', error);
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/60 dark:bg-slate-950/80 backdrop-blur-sm z-[200] flex items-center justify-center p-4 no-print-overlay transition-colors">
      <div className="bg-white dark:bg-slate-900 rounded-[2rem] w-full max-w-sm shadow-2xl animate-scaleIn no-print-modal flex flex-col max-h-[85vh] border border-slate-100 dark:border-slate-800 transition-colors">
        <div className="p-3.5 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center bg-slate-50 dark:bg-slate-900/50 no-print shrink-0">
          <h3 className="text-base font-black text-slate-800 dark:text-white flex items-center gap-2">
            <Printer size={16} className="text-emerald-600" /> وصل الحوالة
          </h3>
          <button onClick={onClose} className="p-1 hover:bg-rose-50 dark:hover:bg-rose-900/30 text-slate-400 dark:text-slate-500 hover:text-rose-600 dark:hover:text-rose-400 rounded-full transition-all">
            <X size={16} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto">
          <style>{`
            @media print {
              * { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
              .no-print { display: none !important; }
              body { background: white !important; margin: 0; padding: 0; }
              .no-print-overlay { background: none !important; backdrop-filter: none !important; padding: 0 !important; position: static !important; display: block !important; }
              .no-print-modal { box-shadow: none !important; border: none !important; border-radius: 0 !important; width: 100% !important; max-width: none !important; transform: none !important; max-height: none !important; }
              @page { margin: 0.5cm; }
            }
          `}</style>
          <div ref={receiptRef} className="p-5 font-sans text-right dir-rtl receipt-print-area">
            <div className="text-center mb-4">
              <div className="w-36 mx-auto mb-2 bg-white rounded-xl p-1.5 border border-slate-100 shadow-sm flex items-center justify-center">
                <img src={APP_LOGO} alt="الفاروق للخدمات المالية" className="w-full h-auto object-contain max-h-12 mx-auto" crossOrigin="anonymous" />
              </div>
              <h1 className="text-xl font-black text-slate-900 dark:text-white border-b-2 border-emerald-500 inline-block px-3 pb-0.5 mb-1 transition-colors">إشعار حوالة مالية</h1>
              <p className="text-slate-400 dark:text-slate-500 font-bold text-[10px] tracking-widest uppercase">{rem.type === 'OUTGOING' ? 'حوالة صادرة' : 'حوالة واردة'}</p>
            </div>

            <div className="grid grid-cols-2 gap-4 mb-6">
              <div className="space-y-0.5 text-right">
                <p className="text-[8px] font-black text-slate-400 dark:text-slate-500 uppercase">رقم الحوالة</p>
                <p className="text-base font-black text-slate-800 dark:text-white leading-none transition-colors">{rem.referenceNumber || rem.id.split('_')[1]}</p>
              </div>
              <div className="space-y-0.5 text-left">
                <p className="text-[8px] font-black text-slate-400 dark:text-slate-500 uppercase">التاريخ</p>
                <p className="text-base font-black text-slate-800 dark:text-white leading-none transition-colors">{rem.date}</p>
              </div>
            </div>

            <div className="bg-slate-50 dark:bg-slate-800/50 p-4 rounded-2xl border border-slate-100 dark:border-slate-800 mb-6 space-y-4 transition-colors">
              <div className="flex justify-between items-center border-b border-slate-200 dark:border-slate-700 pb-3">
                <div className="text-right">
                  <p className="text-[8px] font-black text-slate-400 dark:text-slate-500 uppercase mb-0.5">المرسل</p>
                  <p className="text-lg font-black text-slate-900 dark:text-white leading-tight transition-colors">{rem.senderName}</p>
                </div>
                <div className="text-left font-sans" dir="ltr">
                   <ArrowRightLeft className="text-slate-300 dark:text-slate-600" size={18} />
                </div>
                <div className="text-left">
                  <p className="text-[8px] font-black text-slate-400 dark:text-slate-500 uppercase mb-0.5">المستلم</p>
                  <p className="text-lg font-black text-slate-900 dark:text-white leading-tight transition-colors">{rem.receiverName}</p>
                </div>
              </div>

              <div className="text-center py-3 bg-emerald-600 text-white rounded-xl shadow-lg shadow-emerald-600/20">
                <p className="text-[8px] font-black text-emerald-100 uppercase mb-0.5">المبلغ الإجمالي</p>
                <p className="text-2xl font-black tabular-nums font-mono">
                  {new Intl.NumberFormat('en-US').format(rem.amount)}
                  <span className="text-sm mr-1 font-black">{rem.currency}</span>
                </p>
              </div>
            </div>

            <div className="space-y-2">
              {rem.phone && (
                <div className="flex justify-between items-center text-xs border-b border-slate-100 dark:border-slate-800 pb-1">
                  <span className="font-black text-slate-400 dark:text-slate-500">رقم الهاتف:</span>
                  <span className="font-black text-slate-800 dark:text-slate-200">{rem.phone}</span>
                </div>
              )}
              {rem.description && (
                <div className="space-y-0.5">
                  <p className="text-[8px] font-black text-slate-400 dark:text-slate-500">ملاحظات:</p>
                  <p className="text-xs font-bold text-slate-600 dark:text-slate-400 leading-relaxed">{rem.description}</p>
                </div>
              )}
            </div>

            <div className="mt-10 pt-6 border-t border-dashed border-slate-300 dark:border-slate-700 flex justify-between items-end transition-colors">
              <div className="text-center">
                <div className="w-20 h-0.5 bg-slate-200 dark:bg-slate-800 mb-2 mx-auto opacity-50"></div>
                <p className="text-[8px] font-black text-slate-400 dark:text-slate-500 uppercase">توقيع المستلم</p>
              </div>
              <div className="text-center opacity-30 dark:opacity-20 text-slate-900 dark:text-white">
                <Landmark size={30} className="mb-1 mx-auto" strokeWidth={1} />
                <p className="text-[6px] font-black uppercase tracking-[0.2em]">Official Receipt</p>
              </div>
              <div className="text-center">
                <div className="w-20 h-0.5 bg-slate-200 dark:bg-slate-800 mb-2 mx-auto opacity-50"></div>
                <p className="text-[8px] font-black text-slate-400 dark:text-slate-500 uppercase">ختم المكتب</p>
              </div>
            </div>
          </div>
        </div>

        <div className="p-4 bg-slate-50 dark:bg-slate-800/50 border-t border-slate-100 dark:border-slate-800 flex gap-2 no-print shrink-0 transition-colors">
          <button 
            onClick={handlePrint}
            className="flex-1 py-3 bg-slate-900 dark:bg-slate-700 text-white rounded-xl font-black text-sm flex items-center justify-center gap-2 shadow-lg shadow-slate-900/10 hover:bg-black dark:hover:bg-slate-600 transition-all active:scale-95"
          >
            <Printer size={16} /> طباعة
          </button>
          <button 
            onClick={handleSavePDF}
            disabled={isExporting}
            className="flex-1 py-3 bg-emerald-600 text-white rounded-xl font-black text-sm flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/20 hover:bg-emerald-700 transition-all active:scale-95 disabled:opacity-50"
          >
            {isExporting ? <Loader2 size={16} className="animate-spin" /> : <FileDown size={16} />}
            حفظ PDF
          </button>
        </div>
      </div>
    </div>
  );
};

interface Props {
  user: UserType;
  onUpdate: () => void;
}

const RemittanceManager: React.FC<Props> = ({ user, onUpdate }) => {
  const isAdmin = user.role === 'ADMIN';
  const [activeView, setActiveView] = useState<'LIST' | 'FORM'>('LIST');
  const [remType, setRemType] = useState<'OUTGOING' | 'INCOMING'>('OUTGOING');
  const [searchTerm, setSearchTerm] = useState('');
  const [listType, setListType] = useState<'ALL' | 'OUTGOING' | 'INCOMING'>('ALL');
  const [loading, setLoading] = useState(true);

  // Form State
  const [formData, setFormData] = useState<Partial<Remittance>>({
    date: new Date().toISOString().split('T')[0],
    currency: Currency.IQD,
    internalCommission: 0,
    externalCommission: 0,
    totalCommission: 0,
    commissionPaidStatus: 'NONE'
  });

  const [selectedBoxId, setSelectedBoxId] = useState('');
  const [selectedAccountId, setSelectedAccountId] = useState('');
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [editingRemId, setEditingRemId] = useState<string | null>(null);
  const [printingRem, setPrintingRem] = useState<Remittance | null>(null);
  const [confirmDeleteShow, setConfirmDeleteShow] = useState(false);
  const [remToDelete, setRemToDelete] = useState<string | null>(null);

  const [accounts, setAccounts] = useState<Account[]>([]);
  const [remittances, setRemittances] = useState<Remittance[]>([]);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      const [accs, rems] = await Promise.all([db.getAccounts(), db.getRemittances()]);
      setAccounts(accs);
      
      const filteredRems = rems.filter(r => {
        const matchesSearch = 
          r.senderName.toLowerCase().includes(searchTerm.toLowerCase()) ||
          r.receiverName.toLowerCase().includes(searchTerm.toLowerCase()) ||
          (r.referenceNumber || '').includes(searchTerm);
        const matchesType = listType === 'ALL' || r.type === listType;
        return matchesSearch && matchesType;
      }).sort((a, b) => b.createdAt - a.createdAt);
      
      setRemittances(filteredRems);
      setLoading(false);
    };
    fetchData();
  }, [searchTerm, listType, refreshTrigger]);

  const boxes = useMemo(() => {
    if (user.role === 'ADMIN') return accounts.filter(a => a.type === 'CASH_BOX' || a.type === 'EMPLOYEE_BOX' || a.type === 'CUSTOMER');
    const employeeBoxes = accounts.filter(a => a.type === 'EMPLOYEE_BOX' && a.linkedUserId === user.id);
    const customerAccounts = accounts.filter(a => a.type === 'CUSTOMER');
    return [...employeeBoxes, ...customerAccounts];
  }, [accounts, user.role, user.id]);

  const companies = useMemo(() => {
    return accounts.filter(a => a.type === 'CUSTOMER');
  }, [accounts]);

  useEffect(() => {
    if (boxes.length > 0) {
      const stillValid = boxes.some(b => b.id === selectedBoxId);
      if (!stillValid) setSelectedBoxId(boxes[0].id);
    }
  }, [boxes]);

  const calculateTotal = () => {
    const amount = Number(formData.amount || 0);
    const intComm = Number(formData.internalCommission || 0);
    const extComm = Number(formData.externalCommission || 0);
    return amount + intComm + extComm;
  };

  const handleSave = async () => {
    if (!formData.amount || !formData.senderName || !formData.receiverName || !selectedAccountId) {
      alert("يرجى ملء الحقول المطلوبة واختيار الحساب المقابل");
      return;
    }

    const sourceBox = accounts.find(a => a.id === selectedBoxId);
    if (user.role === 'USER' && sourceBox?.type === 'EMPLOYEE_BOX') {
      if (remType === 'INCOMING') {
        const netToCustomer = formData.commissionPaidStatus === 'DEDUCTED' 
          ? Number(formData.amount) - (Number(formData.internalCommission || 0) + Number(formData.externalCommission || 0))
          : Number(formData.amount);
        
        const currentBal = await db.getAccountBalance(selectedBoxId, formData.currency!);
        if (currentBal < netToCustomer) {
          alert(`عذراً، رصيدك الحالي (${new Intl.NumberFormat().format(currentBal)} ${formData.currency}) لا يكفي لتسليم هذه الحوالة لصاحبها.`);
          return;
        }
      }
    }

    if (editingRemId) {
      const allTx = await db.getTransactions();
      for (const t of allTx) {
        if (t.externalId === editingRemId && t.status !== 'DELETED') {
          await db.deleteTransaction(t.id);
        }
      }
    }

    const newRem: Remittance = {
      id: editingRemId || `REM_${Date.now()}`,
      type: remType,
      status: 'COMPLETED',
      date: formData.date!,
      senderName: formData.senderName!,
      receiverName: formData.receiverName!,
      phone: formData.phone,
      amount: Number(formData.amount),
      currency: formData.currency!,
      internalCommission: Number(formData.internalCommission || 0),
      externalCommission: Number(formData.externalCommission || 0),
      totalCommission: Number(formData.internalCommission || 0) + Number(formData.externalCommission || 0),
      referenceNumber: formData.referenceNumber,
      sourceAgent: formData.sourceAgent,
      commissionPaidStatus: formData.commissionPaidStatus,
      description: formData.description,
      createdBy: user.username,
      createdAt: Date.now(),
      accountId: selectedAccountId,
      cashBoxId: selectedBoxId
    };

    if (remType === 'OUTGOING') {
      const totalFromSender = newRem.amount + newRem.totalCommission;
      const amountDueToAgent = newRem.amount + newRem.externalCommission;

      await db.addTransaction({
        date: newRem.date,
        type: TransactionType.REMITTANCE,
        status: 'COMPLETED',
        accountId: newRem.cashBoxId,
        amount: -totalFromSender,
        currency: newRem.currency,
        description: `إصدار حوالة: من ${newRem.senderName} إلى ${newRem.receiverName} [المبلغ: ${new Intl.NumberFormat('en-US').format(newRem.amount)} + إجمالي العمولات: ${new Intl.NumberFormat('en-US').format(newRem.totalCommission)}]`,
        createdBy: user.username,
        externalId: newRem.id
      });

      await db.addTransaction({
        date: newRem.date,
        type: TransactionType.REMITTANCE,
        status: 'COMPLETED',
        accountId: newRem.accountId, 
        amount: amountDueToAgent,
        currency: newRem.currency,
        description: `قبض حوالة صادرة (وكيل): من ${newRem.senderName} إلى ${newRem.receiverName} [صافي الوكيل: ${new Intl.NumberFormat('en-US').format(amountDueToAgent)}]`,
        createdBy: user.username,
        externalId: newRem.id
      });

      if (newRem.internalCommission > 0) {
        await db.addTransaction({
          date: newRem.date,
          type: TransactionType.REMITTANCE,
          status: 'COMPLETED',
          accountId: GENERAL_INCOME_ID,
          amount: newRem.internalCommission,
          currency: newRem.currency,
          description: `أرباح حوالة صادرة: من ${newRem.senderName}`,
          createdBy: user.username,
          externalId: newRem.id
        });
      }
    } else {
      const netToCustomer = newRem.commissionPaidStatus === 'DEDUCTED' 
        ? newRem.amount - newRem.totalCommission 
        : newRem.amount;

      await db.addTransaction({
        date: newRem.date,
        type: TransactionType.REMITTANCE,
        status: 'COMPLETED',
        accountId: newRem.accountId,
        amount: -newRem.amount,
        currency: newRem.currency,
        description: `تسديد حوالة واردة (مصدر): رقم ${newRem.referenceNumber}`,
        createdBy: user.username,
        externalId: newRem.id
      });

      await db.addTransaction({
        date: newRem.date,
        type: TransactionType.REMITTANCE,
        status: 'COMPLETED',
        accountId: newRem.cashBoxId,
        amount: netToCustomer,
        currency: newRem.currency,
        description: `قبض حوالة واردة: رقم ${newRem.referenceNumber} من ${newRem.senderName}`,
        createdBy: user.username,
        externalId: newRem.id
      });

      const commissionEarned = newRem.amount - netToCustomer;
      if (commissionEarned > 0) {
        await db.addTransaction({
          date: newRem.date,
          type: TransactionType.REMITTANCE,
          status: 'COMPLETED',
          accountId: GENERAL_INCOME_ID,
          amount: commissionEarned,
          currency: newRem.currency,
          description: `أرباح حوالة واردة: رقم ${newRem.referenceNumber}`,
          createdBy: user.username,
          externalId: newRem.id
        });
      }
    }

    await db.saveRemittance(newRem);
    setEditingRemId(null);
    setActiveView('LIST');
    setRefreshTrigger(p => p + 1);
    onUpdate();
  };

  const handleEdit = (rem: Remittance) => {
    setRemType(rem.type);
    setFormData({
      date: rem.date,
      senderName: rem.senderName,
      receiverName: rem.receiverName,
      phone: rem.phone,
      amount: rem.amount,
      currency: rem.currency,
      internalCommission: rem.internalCommission,
      externalCommission: rem.externalCommission,
      totalCommission: rem.totalCommission,
      referenceNumber: rem.referenceNumber,
      sourceAgent: rem.sourceAgent,
      commissionPaidStatus: rem.commissionPaidStatus,
      description: rem.description
    });
    setSelectedBoxId(rem.cashBoxId);
    setSelectedAccountId(rem.accountId);
    setEditingRemId(rem.id);
    setActiveView('FORM');
  };

  const handleDelete = (id: string) => {
    setRemToDelete(id);
    setConfirmDeleteShow(true);
  };

  const confirmDelete = async () => {
    if (remToDelete) {
      await db.deleteRemittance(remToDelete);
      setRemToDelete(null);
      setConfirmDeleteShow(false);
      setRefreshTrigger(p => p + 1);
      onUpdate();
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center p-20 animate-pulse bg-white dark:bg-slate-900 rounded-[3rem] border border-slate-100 dark:border-slate-800 transition-colors">
        <div className="w-16 h-16 border-4 border-emerald-500/20 border-t-emerald-600 rounded-full animate-spin mb-4" />
        <p className="text-slate-400 font-black text-xs uppercase tracking-widest leading-loose">جاري مزامنة أرشيف الحوالات...</p>
      </div>
    );
  }

  return (
    <div className="space-y-4 animate-fadeIn min-h-[70vh] flex flex-col justify-center py-8">
      {confirmDeleteShow && (
        <ConfirmModal 
          isOpen={confirmDeleteShow}
          onClose={() => setConfirmDeleteShow(false)}
          onConfirm={confirmDelete}
          title="إلغاء الحوالة"
          message="هل أنت متأكد من إلغاء هذه الحوالة؟ سيتم حذف جميع الحركات المالية المرتبطة بها نهائياً."
        />
      )}
      {/* Header Section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-6 rounded-[2.5rem] border border-slate-100 dark:border-slate-800 shadow-sm relative overflow-hidden no-print transition-colors">
        <div className="relative z-10">
          <h2 className="text-2xl font-black text-slate-800 dark:text-white flex items-center gap-3">
            <div className="p-2.5 bg-emerald-100 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 rounded-2xl shadow-sm italic">
              <ArrowRightLeft size={24} />
            </div>
            {UI.REMITTANCES}
          </h2>
          <p className="text-slate-400 dark:text-slate-500 text-[10px] font-bold mt-1 uppercase tracking-widest mr-12">نظام إدارة الحوالات الصادرة والواردة</p>
        </div>

        <div className="flex items-center gap-2 relative z-10">
          <button 
            onClick={() => { 
              setActiveView('FORM'); 
              setRemType('OUTGOING'); 
              setEditingRemId(null);
              setFormData({
                date: new Date().toISOString().split('T')[0],
                currency: Currency.IQD,
                internalCommission: 0,
                externalCommission: 0,
                totalCommission: 0,
                commissionPaidStatus: 'NONE'
              });
            }}
            className="flex items-center gap-2 px-5 py-3 bg-emerald-600 text-white rounded-2xl font-black text-xs hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-600/20 active:scale-95"
          >
            <Send size={16} /> حوالة صادرة
          </button>
          <button 
            onClick={() => { 
              setActiveView('FORM'); 
              setRemType('INCOMING'); 
              setEditingRemId(null);
              setFormData({
                date: new Date().toISOString().split('T')[0],
                currency: Currency.IQD,
                internalCommission: 0,
                externalCommission: 0,
                totalCommission: 0,
                commissionPaidStatus: 'NONE'
              });
            }}
            className="flex items-center gap-2 px-5 py-3 bg-sky-600 text-white rounded-2xl font-black text-xs hover:bg-sky-700 transition-all shadow-lg shadow-sky-600/20 active:scale-95"
          >
            <Download size={16} /> حوالة واردة
          </button>
        </div>
        
        {/* Background Decor */}
        <div className="absolute -right-10 -top-10 w-40 h-40 bg-emerald-50 dark:bg-emerald-500/5 rounded-full blur-3xl opacity-50 transition-colors" />
      </div>

      {printingRem && (
        <RemittanceReceipt rem={printingRem} onClose={() => setPrintingRem(null)} />
      )}

      {activeView === 'LIST' ? (
        <>
          {/* Controls */}
          <div className="flex flex-wrap items-center gap-4 bg-white dark:bg-slate-900 p-4 rounded-[2rem] border border-slate-100 dark:border-slate-800 shadow-sm no-print transition-colors">
            <div className="relative flex-1 min-w-[250px]">
              <Search className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-300 dark:text-slate-600" size={16} />
              <input 
                type="text" 
                placeholder="البحث عن مرسل، مستلم، أو رقم حوالة..." 
                className="w-full pr-10 pl-4 py-3 bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 rounded-2xl font-bold text-xs outline-none focus:ring-4 focus:ring-emerald-500/10 dark:text-white transition-all"
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
              />
            </div>
            
            <div className="flex bg-slate-100 dark:bg-slate-800 p-1 rounded-2xl border border-slate-200 dark:border-slate-700 transition-colors">
              <button 
                onClick={() => setListType('ALL')}
                className={`px-4 py-2 rounded-xl text-[10px] font-black transition-all ${listType === 'ALL' ? 'bg-white dark:bg-slate-700 text-emerald-600 dark:text-emerald-400 shadow-md' : 'text-slate-400 dark:text-slate-500'}`}
              >
                الكل
              </button>
              <button 
                onClick={() => setListType('OUTGOING')}
                className={`px-4 py-2 rounded-xl text-[10px] font-black transition-all ${listType === 'OUTGOING' ? 'bg-white dark:bg-slate-700 text-emerald-600 dark:text-emerald-400 shadow-md' : 'text-slate-400 dark:text-slate-500'}`}
              >
                الصادرة
              </button>
              <button 
                onClick={() => setListType('INCOMING')}
                className={`px-4 py-2 rounded-xl text-[10px] font-black transition-all ${listType === 'INCOMING' ? 'bg-white dark:bg-slate-700 text-emerald-600 dark:text-emerald-400 shadow-md' : 'text-slate-400 dark:text-slate-500'}`}
              >
                الواردة
              </button>
            </div>
          </div>

          {/* List Display */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 no-print">
            {remittances.map(rem => (
              <div key={rem.id} className={`group bg-white dark:bg-slate-900 p-5 rounded-[2.5rem] border border-slate-100 dark:border-slate-800 shadow-sm hover:shadow-xl transition-all relative overflow-hidden ${rem.status === 'CANCELLED' ? 'opacity-60 grayscale-[0.5]' : ''}`}>
                <div className="absolute top-0 right-0 p-3 flex items-center gap-2">
                  {rem.status !== 'CANCELLED' && (
                    <>
                      <button 
                        onClick={() => setPrintingRem(rem)}
                        className="p-1.5 bg-slate-50 dark:bg-slate-800 text-slate-400 dark:text-slate-500 rounded-lg hover:bg-emerald-50 dark:hover:bg-emerald-500/20 hover:text-emerald-600 dark:hover:text-emerald-400 transition-all border border-slate-100 dark:border-slate-700"
                        title="طباعة وصل"
                      >
                        <Printer size={12} />
                      </button>
                      <button 
                        onClick={() => handleEdit(rem)}
                        className="p-1.5 bg-slate-50 dark:bg-slate-800 text-slate-400 dark:text-slate-500 rounded-lg hover:bg-indigo-50 dark:hover:bg-indigo-500/20 hover:text-indigo-600 dark:hover:text-indigo-400 transition-all border border-slate-100 dark:border-slate-700"
                        title="تعديل"
                      >
                        <Edit2 size={12} />
                      </button>
                      <button 
                        onClick={() => handleDelete(rem.id)}
                        className="p-1.5 bg-slate-50 dark:bg-slate-800 text-slate-400 dark:text-slate-500 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-500/20 hover:text-rose-600 dark:hover:text-rose-400 transition-all border border-slate-100 dark:border-slate-700"
                        title="إلغاء الحوالة"
                      >
                        <XCircle size={12} />
                      </button>
                    </>
                  )}
                  <span className={`text-[8px] font-black px-2 py-0.5 rounded-full uppercase tracking-tighter transition-colors ${
                    rem.status === 'CANCELLED' 
                      ? 'bg-slate-200 dark:bg-slate-800 text-slate-500' 
                      : rem.type === 'OUTGOING' ? 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-400' : 'bg-sky-100 dark:bg-sky-500/20 text-sky-700 dark:text-sky-400'
                  }`}>
                    {rem.status === 'CANCELLED' ? 'ملغية' : rem.type === 'OUTGOING' ? 'صادرة' : 'واردة'}
                  </span>
                </div>

                <div className="flex items-start gap-4 mb-4 mt-2">
                  <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 transition-colors ${
                    rem.type === 'OUTGOING' ? 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400' : 'bg-sky-50 dark:bg-sky-500/10 text-sky-600 dark:text-sky-400'
                  }`}>
                    {rem.type === 'OUTGOING' ? <Send size={20} /> : <Download size={20} />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-[10px] font-black text-slate-300 dark:text-slate-600 uppercase truncate">#{rem.id.slice(-8)}</p>
                    <h3 className="text-sm font-black text-slate-800 dark:text-slate-200 truncate leading-tight transition-colors">
                      {rem.type === 'OUTGOING' ? `إلى: ${rem.receiverName}` : `من: ${rem.senderName}`}
                    </h3>
                    <p className="text-[9px] font-bold text-slate-400 dark:text-slate-500 mt-0.5">{rem.date}</p>
                  </div>
                </div>

                <div className="space-y-3 bg-slate-50/50 dark:bg-slate-800/50 p-4 rounded-3xl border border-slate-100/50 dark:border-slate-800/50 transition-colors">
                  <div className="flex justify-between items-center">
                    <span className="text-[10px] font-black text-slate-400 dark:text-slate-500">المبلغ الأصلي</span>
                    <span className="text-sm font-black text-slate-800 dark:text-white transition-colors">
                      {new Intl.NumberFormat('en-US').format(rem.amount)} 
                      <span className="text-[9px] mr-1 opacity-50">{rem.currency}</span>
                    </span>
                  </div>
                  <div className="flex justify-between items-center text-emerald-600 dark:text-emerald-400 transition-colors">
                    <span className="text-[10px] font-black">إجمالي العمولة</span>
                    <span className="text-xs font-black">
                      +{new Intl.NumberFormat('en-US').format(rem.totalCommission)}
                    </span>
                  </div>
                  <div className="pt-2 border-t border-slate-200/50 dark:border-slate-700/50 flex justify-between items-center transition-colors">
                    <span className="text-[10px] font-black text-slate-800 dark:text-slate-400">الإجمالي</span>
                    <span className="text-lg font-black text-slate-900 dark:text-white leading-none transition-colors">
                      {new Intl.NumberFormat('en-US').format(rem.type === 'OUTGOING' ? rem.amount + rem.totalCommission : rem.amount)}
                      <span className="text-[10px] mr-1 opacity-40">{rem.currency}</span>
                    </span>
                  </div>
                </div>

                <div className="mt-4 flex flex-col gap-1.5 border-t border-slate-50 dark:border-slate-800 pt-3 opacity-60 group-hover:opacity-100 transition-opacity">
                   <div className="flex items-center gap-1.5 text-[9px] font-bold text-slate-500 dark:text-slate-400">
                     <Contact size={12} className="text-slate-300 dark:text-slate-600" />
                     {rem.type === 'OUTGOING' ? `المرسل: ${rem.senderName}` : `المستلم: ${rem.receiverName}`}
                   </div>
                   {rem.referenceNumber && (
                     <div className="flex items-center gap-1.5 text-[9px] font-black text-sky-600 dark:text-sky-400 bg-sky-50 dark:bg-sky-500/10 w-fit px-2 py-0.5 rounded-full mt-1 transition-colors">
                       <Hash size={10} /> رقم الحوالة: {rem.referenceNumber}
                     </div>
                   )}
                </div>
              </div>
            ))}
          </div>

          {remittances.length === 0 && (
            <div className="bg-white dark:bg-slate-900 rounded-[3rem] p-20 flex flex-col items-center justify-center border border-slate-100 dark:border-slate-800 shadow-sm text-center transition-colors">
              <div className="w-24 h-24 bg-slate-50 dark:bg-slate-800 rounded-[2rem] flex items-center justify-center text-slate-200 dark:text-slate-700 mb-6 group-hover:scale-110 transition-transform">
                <ArrowRightLeft size={48} />
              </div>
              <h3 className="text-xl font-black text-slate-800 dark:text-white">لا يوجد حوالات مسجلة</h3>
              <p className="text-slate-400 dark:text-slate-500 font-bold text-xs max-w-xs mt-2">ابدأ بإضافة أول حوالة صادرة أو واردة باستخدام الأزرار أعلاه</p>
            </div>
          )}
        </>
      ) : (
        <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-100 dark:border-slate-800 shadow-xl overflow-hidden animate-slideUp transition-colors">
          <div className={`p-6 ${remType === 'OUTGOING' ? 'bg-emerald-900' : 'bg-sky-900'} text-white relative`}>
            <div className="relative z-10">
              <div className="flex items-center gap-4 mb-1">
                <button onClick={() => setActiveView('LIST')} className="p-2 hover:bg-white/10 rounded-xl transition-colors">
                   <ChevronDown className="rotate-90" size={20} />
                </button>
                <h3 className="text-xl font-black">تسجيل {remType === 'OUTGOING' ? 'حوالة صادرة' : 'حوالة واردة'}</h3>
              </div>
              <p className="text-white/40 text-[10px] font-bold mr-12 tracking-widest uppercase">يرجى إدخال البيانات المالية وهوية المرسل والمستلم</p>
            </div>
            {remType === 'OUTGOING' ? <Send size={100} className="absolute -right-5 -bottom-5 opacity-5 rotate-12" /> : <Download size={100} className="absolute -right-5 -bottom-5 opacity-5 rotate-12" />}
          </div>

          <div className="p-6 space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {/* Financial Section */}
              <div className="space-y-3">
                <h4 className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest flex items-center gap-2">
                  <DollarSign size={14} className="text-emerald-500" /> البيانات المالية
                </h4>
                
                <div className="space-y-2.5">
                  <div>
                    <label className="block text-[10px] font-black text-slate-500 dark:text-slate-400 mb-1 mr-2">المبلغ الرئيسي</label>
                    <div className="relative">
                      <input 
                        type="number" 
                        className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700 rounded-xl px-4 py-2.5 font-black text-lg outline-none focus:ring-4 focus:ring-emerald-500/10 dark:text-white transition-all text-emerald-600 dark:text-emerald-400"
                        placeholder="0.00"
                        value={formData.amount || ''}
                        onChange={e => setFormData({ ...formData, amount: Number(e.target.value) })}
                      />
                      <select 
                        className="absolute left-2 top-1/2 -translate-y-1/2 bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg px-1.5 py-0.5 text-[9px] font-black outline-none dark:text-white"
                        value={formData.currency}
                        onChange={e => setFormData({ ...formData, currency: e.target.value as Currency })}
                      >
                        {Object.values(Currency).map(c => <option key={c} value={c}>{c}</option>)}
                      </select>
                    </div>
                  </div>

                  {remType === 'OUTGOING' ? (
                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-[10px] font-black text-slate-500 dark:text-slate-400 mb-1 mr-2">عمولة المكتب</label>
                        <input 
                          type="number" 
                          className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700 dark:text-white rounded-xl px-3 py-2 font-black text-[11px] outline-none"
                          value={formData.internalCommission || ''}
                          onChange={e => setFormData({ ...formData, internalCommission: Number(e.target.value) })}
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-black text-slate-500 dark:text-slate-400 mb-1 mr-2">عمولة الوكيل</label>
                        <input 
                          type="number" 
                          className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700 dark:text-white rounded-xl px-3 py-2 font-black text-[11px] outline-none"
                          value={formData.externalCommission || ''}
                          onChange={e => setFormData({ ...formData, externalCommission: Number(e.target.value) })}
                        />
                      </div>
                    </div>
                  ) : (
                    <div>
                      <label className="block text-[10px] font-black text-slate-500 dark:text-slate-400 mb-1 mr-2">آلية العمولات</label>
                      <select 
                        className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700 dark:text-white rounded-xl px-3 py-2 font-black text-[11px] outline-none"
                        value={formData.commissionPaidStatus}
                        onChange={e => setFormData({ ...formData, commissionPaidStatus: e.target.value as any })}
                      >
                        <option value="NONE">بدون عمولة مستقطعة</option>
                        <option value="PREPAID">مدفوعة مسبقاً</option>
                        <option value="DEDUCTED">تستقطع من المبلغ</option>
                      </select>
                      {formData.commissionPaidStatus === 'DEDUCTED' && (
                        <div className="mt-2">
                           <label className="block text-[10px] font-black text-slate-500 dark:text-slate-400 mb-1 mr-2">مبلغ العمولة المستقطع</label>
                           <input 
                            type="number" 
                            className="w-full bg-rose-50 dark:bg-rose-500/10 border border-rose-100 dark:border-rose-800 text-rose-600 dark:text-rose-400 rounded-xl px-3 py-2 font-black text-[11px] outline-none"
                            value={formData.internalCommission || ''}
                            onChange={e => setFormData({ ...formData, internalCommission: Number(e.target.value) })}
                          />
                        </div>
                      )}
                    </div>
                  )}

                  <div className="bg-emerald-50 dark:bg-emerald-500/10 p-3 rounded-2xl border border-emerald-100 dark:border-emerald-800 mt-2 transition-colors">
                     <div className="flex justify-between items-center">
                        <span className="text-[10px] font-black text-emerald-700 dark:text-emerald-400">المبلغ الإجمالي المطلق</span>
                        <div className="text-right">
                          <p className="text-[13px] font-black text-emerald-900 dark:text-emerald-100 leading-none">
                            {new Intl.NumberFormat('en-US').format(calculateTotal())} {formData.currency}
                          </p>
                        </div>
                     </div>
                  </div>
                </div>
              </div>

              {/* People Section */}
              <div className="space-y-3">
                <h4 className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest flex items-center gap-2">
                  <Contact size={14} className="text-sky-500" /> الأطراف المعنية
                </h4>

                <div className="space-y-2.5">
                  <div>
                    <label className="block text-[10px] font-black text-slate-500 dark:text-slate-400 mb-1 mr-2">اسم المرسل</label>
                    <div className="relative">
                      <UserIcon className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-300 dark:text-slate-600" size={12} />
                      <input 
                        type="text" 
                        className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700 rounded-xl pr-9 pl-4 py-2 font-bold text-[11px] outline-none dark:text-white transition-all"
                        value={formData.senderName || ''}
                        onChange={e => setFormData({ ...formData, senderName: e.target.value })}
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-[10px] font-black text-slate-500 dark:text-slate-400 mb-1 mr-2">اسم المستلم</label>
                    <div className="relative">
                      <UserIcon className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-300 dark:text-slate-600" size={12} />
                      <input 
                        type="text" 
                        className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700 rounded-xl pr-9 pl-4 py-2 font-bold text-[11px] outline-none dark:text-white transition-all"
                        value={formData.receiverName || ''}
                        onChange={e => setFormData({ ...formData, receiverName: e.target.value })}
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-[10px] font-black text-slate-500 dark:text-slate-400 mb-1 mr-2">رقم الهاتف (اختياري)</label>
                    <div className="relative">
                      <Contact className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-300 dark:text-slate-600" size={12} />
                      <input 
                        type="text" 
                        className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700 rounded-xl pr-9 pl-4 py-2 font-bold text-[11px] outline-none dark:text-white transition-all"
                        placeholder="07xxxxxxxxx"
                        value={formData.phone || ''}
                        onChange={e => setFormData({ ...formData, phone: e.target.value })}
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Logistics Section */}
              <div className="space-y-3">
                <h4 className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest flex items-center gap-2">
                  <Briefcase size={14} className="text-violet-500" /> اللوجستيات والحسابات
                </h4>

                <div className="space-y-2.5">
                  <div>
                    <label className="block text-[10px] font-black text-slate-500 dark:text-slate-400 mb-1 mr-2">الصندوق أو الحساب المستخدم</label>
                    <div className="relative">
                      <Briefcase className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-300 dark:text-slate-600" size={12} />
                      <select 
                        className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700 rounded-xl pr-9 pl-4 py-2 font-black text-[11px] outline-none focus:ring-4 focus:ring-emerald-500/10 dark:text-white transition-all"
                        value={selectedBoxId}
                        onChange={e => setSelectedBoxId(e.target.value)}
                      >
                        <optgroup label="الصناديق والعهد" className="dark:bg-slate-800">
                          {boxes.filter(b => b.type !== 'CUSTOMER').map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
                        </optgroup>
                        <optgroup label="حسابات الزبائن" className="dark:bg-slate-800">
                          {boxes.filter(b => b.type === 'CUSTOMER').map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
                        </optgroup>
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="block text-[10px] font-black text-slate-500 dark:text-slate-400 mb-1 mr-2">الجهة المقابلة (الوكيل/المصدر)</label>
                    <div className="relative">
                      <Building2 className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-300 dark:text-slate-600" size={12} />
                      <select 
                        className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700 rounded-xl pr-9 pl-4 py-2 font-black text-[11px] outline-none dark:text-white transition-all"
                        value={selectedAccountId}
                        onChange={e => setSelectedAccountId(e.target.value)}
                      >
                        <option value="" className="dark:bg-slate-800">اختر الحساب...</option>
                        {companies.map(c => <option key={c.id} value={c.id} className="dark:bg-slate-800">{c.name}</option>)}
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="block text-[10px] font-black text-slate-500 dark:text-slate-400 mb-1 mr-2">رقم المرجع / MTN</label>
                    <div className="relative">
                      <Hash className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-300 dark:text-slate-600" size={12} />
                      <input 
                        type="text" 
                        className="w-full bg-sky-50 dark:bg-sky-500/10 border border-sky-100 dark:border-sky-800 rounded-xl pr-9 pl-4 py-2 font-black text-[11px] outline-none text-sky-600 dark:text-sky-400 transition-all"
                        placeholder="MTN-xxxxxxx"
                        value={formData.referenceNumber || ''}
                        onChange={e => setFormData({ ...formData, referenceNumber: e.target.value })}
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Footer Buttons */}
            <div className="flex items-center justify-end gap-3 pt-5 border-t border-slate-50 dark:border-slate-800 transition-colors">
               <button 
                onClick={() => setActiveView('LIST')}
                className="px-6 py-2.5 bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 rounded-xl font-black text-[11px] hover:bg-slate-200 dark:hover:bg-slate-700 transition-all active:scale-95"
               >
                 إلغاء التغييرات
               </button>
               <button 
                onClick={handleSave}
                className={`px-10 py-2.5 ${remType === 'OUTGOING' ? 'bg-emerald-600 shadow-emerald-500/20' : 'bg-sky-600 shadow-sky-500/20'} text-white rounded-xl font-black text-[11px] transition-all shadow-xl active:scale-95 hover:brightness-110 flex items-center gap-2`}
               >
                 <CheckCircle2 size={14} /> تثبيت {remType === 'OUTGOING' ? 'الحوالة كصادرة' : 'الحوالة كواردة'}
               </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default RemittanceManager;
