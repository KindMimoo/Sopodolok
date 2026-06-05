/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Product, Inventory, Voucher, Customer, Transaction, User } from '../types';

// Predefined accounts with passwords for simulation
export const MOCK_USERS_CREDENTIALS = [
  { id: 'usr-1', username: 'owner', password: 'sopowner123', name: 'Albert Nainggolan', role: 'owner' as const, active: true, joinedDate: '2026-01-10' },
  { id: 'usr-2', username: 'cashier', password: 'sopcashier123', name: 'Zian Samosir', role: 'cashier' as const, active: true, joinedDate: '2026-03-15' },
  { id: 'usr-3', username: 'cashier2', password: 'sopcashier456', name: 'Keisha Siregar', role: 'cashier' as const, active: true, joinedDate: '2026-05-01' }
];

export const INITIAL_PRODUCTS: Product[] = [
  {
    id: 'prod-1',
    name: 'Sopo Gula Aren',
    description: 'Batak espresso-infused highlands milk sweetened with local Sumatran palm sugar.',
    category: 'signature',
    basePrice: 32000,
    costPrice: 12000,
    image: '☕',
    active: true
  },
  {
    id: 'prod-2',
    name: 'Dolok Avocado Espresso',
    description: 'Double shot Lintong espresso layered over creamy fresh avocado puree and chocolate drizzle.',
    category: 'signature',
    basePrice: 42000,
    costPrice: 18000,
    image: '🥑',
    active: true
  },
  {
    id: 'prod-3',
    name: 'Lintong Single Hand Brew',
    description: 'Carefully hand-poured V60 single origin Lintong coffee with fruity and spicy notes.',
    category: 'coffee',
    basePrice: 35000,
    costPrice: 14000,
    image: '🎛️',
    active: true
  },
  {
    id: 'prod-4',
    name: 'Batak Cold Brew Tonic',
    description: '24-hour slow drip cold brew topped up with premium tonic water and a twist of lemon.',
    category: 'coffee',
    basePrice: 38000,
    costPrice: 13000,
    image: '🍋',
    active: true
  },
  {
    id: 'prod-5',
    name: 'Ice Espresso Matcha Shaker',
    description: 'Ceremonial Japanese matcha topped with fresh espresso shot and shaken over cracked ice.',
    category: 'signature',
    basePrice: 40000,
    costPrice: 16000,
    image: '🍵',
    active: true
  },
  {
    id: 'prod-6',
    name: 'Highlands Mint Iced Tea',
    description: 'Refreshing brewed sumatran black tea infused with garden mint and local honey.',
    category: 'non-coffee',
    basePrice: 28000,
    costPrice: 8000,
    image: '🍃',
    active: true
  },
  {
    id: 'prod-7',
    name: 'Velvet Taro Latte',
    description: 'Rich earthy purple taro shake topped with velvety milk cloud foam.',
    category: 'non-coffee',
    basePrice: 30000,
    costPrice: 10000,
    image: '🔮',
    active: true
  },
  {
    id: 'prod-8',
    name: 'Toba Cinnamon Croissant',
    description: 'Warm flaky buttery croissant with a caramelized local cinnamon and sugar glaze.',
    category: 'bakery',
    basePrice: 27000,
    costPrice: 11000,
    image: '🥐',
    active: true
  },
  {
    id: 'prod-9',
    name: 'Roti Samosir Butter Bun',
    description: 'Soft traditional coconut-crusted bun filled with rich salted butter.',
    category: 'bakery',
    basePrice: 24000,
    costPrice: 9000,
    image: '🥯',
    active: true
  }
];

export const INITIAL_INVENTORY: Inventory[] = [
  { productId: 'prod-1', stock: 150, minThreshold: 30 },
  { productId: 'prod-2', stock: 85, minThreshold: 20 },
  { productId: 'prod-3', stock: 18, minThreshold: 25 }, // Below threshold to trigger warning
  { productId: 'prod-4', stock: 45, minThreshold: 15 },
  { productId: 'prod-5', stock: 60, minThreshold: 15 },
  { productId: 'prod-6', stock: 200, minThreshold: 30 },
  { productId: 'prod-7', stock: 95, minThreshold: 15 },
  { productId: 'prod-8', stock: 12, minThreshold: 15 }, // Below threshold to trigger warning
  { productId: 'prod-9', stock: 40, minThreshold: 10 }
];

