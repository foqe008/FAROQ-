
export enum Currency {
  IQD = 'IQD',
  USD = 'USD',
  EUR = 'EUR'
}

export enum TransactionType {
  RECEIPT = 'RECEIPT',    // قبض
  PAYMENT = 'PAYMENT',    // صرف
  EXCHANGE = 'EXCHANGE',  // تصريف
  TRANSFER = 'TRANSFER',  // تحويل
  OPENING = 'OPENING'     // رصيد افتتاحي
}

export type AccountType = 'CASH_BOX' | 'CUSTOMER' | 'EXPENSE' | 'PROFIT' | 'CAPITAL';

export interface Account {
  id: string;
  name: string;
  type: AccountType;
  description?: string;
  createdAt: number;
}

export interface Transaction {
  id: string;
  seqId: number;
  date: string;
  type: TransactionType;
  accountId: string;          // الحساب الرئيسي
  relatedAccountId?: string;  // الحساب المقابل
  amount: number;
  currency: Currency;
  rate?: number;              // سعر الصرف
  exchangeAmount?: number;    // المبلغ المقابل
  exchangeCurrency?: Currency;
  description: string;
  createdBy: string;
  createdAt: number;
  exchangeGroupId?: string;   // لربط طرفي عملية التصريف
}

export interface SystemSettings {
  rates: {
    [key in Currency]: { buy: number; sell: number; official: number; };
  };
  defaultCurrency: Currency;
  showAccountantName: boolean; // خيار إظهار اسم المحاسب
}

export interface User {
  id: string;
  username: string;
  password?: string;
  role: 'ADMIN' | 'USER';
}
