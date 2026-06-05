/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type UserRole = 'owner' | 'cashier';

export interface User {
  id: string;
  username: string;
  name: string;
  role: UserRole;
  active: boolean;
  joinedDate: string;
}

export type ProductCategory = 'coffee' | 'signature' | 'non-coffee' | 'bakery';

export interface Product {
  id: string;
  name: string;
  description: string;
  category: ProductCategory;
  basePrice: number; // Selling price
  costPrice: number; // Cost of goods sold (COGS) to calculate profit
  image: string; // Tailored image url/placeholder style
  active: boolean;
}

export type SizeOption = 'S' | 'M' | 'L';
export type TempOption = 'Hot' | 'Iced' | 'None';

export interface AddOnOption {
  name: string;
  price: number;
}

export interface Inventory {
  productId: string;
  stock: number;
  minThreshold: number;
}

export interface InventoryLog {
  id: string;
  productId: string;
  productName: string;
  timestamp: string;
  action: 'RESTOCK' | 'SALE' | 'REFUND' | 'ADJUSTMENT';
  quantity: number; // positive or negative
  note: string;
  cashierName: string;
}

export interface Voucher {
  code: string;
  discountType: 'percentage' | 'fixed';
  discountValue: number;
  minPurchase: number;
  expiryDate: string;
  active: boolean;
}

export interface Customer {
  id: string;
  name: string;
  phone: string;
  email: string;
  registeredAt: string;
  visits: number;
  totalSpent: number;
}

export interface TransactionItem {
  id: string;
  productId: string;
  productName: string;
  size: SizeOption;
  temperature: TempOption;
  addOns: string[]; // List of names
  unitPrice: number; // Including variant & add-on size adjustments
  costPrice: number; // Base cost price of product
  quantity: number;
  totalPrice: number;
}

export interface Transaction {
  id: string;
  invoiceNumber: string;
  timestamp: string;
  cashierId: string;
  cashierName: string;
  customerId?: string;
  customerName?: string;
  items: TransactionItem[];
  subtotal: number;
  voucherCode?: string;
  discountAmount: number;
  taxAmount: number;
  total: number;
  paymentMethod: 'CASH' | 'QRIS' | 'CARD';
  paymentAmountReceived: number;
  changeAmount: number;
  status: 'SUCCESS' | 'REFUNDED';
  refundedAt?: string;
  refundedBy?: string;
}