export const INITIAL_VOUCHERS: Voucher[] = [
  { code: 'SOPOWELCOME', discountType: 'fixed', discountValue: 10000, minPurchase: 30000, expiryDate: '2026-12-31', active: true },
  { code: 'GENZLATTE', discountType: 'percentage', discountValue: 15, minPurchase: 50000, expiryDate: '2026-09-30', active: true },
  { code: 'DOLOKDEAL', discountType: 'percentage', discountValue: 20, minPurchase: 80000, expiryDate: '2026-08-31', active: true },
  { code: 'COFFEEHEAD', discountType: 'fixed', discountValue: 5000, minPurchase: 20000, expiryDate: '2026-07-15', active: true }
];

export const INITIAL_CUSTOMERS: Customer[] = [
  { id: 'cust-1', name: 'Agnes Panjaitan', phone: '081234567890', email: 'agnes@gmail.com', registeredAt: '2026-02-14', visits: 18, totalSpent: 756000 },
  { id: 'cust-2', name: 'Kevin Christian', phone: '081398765432', email: 'kevin.c@outlook.com', registeredAt: '2026-03-01', visits: 12, totalSpent: 488000 },
  { id: 'cust-3', name: 'Theresia Purba', phone: '085211223344', email: 'there.purba@yahoo.com', registeredAt: '2026-04-10', visits: 25, totalSpent: 1120000 },
  { id: 'cust-4', name: 'Farel Hutapea', phone: '087855667788', email: 'farel.h@gmail.com', registeredAt: '2026-05-05', visits: 5, totalSpent: 198000 },
  { id: 'cust-5', name: 'Ronaldo Nadeak', phone: '081199887766', email: 'ronaldo.n@gmail.com', registeredAt: '2026-05-20', visits: 3, totalSpent: 112000 }
];

