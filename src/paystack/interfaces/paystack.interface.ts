export interface StandardPayoutPayload {
  amount: number;
  currency: string;
  reason?: string;
  network: string;
  id: string;
  accountName: string;
  accountNumber: string;
  reference?: string;
  api_key: string;
}

export interface StandardBankPayoutPayload {
  amount: number;
  currency: string;
  reason?: string;
  bankCode: string;
  id: string;
  accountName: string;
  accountNumber: string;
  reference?: string;
  api_key: string;
}

export interface TransactionSource {
  type: 'card' | 'bank' | 'mobile_money' | 'ussd' | 'qr' | 'bank_transfer';
  channel: string;
  details: any;
}

export interface BalanceResponse {
  currency: string;
  balance: number;
}

export interface PaystackResponse<T = any> {
  status: boolean;
  message: string;
  data: T;
}
