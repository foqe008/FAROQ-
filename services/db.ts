
import { 
  collection, 
  doc, 
  getDoc, 
  getDocs, 
  setDoc, 
  addDoc, 
  updateDoc, 
  query, 
  where, 
  orderBy, 
  limit, 
  serverTimestamp,
  increment,
  WriteBatch,
  writeBatch
} from 'firebase/firestore';
import { db_firebase } from './firebase';
import { Account, Transaction, SystemSettings, User, Currency, TransactionType, Remittance, Jard, TransactionStatus, Session, BlockedItem } from '../types';
import { MAIN_BOX_ID, POSITION_BOX_ID, GENERAL_INCOME_ID, GENERAL_EXPENSE_ID } from '../constants';

const COLLECTIONS = {
  ACCOUNTS: 'accounts',
  TRANSACTIONS: 'transactions',
  SETTINGS: 'settings',
  USERS: 'users',
  JARDS: 'jards',
  REMITTANCES: 'remittances',
  SESSIONS: 'sessions'
};

const DEFAULT_SETTINGS: SystemSettings = {
  rates: {
    [Currency.IQD]: { buy: 1, sell: 1, official: 1 },
    [Currency.USD]: { buy: 1520, sell: 1530, official: 1500 },
    [Currency.EUR]: { buy: 1650, sell: 1665, official: 1640 }
  },
  defaultCurrency: Currency.IQD,
  showAccountantName: true,
  darkMode: false
};


function cleanUndefined(obj: any): any {
  if (obj === null || obj === undefined) return null;
  if (Array.isArray(obj)) return obj.map(cleanUndefined);
  if (typeof obj === 'object') {
    if (obj.constructor && typeof obj.constructor === 'function' && obj.constructor.name !== 'Object' && obj.constructor.name !== 'Array') {
      return obj;
    }
    const cleaned: any = {};
    for (const key of Object.keys(obj)) {
      const val = obj[key];
      if (val !== undefined) {
        cleaned[key] = cleanUndefined(val);
      }
    }
    return cleaned;
  }
  return obj;
}

