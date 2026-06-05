/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { User, Product, Inventory as InventoryType, InventoryLog, Voucher, Customer, Transaction, TransactionItem } from './types';
import {
  MOCK_USERS_CREDENTIALS,
  INITIAL_PRODUCTS,
  INITIAL_INVENTORY,
  INITIAL_VOUCHERS,
  INITIAL_CUSTOMERS,
  INITIAL_TRANSACTIONS,
  INITIAL_INVENTORY_LOGS,
} from './data/seedData';

// Subcomponents
import POS from './components/POS';
import Dashboard from './components/Dashboard';
import Inventory from './components/Inventory';
import Customers from './components/Customers';
import Employees from './components/Employees';
import Receipt from './components/Receipt';

// Icons
import {
  Coffee,
  ShoppingBag,
  TrendingUp,
  Package,
  Users,
  UserCheck,
  LogOut,
  Clock,
  Unlock,
  RotateCcw,
  Search,
  ChevronRight,
  ShieldCheck,
} from 'lucide-react';

export default function App() {
  // --- STATE PERSISTENCE ENGINE (lazy initializers) ---
  const [currentUser, setCurrentUser] = useState<User | null>(() => {
    const saved = localStorage.getItem('sop_current_user');
    return saved ? JSON.parse(saved) : null;
  });

  const [products, setProducts] = useState<Product[]>(() => {
    const saved = localStorage.getItem('sop_products');
    return saved ? JSON.parse(saved) : INITIAL_PRODUCTS;
  });

  const [inventory, setInventory] = useState<Record<string, InventoryType>>(() => {
    const saved = localStorage.getItem('sop_inventory');
    if (saved) return JSON.parse(saved);
    const map: Record<string, InventoryType> = {};
    INITIAL_INVENTORY.forEach((inv) => {
      map[inv.productId] = inv;
    });
    return map;
  });

  const [inventoryLogs, setInventoryLogs] = useState<InventoryLog[]>(() => {
    const saved = localStorage.getItem('sop_inventory_logs');
    return saved ? JSON.parse(saved) : INITIAL_INVENTORY_LOGS;
  });

  const [vouchers, setVouchers] = useState<Voucher[]>(() => {
    const saved = localStorage.getItem('sop_vouchers');
    return saved ? JSON.parse(saved) : INITIAL_VOUCHERS;
  });

  const [customers, setCustomers] = useState<Customer[]>(() => {
    const saved = localStorage.getItem('sop_customers');
    return saved ? JSON.parse(saved) : INITIAL_CUSTOMERS;
  });

  const [transactions, setTransactions] = useState<Transaction[]>(() => {
    const saved = localStorage.getItem('sop_transactions');
    return saved ? JSON.parse(saved) : INITIAL_TRANSACTIONS;
  });

  const [usersCredentials, setUsersCredentials] = useState<any[]>(() => {
    const saved = localStorage.getItem('sop_users_credentials');
    return saved ? JSON.parse(saved) : MOCK_USERS_CREDENTIALS;
  });

  // Active View Tab State
  const [currentTab, setCurrentTab] = useState<'pos' | 'history' | 'inventory' | 'customers' | 'employees' | 'reports'>('pos');
  
  // Real-time UTC clock ticker
  const [currentTime, setCurrentTime] = useState(new Date());

  // Receipt printing modal state
  const [printingTransaction, setPrintingTransaction] = useState<Transaction | null>(null);

  // Login inputs info
  const [loginUsername, setLoginUsername] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');

  // Search transaction history
  const [txSearchQuery, setTxSearchQuery] = useState('');

  // --- PERSISTENCE SYNCHRONIZER EFFECTS ---
  useEffect(() => {
    localStorage.setItem('sop_current_user', currentUser ? JSON.stringify(currentUser) : '');
  }, [currentUser]);

  useEffect(() => {
    localStorage.setItem('sop_products', JSON.stringify(products));
  }, [products]);

  useEffect(() => {
    localStorage.setItem('sop_inventory', JSON.stringify(inventory));
  }, [inventory]);

  useEffect(() => {
    localStorage.setItem('sop_inventory_logs', JSON.stringify(inventoryLogs));
  }, [inventoryLogs]);

  useEffect(() => {
    localStorage.setItem('sop_vouchers', JSON.stringify(vouchers));
  }, [vouchers]);

  useEffect(() => {
    localStorage.setItem('sop_customers', JSON.stringify(customers));
  }, [customers]);

  useEffect(() => {
    localStorage.setItem('sop_transactions', JSON.stringify(transactions));
  }, [transactions]);

  useEffect(() => {
    localStorage.setItem('sop_users_credentials', JSON.stringify(usersCredentials));
  }, [usersCredentials]);

  // Clock tick
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // --- HANDLERS ---

  // Auth logins
  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');

    const foundMatch = usersCredentials.find(
      (u) =>
        u.username.toLowerCase() === loginUsername.trim().toLowerCase() &&
        u.password === loginPassword.trim()
    );

    if (!foundMatch) {
      setLoginError('Invalid username or password credentials.');
      return;
    }
    if (!foundMatch.active) {
      setLoginError('Account has been disabled by management.');
      return;
    }

    const { password, ...safeUser } = foundMatch;
    setCurrentUser(safeUser);
    setLoginUsername('');
    setLoginPassword('');
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setCurrentTab('pos');
  };

  // 1. Transaction completed checkout
  const handleCheckoutComplete = (checkoutData: {
    items: Omit<TransactionItem, 'id'>[];
    subtotal: number;
    voucherCode?: string;
    discountAmount: number;
    taxAmount: number;
    total: number;
    paymentMethod: 'CASH' | 'QRIS' | 'CARD';
    paymentAmountReceived: number;
    changeAmount: number;
    customerId?: string;
    customerName?: string;
  }) => {
    if (!currentUser) return;

    const date = new Date();
    const invoicePrefix = `SD-${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, '0')}${String(date.getDate()).padStart(2, '0')}`;
    const todaySalesCount = transactions.filter((t) => t.timestamp.startsWith(date.toISOString().split('T')[0])).length;
    const invoiceNumber = `${invoicePrefix}-${String(todaySalesCount + 1).padStart(3, '0')}`;

    const newTxId = `tx-${Date.now()}`;
    
    // Assemble completed items with custom unique ID keys
    const finalItems: TransactionItem[] = checkoutData.items.map((it, i) => ({
      ...it,
      id: `${newTxId}-item-${i}`,
    }));

    const newTransaction: Transaction = {
      id: newTxId,
      invoiceNumber,
      timestamp: date.toISOString(),
      cashierId: currentUser.id,
      cashierName: currentUser.name,
      ...checkoutData,
      items: finalItems,
      status: 'SUCCESS',
    };

    // Commit Transaction Array
    setTransactions((prev) => [newTransaction, ...prev]);

    // Update stock levels
    setInventory((prev) => {
      const copy = { ...prev };
      checkoutData.items.forEach((item) => {
        if (copy[item.productId]) {
          copy[item.productId] = {
            ...copy[item.productId],
            stock: Math.max(0, copy[item.productId].stock - item.quantity),
          };
        }
      });
      return copy;
    });

    // Append logs
    const newLogs: InventoryLog[] = checkoutData.items.map((item, idx) => ({
      id: `log-${Date.now()}-${idx}`,
      productId: item.productId,
      productName: item.productName,
      timestamp: date.toISOString(),
      action: 'SALE',
      quantity: -item.quantity,
      note: `Checkout check invoice Code: ${invoiceNumber}`,
      cashierName: currentUser.name,
    }));

    setInventoryLogs((prev) => [...newLogs, ...prev]);

    // Update customer loyalty statistics
    if (checkoutData.customerId) {
      setCustomers((prev) =>
        prev.map((c) => {
          if (c.id === checkoutData.customerId) {
            return {
              ...c,
              visits: c.visits + 1,
              totalSpent: c.totalSpent + checkoutData.total,
            };
          }
          return c;
        })
      );
    }

    // Direct printable model showing immediate receipt check
    setPrintingTransaction(newTransaction);
  };

  // 2. REFUND / VOID TRANSACTION
  const handleRefundTransaction = (txId: string) => {
    if (!currentUser) return;

    const targetTx = transactions.find((t) => t.id === txId);
    if (!targetTx || targetTx.status === 'REFUNDED') return;

    const date = new Date();

    // Set transaction status
    setTransactions((prev) =>
      prev.map((t) => {
        if (t.id === txId) {
          return {
            ...t,
            status: 'REFUNDED',
            refundedAt: date.toISOString(),
            refundedBy: currentUser.name,
          };
        }
        return t;
      })
    );

    // RESTORE Warehouse counts automatically!
    setInventory((prev) => {
      const copy = { ...prev };
      targetTx.items.forEach((item) => {
        if (copy[item.productId]) {
          copy[item.productId] = {
            ...copy[item.productId],
            stock: copy[item.productId].stock + item.quantity,
          };
        }
      });
      return copy;
    });

    // Write movement journals log
    const refundLogs: InventoryLog[] = targetTx.items.map((item, idx) => ({
      id: `log-ref-${Date.now()}-${idx}`,
      productId: item.productId,
      productName: item.productName,
      timestamp: date.toISOString(),
      action: 'REFUND',
      quantity: item.quantity,
      note: `Refund of invoice ${targetTx.invoiceNumber} approved by ${currentUser.name}`,
      cashierName: currentUser.name,
    }));

    setInventoryLogs((prev) => [...refundLogs, ...prev]);

    // Adjust customer statistics back to original levels
    if (targetTx.customerId) {
      setCustomers((prev) =>
        prev.map((c) => {
          if (c.id === targetTx.customerId) {
            return {
              ...c,
              visits: Math.max(0, c.visits - 1),
              totalSpent: Math.max(0, c.totalSpent - targetTx.total),
            };
          }
          return c;
        })
      );
    }

    alert(`Refund approved! Restored counts for (${targetTx.items.length}) custom items in check [${targetTx.invoiceNumber}].`);
  };

  // 3. Product inventory restocking
  const handleRestock = (productId: string, qty: number, note: string) => {
    if (!currentUser) return;
    const prod = products.find((p) => p.id === productId);
    if (!prod) return;

    const date = new Date();

    setInventory((prev) => {
      const copy = { ...prev };
      if (copy[productId]) {
        copy[productId] = {
          ...copy[productId],
          stock: copy[productId].stock + qty,
        };
      }
      return copy;
    });

    const newLog: InventoryLog = {
      id: `log-${Date.now()}`,
      productId,
      productName: prod.name,
      timestamp: date.toISOString(),
      action: 'RESTOCK',
      quantity: qty,
      note,
      cashierName: currentUser.name,
    };

    setInventoryLogs((prev) => [newLog, ...prev]);
  };

  // 4. Update existing menu product pricing
  const handleUpdateProduct = (updatedProduct: Product, minThreshold: number) => {
    setProducts((prev) => prev.map((p) => (p.id === updatedProduct.id ? updatedProduct : p)));
    setInventory((prev) => {
      const copy = { ...prev };
      if (copy[updatedProduct.id]) {
        copy[updatedProduct.id] = {
          ...copy[updatedProduct.id],
          minThreshold,
        };
      }
      return copy;
    });

    // Append log about specifications adjustment
    const newLog: InventoryLog = {
      id: `log-adj-${Date.now()}`,
      productId: updatedProduct.id,
      productName: updatedProduct.name,
      timestamp: new Date().toISOString(),
      action: 'ADJUSTMENT',
      quantity: 0,
      note: `Base price adjusted to: ${updatedProduct.basePrice}. COGS: ${updatedProduct.costPrice}. Threshold: ${minThreshold}`,
      cashierName: currentUser?.name || 'Albert Nainggolan',
    };
    setInventoryLogs((prev) => [newLog, ...prev]);
  };

  // 5. Create/add new product to menu
  const handleAddProduct = (newProductData: Omit<Product, 'id' | 'active'> & { minThreshold: number; initialStock: number }) => {
    const newId = `prod-${Date.now()}`;
    const newProduct: Product = {
      id: newId,
      name: newProductData.name,
      description: newProductData.description,
      category: newProductData.category,
      basePrice: newProductData.basePrice,
      costPrice: newProductData.costPrice,
      image: newProductData.image,
      active: true,
    };

    setProducts((prev) => [...prev, newProduct]);
    setInventory((prev) => ({
      ...prev,
      [newId]: {
        productId: newId,
        stock: newProductData.initialStock,
        minThreshold: newProductData.minThreshold,
      },
    }));

    // Log initial intake
    const newLog: InventoryLog = {
      id: `log-init-${Date.now()}`,
      productId: newId,
      productName: newProductData.name,
      timestamp: new Date().toISOString(),
      action: 'RESTOCK',
      quantity: newProductData.initialStock,
      note: `Inception product intake restock listing.`,
      cashierName: currentUser?.name || 'Albert Nainggolan',
    };
    setInventoryLogs((prev) => [newLog, ...prev]);
  };

  // 6. Register customer brand profile
  const handleAddCustomer = (cDetails: Omit<Customer, 'id' | 'registeredAt' | 'visits' | 'totalSpent'>) => {
    const newId = `cust-${Date.now()}`;
    const newCustomer: Customer = {
      id: newId,
      name: cDetails.name,
      phone: cDetails.phone,
      email: cDetails.email,
      registeredAt: new Date().toISOString().split('T')[0],
      visits: 0,
      totalSpent: 0,
    };
    setCustomers((prev) => [newCustomer, ...prev]);
  };

  // 7. Owner registers cashier accounts
  const handleAddEmployee = (empData: Omit<User, 'id' | 'joinedDate'> & { password?: string }) => {
    const nextId = `usr-${Date.now()}`;
    const newCredentialsAccount = {
      id: nextId,
      username: empData.username,
      password: empData.password || 'sopcashier123',
      name: empData.name,
      role: empData.role,
      active: true,
      joinedDate: new Date().toISOString().split('T')[0],
    };

    setUsersCredentials((prev) => [...prev, newCredentialsAccount]);
  };

  const handleToggleEmployeeStatus = (id: string) => {
    setUsersCredentials((prev) =>
      prev.map((u) => {
        if (u.id === id) {
          return { ...u, active: !u.active };
        }
        return u;
      })
    );
  };

  const handleResetEmployeePassword = (id: string, newPass: string) => {
    setUsersCredentials((prev) =>
      prev.map((u) => {
        if (u.id === id) {
          return { ...u, password: newPass };
        }
        return u;
      })
    );
  };

  const filteredHistoryTransactions = transactions.filter(
    (tx) =>
      tx.invoiceNumber.toLowerCase().includes(txSearchQuery.toLowerCase()) ||
      tx.cashierName.toLowerCase().includes(txSearchQuery.toLowerCase()) ||
      (tx.customerName && tx.customerName.toLowerCase().includes(txSearchQuery.toLowerCase()))
  );

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
    }).format(val);
  };

  // Render Login Card if user is not authenticated
  if (!currentUser) {
    return (
      <main className="min-h-screen flex items-center justify-center p-6 bg-cream text-espresso selection:bg-caramel selection:text-cream">
        <div className="bg-cream border-2 border-espresso max-w-sm w-full p-8 shadow-[8px_8px_0px_0px_rgba(62,39,35,1)] flex flex-col justify-between">
          <div className="space-y-2 mb-6 text-center">
            <h1 className="font-display font-black text-4xl tracking-tight text-espresso uppercase">SopoDolok</h1>
            <p className="text-[10px] tracking-widest font-mono text-caramel uppercase">Highlands Coffee Culture POS</p>
          </div>

          {loginError && (
            <div className="p-3 mb-4 bg-rose-50 border border-rose-300 text-rose-800 text-xs font-sans rounded-none leading-relaxed">
              {loginError}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4 text-xs font-sans">
            <div className="space-y-1">
              <label className="font-display font-bold text-espresso uppercase tracking-wider block">Access Key ID</label>
              <input
                type="text"
                required
                value={loginUsername}
                onChange={(e) => setLoginUsername(e.target.value)}
                className="w-full p-2.5 bg-cream border border-espresso text-espresso focus:outline-none focus:ring-1 focus:ring-caramel font-mono"
                placeholder="Enter username (e.g. owner)"
              />
            </div>

            <div className="space-y-1">
              <label className="font-display font-bold text-espresso uppercase tracking-wider block">Secret Authorization Code</label>
              <input
                type="password"
                required
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                className="w-full p-2.5 bg-cream border border-espresso text-espresso focus:outline-none focus:ring-1 focus:ring-caramel font-mono"
                placeholder="Enter password (e.g. sopowner123)"
              />
            </div>

            <button
              type="submit"
              className="w-full py-3 bg-espresso hover:bg-coffee-brown text-cream font-display font-bold uppercase rounded-sm border border-espresso cursor-pointer shadow-[3px_3px_0px_0px_rgba(194,139,82,1)] active:translate-y-0.5 transition-transform mt-2 tracking-wide text-xs"
            >
              Authorize System Entry
            </button>
          </form>

          {/* Credentials help drawer */}
          <div className="mt-8 border-t border-dashed border-espresso/30 pt-4 p-3 bg-cream-dark/30 text-[10px] text-espresso/80 font-mono leading-relaxed space-y-1.5 rounded-xs">
            <div className="flex items-center gap-1 font-sans text-[11px] font-bold uppercase tracking-tight text-espresso">
              <Unlock className="w-3 h-3 text-caramel" /> Preset Credentials
            </div>
            <div>
              <span>🔑 Albert (OWNER):</span><br />
              <div className="pl-3">
                <span className="text-espresso/60">ID:</span> <code className="font-bold">owner</code><br />
                <span className="text-espresso/60">Secret:</span> <code className="font-bold">sopowner123</code>
              </div>
            </div>
            <div>
              <span>🔑 Zian (CASHIER):</span><br />
              <div className="pl-3">
                <span className="text-espresso/60">ID:</span> <code className="font-bold">cashier</code><br />
                <span className="text-espresso/60">Secret:</span> <code className="font-bold">sopcashier123</code>
              </div>
            </div>
          </div>
        </div>
      </main>
    );
  }

  const isOwner = currentUser.role === 'owner';

  return (
    <main className="min-h-screen bg-cream text-espresso flex flex-col font-sans">
      
      {/* GLOBAL SYSTEM BRAND HEADER */}
      <header className="bg-espresso border-b-2 border-espresso text-cream p-4 px-6 shadow-md flex flex-col md:flex-row gap-4 justify-between items-center select-none">
        <div className="flex items-center gap-3">
          <div className="bg-caramel p-2 border border-espresso shadow-inner rounded-xs">
            <Coffee className="w-6 h-6 text-cream" />
          </div>
          <div>
            <span className="text-[9px] tracking-widest font-mono text-caramel uppercase block leading-none">
              Danau Toba Highlands
            </span>
            <h1 className="font-display font-black text-2xl tracking-tight text-cream uppercase leading-none mt-1">
              SopoDolok
            </h1>
          </div>
        </div>

        {/* Global center navigation buttons */}
        <nav className="flex flex-wrap gap-1 bg-cream border border-espresso p-1 rounded-sm text-xs leading-none">
          <button
            onClick={() => setCurrentTab('pos')}
            className={`px-3 py-1.5 font-display font-bold uppercase cursor-pointer rounded-xs transition-colors flex items-center gap-1.5 ${
              currentTab === 'pos' ? 'bg-espresso text-cream' : 'text-espresso hover:text-caramel'
            }`}
          >
            <ShoppingBag className="w-3.5 h-3.5" /> POS Register
          </button>

          <button
            onClick={() => setCurrentTab('history')}
            className={`px-3 py-1.5 font-display font-bold uppercase cursor-pointer rounded-xs transition-colors flex items-center gap-1.5 ${
              currentTab === 'history' ? 'bg-espresso text-cream' : 'text-espresso hover:text-caramel'
            }`}
          >
            <RotateCcw className="w-3.5 h-3.5" /> Refund Center
          </button>

          {/* Owner protected view actions */}
          <button
            onClick={() => setCurrentTab('inventory')}
            className={`px-3 py-1.5 font-display font-bold uppercase cursor-pointer rounded-xs transition-colors flex items-center gap-1.5 ${
              currentTab === 'inventory' ? 'bg-espresso text-cream' : 'text-espresso hover:text-caramel'
            }`}
          >
            <Package className="w-3.5 h-3.5" /> Inventory
          </button>

          {isOwner && (
            <>
              <button
                onClick={() => setCurrentTab('customers')}
                className={`px-3 py-1.5 font-display font-bold uppercase cursor-pointer rounded-xs transition-colors flex items-center gap-1.5 ${
                  currentTab === 'customers' ? 'bg-espresso text-cream' : 'text-espresso hover:text-caramel'
                }`}
              >
                <Users className="w-3.5 h-3.5" /> Customers
              </button>

              <button
                onClick={() => setCurrentTab('employees')}
                className={`px-3 py-1.5 font-display font-bold uppercase cursor-pointer rounded-xs transition-colors flex items-center gap-1.5 ${
                  currentTab === 'employees' ? 'bg-espresso text-cream' : 'text-espresso hover:text-caramel'
                }`}
              >
                <UserCheck className="w-3.5 h-3.5" /> Crew Accounts
              </button>

              <button
                onClick={() => setCurrentTab('reports')}
                className={`px-3 py-1.5 font-display font-bold uppercase cursor-pointer rounded-xs transition-colors flex items-center gap-1.5 ${
                  currentTab === 'reports' ? 'bg-espresso text-cream' : 'text-espresso hover:text-caramel'
                }`}
              >
                <TrendingUp className="w-3.5 h-3.5" /> Business Reports
              </button>
            </>
          )}
        </nav>

        {/* User stats and Clock ticker details */}
        <div className="flex items-center gap-4 text-xs font-mono">
          <div className="text-right hidden sm:block leading-tight text-cream/70">
            <span className="text-[10px] text-caramel uppercase block leading-none font-sans font-semibold mb-0.5">Active Session</span>
            <span className="font-bold text-cream uppercase">{currentUser.name}</span>
            <span className="text-[9px] block bg-cream-dark/20 px-1 border border-cream/10 uppercase mt-0.5">Level: {currentUser.role}</span>
          </div>

          <div className="h-0.5 w-6 border-t border-cream/20 rotate-90 hidden sm:block" />

          <div className="text-center bg-cream-dark/10 px-2 py-1 flex items-center gap-1.5 leading-none shadow-inner border border-cream/10 font-bold rounded-sm">
            <Clock className="w-3.5 h-3.5 text-caramel" />
            <span>{currentTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</span>
          </div>

          <button
            onClick={handleLogout}
            className="p-2 bg-rose-950/40 hover:bg-rose-900 border border-rose-500/25 text-rose-200 transition-colors flex items-center gap-1 rounded-sm cursor-pointer"
            title="Disconnect terminal"
          >
            <LogOut className="w-4 h-4" /> <span className="text-[10px] font-display font-black uppercase tracking-wider hidden md:inline">Disconnect</span>
          </button>
        </div>
      </header>

      {/* CORE WORKSPACE SECTION */}
      <section className="flex-1 p-6 max-w-7xl w-full mx-auto" id="sopo-pos-workspace">
        
        {/* Render Tab POS Terminal */}
        {currentTab === 'pos' && (
          <POS
            products={products}
            inventory={inventory}
            vouchers={vouchers}
            customers={customers}
            currentUser={currentUser}
            onCheckoutComplete={handleCheckoutComplete}
          />
        )}

        {/* Render Tab Transaction History and Refund System */}
        {currentTab === 'history' && (
          <div className="space-y-6">
            {/* Control register bar */}
            <div className="flex flex-col sm:flex-row gap-3 justify-between items-stretch sm:items-center bg-cream border-2 border-espresso p-4 shadow-[4px_4px_0px_0px_rgba(62,39,35,1)]">
              <div className="relative flex-1">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Search className="h-4 w-4 text-espresso/45" />
                </span>
                <input
                  type="text"
                  placeholder="Find sales check by invoice, customer or cashier name..."
                  value={txSearchQuery}
                  onChange={(e) => setTxSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 bg-cream border border-espresso focus:outline-none focus:ring-1 focus:ring-caramel text-espresso placeholder-espresso/40 font-sans text-xs font-medium"
                />
              </div>

              <div className="text-xs font-mono bg-cream shadow-inner px-3 py-2 border border-espresso text-espresso/70 leading-none">
                Register Count: <strong className="text-espresso font-bold">{transactions.length} receipts</strong>
              </div>
            </div>

            {/* Timeline journal grid */}
            <div className="bg-cream border-2 border-espresso shadow-[6px_6px_0px_0px_rgba(62,39,35,1)] overflow-hidden">
              <div className="overflow-x-auto text-xs">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-espresso text-cream font-display tracking-wider uppercase border-b border-espresso">
                      <th className="p-3.5">Invoice Code</th>
                      <th className="p-3.5">Timestamp</th>
                      <th className="p-3.5">Sales Attendant</th>
                      <th className="p-3.5">Loyalty Client</th>
                      <th className="p-3.5 text-center">Items count</th>
                      <th className="p-3.5 text-right">Settled Payment</th>
                      <th className="p-3.5 text-center">Receipt Status</th>
                      <th className="p-3.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-espresso/20 font-sans">
                    {filteredHistoryTransactions.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="p-8 text-center text-espresso/40 italic">
                          No transaction records match query.
                        </td>
                      </tr>
                    ) : (
                      filteredHistoryTransactions.map((tx) => (
                        <tr key={tx.id} className="hover:bg-cream-dark/20 transition-colors">
                          <td className="p-3.5 font-mono font-bold text-espresso text-[13px]">
                            {tx.invoiceNumber}
                          </td>
                          <td className="p-3.5 font-mono text-espresso/70 text-[11px]">
                            {new Date(tx.timestamp).toLocaleString('id-ID')}
                          </td>
                          <td className="p-3.5 text-espresso/80 uppercase tracking-wide font-medium">
                            {tx.cashierName}
                          </td>
                          <td className="p-3.5 text-caramel font-semibold">
                            {tx.customerName || 'Walk-in Patron'}
                          </td>
                          <td className="p-3.5 text-center font-mono text-espresso font-bold">
                            {tx.items.reduce((acc, c) => acc + c.quantity, 0)} items
                          </td>
                          <td className="p-3.5 text-right font-mono font-bold text-espresso">
                            {formatCurrency(tx.total)}
                          </td>
                          <td className="p-3.5 text-center">
                            <span
                              className={`text-[9px] font-mono font-bold border rounded-full px-2 py-0.5 uppercase block text-center ${
                                tx.status === 'SUCCESS'
                                  ? 'bg-emerald-50 text-emerald-800 border-emerald-400'
                                  : 'bg-rose-50 text-rose-800 border-rose-400'
                              }`}
                            >
                              {tx.status}
                            </span>
                          </td>
                          <td className="p-3.5 text-right flex gap-1.5 justify-end">
                            <button
                              onClick={() => setPrintingTransaction(tx)}
                              className="px-2 py-1 bg-cream hover:bg-cream-dark text-espresso font-display border border-espresso cursor-pointer rounded-sm"
                            >
                              Print
                            </button>

                            {tx.status === 'SUCCESS' ? (
                              <button
                                onClick={() => handleRefundTransaction(tx.id)}
                                className="px-2 py-1 bg-rose-50 hover:bg-rose-100 text-rose-800 font-display border border-rose-300 font-bold cursor-pointer rounded-sm"
                              >
                                Void
                              </button>
                            ) : (
                              <span className="text-[10px] text-rose-800 font-mono italic p-1 block">
                                Reversed
                              </span>
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Render Inventory Controller tab view */}
        {currentTab === 'inventory' && (
          <Inventory
            products={products}
            inventory={inventory}
            inventoryLogs={inventoryLogs}
            isOwner={isOwner}
            onRestock={handleRestock}
            onUpdateProduct={handleUpdateProduct}
            onAddProduct={handleAddProduct}
          />
        )}

        {/* Render Customer CRM and details lookup (locked of cashiers) */}
        {currentTab === 'customers' && (
          <Customers
            customers={customers}
            onAddCustomer={handleAddCustomer}
            isOwner={isOwner}
          />
        )}

        {/* Render Cashier accounts lists controller (Owner protected) */}
        {currentTab === 'employees' && (
          <Employees
            employees={usersCredentials.map(({ password, ...rest }) => rest)}
            currentUser={currentUser}
            onAddEmployee={handleAddEmployee}
            onToggleStatus={handleToggleEmployeeStatus}
            onResetPassword={handleResetEmployeePassword}
          />
        )}

        {/* Render Business analytical Dashboard reports */}
        {currentTab === 'reports' && (
          <Dashboard
            transactions={transactions}
            products={products}
            inventory={inventory}
          />
        )}
      </section>

      {/* FIXED FOOTER CREDITS */}
      <footer className="py-5 text-center border-t border-espresso/15 text-[10px] text-espresso/40 font-mono select-none">
        <span>SopoDolok Terminal POS v1.0 • Swiss Style Core • Batak Coffee Co-Op</span>
      </footer>

      {/* MODAL PRINT-VIEW OVERLAY FOR RECEIPT */}
      {printingTransaction && (
        <Receipt
          transaction={printingTransaction}
          onClose={() => setPrintingTransaction(null)}
        />
      )}
    </main>
  );
}
