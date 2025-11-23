import axios from 'axios';
import Cookies from 'js-cookie';
import { APP_CONFIG } from '@/config/env';

export interface PaymentCurrenciesResponse {
  success: boolean;
  data: {
    currencies: string[];
  };
}

export interface MinimumAmountResponse {
  success: boolean;
  data: {
    currency: string;
    minAmount: number;
  };
}

export interface CreatePaymentPayload {
  amount: number;
  currency: string;
  address?: string;
  network?: string;
}

export interface PaymentDetails {
  payment_id: string;
  pay_address: string;
  pay_amount: number;
  pay_currency: string;
  payment_status: string;
  order_id?: string;
  expiration_estimate_date?: string;
}

export interface CreatePaymentResponse {
  success: boolean;
  message?: string;
  payment: PaymentDetails;
}

export interface PaymentStatusResponse {
  success: boolean;
  data: PaymentDetails;
}

export interface EstimatePriceResponse {
  success: boolean;
  data: {
    amount: number;
    currencyFrom: string;
    currencyTo: string;
    estimatedAmount: number;
    rate: number;
  };
}

export interface PaymentHistoryItem {
  payment_id: string;
  amount: number;
  currency: string;
  status: string;
  createdAt: string;
}

export interface PaymentHistoryResponse {
  success: boolean;
  data: PaymentHistoryItem[];
}

export interface CreateInvoiceResponse {
  success: boolean;
  data: {
    invoice_id: string;
    amount: number;
    currency: string;
    status: string;
    url: string;
  };
}

// Create axios instance for payments API
const paymentsAPI = axios.create({
  baseURL: `${APP_CONFIG.apiBaseUrl}/payments`,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add token to requests
paymentsAPI.interceptors.request.use(
  (config) => {
    const token = Cookies.get('accessToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Payment API functions
export const paymentsService = {
  // Get NOWPayments status
  getStatus: () => paymentsAPI.get('/status'),

  // Get supported currencies
  getSupportedCurrencies: async (): Promise<PaymentCurrenciesResponse> => {
    const response = await paymentsAPI.get<PaymentCurrenciesResponse>('/currencies');
    return response.data;
  },

  // Get minimum amount for currency
  getMinimumAmount: async (currency: string): Promise<MinimumAmountResponse> => {
    const response = await paymentsAPI.get<MinimumAmountResponse>(`/minimum/${currency}`);
    return response.data;
  },

  // Create deposit payment
  createDeposit: async (payload: CreatePaymentPayload): Promise<CreatePaymentResponse> => {
    const response = await paymentsAPI.post<CreatePaymentResponse>('/deposit', payload);
    return response.data;
  },

  // Create withdrawal
  createWithdrawal: async (payload: CreatePaymentPayload): Promise<CreatePaymentResponse> => {
    const response = await paymentsAPI.post<CreatePaymentResponse>('/withdraw', payload);
    return response.data;
  },

  // Get payment status
  getPaymentStatus: async (paymentId: string): Promise<PaymentStatusResponse> => {
    const response = await paymentsAPI.get<PaymentStatusResponse>(`/payment/${paymentId}`);
    return response.data;
  },

  // Get payout status
  getPayoutStatus: async (payoutId: string): Promise<PaymentStatusResponse> => {
    const response = await paymentsAPI.get<PaymentStatusResponse>(`/payout/${payoutId}`);
    return response.data;
  },

  // Estimate currency conversion
  estimatePrice: async (amount: number, currencyFrom: string, currencyTo: string): Promise<EstimatePriceResponse> => {
    const response = await paymentsAPI.post<EstimatePriceResponse>('/estimate', { amount, currencyFrom, currencyTo });
    return response.data;
  },

  // Get payment history
  getPaymentHistory: async (limit: number = 10, page: number = 0): Promise<PaymentHistoryResponse> => {
    const response = await paymentsAPI.get<PaymentHistoryResponse>('/history', { params: { limit, page } });
    return response.data;
  },

  // Create invoice
  createInvoice: async (amount: number, currency: string = 'USDT', description?: string): Promise<CreateInvoiceResponse> => {
    const response = await paymentsAPI.post<CreateInvoiceResponse>('/invoice', { amount, currency, description });
    return response.data;
  },
};

export default paymentsService;
