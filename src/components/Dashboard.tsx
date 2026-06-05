/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import { Transaction, Product } from '../types';
import {
  TrendingUp,
  DollarSign,
  Coffee,
  AlertOctagon,
  ArrowRight,
  Download,
  Printer,
  Calendar,
  Layers,
  Sparkles,
  PieChart as PieIcon,
  HelpCircle,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  Legend,
} from 'recharts';

interface DashboardProps {
  transactions: Transaction[];
  products: Product[];
  inventory: Record<string, { stock: number; minThreshold: number }>;
}

export default function Dashboard({ transactions, products, inventory }: DashboardProps) {
  const [reportPeriod, setReportPeriod] = useState<'daily' | 'monthly' | 'yearly'>('monthly');

  // Filter only active, non-refunded transactions for the reports
  const activeTransactions = transactions.filter((tx) => tx.status === 'SUCCESS');

  // Today's Date Calculation (Mock Base: 2026-06-05)
  const todayStr = '2026-06-05';

  // 1. TODAY'S REVENUE
  const todayRevenue = activeTransactions
    .filter((tx) => tx.timestamp.startsWith(todayStr))
    .reduce((acc, tx) => acc + tx.total, 0);

  // 2. NUMBER OF TRANSACTIONS (Today)
  const todayTxCount = activeTransactions.filter((tx) => tx.timestamp.startsWith(todayStr)).length;

  // 3. BEST SELLING PRODUCT
  // Count product item frequencies
  const productQuantities: Record<string, { name: string; qty: number; revenue: number; profit: number }> = {};
  
  // Initialize with all products
  products.forEach((p) => {
    productQuantities[p.id] = { name: p.name, qty: 0, revenue: 0, profit: 0 };
  });

  activeTransactions.forEach((tx) => {
    tx.items.forEach((item) => {
      if (productQuantities[item.productId]) {
        productQuantities[item.productId].qty += item.quantity;
        productQuantities[item.productId].revenue += item.totalPrice;
        // Profit = selling price - cost price
        // item has costPrice, let's use: quantity * (unitPrice - costPrice)
        const profit = item.totalPrice - (item.quantity * item.costPrice);
        productQuantities[item.productId].profit += profit;
      }
    });
  });

  const productStatsList = Object.entries(productQuantities).map(([id, val]) => ({
    id,
    ...val,
  }));

  const bestSellingProduct = [...productStatsList].sort((a, b) => b.qty - a.qty)[0] || { name: 'None', qty: 0 };

  // 4. LOW STOCK PRODUCTS
  const lowStockCount = products.filter((p) => {
    const stockInfo = inventory[p.id];
    return stockInfo && stockInfo.stock <= stockInfo.minThreshold;
  }).length;

  // Totals for general summary
  const totalRevenueAllTime = activeTransactions.reduce((acc, tx) => acc + tx.total, 0);
  const totalProfitAllTime = activeTransactions.reduce((acc, tx) => {
    const cost = tx.items.reduce((sum, item) => sum + item.quantity * item.costPrice, 0);
    // Profit = Total (Grand sum) minus cost
    // Let's deduct discount proportionally or calculate net item profits plus tax details
    const salesValue = tx.subtotal - tx.discountAmount;
    return acc + (salesValue - cost);
  }, 0);

  // --- RECHARTS CHART DATA COMPILATION ---

  // 1. Revenue Trends (last 7 days/dates)
  // Let's capture the days with sales and sort them
  const salesByDate: Record<string, number> = {};
  activeTransactions.forEach((tx) => {
    const d = tx.timestamp.split('T')[0];
    salesByDate[d] = (salesByDate[d] || 0) + tx.total;
  });

  const revenueTrendData = Object.entries(salesByDate)
    .map(([date, amount]) => ({
      date: new Date(date).toLocaleDateString('id-ID', { month: 'short', day: 'numeric' }),
      amount,
      rawDate: date,
    }))
    .sort((a, b) => a.rawDate.localeCompare(b.rawDate));

  // 2. Category Share Chart
  const categoryRevenue: Record<string, number> = {
    signature: 0,
    coffee: 0,
    'non-coffee': 0,
    bakery: 0,
  };

  activeTransactions.forEach((tx) => {
    tx.items.forEach((it) => {
      const prod = products.find((p) => p.id === it.productId);
      const cat = prod ? prod.category : 'coffee';
      categoryRevenue[cat] = (categoryRevenue[cat] || 0) + it.totalPrice;
    });
  });

  const categoryChartData = Object.entries(categoryRevenue).map(([name, value]) => ({
    name: name.toUpperCase(),
    value,
  }));

  // Swiss style aesthetic palettes (Coffee variations with sharp gray)
  const COFFEE_COLORS = ['#3E2723', '#4E342E', '#C28B52', '#DFB58C', '#EAE3D5'];

  // 3. Payment Method Distribution
  const paymentDistribution: Record<string, number> = {
    CASH: 0,
    QRIS: 0,
    CARD: 0,
  };

  activeTransactions.forEach((tx) => {
    paymentDistribution[tx.paymentMethod] = (paymentDistribution[tx.paymentMethod] || 0) + tx.total;
  });

  const paymentChartData = Object.entries(paymentDistribution).map(([name, value]) => ({
    name,
    value,
  }));

  // CSV Export Method (Excel compliant)
  const exportToExcel = () => {
    const headers = [
      'Invoice Number',
      'Timestamp',
      'Cashier Name',
      'Customer',
      'Subtotal (IDR)',
      'Discounts Applied (IDR)',
      'Tax 10% (IDR)',
      'Grand Total (IDR)',
      'Payment Method',
      'Status',
    ];

    const rows = activeTransactions.map((tx) => [
      tx.invoiceNumber,
      tx.timestamp,
      tx.cashierName,
      tx.customerName || 'Walk-In',
      tx.subtotal,
      tx.discountAmount,
      tx.taxAmount,
      tx.total,
      tx.paymentMethod,
      tx.status,
    ]);

    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [headers.join(','), ...rows.map((e) => e.map((val) => `"${val}"`).join(','))].join('\n');

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `SopoDolok_POS_Sales_${reportPeriod}_${todayStr}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Brief PDF report print triggers
  const triggerPrintReport = () => {
    window.print();
  };

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
    }).format(val);
  };

  return (
    <div className="space-y-6">
      {/* 4 CORE KPI METRIC CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1 */}
        <div className="bg-cream border-2 border-espresso p-5 shadow-[4px_4px_0px_0px_rgba(62,39,35,1)] flex flex-col justify-between">
          <div>
            <span className="text-[9px] font-mono tracking-widest text-espresso/50 uppercase block mb-1">
              Today's Revenue
            </span>
            <h3 className="font-display text-xl font-bold text-espresso">{formatCurrency(todayRevenue)}</h3>
          </div>
          <div className="text-[10px] text-coffee-brown font-medium mt-4 flex items-center gap-1">
            <TrendingUp className="w-3.5 h-3.5 text-caramel" />
            <span>Based on {todayTxCount} checks today</span>
          </div>
        </div>

        {/* KPI 2 */}
        <div className="bg-cream border-2 border-espresso p-5 shadow-[4px_4px_0px_0px_rgba(62,39,35,1)] flex flex-col justify-between">
          <div>
            <span className="text-[9px] font-mono tracking-widest text-espresso/50 uppercase block mb-1">
              Check volume
            </span>
            <h3 className="font-display text-xl font-bold text-espresso">{todayTxCount} Transactions</h3>
          </div>
          <p className="text-[10px] text-coffee-brown mt-4 leading-none">
            Refreshed daily ledger status
          </p>
        </div>

        {/* KPI 3 */}
        <div className="bg-cream border-2 border-espresso p-5 shadow-[4px_4px_0px_0px_rgba(62,39,35,1)] flex flex-col justify-between">
          <div>
            <span className="text-[9px] font-mono tracking-widest text-espresso/50 uppercase block mb-1">
              Best Seller
            </span>
            <h3 className="font-display text-sm font-bold text-caramel line-clamp-1 uppercase leading-snug">
              {bestSellingProduct.name}
            </h3>
          </div>
          <div className="text-[10px] text-coffee-brown mt-3 flex justify-between items-center">
            <span>Vol. Sold</span>
            <span className="font-mono font-bold bg-cream-dark px-2 py-0.5 border border-espresso/25">
              {bestSellingProduct.qty} Units
            </span>
          </div>
        </div>

        {/* KPI 4 */}
        <div className="bg-cream border-2 p-5 shadow-[4px_4px_0px_0px_rgba(62,39,35,1)] flex flex-col justify-between transition-colors duration-150 border-espresso bg-cream">
          <div>
            <span className="text-[9px] font-mono tracking-widest text-espresso/50 uppercase block mb-1">
              Restock Warning
            </span>
            <h3 className={`font-display text-xl font-bold ${lowStockCount > 0 ? 'text-amber-700' : 'text-espresso'}`}>
              {lowStockCount} Products
            </h3>
          </div>
          <p className="text-[10px] text-coffee-brown mt-4">
            Items under minimum threshold
          </p>
        </div>
      </div>

      {/* Control row for Reports categories and period switcher */}
      <div className="flex flex-col md:flex-row gap-4 justify-between items-stretch md:items-center bg-cream border-2 border-espresso p-4 shadow-[4px_4px_0px_0px_rgba(62,39,35,1)]">
        {/* Period selection */}
        <div className="flex gap-2 p-1 bg-cream-dark border border-espresso self-start">
          {(['daily', 'monthly', 'yearly'] as const).map((period) => (
            <button
              key={period}
              onClick={() => setReportPeriod(period)}
              className={`px-3 py-1.5 text-[10px] font-display font-medium uppercase transition-all tracking-wider cursor-pointer ${
                reportPeriod === period ? 'bg-espresso text-cream' : 'text-espresso hover:text-caramel'
              }`}
            >
              {period} Report
            </button>
          ))}
        </div>

        {/* Excel/PDF Exports buttons */}
        <div className="flex items-center gap-2.5">
          <button
            onClick={exportToExcel}
            className="px-4 py-2 bg-cream-dark hover:bg-cream border border-espresso text-espresso font-display font-medium text-xs rounded-sm flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-caramel" /> Export to Excel (CSV)
          </button>
          <button
            onClick={triggerPrintReport}
            className="px-4 py-2 bg-espresso hover:bg-coffee-brown text-cream font-display font-medium text-xs rounded-sm border border-espresso flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" /> Print Summary Brief
          </button>
        </div>
      </div>

      {/* CHARTS CONTAINER GRID */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* BIG CHART: Revenue Trend over time (AreaChart) */}
        <div className="lg:col-span-2 bg-cream border-2 border-espresso p-5 shadow-[4px_4px_0px_0px_rgba(62,39,35,1)] flex flex-col justify-between">
          <div>
            <span className="text-[10px] font-mono tracking-widest text-espresso/50 uppercase block mb-1">
              Sales analytics
            </span>
            <h4 className="font-display font-bold text-espresso text-base uppercase">Revenue Generation Trend</h4>
          </div>

          <div className="h-64 mt-4 text-xs font-mono">
            {revenueTrendData.length === 0 ? (
              <div className="h-full flex items-center justify-center italic text-espresso/40">
                Data unavailable for display
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={revenueTrendData}>
                  <defs>
                    <linearGradient id="colorAmt" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#C28B52" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#C28B52" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#EAE3D5" />
                  <XAxis dataKey="date" stroke="#3E2723" />
                  <YAxis
                    stroke="#3E2723"
                    tickFormatter={(tick) => `${tick / 1000}k`}
                  />
                  <Tooltip
                    formatter={(val) => [formatCurrency(val as number), 'Revenue']}
                    contentStyle={{ backgroundColor: '#F5F1EA', border: '1px solid #3E2723', fontFamily: 'Inter' }}
                  />
                  <Area type="monotone" dataKey="amount" stroke="#C28B52" strokeWidth={2.5} fillOpacity={1} fill="url(#colorAmt)" />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* PIE CHART: Category Distribution */}
        <div className="bg-cream border-2 border-espresso p-5 shadow-[4px_4px_0px_0px_rgba(62,39,35,1)] flex flex-col justify-between">
          <div>
            <span className="text-[10px] font-mono tracking-widest text-espresso/50 uppercase block mb-1 text-center">
              Product Category
            </span>
            <h4 className="font-display font-bold text-espresso text-base uppercase text-center">Category Sales Distribution</h4>
          </div>

          <div className="h-44 mt-4 relative text-xs">
            {categoryChartData.every((c) => c.value === 0) ? (
              <div className="h-full flex items-center justify-center italic text-espresso/45">
                No categorical sales logged
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryChartData}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={70}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {categoryChartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COFFEE_COLORS[index % COFFEE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(val) => formatCurrency(val as number)} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>

          {/* Color labels */}
          <div className="grid grid-cols-2 gap-2 text-[9px] font-mono text-espresso mt-3">
            {categoryChartData.map((item, index) => (
              <div key={item.name} className="flex items-center gap-1.5 bg-cream-dark/30 p-1 border border-espresso/15">
                <span
                  className="w-2.5 h-2.5 shrink-0"
                  style={{ backgroundColor: COFFEE_COLORS[index % COFFEE_COLORS.length] }}
                />
                <span className="truncate">{item.name}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* BAR CHART: Payment Splits */}
        <div className="bg-cream border-2 border-espresso p-5 shadow-[4px_4px_0px_0px_rgba(62,39,35,1)] flex flex-col justify-between">
          <div>
            <span className="text-[10px] font-mono tracking-widest text-espresso/50 uppercase block mb-1">
              Gateway Stats
            </span>
            <h4 className="font-display font-bold text-espresso text-sm uppercase">Payment Methods Split</h4>
          </div>

          <div className="h-44 mt-4 text-xs font-mono">
            {paymentChartData.every((c) => c.value === 0) ? (
              <div className="h-full flex items-center justify-center italic text-espresso/45">
                Zero gate records
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={paymentChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#EAE3D5" />
                  <XAxis dataKey="name" stroke="#3E2723" />
                  <YAxis stroke="#3E2723" tickFormatter={(tick) => `${tick / 1000}k`} />
                  <Tooltip formatter={(val) => formatCurrency(val as number)} />
                  <Bar dataKey="value" fill="#C28B52">
                    {paymentChartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COFFEE_COLORS[(index + 1) % COFFEE_COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* TABLE: Best Seller Details and product pricing performance */}
        <div className="lg:col-span-2 bg-cream border-2 border-espresso p-5 shadow-[4px_4px_0px_0px_rgba(62,39,35,1)] flex flex-col justify-between">
          <div>
            <span className="text-[10px] font-mono tracking-widest text-espresso/50 uppercase block mb-1">
              Ledger Rankings
            </span>
            <h4 className="font-display font-bold text-espresso text-sm uppercase">Menu Item Performance Index</h4>
          </div>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs text-espresso">
              <thead>
                <tr className="bg-cream-dark border-b border-espresso font-display uppercase tracking-wider text-[9px] text-espresso/70">
                  <th className="p-2">Inscribed Product</th>
                  <th className="p-2 text-center">Volume Sold</th>
                  <th className="p-2 text-right">Sum Revenue</th>
                  <th className="p-2 text-right">COGS Margin Profit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-espresso/15 font-sans text-espresso/90">
                {productStatsList
                  .sort((a, b) => b.qty - a.qty)
                  .slice(0, 4)
                  .map((stat, i) => (
                    <tr key={stat.id} className="hover:bg-cream-dark/20 transition-colors">
                      <td className="p-2 flex items-center gap-1.5 font-semibold text-[13px]">
                        <span className="text-[10px] font-mono font-bold bg-espresso text-cream px-1.5 py-0.5 rounded-sm">
                          #{i + 1}
                        </span>
                        {stat.name}
                      </td>
                      <td className="p-2 text-center font-mono font-bold text-[13px]">
                        {stat.qty} units
                      </td>
                      <td className="p-2 text-right font-mono font-semibold">
                        {formatCurrency(stat.revenue)}
                      </td>
                      <td className="p-2 text-right font-mono font-bold text-caramel">
                        {formatCurrency(stat.profit)}
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* COMPACT PRINTABLE SUMMARY SHEET */}
      <div className="hidden" id="receipt-print-area">
        <div className="p-8 bg-white text-espresso font-mono text-xs space-y-6">
          <div className="text-center space-y-1">
            <h2 className="text-xl font-bold uppercase tracking-tight">SOPO DOLOK ANALYSIS BRIEF</h2>
            <p className="text-[10px] uppercase">BALIGE HIGH-ALTITUDE COFFEE SHOP</p>
            <p className="text-[9px]">Generated on: {new Date().toLocaleString('id-ID')}</p>
          </div>

          <div className="border-t border-b border-espresso py-4 space-y-2">
            <div className="flex justify-between font-bold">
              <span>REPORT CADENCE:</span>
              <span className="uppercase">{reportPeriod}</span>
            </div>
            <div className="flex justify-between">
              <span>ALL TIME GROSS REVENUE:</span>
              <span>{formatCurrency(totalRevenueAllTime)}</span>
            </div>
            <div className="flex justify-between">
              <span>ALL TIME NET COGS PROFIT:</span>
              <span>{formatCurrency(totalProfitAllTime)}</span>
            </div>
            <div className="flex justify-between">
              <span>TOTAL ORDER CODES LINKED:</span>
              <span>{activeTransactions.length} items</span>
            </div>
          </div>

          <div>
            <span className="font-bold uppercase block mb-2 border-b">TOP PERFORMING SPECIALTY MENU:</span>
            <table className="w-full text-left text-[11px]">
              <thead>
                <tr className="border-b">
                  <th>Product</th>
                  <th className="text-center">Qty</th>
                  <th className="text-right">Revenue</th>
                </tr>
              </thead>
              <tbody>
                {productStatsList
                  .sort((a, b) => b.qty - a.qty)
                  .slice(0, 5)
                  .map((p) => (
                    <tr key={p.id}>
                      <td className="py-1">{p.name}</td>
                      <td className="py-1 text-center">{p.qty}</td>
                      <td className="py-1 text-right">{formatCurrency(p.revenue)}</td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>

          <div className="text-center text-[10px] text-espresso/70 pt-8 border-t border-dashed">
            <span>SopoDolok Management Brief • Root Sign Albert Nainggolan</span>
          </div>
        </div>
      </div>
    </div>
  );
}