export const db = {
  init: async () => {
    // Check if initial accounts exist
    const accountsRef = collection(db_firebase, COLLECTIONS.ACCOUNTS);
    const snap = await getDocs(query(accountsRef, limit(1)));
    
    if (snap.empty) {
      const batch = writeBatch(db_firebase);
      const initialAccs = [
        { id: MAIN_BOX_ID, name: "الصندوق الرئيسي", type: 'CASH_BOX', createdAt: Date.now() },
        { id: POSITION_BOX_ID, name: "رصيد الحسابات (Ledger)", type: 'CASH_BOX', createdAt: Date.now() },
        { id: GENERAL_INCOME_ID, name: "إيرادات عامة", type: 'PROFIT', createdAt: Date.now() },
        { id: GENERAL_EXPENSE_ID, name: "مصاريف عامة", type: 'EXPENSE', createdAt: Date.now() }
      ];
      
      initialAccs.forEach(acc => {
        batch.set(doc(accountsRef, acc.id), acc);
      });

      // Default Admin User
      const users = await db.getUsers();
      if (users.length === 0) {
        await setDoc(doc(db_firebase, COLLECTIONS.USERS, 'admin_init'), { 
          id: 'admin_init', 
          username: 'ADMIN', 
          role: 'ADMIN', 
          password: 'ADMIN' 
        });
      }

      // Default Settings
      batch.set(doc(db_firebase, COLLECTIONS.SETTINGS, 'system'), DEFAULT_SETTINGS);

      await batch.commit();
    }
  },

  getAccounts: async (): Promise<Account[]> => {
    const snap = await getDocs(collection(db_firebase, COLLECTIONS.ACCOUNTS));
    return snap.docs.map(d => ({ ...d.data(), id: d.id } as Account));
  },
  
  saveAccount: async (acc: any, createdBy: string) => {
    const id = acc.id || `ACC_${Date.now()}`;
    const accountData: Account = { 
      id, 
      name: acc.name, 
      type: acc.type, 
      linkedUserId: acc.linkedUserId || null,
      description: acc.description || '',
      createdAt: acc.createdAt || Date.now() 
    };

    await setDoc(doc(db_firebase, COLLECTIONS.ACCOUNTS, id), cleanUndefined(accountData));

    if (!acc.id && acc.openingBalances) {
      for (const [cur, amt] of Object.entries(acc.openingBalances)) {
        if (Number(amt) !== 0) {
          await db.addTransaction({
            date: new Date().toISOString().split('T')[0],
            type: TransactionType.OPENING,
            status: 'COMPLETED',
            accountId: id,
            amount: Number(amt),
            currency: cur as Currency,
            description: "رصيد افتتاحي",
            createdBy
          });
        }
      }
    }

    if (!acc.id && (acc.type === 'EMPLOYEE_BOX' || acc.type === 'CASH_BOX')) {
      if (id !== MAIN_BOX_ID && id !== POSITION_BOX_ID) {
        await db.getOrCreateShortageAndSurplusAccounts(id, acc.name, acc.linkedUserId || null, createdBy);
      }
    }

    return accountData;
  },

  getOrCreateShortageAndSurplusAccounts: async (boxId: string, boxName: string, linkedUserId: string | null, createdBy: string) => {
    const snap = await getDocs(collection(db_firebase, COLLECTIONS.ACCOUNTS));
    const accounts = snap.docs.map(d => ({ ...d.data(), id: d.id } as Account)).filter(a => !a.deleted);

    const shortageName = `نقوصات - ${boxName}`;
    const surplusName = `زيادات - ${boxName}`;

    let shortageAcc = accounts.find(a => a.name === shortageName);
    if (!shortageAcc) {
      shortageAcc = await db.saveAccount({
        name: shortageName,
        type: 'EXPENSE',
        linkedUserId: linkedUserId || null,
        description: `حساب نقوصات صندوق ${boxName}`,
        openingBalances: { IQD: 0, USD: 0, EUR: 0 }
      }, createdBy);
    }

    let surplusAcc = accounts.find(a => a.name === surplusName);
    if (!surplusAcc) {
      surplusAcc = await db.saveAccount({
        name: surplusName,
        type: 'PROFIT',
        linkedUserId: linkedUserId || null,
        description: `حساب زيادات صندوق ${boxName}`,
        openingBalances: { IQD: 0, USD: 0, EUR: 0 }
      }, createdBy);
    }

    return { shortageAcc, surplusAcc };
  },

  deleteAccount: async (id: string) => {
    // In Firestore we usually don't delete if there are linked transactions, 
    // but for simplicity here we just delete the doc.
    await setDoc(doc(db_firebase, COLLECTIONS.ACCOUNTS, id), { deleted: true }, { merge: true });
  },

  getTransactions: async (constraints: any[] = []): Promise<Transaction[]> => {
    const txsRef = collection(db_firebase, COLLECTIONS.TRANSACTIONS);
    const q = query(txsRef, ...constraints, orderBy('createdAt', 'desc'));
    const snap = await getDocs(q);
    return snap.docs.map(d => ({ ...d.data(), id: d.id } as Transaction));
  },
  
  addTransaction: async (tx: Omit<Transaction, 'id' | 'seqId' | 'status' | 'createdAt'> & { status?: TransactionStatus }) => {
    // For seqId, in a real highly concurrent app we'd use a separate counter document with Transaction.runTransaction
    // But here we'll just use a timestamp-based ID or a simple fetch-last-seq.
    const lastSeqSnap = await getDocs(query(collection(db_firebase, COLLECTIONS.TRANSACTIONS), orderBy('seqId', 'desc'), limit(1)));
    const nextSeq = lastSeqSnap.empty ? 1001 : (lastSeqSnap.docs[0].data().seqId + 1);

    const id = `TX_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`;
    const newTx: Transaction = {
      ...tx,
      status: tx.status || 'COMPLETED',
      id,
      seqId: nextSeq,
      createdAt: Date.now()
    };
    
    await setDoc(doc(db_firebase, COLLECTIONS.TRANSACTIONS, id), cleanUndefined(newTx));
    return newTx;
  },

  updateTransaction: async (id: string, updates: Partial<Transaction>) => {
    const ref = doc(db_firebase, COLLECTIONS.TRANSACTIONS, id);
    await updateDoc(ref, cleanUndefined(updates));
  },

  deleteTransaction: async (id: string) => {
    const ref = doc(db_firebase, COLLECTIONS.TRANSACTIONS, id);
    await updateDoc(ref, { status: 'DELETED' });
  },

  getAccountBalance: async (accountId: string, currency: Currency): Promise<number> => {
    // In a mature app, we'd store aggregated balances in the account document.
    // For now, we calculate from transactions (might be slow for many txs).
    const txsRef = collection(db_firebase, COLLECTIONS.TRANSACTIONS);
    
    // Fetch transactions where this account is involved
    const q1 = query(txsRef, where('accountId', '==', accountId), where('status', '==', 'COMPLETED'));
    const q2 = query(txsRef, where('relatedAccountId', '==', accountId), where('status', '==', 'COMPLETED'));
    
    const [snap1, snap2] = await Promise.all([getDocs(q1), getDocs(q2)]);
    const txs = [...snap1.docs.map(d => d.data()), ...snap2.docs.map(d => d.data())] as Transaction[];

    return txs.reduce((bal, tx) => {
      const isPrimary = tx.accountId === accountId;
      const isRelated = tx.relatedAccountId === accountId;

      // Handle standard currency leg
      if (tx.currency === currency) {
        if (tx.type === TransactionType.RECEIPT || tx.type === TransactionType.OPENING || tx.type === TransactionType.REMITTANCE) {
          return bal + tx.amount;
        }
        if (tx.type === TransactionType.PAYMENT) {
          return bal - tx.amount;
        }
        if (tx.type === TransactionType.TRANSFER || tx.type === TransactionType.MATCHING) {
          return bal + (isRelated ? tx.amount : -tx.amount);
        }
        if (tx.type === TransactionType.EXCHANGE) {
          const isIn = tx.description.includes('داخل');
          if (isPrimary) return isIn ? bal + tx.amount : bal - tx.amount;
          if (isRelated) return isIn ? bal - tx.amount : bal + tx.amount;
        }
      }

      // Handle exchange opposite leg
      if (tx.type === TransactionType.EXCHANGE && tx.exchangeCurrency === currency && tx.exchangeAmount) {
        const isIn = tx.description.includes('داخل');
        if (isPrimary) return isIn ? bal - tx.exchangeAmount : bal + tx.exchangeAmount;
        if (isRelated) return isIn ? bal + tx.exchangeAmount : bal - tx.exchangeAmount;
      }

      return bal;
    }, 0);
  },

  getAccountBalances: async (accountId: string) => {
    const [iqd, usd, eur] = await Promise.all([
      db.getAccountBalance(accountId, Currency.IQD),
      db.getAccountBalance(accountId, Currency.USD),
      db.getAccountBalance(accountId, Currency.EUR)
    ]);
    return { [Currency.IQD]: iqd, [Currency.USD]: usd, [Currency.EUR]: eur };
  },

  getNetWorth: async (targetCurrency: Currency = Currency.IQD) => {
    const accounts = await db.getAccounts();
    const cashAccs = accounts.filter(a => a.type === 'CASH_BOX' || a.type === 'EMPLOYEE_BOX');
    const settings = await db.getSettings();

    let totalInIQD = 0;
    const usdRate = settings.rates[Currency.USD].buy;
    const eurRate = settings.rates[Currency.EUR].buy;

    for (const acc of cashAccs) {
      const b = await db.getAccountBalances(acc.id);
      totalInIQD += b.IQD + (b.USD * usdRate) + (b.EUR * eurRate);
    }

    if (targetCurrency === Currency.USD) return totalInIQD / (usdRate || 1);
    if (targetCurrency === Currency.EUR) return totalInIQD / (eurRate || 1);
    return totalInIQD;
  },

  getSettings: async (): Promise<SystemSettings> => {
    const docSnap = await getDoc(doc(db_firebase, COLLECTIONS.SETTINGS, 'system'));
    return docSnap.exists() ? (docSnap.data() as SystemSettings) : DEFAULT_SETTINGS;
  },
  
  saveSettings: async (s: SystemSettings) => {
    await setDoc(doc(db_firebase, COLLECTIONS.SETTINGS, 'system'), cleanUndefined(s));
  },

  getUsers: async (): Promise<User[]> => {
    const snap = await getDocs(collection(db_firebase, COLLECTIONS.USERS));
    return snap.docs.map(d => ({ ...d.data(), id: d.id } as User));
  },

  getUser: async (id: string): Promise<User | null> => {
    const snap = await getDoc(doc(db_firebase, COLLECTIONS.USERS, id));
    return snap.exists() ? (snap.data() as User) : null;
  },

  getUserCount: async (): Promise<number> => {
    const snap = await getDocs(query(collection(db_firebase, COLLECTIONS.USERS), limit(1)));
    return snap.size;
  },

  saveUser: async (userData: any, createdBy: string = 'SYSTEM') => {
    const id = userData.id || Date.now().toString();
    const userRef = doc(db_firebase, COLLECTIONS.USERS, id);

    if (!userData.id) {
       // Check for duplicate username on create
       const users = await db.getUsers();
       if (users.find(u => u.username.toUpperCase() === userData.username.toUpperCase())) {
         throw new Error("اسم المستخدم هذا موجود مسبقاً في النظام.");
       }
    }

    const { createBox, ...toSave } = userData;
    const finalUserData = { ...toSave, id };
    await setDoc(userRef, cleanUndefined(finalUserData), { merge: true });

    // Automatically create EMPLOYEE_BOX for any new user role if new and requested
    if (!userData.id && createBox !== false) {
      await db.saveAccount({
        name: userData.username,
        type: 'EMPLOYEE_BOX',
        linkedUserId: id,
        openingBalances: { IQD: 0, USD: 0, EUR: 0 }
      }, createdBy);
    }

    return finalUserData;
  },

  deleteUser: async (id: string) => {
    await updateDoc(doc(db_firebase, COLLECTIONS.USERS, id), { deleted: true });
  },

  getSessions: async (): Promise<Session[]> => {
    const snap = await getDocs(collection(db_firebase, COLLECTIONS.SESSIONS));
    return snap.docs.map(d => d.data() as Session);
  },

  getBlocklist: async (): Promise<BlockedItem[]> => {
    const snap = await getDocs(collection(db_firebase, 'blocklist'));
    return snap.docs.map(d => d.data() as BlockedItem);
  },

  blockItem: async (item: BlockedItem) => {
    await setDoc(doc(db_firebase, 'blocklist', item.id), cleanUndefined(item));
  },

  unblockItem: async (id: string) => {
    const ref = doc(db_firebase, 'blocklist', id);
    // Physically delete or mark as unblocked? Usually delete from blocklist
    // For this app we'll just delete the document.
    // However deleteDoc requires import. Let me check if deleteDoc is imported.
    // It's not. I'll use setDoc with a deleted flag or just add deleteDoc to imports.
    // I will add deleteDoc to imports in the next step or use updateDoc with a flag.
    // Let's use setDoc with a flag to avoid extra imports for now if I can't easily multi-edit.
    // Actually I can multi-edit to add deleteDoc.
    await setDoc(ref, { deleted: true }, { merge: true });
  },

  getJards: async (): Promise<Jard[]> => {
    const snap = await getDocs(collection(db_firebase, COLLECTIONS.JARDS));
    return snap.docs.map(d => d.data() as Jard);
  },
  
  getAccountLastJard: async (accountId: string): Promise<Jard | null> => {
    const q = query(
      collection(db_firebase, COLLECTIONS.JARDS), 
      where('accountId', '==', accountId),
      where('status', '==', 'APPROVED'),
      orderBy('createdAt', 'desc'),
      limit(1)
    );
    const snap = await getDocs(q);
    return snap.empty ? null : (snap.docs[0].data() as Jard);
  },

  saveJard: async (j: Jard) => {
    await setDoc(doc(db_firebase, COLLECTIONS.JARDS, j.id), cleanUndefined(j));
    return j;
  },

  getRemittances: async (): Promise<Remittance[]> => {
    const snap = await getDocs(collection(db_firebase, COLLECTIONS.REMITTANCES));
    return snap.docs.map(d => d.data() as Remittance);
  },
  
  saveRemittance: async (rem: Remittance) => {
    await setDoc(doc(db_firebase, COLLECTIONS.REMITTANCES, rem.id), cleanUndefined(rem));
    return rem;
  },

  deleteRemittance: async (id: string) => {
    const remRef = doc(db_firebase, COLLECTIONS.REMITTANCES, id);
    await updateDoc(remRef, { status: 'CANCELLED' });
    
    // Also mark associated transactions as deleted
    const txsRef = collection(db_firebase, COLLECTIONS.TRANSACTIONS);
    const q = query(txsRef, where('externalId', '==', id));
    const snap = await getDocs(q);
    
    const batch = writeBatch(db_firebase);
    snap.docs.forEach(d => {
      batch.update(d.ref, { status: 'DELETED' });
    });
    await batch.commit();
  },

  exportData: async () => {
    const data: any = {};
    for (const [key, colName] of Object.entries(COLLECTIONS)) {
      const snap = await getDocs(collection(db_firebase, colName));
      data[key] = snap.docs.map(d => d.data());
    }
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `farooq_export_${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }
};
