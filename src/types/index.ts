export interface EntryRow {
  _id: string;
  shopId: string;
  createdBy: { _id: string; name: string; role: string } | string;
  createdByRole: "partner" | "worker";
  serviceId: string;
  serviceName: string;
  serviceTypeSnapshot: "shared" | "non-shared";
  partnerSharePercentageSnapshot: number;
  formName?: string;
  paymentMethod: "cash" | "upi";
  amount: number;
  partnerShare: number;
  ownerShare: number;
  createdAt: string;
}

export interface ExpenseRow {
  _id: string;
  shopId: string;
  userId: string;
  createdByName: string;
  createdByUsername: string;
  createdByRole: "partner" | "worker";
  category: string;
  title: string;
  description?: string;
  amount: number; // integer paise
  paymentMethod: "cash" | "upi";
  createdAt: string;
  updatedAt: string;
}

export interface ServiceRow {
  _id: string;
  usageScore?: number;
  shopId: string;
  serviceName: string;
  serviceType: "shared" | "non-shared";
  partnerSharePercentage: number;
  description?: string;
  allowedPaymentMethods: ("cash" | "upi")[];
  isActive: boolean;
  createdAt: string;
}

export interface UserRow {
  _id: string;
  name: string;
  email: string;
  username?: string;
  mobile: string;
  address?: string;
  role: "owner" | "partner" | "worker";
  shopId: string;
  shopName?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt?: string;
  todayCollection?: number;
  todayEntriesCount?: number;
  todayCashCollection?: number;
  todayUpiCollection?: number;
  todayOwnerShare?: number;
  todayOwnerCashShare?: number;
  todayOwnerUpiShare?: number;
  todayPartnerShare?: number;
  todayPartnerCashShare?: number;
  todayPartnerUpiShare?: number;
  thisMonthCollection?: number;
  thisMonthEntriesCount?: number;
  thisMonthCashCollection?: number;
  thisMonthUpiCollection?: number;
  thisMonthOwnerShare?: number;
  thisMonthOwnerCashShare?: number;
  thisMonthOwnerUpiShare?: number;
  thisMonthPartnerShare?: number;
  thisMonthPartnerCashShare?: number;
  thisMonthPartnerUpiShare?: number;
  thisMonthExpense?: number;
  todayExpense?: number;
  todayCashExpense?: number;
  todayUpiExpense?: number;
  thisMonthCashExpense?: number;
  thisMonthUpiExpense?: number;
}

export interface TransactionRow {
  _id: string;
  shopId: string;
  userId: string;
  createdByName: string;
  createdByUsername: string;
  createdByRole: "owner" | "partner" | "worker";
  transactionId: string;
  transactionType: "cash_to_upi" | "paybingo";
  amount: number; // integer paise
  chargeMethod: "cash" | "upi";
  charge: number; // integer paise
  calculatedCharge: number; // integer paise
  isChargeOverridden: boolean;
  paybingoTransactionId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CurrentTransactionUser {
  userId: string;
  name: string;
  username: string;
  role: "owner" | "partner" | "worker";
}
