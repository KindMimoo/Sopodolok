/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Product, Inventory as InventoryType, InventoryLog, ProductCategory } from '../types';
import { Plus, Search, AlertTriangle, ArrowUpDown, ChevronRight, Edit2, Loader2, RefreshCw, FileText } from 'lucide-react';

interface InventoryProps {
  products: Product[];
  inventory: Record<string, InventoryType>;
  inventoryLogs: InventoryLog[];
  isOwner: boolean;
  onRestock: (productId: string, qty: number, note: string) => void;
  onUpdateProduct: (product: Product, minThreshold: number) => void;
  onAddProduct: (product: Omit<Product, 'id' | 'active'> & { minThreshold: number; initialStock: number }) => void;
}

export default function Inventory({
  products,
  inventory,
  inventoryLogs,
  isOwner,
  onRestock,
  onUpdateProduct,
  onAddProduct,
}: InventoryProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCategory, setFilterCategory] = useState<string>('all');
  const [activeTab, setActiveTab] = useState<'products' | 'logs'>('products');

  // Restock Dialog State
  const [restockProduct, setRestockProduct] = useState<Product | null>(null);
  const [restockQty, setRestockQty] = useState<number>(50);
  const [restockNote, setRestockNote] = useState('Weekly delivery check');

  // Edit Product Dialog State
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [editingThreshold, setEditingThreshold] = useState<number>(15);
  const [editPrice, setEditPrice] = useState<number>(0);
  const [editCost, setEditCost] = useState<number>(0);
  const [editName, setEditName] = useState('');
  const [editDesc, setEditDesc] = useState('');

  // Add Product Dialog State
  const [showAddForm, setShowAddForm] = useState(false);
  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newCategory, setNewCategory] = useState<ProductCategory>('coffee');
  const [newPrice, setNewPrice] = useState<number>(30000);
  const [newCost, setNewCost] = useState<number>(10000);
  const [newStock, setNewStock] = useState<number>(100);
  const [newThreshold, setNewThreshold] = useState<number>(20);
  const [newIcon, setNewIcon] = useState('☕');
  const [errorMsg, setErrorMsg] = useState('');

  const handleRestockSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!restockProduct) return;
    onRestock(restockProduct.id, restockQty, restockNote);
    setRestockProduct(null);
    setRestockNote('Weekly delivery check');
  };

  const handleUpdateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct) return;
    onUpdateProduct(
      {
        ...editingProduct,
        name: editName,
        description: editDesc,
        basePrice: editPrice,
        costPrice: editCost,
      },
      editingThreshold
    );
    setEditingProduct(null);
  };

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) {
      setErrorMsg('Product name is required.');
      return;
    }
    onAddProduct({
      name: newName,
      description: newDesc,
      category: newCategory,
      basePrice: newPrice,
      costPrice: newCost,
      image: newIcon,
      initialStock: newStock,
      minThreshold: newThreshold,
    });
    // Reset fields
    setNewName('');
    setNewDesc('');
    setNewCategory('coffee');
    setNewPrice(30000);
    setNewCost(10000);
    setNewStock(100);
    setNewThreshold(20);
    setNewIcon('☕');
    setErrorMsg('');
    setShowAddForm(false);
  };

  const handleOpenEdit = (prod: Product) => {
    if (!isOwner) return;
    setEditingProduct(prod);
    setEditName(prod.name);
    setEditDesc(prod.description);
    setEditPrice(prod.basePrice);
    setEditCost(prod.costPrice);
    setEditingThreshold(inventory[prod.id]?.minThreshold ?? 15);
  };

  const filteredProducts = products.filter((p) => {
    const matchesSearch = p.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          p.description.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = filterCategory === 'all' || p.category === filterCategory;
    return matchesSearch && matchesCategory;
  });

  // Calculate low stock items count
  const lowStockItems = products.filter((p) => {
    const stockInfo = inventory[p.id];
    return stockInfo && stockInfo.stock <= stockInfo.minThreshold;
  });

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
    }).format(val);
  };

  return (
    <div className="space-y-6">
      {/* Alert Header if low stock items exist */}
      {lowStockItems.length > 0 && (
        <div className="bg-amber-50 border-2 border-amber-600 p-4 shadow-[4px_4px_0px_0px_rgba(217,119,6,1)] flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div className="text-xs text-amber-950 font-sans space-y-1">
            <span className="font-display font-medium uppercase tracking-tight text-amber-800">
              {lowStockItems.length} Low Stock Alert Raised
            </span>
            <p className="leading-relaxed text-amber-900">
              The following custom ingredients need immediate attention: {lowStockItems.map((p) => `[${p.name}: ${inventory[p.id]?.stock} items left]`).join(', ')}. Restock of batch supplies is highly recommended as coffee hour approaches.
            </p>
          </div>
        </div>
      )}

      {/* Primary tab switcher in Swiss Grid Layout */}
      <div className="grid grid-cols-2 border-2 border-espresso bg-espresso p-1 shadow-[4px_4px_0px_0px_rgba(62,39,35,1)]">
        <button
          onClick={() => setActiveTab('products')}
          className={`py-2 text-xs font-display font-bold uppercase cursor-pointer rounded-xs transition-colors ${
            activeTab === 'products' ? 'bg-cream text-espresso' : 'bg-transparent text-cream hover:text-caramel'
          }`}
        >
          Product Warehouse & RESTOCK
        </button>
        <button
          onClick={() => setActiveTab('logs')}
          className={`py-2 text-xs font-display font-bold uppercase cursor-pointer rounded-xs transition-colors ${
            activeTab === 'logs' ? 'bg-cream text-espresso' : 'bg-transparent text-cream hover:text-caramel'
          }`}
        >
          Chronological Stock Movement Logs ({inventoryLogs.length})
        </button>
      </div>

      {activeTab === 'products' ? (
        <>
          {/* Controls Bar for warehouse search and categories */}
          <div className="flex flex-col sm:flex-row gap-3 justify-between items-stretch sm:items-center bg-cream border-2 border-espresso p-4 shadow-[4px_4px_0px_0px_rgba(62,39,35,1)]">
            <div className="relative flex-1">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Search className="h-4 w-4 text-espresso/45" />
              </span>
              <input
                type="text"
                placeholder="Lookup product by name or ingredients..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-2 bg-cream border border-espresso focus:outline-none focus:ring-1 focus:ring-caramel text-espresso placeholder-espresso/40 font-sans text-xs"
              />
            </div>

            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1.5 border border-espresso py-1.5 px-3 bg-cream-dark/40 text-xs text-espresso font-display font-medium">
                <span>Category:</span>
                <select
                  value={filterCategory}
                  onChange={(e) => setFilterCategory(e.target.value)}
                  className="bg-transparent border-none focus:outline-none"
                >
                  <option value="all">Display All</option>
                  <option value="coffee">Traditional Coffee</option>
                  <option value="signature">Sopo Signature</option>
                  <option value="non-coffee">Alt Non-Coffee</option>
                  <option value="bakery">Toba Bakeries</option>
                </select>
              </div>

              {isOwner && (
                <button
                  onClick={() => setShowAddForm(true)}
                  className="px-4 py-2 bg-espresso hover:bg-coffee-brown text-cream font-display font-medium text-xs rounded-sm border border-espresso flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Plus className="w-4 h-4" /> Add Product
                </button>
              )}
            </div>
          </div>

          {/* Product warehouse Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredProducts.map((p) => {
              const stockItem = inventory[p.id];
              const isLow = stockItem && stockItem.stock <= stockItem.minThreshold;
              return (
                <div
                  key={p.id}
                  className={`bg-cream border-2 p-5 shadow-[4px_4px_0px_0px_rgba(62,39,35,1)] flex flex-col justify-between transition-colors ${
                    isLow ? 'border-amber-600 bg-amber-50/10' : 'border-espresso'
                  }`}
                >
                  {/* Top Product Header */}
                  <div>
                    <div className="flex justify-between items-start">
                      <span className="text-2xl" role="img" aria-label={p.name}>
                        {p.image}
                      </span>
                      <span className="text-[9px] font-mono uppercase bg-cream-dark text-espresso/70 px-1.5 py-0.5 border border-espresso/25 rounded-full inline-block">
                        {p.category}
                      </span>
                    </div>

                    <div className="mt-3 space-y-1">
                      <h4 className="font-display font-black text-espresso text-[15px] leading-tight flex items-center gap-1">
                        {p.name}
                        {isLow && <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />}
                      </h4>
                      <p className="text-[11px] font-sans text-espresso/70 leading-relaxed line-clamp-2">
                        {p.description}
                      </p>
                    </div>
                  </div>

                  {/* Pricing Matrix */}
                  <div className="border-y border-espresso/25 my-4 py-2.5 grid grid-cols-2 gap-2 text-[11px] font-mono text-espresso leading-none bg-cream-dark/20 px-2">
                    <div>
                      <span className="text-[9px] text-espresso/40 uppercase block mb-1 font-sans">Retail Price</span>
                      <span className="font-bold">{formatCurrency(p.basePrice)}</span>
                    </div>
                    {isOwner ? (
                      <div>
                        <span className="text-[9px] text-espresso/40 uppercase block mb-1 font-sans">COGS Cost</span>
                        <span className="font-medium text-amber-800">{formatCurrency(p.costPrice)}</span>
                      </div>
                    ) : (
                      <div className="opacity-0.2" />
                    )}
                  </div>

                  {/* Stock status indicator */}
                  <div className="flex justify-between items-center mb-4 leading-none">
                    <span className="text-[10px] font-sans text-espresso/50">STOCK LEVEL:</span>
                    <div className="text-right">
                      <span className={`font-mono text-[14px] font-bold ${isLow ? 'text-amber-600' : 'text-espresso'}`}>
                        {stockItem?.stock ?? 0}
                      </span>
                      <span className="text-[9px] text-espresso/40 font-mono"> / {stockItem?.minThreshold ?? 15} Limit</span>
                    </div>
                  </div>

                  {/* Operations actions */}
                  <div className="flex gap-2 text-xs">
                    <button
                      onClick={() => setRestockProduct(p)}
                      className="flex-1 py-1.5 bg-caramel hover:bg-caramel-light text-cream font-display font-bold text-[11px] uppercase border border-espresso cursor-pointer transition-colors text-center shadow-[2px_2px_0px_0px_rgba(62,39,35,1)] active:translate-y-0.5"
                    >
                      Restock +
                    </button>
                    {isOwner && (
                      <button
                        onClick={() => handleOpenEdit(p)}
                        className="p-1 px-2.5 bg-cream hover:bg-cream-dark text-espresso font-display border border-espresso cursor-pointer flex items-center justify-center transition-colors"
                        title="Edit Retail Info"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </>
      ) : (
        /* Movement logs */
        <div className="bg-cream border-2 border-espresso shadow-[6px_6px_0px_0px_rgba(62,39,35,1)] overflow-hidden">
          <div className="p-4 border-b border-espresso bg-cream-dark/50 flex justify-between items-center">
            <h4 className="font-display font-medium text-espresso uppercase text-xs flex items-center gap-1.5">
              <FileText className="w-4 h-4 text-caramel" /> Real-time Warehouse Audit Log Actions
            </h4>
            <span className="text-[10px] bg-espresso text-cream px-2 py-0.5 font-mono">
              Count: {inventoryLogs.length} Records
            </span>
          </div>

          <div className="max-h-[600px] overflow-y-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-cream-dark/30 border-b border-espresso font-display uppercase tracking-wider text-espresso/70 text-[10px]">
                  <th className="p-3">Timestamp</th>
                  <th className="p-3">Ingredient Product</th>
                  <th className="p-3">Operation</th>
                  <th className="p-3 text-center">Amount Delta</th>
                  <th className="p-3">Note / Detail Log</th>
                  <th className="p-3 text-right">Performed By</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-espresso/15 font-sans text-espresso/90">
                {inventoryLogs.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="p-8 text-center text-espresso/40 italic text-xs">
                      No stock activities recorded in journals yet.
                    </td>
                  </tr>
                ) : (
                  [...inventoryLogs]
                    .sort((a, b) => b.timestamp.localeCompare(a.timestamp))
                    .map((log) => (
                      <tr key={log.id} className="hover:bg-cream-dark/20 transition-colors">
                        <td className="p-3 font-mono text-[10px] text-espresso/60">
                          {new Date(log.timestamp).toLocaleString('id-ID')}
                        </td>
                        <td className="p-3 font-semibold text-[13px]">{log.productName}</td>
                        <td className="p-3">
                          <span
                            className={`text-[9px] font-mono px-1.5 py-0.5 font-bold uppercase ${
                              log.action === 'RESTOCK'
                                ? 'bg-emerald-50 text-emerald-800 border border-emerald-400'
                                : log.action === 'SALE'
                                ? 'bg-sky-50 text-sky-800 border border-sky-300'
                                : log.action === 'REFUND'
                                ? 'bg-amber-50 text-amber-800 border border-amber-400'
                                : 'bg-rose-50 text-rose-800 border border-rose-400'
                            }`}
                          >
                            {log.action}
                          </span>
                        </td>
                        <td className="p-3 text-center font-mono font-bold leading-none">
                          <span className={log.quantity > 0 ? 'text-emerald-700' : 'text-rose-700'}>
                            {log.quantity > 0 ? `+${log.quantity}` : log.quantity}
                          </span>
                        </td>
                        <td className="p-3 font-sans italic text-espresso/80 text-[11px]">{log.note}</td>
                        <td className="p-3 text-right font-medium text-[11px]">{log.cashierName}</td>
                      </tr>
                    ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Restock Dialog Drawer */}
      {restockProduct && (
        <div className="fixed inset-0 bg-espresso/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-cream border-2 border-espresso max-w-sm w-full p-6 shadow-[8px_8px_0px_0px_rgba(62,39,35,1)]">
            <h3 className="font-display text-base font-black text-espresso tracking-tight uppercase mb-1">
              Supply Delivery Intake
            </h3>
            <p className="text-[11px] text-espresso/60 font-sans mb-4">
              Replenishing bag count for <strong className="text-espresso">[{restockProduct.name}]</strong>
            </p>

            <form onSubmit={handleRestockSubmit} className="space-y-4 text-xs">
              <div className="space-y-1">
                <label className="font-display font-medium text-espresso uppercase block">Intake Batch Count *</label>
                <input
                  type="number"
                  required
                  min="1"
                  value={restockQty}
                  onChange={(e) => setRestockQty(parseInt(e.target.value) || 0)}
                  className="w-full p-2 bg-cream border border-espresso text-espresso font-mono"
                  placeholder="e.g. 50"
                />
              </div>

              <div className="space-y-1">
                <label className="font-display font-medium text-espresso uppercase block">Delivery Audit Note *</label>
                <input
                  type="text"
                  required
                  value={restockNote}
                  onChange={(e) => setRestockNote(e.target.value)}
                  className="w-full p-2 bg-cream border border-espresso text-espresso"
                  placeholder="e.g. Received fresh delivery from Lintong Single Farm"
                />
              </div>

              <div className="flex gap-2.5 pt-4">
                <button
                  type="submit"
                  className="flex-1 py-2.5 bg-caramel hover:bg-caramel-light text-cream font-display font-bold uppercase rounded-sm border border-espresso cursor-pointer active:translate-y-0.5"
                >
                  Verify Intake
                </button>
                <button
                  type="button"
                  onClick={() => setRestockProduct(null)}
                  className="flex-1 py-2.5 bg-cream hover:bg-cream-dark text-espresso font-display border border-espresso cursor-pointer transition-colors"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Retail Info Dialog */}
      {editingProduct && (
        <div className="fixed inset-0 bg-espresso/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-cream border-2 border-espresso max-w-md w-full p-6 shadow-[8px_8px_0px_0px_rgba(62,39,35,1)] max-h-[90vh] overflow-y-auto">
            <h3 className="font-display text-base font-black text-espresso tracking-tight uppercase mb-4 border-b pb-2 border-espresso/30">
              Edit Premium Product Registry
            </h3>

            <form onSubmit={handleUpdateSubmit} className="space-y-4 text-xs">
              <div className="space-y-1">
                <label className="font-display font-medium text-espresso uppercase block">Product Name *</label>
                <input
                  type="text"
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full p-2 bg-cream border border-espresso text-espresso font-semibold"
                />
              </div>

              <div className="space-y-1">
                <label className="font-display font-medium text-espresso uppercase block">Product Description</label>
                <textarea
                  value={editDesc}
                  onChange={(e) => setEditDesc(e.target.value)}
                  rows={2}
                  className="w-full p-2 bg-cream border border-espresso text-espresso font-sans"
                />
              </div>

              <div className="grid grid-cols-2 gap-3.5">
                <div className="space-y-1">
                  <label className="font-display font-medium text-espresso uppercase block">Retail price (IDR) *</label>
                  <input
                    type="number"
                    required
                    value={editPrice}
                    onChange={(e) => setEditPrice(parseInt(e.target.value) || 0)}
                    className="w-full p-2 bg-cream border border-espresso text-espresso font-mono font-bold"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-display font-medium text-espresso uppercase block">COGS Cost Price (IDR) *</label>
                  <input
                    type="number"
                    required
                    value={editCost}
                    onChange={(e) => setEditCost(parseInt(e.target.value) || 0)}
                    className="w-full p-2 bg-cream border border-espresso text-espresso font-mono text-amber-800"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="font-display font-medium text-espresso uppercase block">Low Stock Alert Limit *</label>
                <input
                  type="number"
                  required
                  value={editingThreshold}
                  onChange={(e) => setEditingThreshold(parseInt(e.target.value) || 0)}
                  className="w-full p-2 bg-cream border border-espresso text-espresso font-mono"
                />
              </div>

              <div className="flex gap-2.5 pt-4">
                <button
                  type="submit"
                  className="flex-1 py-2.5 bg-caramel hover:bg-caramel-light text-cream font-display font-bold uppercase rounded-sm border border-espresso cursor-pointer"
                >
                  Save Modifications
                </button>
                <button
                  type="button"
                  onClick={() => setEditingProduct(null)}
                  className="flex-1 py-2.5 bg-cream hover:bg-cream-dark text-espresso font-display border border-espresso cursor-pointer transition-colors"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Product Registry Dialog Form */}
      {showAddForm && (
        <div className="fixed inset-0 bg-espresso/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-cream border-2 border-espresso max-w-md w-full p-6 shadow-[8px_8px_0px_0px_rgba(62,39,35,1)] max-h-[90vh] overflow-y-auto">
            <h3 className="font-display text-base font-black text-espresso tracking-tight uppercase mb-3 border-b pb-2 border-espresso/30">
              Inscribe New Highlands Product
            </h3>

            {errorMsg && (
              <div className="p-3 mb-4 bg-rose-50 border border-rose-300 text-rose-800 text-xs font-sans">
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleAddSubmit} className="space-y-4 text-xs">
              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-2 space-y-1">
                  <label className="font-display font-medium text-espresso uppercase block">Product Name *</label>
                  <input
                    type="text"
                    required
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    className="w-full p-2 bg-cream border border-espresso text-espresso font-semibold focus:ring-1 focus:ring-caramel"
                    placeholder="e.g. Lintong Cold Foam Shaker"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-display font-medium text-espresso uppercase block">Menu Icon *</label>
                  <select
                    value={newIcon}
                    onChange={(e) => setNewIcon(e.target.value)}
                    className="w-full p-2 bg-cream border border-espresso text-espresso text-center"
                  >
                    <option value="☕">☕ Coffee</option>
                    <option value="🍵">🍵 Matcha</option>
                    <option value="🥑">🥑 Avocado</option>
                    <option value="🍋">🍋 Tonic / Sour</option>
                    <option value="🥐">🥐 Croissant</option>
                    <option value="🥯">🥯 Bun / Bread</option>
                    <option value="🔮">🔮 Taro</option>
                    <option value="🍫">🍫 Chocolate</option>
                    <option value="🍹">🍹 Juice / Tea</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="font-display font-medium text-espresso uppercase block">Product Description / Ingredients</label>
                <input
                  type="text"
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  className="w-full p-2 bg-cream border border-espresso text-espresso font-sans"
                  placeholder="e.g. Brewed Lintong coffee beans topped with taro sweet cold foam milk."
                />
              </div>

              <div className="grid grid-cols-2 gap-3.5">
                <div className="space-y-1">
                  <label className="font-display font-medium text-espresso uppercase block">Product Category *</label>
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value as ProductCategory)}
                    className="w-full p-2 bg-cream border border-espresso text-espresso"
                  >
                    <option value="coffee">Traditional Coffee</option>
                    <option value="signature">Sopo Signature</option>
                    <option value="non-coffee">Alt Non-Coffee</option>
                    <option value="bakery">Toba Bakeries</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="font-display font-medium text-espresso uppercase block">Low Stock Alert Threshold *</label>
                  <input
                    type="number"
                    required
                    min="1"
                    value={newThreshold}
                    onChange={(e) => setNewThreshold(parseInt(e.target.value) || 0)}
                    className="w-full p-2 bg-cream border border-espresso text-espresso font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div className="space-y-1">
                  <label className="font-display font-medium text-espresso uppercase block">Retail (IDR) *</label>
                  <input
                    type="number"
                    required
                    value={newPrice}
                    onChange={(e) => setNewPrice(parseInt(e.target.value) || 0)}
                    className="w-full p-2 bg-cream border border-espresso text-espresso font-mono font-bold"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-display font-medium text-espresso uppercase block">COGS (IDR) *</label>
                  <input
                    type="number"
                    required
                    value={newCost}
                    onChange={(e) => setNewCost(parseInt(e.target.value) || 0)}
                    className="w-full p-2 bg-cream border border-espresso text-espresso font-mono text-amber-800"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-display font-medium text-espresso uppercase block">Initial Stock *</label>
                  <input
                    type="number"
                    required
                    value={newStock}
                    onChange={(e) => setNewStock(parseInt(e.target.value) || 0)}
                    className="w-full p-2 bg-cream border border-espresso text-espresso font-mono"
                  />
                </div>
              </div>

              <div className="flex gap-2.5 pt-4">
                <button
                  type="submit"
                  className="flex-1 py-2.5 bg-caramel hover:bg-caramel-light text-cream font-display font-bold uppercase rounded-sm border border-espresso cursor-pointer shadow-[2px_2px_0px_0px_rgba(62,39,35,1)] active:translate-y-0.5"
                >
                  Create Product
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowAddForm(false);
                    setErrorMsg('');
                  }}
                  className="flex-1 py-2.5 bg-cream hover:bg-cream-dark text-espresso font-display border border-espresso cursor-pointer transition-colors"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
