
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
  OPENING = 'OPENING',    // رصيد افتتاحي
  MATCHING = 'MATCHING',  // مطابقة رصيد
  REMITTANCE = 'REMITTANCE' // حوالة
}

export type AccountType = 'CASH_BOX' | 'EMPLOYEE_BOX' | 'CUSTOMER' | 'EXPENSE' | 'PROFIT' | 'CAPITAL';

export interface Account {
  id: string;
  name: string;
  type: AccountType;
  linkedUserId?: string;      // للموظفين المرتبطين بصناديق فرعية
  description?: string;
  createdAt: number;
  deleted?: boolean;
}

export type TransactionStatus = 'COMPLETED' | 'PENDING_ACCEPTANCE' | 'PENDING_APPROVAL' | 'REJECTED' | 'DELETED' | 'NEEDS_AUDIT';

export interface Jard {
  id: string;
  accountId: string;
  date: string;
  counts: {
    [key in Currency]: number;
  };
  systemBalances: {
    [key in Currency]: number;
  };
  status: 'PENDING_APPROVAL' | 'APPROVED' | 'NEEDS_AUDIT';
  createdAt: number;
  approvedBy?: string;
  note?: string;
}

export interface Remittance {
  id: string;
  type: 'OUTGOING' | 'INCOMING';
  status: 'PENDING' | 'COMPLETED' | 'CANCELLED';
  date: string;
  senderName: string;
  receiverName: string;
  phone?: string;
  amount: number;
  currency: Currency;
  
  // For Outgoing
  internalCommission: number;
  externalCommission: number;
  totalCommission: number;
  
  // For Incoming
  referenceNumber?: string;
  sourceAgent?: string;
  commissionPaidStatus?: 'PREPAID' | 'DEDUCTED' | 'NONE';

  description?: string;
  createdBy: string;
  createdAt: number;
  accountId: string; // The customer or agent account
  cashBoxId: string; // The box used for cash
}

export interface Transaction {
  id: string;
  seqId: number;
  date: string;
  type: TransactionType;
  status: TransactionStatus;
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
  externalId?: string;        // لربط الحركات بمصدر خارجي (مثل الحوالات)
}

export interface SystemSettings {
  rates: {
    [key in Currency]: { buy: number; sell: number; official: number; };
  };
  defaultCurrency: Currency;
  showAccountantName: boolean; // خيار إظهار اسم المحاسب
  darkMode?: boolean;
}

export interface User {
  id: string;
  username: string;
  password?: string;
  role: 'ADMIN' | 'USER';
}

export interface Session {
  id: string;
  userId: string;
  username: string;
  ip: string;
  userAgent: string;
  deviceType: string;
  lastActive: number;
  loginAt: number;
}

export interface BlockedItem {
  id: string;
  type: 'IP' | 'DEVICE';
  value: string; // The IP address or a hash of the UserAgent/Fingerprint
  reason?: string;
  blockedAt: number;
}
