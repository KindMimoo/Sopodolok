/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import { Product, TransactionItem, Voucher, Customer, SizeOption, TempOption, AddOnOption, User } from '../types';
import { ShoppingCart, Search, UserMinus, Plus, Minus, Trash2, Tag, Percent, QrCode, CreditCard, DollarSign, Wallet, CheckCircle, Sparkles, AlertCircle } from 'lucide-react';

interface POSProps {
  products: Product[];
  inventory: Record<string, { stock: number; minThreshold: number }>;
  vouchers: Voucher[];
  customers: Customer[];
  currentUser: User;
  onCheckoutComplete: (transactionData: {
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
  }) => void;
}

const PREMIUM_ADDONS: AddOnOption[] = [
  { name: 'Oat Milk', price: 6000 },
  { name: 'Extra Espresso Shot', price: 5000 },
  { name: 'Caramel Syrup', price: 4000 },
];

export default function POS({ products, inventory, vouchers, customers, currentUser, onCheckoutComplete }: POSProps) {
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [productSearch, setProductSearch] = useState('');

  // Cart State using complete modifier detail
  const [cart, setCart] = useState<{
    uniqueId: string; // Hash of product + variants
    product: Product;
    size: SizeOption;
    temperature: TempOption;
    selectedAddOns: AddOnOption[];
    quantity: number;
    unitPrice: number;
  }[]>([]);

  // Attached Customer loyalty
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [customerSearchQuery, setCustomerSearchQuery] = useState('');
  const [showCustomerSelector, setShowCustomerSelector] = useState(false);

  // Active Variant Modifier choosing modal
  const [activeConfigProduct, setActiveConfigProduct] = useState<Product | null>(null);
  const [cfgSize, setCfgSize] = useState<SizeOption>('M');
  const [cfgTemp, setCfgTemp] = useState<TempOption>('Iced');
  const [cfgAddons, setCfgAddons] = useState<AddOnOption[]>([]);

  // Voucher state
  const [voucherCodeInput, setVoucherCodeInput] = useState('');
  const [appliedVoucher, setAppliedVoucher] = useState<Voucher | null>(null);
  const [voucherError, setVoucherError] = useState('');

  // Payment UI state
  const [paymentMethod, setPaymentMethod] = useState<'CASH' | 'QRIS' | 'CARD'>('CASH');
  const [cashReceived, setCashReceived] = useState<number>(0);
  const [paymentStep, setPaymentStep] = useState<'idle' | 'processing' | 'success'>('idle');

  const filteredProducts = products.filter((p) => {
    const matchesCategory = activeCategory === 'all' || p.category === activeCategory;
    const matchesSearch = p.name.toLowerCase().includes(productSearch.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  // Calculate pricing for currently configured item in variant modal
  const calculateConfiguredPrice = () => {
    if (!activeConfigProduct) return 0;
    let price = activeConfigProduct.basePrice;
    
    // Sizing adjustments
    if (cfgSize === 'S') price -= 3000;
    if (cfgSize === 'L') price += 4000;

    // Add-ons sums
    const addonsCost = cfgAddons.reduce((sum, add) => sum + add.price, 0);
    return price + addonsCost;
  };

  const handleOpenConfigModal = (prod: Product) => {
    const stockInfo = inventory[prod.id];
    // Block if completely out of stock
    if (stockInfo && stockInfo.stock <= 0) {
      alert(`[${prod.name}] is currently OUT of stock! Please restock from the warehouse.`);
      return;
    }
    setActiveConfigProduct(prod);
    setCfgSize('M');
    // Desserts/bakery don't need temperature options
    setCfgTemp(prod.category === 'bakery' ? 'None' : 'Iced');
    setCfgAddons([]);
  };

  const toggleCfgAddon = (addon: AddOnOption) => {
    if (cfgAddons.some((a) => a.name === addon.name)) {
      setCfgAddons(cfgAddons.filter((a) => a.name !== addon.name));
    } else {
      setCfgAddons([...cfgAddons, addon]);
    }
  };

  const handleConfirmAddToCart = () => {
    if (!activeConfigProduct) return;
    const unitPrice = calculateConfiguredPrice();
    const addOnNames = cfgAddons.map((a) => a.name);

    // Build a unique key to combine matching items with identical variants
    const uniqueId = `${activeConfigProduct.id}-${cfgSize}-${cfgTemp}-${addOnNames.sort().join('-')}`;

    const existingIndex = cart.findIndex((i) => i.uniqueId === uniqueId);
    if (existingIndex > -1) {
      const updated = [...cart];
      updated[existingIndex].quantity += 1;
      setCart(updated);
    } else {
      setCart([
        ...cart,
        {
          uniqueId,
          product: activeConfigProduct,
          size: cfgSize,
          temperature: cfgTemp,
          selectedAddOns: cfgAddons,
          quantity: 1,
          unitPrice,
        },
      ]);
    }

    setActiveConfigProduct(null);
  };

  const updateCartItemQty = (uniqueId: string, delta: number) => {
    const updated = cart
      .map((item) => {
        if (item.uniqueId === uniqueId) {
          const nextQty = item.quantity + delta;
          return { ...item, quantity: nextQty };
        }
        return item;
      })
      .filter((item) => item.quantity > 0);
    setCart(updated);
  };

  // Pricing calculations
  const cartSubtotal = cart.reduce((acc, item) => acc + item.unitPrice * item.quantity, 0);

  // Apply Voucher Discounts
  let discountAmount = 0;
  if (appliedVoucher) {
    if (cartSubtotal >= appliedVoucher.minPurchase) {
      if (appliedVoucher.discountType === 'fixed') {
        discountAmount = appliedVoucher.discountValue;
      } else {
        discountAmount = Math.round((cartSubtotal * appliedVoucher.discountValue) / 100);
      }
    } else {
      // Auto disqualify voucher if subtotal drops
      setAppliedVoucher(null);
    }
  }

  const taxAmount = Math.round((cartSubtotal - discountAmount) * 0.1);
  const cartTotal = Math.max(0, cartSubtotal - discountAmount + taxAmount);

  const applyVoucherCode = () => {
    setVoucherError('');
    if (!voucherCodeInput.trim()) return;

    const voucher = vouchers.find((v) => v.code.toUpperCase() === voucherCodeInput.trim().toUpperCase());
    
    if (!voucher) {
      setVoucherError('Voucher code not found.');
      return;
    }
    if (!voucher.active) {
      setVoucherError('Voucher is currently deactivated.');
      return;
    }
    if (cartSubtotal < voucher.minPurchase) {
      setVoucherError(`Minimum purchase requirement is ${new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(voucher.minPurchase)}.`);
      return;
    }

    setAppliedVoucher(voucher);
    setVoucherCodeInput('');
  };

  const removeVoucher = () => {
    setAppliedVoucher(null);
  };

  const handleDenominationClick = (val: number) => {
    setCashReceived(val);
  };

  // Check out actions
  const handleProceedCheckout = () => {
    if (cart.length === 0) return;
    setPaymentStep('idle');
    setCashReceived(cartTotal);
    setPaymentStep('processing');

    if (paymentMethod === 'CASH') {
      // Immediate CASH success
      setTimeout(() => {
        setPaymentStep('success');
      }, 300);
    } else {
      // Simulating terminal approvals (QRIS/Card)
      setTimeout(() => {
        setPaymentStep('success');
      }, 1500);
    }
  };

  const handleFinalizeTransactionCompleted = () => {
    // Compile and post data
    const transactionItemsLog = cart.map((item) => ({
      productId: item.product.id,
      productName: item.product.name,
      size: item.size,
      temperature: item.temperature,
      addOns: item.selectedAddOns.map((a) => a.name),
      unitPrice: item.unitPrice,
      costPrice: item.product.costPrice,
      quantity: item.quantity,
      totalPrice: item.unitPrice * item.quantity,
    }));

    onCheckoutComplete({
      items: transactionItemsLog,
      subtotal: cartSubtotal,
      voucherCode: appliedVoucher?.code,
      discountAmount,
      taxAmount,
      total: cartTotal,
      paymentMethod,
      paymentAmountReceived: paymentMethod === 'CASH' ? cashReceived : cartTotal,
      changeAmount: paymentMethod === 'CASH' ? Math.max(0, cashReceived - cartTotal) : 0,
      customerId: selectedCustomer?.id,
      customerName: selectedCustomer?.name,
    });

    // Reset components state
    setCart([]);
    setSelectedCustomer(null);
    setAppliedVoucher(null);
    setPaymentStep('idle');
  };

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
    }).format(val);
  };

  // Search filtered listing customers for attach
  const filteredCustomers = customers.filter(
    (c) =>
      c.name.toLowerCase().includes(customerSearchQuery.toLowerCase()) ||
      c.phone.includes(customerSearchQuery)
  );

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch min-h-[calc(100vh-160px)]">
      {/* LEFT BLOCK: MENU DIRECTORY (Col 7) */}
      <div className="xl:col-span-8 space-y-4 flex flex-col justify-between">
        
        {/* Header toolbar inputs and category buttons */}
        <div className="bg-cream border-2 border-espresso p-4 shadow-[4px_4px_0px_0px_rgba(62,39,35,1)] space-y-3">
          <div className="relative">
            <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Search className="h-4 w-4 text-espresso/45" />
            </span>
            <input
              type="text"
              placeholder="Search coffee or baked goods..."
              value={productSearch}
              onChange={(e) => setProductSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-cream border border-espresso focus:outline-none focus:ring-1 focus:ring-caramel text-espresso placeholder-espresso/40 font-sans text-xs"
            />
          </div>

          {/* Categories select row with Swiss tabs style */}
          <div className="flex flex-wrap gap-2">
            {[
              { id: 'all', label: 'ALL SIPS & BITES' },
              { id: 'coffee', label: 'TRADITIONAL' },
              { id: 'signature', label: 'SOPO SIGNATURE' },
              { id: 'non-coffee', label: 'ALT BREWS' },
              { id: 'bakery', label: 'TOBA BAKERY' },
            ].map((cat) => (
              <button
                key={cat.id}
                onClick={() => setActiveCategory(cat.id)}
                className={`px-3 py-1.5 text-[10px] font-display font-medium uppercase border cursor-pointer transition-all ${
                  activeCategory === cat.id
                    ? 'bg-espresso text-cream border-espresso font-semibold'
                    : 'bg-cream text-espresso border-espresso/30 hover:border-espresso'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>

        {/* Dynamic products catalog container */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 flex-1 overflow-y-auto max-h-[640px] pr-1.5">
          {filteredProducts.map((p) => {
            const stockInfo = inventory[p.id];
            const isOutOfStock = stockInfo && stockInfo.stock <= 0;
            const isLow = stockInfo && stockInfo.stock <= stockInfo.minThreshold;

            return (
              <button
                key={p.id}
                onClick={() => handleOpenConfigModal(p)}
                disabled={isOutOfStock}
                className={`bg-cream border-2 p-4 text-left shadow-[3px_3px_0px_0px_rgba(62,39,35,1)] flex flex-col justify-between transition-all select-none hover:translate-y-[-2px] hover:shadow-[5px_5px_0px_0px_rgba(62,39,35,1)] cursor-pointer active:translate-y-[1px] h-40 ${
                  isOutOfStock
                    ? 'opacity-40 border-dashed border-espresso/20 bg-cream/50 cursor-not-allowed'
                    : isLow
                    ? 'border-amber-600'
                    : 'border-espresso'
                }`}
              >
                <div className="w-full">
                  <div className="flex justify-between items-center leading-none">
                    <span className="text-xl" role="img" aria-label={p.name}>{p.image}</span>
                    <span className="text-[9px] font-mono uppercase bg-cream-dark px-1.5 py-0.5 border border-espresso/20 leading-none">
                      {p.category}
                    </span>
                  </div>

                  <div className="mt-3.5 space-y-1">
                    <h4 className="font-display font-black text-espresso text-xs uppercase leading-tight line-clamp-1">
                      {p.name}
                    </h4>
                    <p className="text-[10px] text-espresso/60 leading-tight font-sans line-clamp-2">
                      {p.description}
                    </p>
                  </div>
                </div>

                <div className="w-full flex justify-between items-center pt-2 mt-2 border-t border-espresso/15">
                  <span className="font-mono text-xs font-black text-espresso">
                    {formatCurrency(p.basePrice)}
                  </span>
                  <span className={`text-[8px] font-mono ${isOutOfStock ? 'text-rose-600' : isLow ? 'text-amber-600 font-semibold' : 'text-espresso/45'}`}>
                    {isOutOfStock ? 'OUT OF STOCK' : `STOCK: ${stockInfo?.stock ?? 0}`}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* RIGHT BLOCK: CART & TICKET DRAWER (Col 5) */}
      <div className="xl:col-span-4 bg-cream border-2 border-espresso shadow-[6px_6px_0px_0px_rgba(62,39,35,1)] flex flex-col justify-between h-full">
        {/* Cart Header info */}
        <div className="p-4 border-b-2 border-espresso bg-cream-dark flex justify-between items-center leading-none">
          <div className="flex items-center gap-2">
            <ShoppingCart className="w-4 h-4 text-caramel" />
            <span className="font-display font-medium uppercase tracking-tight text-espresso text-xs">
              Cart Ticket
            </span>
          </div>
          <span className="text-[10px] bg-espresso text-cream font-mono px-2 py-0.5 rounded-xs">
            Items: {cart.reduce((s, c) => s + c.quantity, 0)}
          </span>
        </div>

        {/* CRM Loyalty customer selector bar */}
        <div className="p-3 border-b border-espresso bg-cream-dark/30 flex justify-between items-center">
          {selectedCustomer ? (
            <div className="flex justify-between items-center w-full">
              <div className="text-xs">
                <span className="text-[8px] font-mono text-espresso/50 uppercase block leading-none mb-0.5">Linked Patron</span>
                <span className="font-display font-bold text-caramel uppercase">{selectedCustomer.name}</span>
                <span className="font-mono text-[9px] text-espresso/60 ml-2">({selectedCustomer.phone})</span>
              </div>
              <button
                onClick={() => setSelectedCustomer(null)}
                className="text-[9px] font-mono font-bold text-rose-700 bg-rose-50 border border-rose-300 px-1.5 py-0.5 hover:bg-rose-100 uppercase transition-colors rounded-xs"
                title="Unlink Customer"
              >
                Unlink
              </button>
            </div>
          ) : (
            <button
              onClick={() => setShowCustomerSelector(true)}
              className="text-xs w-full text-center py-1.5 border border-dashed border-espresso/30 bg-cream/20 font-display font-medium text-espresso/65 uppercase hover:bg-cream hover:border-espresso transition-all duration-150 flex items-center justify-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Attach Registered CRM Customer
            </button>
          )}
        </div>

        {/* Cart items list directory */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3 min-h-[180px] max-h-[280px]">
          {cart.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-6">
              <span className="text-3xl text-espresso/30">☕</span>
              <p className="font-sans italic text-espresso/45 text-xs mt-2">
                Cart is currently empty.<br />Select a product beverage above to configure.
              </p>
            </div>
          ) : (
            cart.map((item) => (
              <div key={item.uniqueId} className="border-b border-espresso/15 pb-2.5 flex justify-between items-start gap-2">
                <div className="flex-1 space-y-1">
                  <div className="flex justify-between items-start">
                    <span className="font-display font-black text-espresso text-xs uppercase leading-tight pr-1">
                      {item.product.name}
                    </span>
                    <span className="font-mono text-[11px] font-bold text-espresso shrink-0">
                      {formatCurrency(item.unitPrice * item.quantity)}
                    </span>
                  </div>

                  {/* Size and Temp description labels */}
                  <div className="text-[9px] text-espresso/60 flex flex-wrap gap-1 mt-0.5 leading-none font-sans">
                    <span className="bg-cream-dark/60 font-semibold px-1 py-[1px] uppercase border border-espresso/10 rounded-sm">
                      {item.size}
                    </span>
                    {item.temperature !== 'None' && (
                      <span className="bg-cream-dark/60 px-1 py-[1px] uppercase border border-espresso/10 rounded-sm font-medium">
                        {item.temperature}
                      </span>
                    )}
                  </div>

                  {/* Add-ons logs */}
                  {item.selectedAddOns.length > 0 && (
                    <div className="text-[9px] text-caramel flex flex-wrap gap-0.5 mt-0.5 font-sans leading-none font-medium">
                      + {item.selectedAddOns.map(a => a.name).join(', ')}
                    </div>
                  )}
                </div>

                {/* Counter units modifier */}
                <div className="flex items-center gap-1.5 shrink-0 ml-1.5">
                  <button
                    onClick={() => updateCartItemQty(item.uniqueId, -1)}
                    className="p-1 border border-espresso hover:bg-cream-dark text-espresso transition-colors rounded-xs cursor-pointer"
                  >
                    <Minus className="w-3 h-3" />
                  </button>
                  <span className="font-mono text-xs font-bold text-espresso w-4 text-center">
                    {item.quantity}
                  </span>
                  <button
                    onClick={() => updateCartItemQty(item.uniqueId, 1)}
                    className="p-1 border border-espresso hover:bg-cream-dark text-espresso transition-colors rounded-xs cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Voucher Apply Coupon Box */}
        <div className="p-3 bg-cream-dark/40 border-t border-espresso text-xs space-y-2">
          {appliedVoucher ? (
            <div className="flex justify-between items-center bg-emerald-50 text-emerald-800 p-2 border border-emerald-300 font-sans font-semibold rounded-xs">
              <div className="flex items-center gap-1.5 leading-none">
                <Tag className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                <div className="text-[11px]">
                  Applied: <span className="font-mono font-bold">{appliedVoucher.code}</span>
                  <span className="text-[9px] block text-emerald-600 leading-none mt-0.5 font-normal">
                    {appliedVoucher.discountType === 'fixed'
                      ? `-${formatCurrency(appliedVoucher.discountValue)}`
                      : `-${appliedVoucher.discountValue}%`}
                  </span>
                </div>
              </div>
              <button
                onClick={removeVoucher}
                className="text-rose-700 hover:text-rose-900 font-bold uppercase text-[9px] bg-white border border-rose-300 px-1 rounded-sm"
              >
                Clear
              </button>
            </div>
          ) : (
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Apply coupon code..."
                value={voucherCodeInput}
                onChange={(e) => setVoucherCodeInput(e.target.value.toUpperCase())}
                className="flex-1 bg-cream border border-espresso px-2.5 py-1.5 placeholder-espresso/40 text-xs text-espresso focus:outline-none focus:ring-1 focus:ring-caramel font-mono"
              />
              <button
                onClick={applyVoucherCode}
                className="px-3 bg-espresso hover:bg-coffee-brown text-cream font-display font-medium text-xs border border-espresso cursor-pointer active:translate-y-0.5 rounded-sm"
              >
                Apply
              </button>
            </div>
          )}
          {voucherError && <p className="text-[10px] text-rose-700 italic font-medium leading-none">{voucherError}</p>}
        </div>

        {/* FINANCIAL CALCULATION SECTION */}
        <div className="p-4 border-t-2 border-espresso space-y-2 bg-cream-dark/20 text-xs font-mono">
          <div className="flex justify-between text-espresso leading-none">
            <span>Subtotal:</span>
            <span>{formatCurrency(cartSubtotal)}</span>
          </div>

          {discountAmount > 0 && (
            <div className="flex justify-between text-rose-700 font-semibold leading-none">
              <span>Discounts Applied:</span>
              <span>-{formatCurrency(discountAmount)}</span>
            </div>
          )}

          <div className="flex justify-between text-espresso/60 leading-none text-[10px]">
            <span>Tax (10% standard VAT):</span>
            <span>{formatCurrency(taxAmount)}</span>
          </div>

          <div className="h-0.5 border-t border-dashed border-espresso/30 my-1" />

          <div className="flex justify-between items-center">
            <span className="font-display text-xs font-semibold uppercase text-espresso leading-none">GRAND TOTAL</span>
            <span className="font-mono text-base font-black text-caramel">
              {formatCurrency(cartTotal)}
            </span>
          </div>
        </div>

        {/* PAYMENT CHANNELS SELECTOR */}
        <div className="p-3 border-t border-espresso grid grid-cols-3 gap-1.5 bg-cream shadow-inner">
          <button
            type="button"
            onClick={() => {
              setPaymentMethod('CASH');
              setPaymentStep('idle');
            }}
            className={`py-2 text-[10px] font-display font-bold uppercase transition-all rounded-xs border cursor-pointer flex flex-col items-center gap-1 ${
              paymentMethod === 'CASH'
                ? 'bg-espresso text-cream border-espresso'
                : 'bg-cream text-espresso border-espresso/20 hover:border-espresso/60'
            }`}
          >
            <DollarSign className="w-3.5 h-3.5 text-caramel" /> Cash payment
          </button>

          <button
            type="button"
            onClick={() => {
              setPaymentMethod('QRIS');
              setPaymentStep('idle');
            }}
            className={`py-2 text-[10px] font-display font-bold uppercase transition-all rounded-xs border cursor-pointer flex flex-col items-center gap-1 ${
              paymentMethod === 'QRIS'
                ? 'bg-espresso text-cream border-espresso'
                : 'bg-cream text-espresso border-espresso/20 hover:border-espresso/60'
            }`}
          >
            <QrCode className="w-3.5 h-3.5 text-caramel" /> QRIS Scan
          </button>

          <button
            type="button"
            onClick={() => {
              setPaymentMethod('CARD');
              setPaymentStep('idle');
            }}
            className={`py-2 text-[10px] font-display font-bold uppercase transition-all rounded-xs border cursor-pointer flex flex-col items-center gap-1 ${
              paymentMethod === 'CARD'
                ? 'bg-espresso text-cream border-espresso'
                : 'bg-cream text-espresso border-espresso/20 hover:border-espresso/60'
            }`}
          >
            <CreditCard className="w-3.5 h-3.5 text-caramel" /> Card swipe
          </button>
        </div>

        {/* Cash payment specific inputs: tenders & fast changes */}
        {paymentMethod === 'CASH' && cartSubtotal > 0 && (
          <div className="p-3 bg-cream-dark/50 border-t border-espresso space-y-2">
            <div className="flex justify-between items-center text-xs">
              <span className="font-display text-[10px] font-medium text-espresso uppercase">Cash Tendered:</span>
              <input
                type="number"
                value={cashReceived || ''}
                onChange={(e) => setCashReceived(parseInt(e.target.value) || 0)}
                className="w-32 bg-cream border border-espresso px-2 py-1 text-right font-mono font-bold text-espresso focus:outline-none focus:ring-1 focus:ring-caramel"
              />
            </div>

            {/* Fast denomination buttons */}
            <div className="flex justify-between gap-1 text-[10px] font-mono">
              {[50000, 100000, 150000, 200000].map((denom) => (
                <button
                  key={denom}
                  type="button"
                  onClick={() => handleDenominationClick(denom)}
                  className="flex-1 py-1 bg-cream hover:bg-cream-dark border border-espresso text-espresso font-bold cursor-pointer rounded-sm"
                >
                  {denom / 1000}k
                </button>
              ))}
            </div>

            {/* Realtime Change Return indicator */}
            {cashReceived >= cartTotal && (
              <div className="flex justify-between items-center text-[10px] font-bold text-emerald-800 bg-emerald-50 border border-emerald-300 p-1.5 leading-none">
                <span>CHANGE TO RETURN:</span>
                <span className="font-mono text-xs">{formatCurrency(cashReceived - cartTotal)}</span>
              </div>
            )}
          </div>
        )}

        {/* SUBMIT CHECKOUT ACTION BAR */}
        <div className="p-4 border-t-2 border-espresso bg-espresso select-none">
          <button
            onClick={handleProceedCheckout}
            disabled={cart.length === 0 || (paymentMethod === 'CASH' && cashReceived < cartTotal)}
            className={`w-full py-3.5 text-cream font-display font-black text-xs uppercase tracking-wider rounded-xs cursor-pointer shadow-[2px_2px_0px_0px_rgba(194,139,82,1)] active:translate-y-0.5 transition-transform flex items-center justify-center gap-2 ${
              cart.length === 0 || (paymentMethod === 'CASH' && cashReceived < cartTotal)
                ? 'bg-espresso/50 text-cream/40 border border-cream/20 cursor-not-allowed shadow-none active:translate-y-0'
                : 'bg-caramel hover:bg-caramel-light border border-espresso'
            }`}
          >
            <ShoppingCart className="w-4 h-4" /> Finalize Checkout • {formatCurrency(cartTotal)}
          </button>
        </div>
      </div>

      {/* MODAL DIALOGS AND POPUPS */}

      {/* 1. PRODUCT VARIANT CONFIG SELECTION MODAL */}
      {activeConfigProduct && (
        <div className="fixed inset-0 bg-espresso/50 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-cream border-2 border-espresso max-w-sm w-full p-6 shadow-[10px_10px_0px_0px_rgba(62,39,35,1)] flex flex-col justify-between max-h-[90vh] overflow-y-auto">
            
            {/* Modal Heading Product */}
            <div className="flex justify-between items-start border-b pb-3 border-espresso/30">
              <div className="flex items-center gap-2.5">
                <span className="text-3xl">{activeConfigProduct.image}</span>
                <div>
                  <h3 className="font-display font-black text-espresso text-[15px] uppercase tracking-tight">
                    {activeConfigProduct.name}
                  </h3>
                  <span className="text-[9px] font-mono uppercase bg-cream-dark px-2 border border-espresso/20">
                    {activeConfigProduct.category}
                  </span>
                </div>
              </div>
              <button
                onClick={() => setActiveConfigProduct(null)}
                className="text-espresso/50 hover:text-espresso font-semibold font-mono"
              >
                ✕
              </button>
            </div>

            {/* Config options */}
            <div className="space-y-4 py-4 text-xs">
              
              {/* SIZE OPTIONS */}
              <div className="space-y-1.5">
                <span className="font-display font-bold uppercase tracking-wider text-[10px] text-espresso/60 block">
                  Sizing Selection
                </span>
                <div className="grid grid-cols-3 gap-1.5">
                  {(['S', 'M', 'L'] as SizeOption[]).map((sz) => (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => setCfgSize(sz)}
                      className={`py-2 font-display text-xs font-bold uppercase border cursor-pointer ${
                        cfgSize === sz
                          ? 'bg-espresso text-cream border-espresso font-semibold'
                          : 'bg-cream text-espresso border-espresso/25 hover:border-espresso'
                      }`}
                    >
                      {sz} {sz === 'S' ? '(-3k)' : sz === 'L' ? '(+4k)' : '(Base)'}
                    </button>
                  ))}
                </div>
              </div>

              {/* TEMPERATURE OPTIONS (Only visible if not Bakery) */}
              {activeConfigProduct.category !== 'bakery' && (
                <div className="space-y-1.5">
                  <span className="font-display font-bold uppercase tracking-wider text-[10px] text-espresso/60 block">
                    Temperature Config
                  </span>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(['Hot', 'Iced'] as TempOption[]).map((temp) => (
                      <button
                        key={temp}
                        type="button"
                        onClick={() => setCfgTemp(temp)}
                        className={`py-2 font-display text-xs font-bold uppercase border cursor-pointer ${
                          cfgTemp === temp
                            ? 'bg-espresso text-cream border-espresso font-semibold'
                            : 'bg-cream text-espresso border-espresso/25 hover:border-espresso'
                        }`}
                      >
                        {temp}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Sopo premium add-ons choices */}
              {activeConfigProduct.category !== 'bakery' && (
                <div className="space-y-2">
                  <span className="font-display font-bold uppercase tracking-wider text-[10px] text-espresso/60 block">
                    Highlands Add-on Modifiers
                  </span>
                  <div className="space-y-1.5">
                    {PREMIUM_ADDONS.map((addon) => {
                      const selected = cfgAddons.some((a) => a.name === addon.name);
                      return (
                        <button
                          key={addon.name}
                          type="button"
                          onClick={() => toggleCfgAddon(addon)}
                          className={`w-full py-2.5 px-3 text-left border cursor-pointer transition-all flex justify-between items-center ${
                            selected
                              ? 'bg-cream-dark text-espresso border-espresso'
                              : 'bg-cream text-espresso/70 border-espresso/20 hover:border-espresso/45'
                          }`}
                        >
                          <div className="flex items-center gap-1.5 font-sans">
                            <input
                              type="checkbox"
                              checked={selected}
                              readOnly
                              className="accent-caramel border-espresso"
                            />
                            <span className="font-semibold text-[11px] leading-tight">{addon.name}</span>
                          </div>
                          <span className="font-mono text-[10px] font-bold">+{formatCurrency(addon.price)}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Displaying compiled retail item final cost */}
              <div className="border-t border-dashed border-espresso/35 pt-3 flex justify-between items-center">
                <span className="font-sans text-[10px] text-espresso/50">COMPILED PRICE:</span>
                <span className="font-mono text-base font-black text-caramel">
                  {formatCurrency(calculateConfiguredPrice())}
                </span>
              </div>
            </div>

            {/* Actions modal footer */}
            <div className="pt-2 flex gap-2">
              <button
                type="button"
                onClick={handleConfirmAddToCart}
                className="flex-[2] py-2.5 bg-caramel hover:bg-caramel-light text-cream font-display font-bold uppercase border border-espresso cursor-pointer transition-colors shadow-[2px_2px_0px_0px_rgba(62,39,35,1)] active:translate-y-0.5"
              >
                Assemble in Cart
              </button>
              <button
                type="button"
                onClick={() => setActiveConfigProduct(null)}
                className="flex-1 py-2.5 bg-cream hover:bg-cream-dark text-espresso font-display border border-espresso cursor-pointer transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 2. CUSTOMER CRM LINK SELECTOR MODAL */}
      {showCustomerSelector && (
        <div className="fixed inset-0 bg-espresso/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-cream border-2 border-espresso max-w-sm w-full p-6 shadow-[8px_8px_0px_0px_rgba(62,39,35,1)] flex flex-col">
            <h3 className="font-display text-base font-black text-espresso tracking-tight uppercase mb-3 border-b pb-2 border-espresso/30">
              Link Registered Patron
            </h3>

            {/* Search Input bar */}
            <div className="relative mb-3 text-xs">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Search className="h-3.5 w-3.5 text-espresso/45" />
              </span>
              <input
                type="text"
                placeholder="Search phone number or names..."
                value={customerSearchQuery}
                onChange={(e) => setCustomerSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-1.5 bg-cream border border-espresso focus:outline-none text-espresso placeholder-espresso/45 font-sans text-xs font-medium"
              />
            </div>

            {/* Customers selection scroll list */}
            <div className="max-h-56 overflow-y-auto space-y-1.5 py-1 flex-1">
              {filteredCustomers.length === 0 ? (
                <p className="text-center italic text-espresso/40 font-sans text-xs py-4">
                  No patrons match query details
                </p>
              ) : (
                filteredCustomers.map((cust) => (
                  <button
                    key={cust.id}
                    onClick={() => {
                      setSelectedCustomer(cust);
                      setShowCustomerSelector(false);
                      setCustomerSearchQuery('');
                    }}
                    className="w-full text-left p-2 bg-cream hover:bg-cream-dark border border-espresso/20 hover:border-espresso cursor-pointer rounded-xs flex justify-between items-center transition-all leading-none"
                  >
                    <div>
                      <div className="font-display font-medium text-espresso text-[11px] uppercase tracking-wide">
                        {cust.name}
                      </div>
                      <span className="font-mono text-[9px] text-espresso/50 mt-1 block">Phone: {cust.phone}</span>
                    </div>
                    <span className="text-[8px] bg-espresso text-cream font-mono px-1.5 py-0.5 uppercase">
                      Select
                    </span>
                  </button>
                ))
              )}
            </div>

            <button
              onClick={() => {
                setShowCustomerSelector(false);
                setCustomerSearchQuery('');
              }}
              className="mt-4 py-2 bg-cream-dark hover:bg-cream hover:text-rose-800 text-espresso font-display font-medium text-xs border border-espresso transition-colors uppercase block cursor-pointer"
            >
              Close Lookup Drawer
            </button>
          </div>
        </div>
      )}

      {/* 3. SIMULATED CHECKOUT PROCESSING & TERMINAL POPUP */}
      {paymentStep !== 'idle' && (
        <div className="fixed inset-0 bg-espresso/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-cream border-2 border-espresso max-w-sm w-full p-6 shadow-[10px_10px_0px_0px_rgba(62,39,35,1)] text-center space-y-5">
            
            {paymentStep === 'processing' ? (
              <>
                {paymentMethod === 'QRIS' && (
                  <div className="space-y-4">
                    <span className="font-display font-black text-espresso text-xs tracking-wider uppercase block">
                      Awaiting QRIS Scan Authorize
                    </span>
                    <div className="w-48 h-48 mx-auto bg-white border border-espresso p-3 flex flex-col justify-center items-center shadow-inner relative group">
                      {/* Generates a High Fidelity Mock QR Grid */}
                      <div className="grid grid-cols-6 gap-[2px] w-full h-full p-2">
                        {[...Array(36)].map((_, i) => (
                          <div
                            key={i}
                            className={`border border-white ${(i % 2 === 0 || i % 7 === 0 || i < 7 || i > 28) ? 'bg-espresso' : 'bg-white'}`}
                          />
                        ))}
                      </div>
                      <div className="absolute inset-0 bg-espresso/10 flex items-center justify-center" />
                    </div>
                    <p className="font-mono text-[10px] text-espresso/60 leading-tight">
                      CUSTOMER SCANS QR WITH BANKING APP<br />
                      Grand sum: <span className="font-bold text-caramel">{formatCurrency(cartTotal)}</span>
                    </p>
                    {/* Simulated Scanner validation triggers */}
                    <button
                      onClick={() => setPaymentStep('success')}
                      className="w-full py-2 bg-caramel hover:bg-caramel-light text-cream font-display font-medium text-xs rounded-xs border border-espresso cursor-pointer uppercase transition-colors"
                    >
                      Authorize Simulated QRIS Scan ✅
                    </button>
                  </div>
                )}

                {paymentMethod === 'CARD' && (
                  <div className="space-y-4">
                    <span className="font-display font-black text-espresso text-xs uppercase block">
                      Awaiting Card swipe Reader
                    </span>
                    <div className="py-8 flex flex-col items-center">
                      <CreditCard className="w-16 h-16 text-caramel animate-pulse" />
                      <span className="text-[10px] font-mono tracking-widest text-[#9e764a] mt-4 block">INSERT / SWIPE TERMINAL</span>
                    </div>
                    <p className="font-sans text-xs text-espresso/70 leading-normal">
                      Directing <span className="font-bold font-mono">{formatCurrency(cartTotal)}</span> to bank clearance gateway.
                    </p>
                    <button
                      onClick={() => setPaymentStep('success')}
                      className="w-full py-2 bg-caramel hover:bg-caramel-light text-cream font-display font-medium text-xs rounded-xs border border-espresso cursor-pointer uppercase transition-colors"
                    >
                      Simulate Reader Confirmation check
                    </button>
                  </div>
                )}

                {paymentMethod === 'CASH' && (
                  <div className="py-6 flex flex-col items-center">
                    <div className="w-10 h-10 border-4 border-caramel border-t-transparent rounded-full animate-spin" />
                    <span className="text-[11px] font-mono font-medium text-espresso/50 uppercase mt-4 block">COMBUSTING CHECK LEDGER...</span>
                  </div>
                )}
              </>
            ) : (
              /* Success Stage */
              <div className="space-y-4 py-2">
                <CheckCircle className="w-14 h-14 text-emerald-700 mx-auto stroke-[2.5]" />
                <div className="space-y-1">
                  <h3 className="font-display font-black text-espresso text-base uppercase leading-tight">
                    Transaction Completed
                  </h3>
                  <p className="text-[11px] font-sans text-espresso/60 leading-normal">
                    Stock levels depleted, loyalty logs adjusted, checkout bills completed successfully.
                  </p>
                </div>

                {/* Return cash detail if Cash payment */}
                {paymentMethod === 'CASH' && cashReceived > cartTotal && (
                  <div className="p-3 bg-cream-dark border border-dashed border-espresso/30 rounded-xs space-y-1">
                    <span className="text-[9px] text-espresso/50 font-mono block uppercase">Cash Tender Change Return:</span>
                    <span className="font-mono text-base font-black text-emerald-800 tracking-tight block leading-none">
                      {formatCurrency(cashReceived - cartTotal)}
                    </span>
                  </div>
                )}

                <button
                  onClick={handleFinalizeTransactionCompleted}
                  className="w-full py-2.5 bg-espresso hover:bg-coffee-brown text-cream font-display font-bold uppercase rounded-sm border border-espresso cursor-pointer active:translate-y-0.5"
                >
                  Generate invoice receipt 📄
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
