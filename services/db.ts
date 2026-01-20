
import { Account, Transaction, SystemSettings, User, Currency, TransactionType } from '../types';
import { MAIN_BOX_ID, GENERAL_INCOME_ID, GENERAL_EXPENSE_ID } from '../constants';

const KEYS = {
  ACCOUNTS: 'farooq_v1_accounts',
  TRANSACTIONS: 'farooq_v1_txs',
  SETTINGS: 'farooq_v1_settings',
  USERS: 'farooq_v1_users',
  SEQ: 'farooq_v1_seq'
};

const DEFAULT_SETTINGS: SystemSettings = {
  rates: {
    [Currency.IQD]: { buy: 1, sell: 1, official: 1 },
    [Currency.USD]: { buy: 1520, sell: 1530, official: 1500 },
    [Currency.EUR]: { buy: 1650, sell: 1665, official: 1640 }
  },
  defaultCurrency: Currency.IQD,
  showAccountantName: true
};

export const db = {
  init: () => {
    if (!localStorage.getItem(KEYS.ACCOUNTS)) {
      localStorage.setItem(KEYS.ACCOUNTS, JSON.stringify([
        { id: MAIN_BOX_ID, name: "الصندوق الرئيسي", type: 'CASH_BOX', createdAt: Date.now() },
        { id: GENERAL_INCOME_ID, name: "إيرادات عامة", type: 'PROFIT', createdAt: Date.now() },
        { id: GENERAL_EXPENSE_ID, name: "مصاريف عامة", type: 'EXPENSE', createdAt: Date.now() }
      ]));
    }
    if (!localStorage.getItem(KEYS.SETTINGS)) localStorage.setItem(KEYS.SETTINGS, JSON.stringify(DEFAULT_SETTINGS));
    if (!localStorage.getItem(KEYS.TRANSACTIONS)) localStorage.setItem(KEYS.TRANSACTIONS, JSON.stringify([]));
    if (!localStorage.getItem(KEYS.SEQ)) localStorage.setItem(KEYS.SEQ, '1001');
    if (!localStorage.getItem(KEYS.USERS)) {
      localStorage.setItem(KEYS.USERS, JSON.stringify([{ id: '1', username: 'ADMIN', role: 'ADMIN', password: 'ADMIN' }]));
    }
  },

  getAccounts: (): Account[] => JSON.parse(localStorage.getItem(KEYS.ACCOUNTS) || '[]'),
  
  saveAccount: (acc: any, createdBy: string) => {
    const accounts = db.getAccounts();
    const id = acc.id || `ACC_${Date.now()}`;
    const existingIdx = accounts.findIndex(a => a.id === id);
    
    const accountData: Account = { 
      id, 
      name: acc.name, 
      type: acc.type, 
      description: acc.description,
      createdAt: acc.createdAt || Date.now() 
    };

    if (existingIdx > -1) {
      accounts[existingIdx] = accountData;
    } else {
      accounts.push(accountData);
    }
    
    localStorage.setItem(KEYS.ACCOUNTS, JSON.stringify(accounts));

    if (!acc.id && acc.openingBalances) {
      Object.entries(acc.openingBalances).forEach(([cur, amt]) => {
        if (Number(amt) !== 0) {
          db.addTransaction({
            date: new Date().toISOString().split('T')[0],
            type: TransactionType.OPENING,
            accountId: id,
            amount: Number(amt),
            currency: cur as Currency,
            description: "رصيد افتتاحي",
            createdBy
          });
        }
      });
    }
    return accountData;
  },

  deleteAccount: (id: string) => {
    const accounts = db.getAccounts().filter(a => a.id !== id);
    localStorage.setItem(KEYS.ACCOUNTS, JSON.stringify(accounts));
  },

  getTransactions: (): Transaction[] => JSON.parse(localStorage.getItem(KEYS.TRANSACTIONS) || '[]'),
  
  addTransaction: (tx: Omit<Transaction, 'id' | 'seqId' | 'createdAt'>) => {
    const txs = db.getTransactions();
    const seq = parseInt(localStorage.getItem(KEYS.SEQ) || '1001');
    const newTx: Transaction = {
      ...tx,
      id: `TX_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
      seqId: seq,
      createdAt: Date.now()
    };
    txs.push(newTx);
    localStorage.setItem(KEYS.TRANSACTIONS, JSON.stringify(txs));
    localStorage.setItem(KEYS.SEQ, (seq + 1).toString());
    return newTx;
  },

  updateTransaction: (id: string, updates: Partial<Transaction>) => {
    const txs = db.getTransactions();
    const idx = txs.findIndex(t => t.id === id);
    if (idx > -1) {
      txs[idx] = { ...txs[idx], ...updates };
      localStorage.setItem(KEYS.TRANSACTIONS, JSON.stringify(txs));
      return txs[idx];
    }
    return null;
  },

  deleteTransaction: (id: string) => {
    const txs = db.getTransactions().filter(t => t.id !== id);
    localStorage.setItem(KEYS.TRANSACTIONS, JSON.stringify(txs));
  },

  getAccountBalance: (accountId: string, currency: Currency) => {
    const txs = db.getTransactions();
    const account = db.getAccounts().find(a => a.id === accountId);
    const isBox = accountId === MAIN_BOX_ID || account?.type === 'CASH_BOX';

    return txs.reduce((bal, tx) => {
      if (tx.currency !== currency) return bal;
      
      const isPrimary = tx.accountId === accountId;
      const isRelated = tx.relatedAccountId === accountId;

      if (!isPrimary && !isRelated) return bal;

      if (isBox) {
        if (isPrimary) {
          if (tx.type === TransactionType.RECEIPT || tx.type === TransactionType.OPENING) return bal + tx.amount;
          if (tx.type === TransactionType.PAYMENT || tx.type === TransactionType.TRANSFER) return bal - tx.amount;
          if (tx.type === TransactionType.EXCHANGE) {
            return tx.description.includes('داخل') ? bal + tx.amount : bal - tx.amount;
          }
        }
        if (isRelated && tx.type === TransactionType.TRANSFER) return bal + tx.amount;
      } else {
        if (tx.type === TransactionType.OPENING && isPrimary) return bal + tx.amount;
        if (tx.type === TransactionType.RECEIPT) return bal + (isRelated ? -tx.amount : tx.amount);
        if (tx.type === TransactionType.PAYMENT) return bal + (isRelated ? tx.amount : -tx.amount);
        if (tx.type === TransactionType.TRANSFER) return bal + (isRelated ? -tx.amount : tx.amount);
        if (tx.type === TransactionType.EXCHANGE && isPrimary) {
           return tx.description.includes('داخل') ? bal + tx.amount : bal - tx.amount;
        }
      }
      return bal;
    }, 0);
  },

  getAccountBalances: (accountId: string) => ({
    [Currency.IQD]: db.getAccountBalance(accountId, Currency.IQD),
    [Currency.USD]: db.getAccountBalance(accountId, Currency.USD),
    [Currency.EUR]: db.getAccountBalance(accountId, Currency.EUR),
  }),

  getNetWorth: (targetCurrency: Currency = Currency.IQD) => {
    const balances = db.getAccountBalances(MAIN_BOX_ID);
    const settings = db.getSettings();
    const usdRate = settings.rates[Currency.USD].buy;
    const eurRate = settings.rates[Currency.EUR].buy;
    let totalInIQD = balances.IQD + (balances.USD * usdRate) + (balances.EUR * eurRate);
    if (targetCurrency === Currency.USD) return totalInIQD / (usdRate || 1);
    if (targetCurrency === Currency.EUR) return totalInIQD / (eurRate || 1);
    return totalInIQD;
  },

  getSettings: (): SystemSettings => JSON.parse(localStorage.getItem(KEYS.SETTINGS) || JSON.stringify(DEFAULT_SETTINGS)),
  saveSettings: (s: SystemSettings) => localStorage.setItem(KEYS.SETTINGS, JSON.stringify(s)),

  getUsers: (): User[] => JSON.parse(localStorage.getItem(KEYS.USERS) || '[]'),
  saveUser: (user: Omit<User, 'id'>) => {
    const users = db.getUsers();
    
    const existing = users.find(u => u.username.toUpperCase() === user.username.toUpperCase());
    if (existing) {
      throw new Error("اسم المستخدم هذا موجود مسبقاً في النظام.");
    }

    const newUser = { ...user, id: Date.now().toString() };
    users.push(newUser);
    localStorage.setItem(KEYS.USERS, JSON.stringify(users));
    return newUser;
  },
  deleteUser: (id: string) => {
    const users = db.getUsers().filter(u => u.id !== id);
    localStorage.setItem(KEYS.USERS, JSON.stringify(users));
  },

  exportData: () => {
    const data = {
      accounts: db.getAccounts(),
      transactions: db.getTransactions(),
      settings: db.getSettings(),
      users: db.getUsers()
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `al_faroq_backup_${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }
};