// 30 days of transactions ending on the current mock date: 2026-06-05
export const INITIAL_TRANSACTIONS: Transaction[] = [
  // Bulk transactions for charts
  {
    id: 'tx-24',
    invoiceNumber: 'SD-20260515-001',
    timestamp: '2026-05-15T10:15:00Z',
    cashierId: 'usr-2',
    cashierName: 'Zian Samosir',
    customerId: 'cust-1',
    customerName: 'Agnes Panjaitan',
    items: [
      { id: 'txi-1', productId: 'prod-1', productName: 'Sopo Gula Aren', size: 'M', temperature: 'Iced', addOns: ['Oat Milk'], unitPrice: 38000, costPrice: 12000, quantity: 2, totalPrice: 76000 }
    ],
    subtotal: 76000,
    voucherCode: 'SOPOWELCOME',
    discountAmount: 10000,
    taxAmount: 6600,
    total: 72600,
    paymentMethod: 'QRIS',
    paymentAmountReceived: 72600,
    changeAmount: 0,
    status: 'SUCCESS'
  },
  {
    id: 'tx-25',
    invoiceNumber: 'SD-20260516-001',
    timestamp: '2026-05-16T14:30:00Z',
    cashierId: 'usr-3',
    cashierName: 'Keisha Siregar',
    customerId: 'cust-3',
    customerName: 'Theresia Purba',
    items: [
      { id: 'txi-2', productId: 'prod-2', productName: 'Dolok Avocado Espresso', size: 'L', temperature: 'Iced', addOns: [], unitPrice: 47000, costPrice: 18000, quantity: 2, totalPrice: 94000 },
      { id: 'txi-3', productId: 'prod-8', productName: 'Toba Cinnamon Croissant', size: 'S', temperature: 'None', addOns: [], unitPrice: 27000, costPrice: 11000, quantity: 1, totalPrice: 27000 }
    ],
    subtotal: 121000,
    voucherCode: 'DOLOKDEAL',
    discountAmount: 24200,
    taxAmount: 9680,
    total: 106480,
    paymentMethod: 'CARD',
    paymentAmountReceived: 106480,
    changeAmount: 0,
    status: 'SUCCESS'
  },
  {
    id: 'tx-26',
    invoiceNumber: 'SD-20260517-002',
    timestamp: '2026-05-17T11:00:00Z',
    cashierId: 'usr-2',
    cashierName: 'Zian Samosir',
    items: [
      { id: 'txi-4', productId: 'prod-3', productName: 'Lintong Single Hand Brew', size: 'M', temperature: 'Hot', addOns: [], unitPrice: 35000, costPrice: 14000, quantity: 1, totalPrice: 35000 },
      { id: 'txi-5', productId: 'prod-9', productName: 'Roti Samosir Butter Bun', size: 'S', temperature: 'None', addOns: [], unitPrice: 24000, costPrice: 9000, quantity: 2, totalPrice: 48000 }
    ],
    subtotal: 83000,
    discountAmount: 0,
    taxAmount: 8300,
    total: 91300,
    paymentMethod: 'CASH',
    paymentAmountReceived: 100000,
    changeAmount: 8700,
    status: 'SUCCESS'
  },
  {
    id: 'tx-27',
    invoiceNumber: 'SD-20260520-001',
    timestamp: '2026-05-20T16:45:00Z',
    cashierId: 'usr-2',
    cashierName: 'Zian Samosir',
    customerId: 'cust-2',
    customerName: 'Kevin Christian',
    items: [
      { id: 'txi-6', productId: 'prod-5', productName: 'Ice Espresso Matcha Shaker', size: 'L', temperature: 'Iced', addOns: ['Extra Shot'], unitPrice: 51000, costPrice: 16000, quantity: 1, totalPrice: 51000 }
    ],
    subtotal: 51000,
    discountAmount: 0,
    taxAmount: 5100,
    total: 56100,
    paymentMethod: 'QRIS',
    paymentAmountReceived: 56100,
    changeAmount: 0,
    status: 'SUCCESS'
  },
  {
    id: 'tx-28',
    invoiceNumber: 'SD-20260525-001',
    timestamp: '2026-05-25T09:12:00Z',
    cashierId: 'usr-3',
    cashierName: 'Keisha Siregar',
    items: [
      { id: 'txi-7', productId: 'prod-6', productName: 'Highlands Mint Iced Tea', size: 'M', temperature: 'Iced', addOns: [], unitPrice: 28000, costPrice: 8000, quantity: 3, totalPrice: 84000 }
    ],
    subtotal: 84000,
    voucherCode: 'GENZLATTE',
    discountAmount: 12600,
    taxAmount: 7140,
    total: 78540,
    paymentMethod: 'CARD',
    paymentAmountReceived: 78540,
    changeAmount: 0,
    status: 'SUCCESS'
  },
  {
    id: 'tx-29',
    invoiceNumber: 'SD-20260529-001',
    timestamp: '2026-05-29T13:20:00Z',
    cashierId: 'usr-2',
    cashierName: 'Zian Samosir',
    customerId: 'cust-5',
    customerName: 'Ronaldo Nadeak',
    items: [
      { id: 'txi-8', productId: 'prod-1', productName: 'Sopo Gula Aren', size: 'M', temperature: 'Iced', addOns: [], unitPrice: 32000, costPrice: 12000, quantity: 3, totalPrice: 96000 }
    ],
    subtotal: 96000,
    voucherCode: 'DOLOKDEAL',
    discountAmount: 19200,
    taxAmount: 7680,
    total: 84480,
    paymentMethod: 'QRIS',
    paymentAmountReceived: 84480,
    changeAmount: 0,
    status: 'SUCCESS'
  },
  {
    id: 'tx-30',
    invoiceNumber: 'SD-20260601-001',
    timestamp: '2026-06-01T15:10:00Z',
    cashierId: 'usr-2',
    cashierName: 'Zian Samosir',
    items: [
      { id: 'txi-9', productId: 'prod-2', productName: 'Dolok Avocado Espresso', size: 'L', temperature: 'Iced', addOns: [], unitPrice: 47000, costPrice: 18000, quantity: 1, totalPrice: 47000 },
      { id: 'txi-10', productId: 'prod-7', productName: 'Velvet Taro Latte', size: 'M', temperature: 'Iced', addOns: [], unitPrice: 30000, costPrice: 10000, quantity: 1, totalPrice: 30000 }
    ],
    subtotal: 77000,
    discountAmount: 0,
    taxAmount: 7700,
    total: 84700,
    paymentMethod: 'CASH',
    paymentAmountReceived: 100000,
    changeAmount: 15300,
    status: 'SUCCESS'
  },
  {
    id: 'tx-31',
    invoiceNumber: 'SD-20260603-001',
    timestamp: '2026-06-03T11:40:00Z',
    cashierId: 'usr-3',
    cashierName: 'Keisha Siregar',
    customerId: 'cust-4',
    customerName: 'Farel Hutapea',
    items: [
      { id: 'txi-11', productId: 'prod-1', productName: 'Sopo Gula Aren', size: 'L', temperature: 'Iced', addOns: ['Extra Espresso Shot'], unitPrice: 42000, costPrice: 12000, quantity: 1, totalPrice: 42000 },
      { id: 'txi-12', productId: 'prod-8', productName: 'Toba Cinnamon Croissant', size: 'S', temperature: 'None', addOns: [], unitPrice: 27000, costPrice: 11000, quantity: 2, totalPrice: 54000 }
    ],
    subtotal: 96000,
    voucherCode: 'SOPOWELCOME',
    discountAmount: 10000,
    taxAmount: 8600,
    total: 94600,
    paymentMethod: 'QRIS',
    paymentAmountReceived: 94600,
    changeAmount: 0,
    status: 'SUCCESS'
  },
  // Today's Transactions (2026-06-05) - Let's make some early morning sales!
  {
    id: 'tx-32',
    invoiceNumber: 'SD-20260605-001',
    timestamp: '2026-06-05T07:15:00Z',
    cashierId: 'usr-2',
    cashierName: 'Zian Samosir',
    items: [
      { id: 'txi-13', productId: 'prod-1', productName: 'Sopo Gula Aren', size: 'M', temperature: 'Iced', addOns: [], unitPrice: 32000, costPrice: 12000, quantity: 2, totalPrice: 64000 },
      { id: 'txi-14', productId: 'prod-8', productName: 'Toba Cinnamon Croissant', size: 'S', temperature: 'None', addOns: [], unitPrice: 27000, costPrice: 11000, quantity: 1, totalPrice: 27000 }
    ],
    subtotal: 91000,
    discountAmount: 0,
    taxAmount: 9100,
    total: 100100,
    paymentMethod: 'CASH',
    paymentAmountReceived: 150000,
    changeAmount: 49900,
    status: 'SUCCESS'
  },
  {
    id: 'tx-33',
    invoiceNumber: 'SD-20260605-002',
    timestamp: '2026-06-05T07:22:00Z',
    cashierId: 'usr-2',
    cashierName: 'Zian Samosir',
    customerId: 'cust-1',
    customerName: 'Agnes Panjaitan',
    items: [
      { id: 'txi-15', productId: 'prod-3', productName: 'Lintong Single Hand Brew', size: 'L', temperature: 'Hot', addOns: [], unitPrice: 40000, costPrice: 14000, quantity: 1, totalPrice: 40000 }
    ],
    subtotal: 40000,
    voucherCode: 'COFFEEHEAD',
    discountAmount: 5000,
    taxAmount: 3500,
    total: 38500,
    paymentMethod: 'QRIS',
    paymentAmountReceived: 38500,
    changeAmount: 0,
    status: 'SUCCESS'
  }
];

// Initial stock movement logs
export const INITIAL_INVENTORY_LOGS = [
  { id: 'log-1', productId: 'prod-1', productName: 'Sopo Gula Aren', timestamp: '2026-06-01T08:00:00Z', action: 'RESTOCK' as const, quantity: 100, note: 'Initial Monthly restock', cashierName: 'Albert Nainggolan' },
  { id: 'log-2', productId: 'prod-2', productName: 'Dolok Avocado Espresso', timestamp: '2026-06-01T08:00:00Z', action: 'RESTOCK' as const, quantity: 50, note: 'Initial Monthly restock', cashierName: 'Albert Nainggolan' },
  { id: 'log-3', productId: 'prod-3', productName: 'Lintong Single Hand Brew', timestamp: '2026-06-01T08:00:00Z', action: 'RESTOCK' as const, quantity: 20, note: 'Supplies received from Lintong Nihuta farm', cashierName: 'Albert Nainggolan' },
  { id: 'log-4', productId: 'prod-8', productName: 'Toba Cinnamon Croissant', timestamp: '2026-06-05T06:30:00Z', action: 'RESTOCK' as const, quantity: 12, note: 'Fresh morning bake delivery', cashierName: 'Albert Nainggolan' }
];
