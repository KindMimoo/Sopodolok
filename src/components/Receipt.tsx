/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Transaction } from '../types';
import { Printer, X, Check } from 'lucide-react';

interface ReceiptProps {
  transaction: Transaction;
  onClose: () => void;
}

export default function Receipt({ transaction, onClose }: ReceiptProps) {
  const handlePrint = () => {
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
    <div className="fixed inset-0 bg-espresso/60 backdrop-blur-sm flex items-center justify-center p-4 z-50 overflow-y-auto">
      <div className="bg-cream border-2 border-espresso max-w-sm w-full font-mono text-xs shadow-[8px_8px_0px_0px_rgba(62,39,35,1)] flex flex-col max-h-[90vh]">
        {/* Header Options */}
        <div className="p-4 border-b-2 border-espresso flex justify-between items-center bg-cream-dark">
          <span className="font-display font-semibold tracking-wider uppercase text-espresso text-sm flex items-center gap-1.5">
            <Check className="w-4 h-4 text-caramel stroke-[3]" /> Sales Completed
          </span>
          <button
            onClick={onClose}
            className="text-espresso hover:text-caramel p-1 transition-colors"
            title="Close modal"
          >
            <X className="w-4.5 h-4.5" />
          </button>
        </div>

        {/* Printable Ticket Receipt */}
        <div className="flex-1 overflow-y-auto p-6" id="receipt-print-area">
          <div className="text-center space-y-1 mb-6">
            <h1 className="font-display text-xl font-bold tracking-tight text-espresso uppercase">SopoDolok</h1>
            <p className="text-[10px] text-coffee-brown tracking-widest uppercase">Highlands Coffee Culture</p>
            <div className="h-0.5 border-t border-dashed border-espresso/40 my-2" />
            <p className="text-[10px] text-espresso/80 font-sans leading-tight">
              Jl. Sopo Dolok No.14, Balige<br />
              Kawasan Danau Toba, Sumatera Utara
            </p>
          </div>

          {/* Ticket Metadata */}
          <div className="space-y-1 mb-4 text-[11px] text-espresso border-b pb-3 border-dashed border-espresso/30">
            <div className="flex justify-between">
              <span>INVOICE:</span>
              <span className="font-bold">{transaction.invoiceNumber}</span>
            </div>
            <div className="flex justify-between">
              <span>DATE:</span>
              <span>{new Date(transaction.timestamp).toLocaleString('id-ID')}</span>
            </div>
            <div className="flex justify-between">
              <span>CASHIER:</span>
              <span className="uppercase">{transaction.cashierName}</span>
            </div>
            {transaction.customerName && (
              <div className="flex justify-between text-caramel font-medium">
                <span>CUSTOMER:</span>
                <span className="uppercase">{transaction.customerName}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span>STATUS:</span>
              <span className={`font-bold uppercase ${transaction.status === 'SUCCESS' ? 'text-emerald-700' : 'text-rose-700'}`}>
                {transaction.status}
              </span>
            </div>
          </div>

          {/* Items Purchased */}
          <table className="w-full text-left mb-4 text-[11px] border-b border-dashed border-espresso/30 pb-3 block">
            <thead className="w-full border-b border-espresso/20 pb-1 mb-1 block">
              <tr className="flex justify-between w-full">
                <th className="font-medium text-espresso/60 flex-[2]">ITEM</th>
                <th className="font-medium text-espresso/60 flex-1 text-center">QTY</th>
                <th className="font-medium text-espresso/60 flex-[1.2] text-right">TOTAL</th>
              </tr>
            </thead>
            <tbody className="w-full block space-y-2 mt-2 max-h-[220px] overflow-y-auto">
              {transaction.items.map((item) => (
                <tr key={item.id} className="flex justify-between w-full items-start">
                  <td className="flex-[2] text-espresso pr-1">
                    <span className="font-semibold block">{item.productName}</span>
                    {/* Size and Temp */}
                    <div className="text-[9px] text-espresso/60 flex flex-wrap gap-1 mt-0.5 leading-none font-sans">
                      <span>[{item.size}]</span>
                      {item.temperature !== 'None' && <span>• {item.temperature}</span>}
                    </div>
                    {/* Add-ons */}
                    {item.addOns.length > 0 && (
                      <div className="text-[9px] text-caramel flex flex-wrap gap-1 mt-0.5 font-sans">
                        + {item.addOns.join(', ')}
                      </div>
                    )}
                  </td>
                  <td className="flex-1 text-center text-espresso">
                    {item.quantity} × <span className="text-[9px] block text-espresso/60">{formatCurrency(item.unitPrice)}</span>
                  </td>
                  <td className="flex-[1.2] text-right text-espresso font-semibold">
                    {formatCurrency(item.totalPrice)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Financial calculations */}
          <div className="space-y-1.5 text-[11px] text-espresso mb-6">
            <div className="flex justify-between">
              <span>SUBTOTAL</span>
              <span>{formatCurrency(transaction.subtotal)}</span>
            </div>
            {transaction.discountAmount > 0 && (
              <div className="flex justify-between text-rose-700 font-medium">
                <span>DISCOUNT {transaction.voucherCode ? `(${transaction.voucherCode})` : ''}</span>
                <span>-{formatCurrency(transaction.discountAmount)}</span>
              </div>
            )}
            <div className="flex justify-between text-espresso/70 text-[10px]">
              <span>TAX (10%)</span>
              <span>{formatCurrency(transaction.taxAmount)}</span>
            </div>
            <div className="h-0.5 border-t border-dashed border-espresso/30 my-1" />
            <div className="flex justify-between font-bold text-sm">
              <span>GRAND TOTAL</span>
              <span className="text-caramel">{formatCurrency(transaction.total)}</span>
            </div>
            <div className="h-0.5 border-t border-dashed border-espresso/30 my-1" />
            <div className="flex justify-between">
              <span>PAYMENT ({transaction.paymentMethod})</span>
              <span>{formatCurrency(transaction.total)}</span>
            </div>
            <div className="flex justify-between">
              <span>TENDERED</span>
              <span>{formatCurrency(transaction.paymentAmountReceived)}</span>
            </div>
            <div className="flex justify-between">
              <span>CHANGE</span>
              <span>{formatCurrency(transaction.changeAmount)}</span>
            </div>
          </div>

          {/* Batak thank you and barcode spacer */}
          <div className="text-center space-y-2 mt-4 border-t border-dashed border-espresso/30 pt-4">
            <span className="font-display font-semibold tracking-widest text-espresso uppercase block text-[13px]">
              MAULIATE!
            </span>
            <p className="text-[9px] text-espresso/70 leading-normal font-sans">
              Thank you for sipping Sumatran Highlands roots at SopoDolok.<br />
              Follow our community @sopodolok.coffee
            </p>
            {/* Minimalist Grid Pattern Code simulating a Barcode */}
            <div className="pt-2 flex flex-col items-center">
              <div className="w-36 h-6 flex gap-[2px] items-stretch justify-center overflow-hidden opacity-60">
                {[...Array(24)].map((_, i) => (
                  <div
                    key={i}
                    className="bg-espresso"
                    style={{ width: `${(i % 3 === 0 ? 3 : i % 5 === 0 ? 1 : 2)}px` }}
                  />
                ))}
              </div>
              <span className="text-[8px] text-espresso/40 mt-1 uppercase">POS-TX-{transaction.id}</span>
            </div>
          </div>
        </div>

        {/* Action Controls */}
        <div className="p-4 border-t-2 border-espresso bg-espresso flex gap-2.5">
          <button
            onClick={handlePrint}
            className="flex-1 py-2.5 bg-caramel hover:bg-caramel-light text-cream font-display font-medium rounded-sm border border-espresso cursor-pointer flex items-center justify-center gap-1.5 active:translate-y-0.5 transition-transform"
          >
            <Printer className="w-4 h-4" /> Print Receipt
          </button>
          <button
            onClick={onClose}
            className="flex-1 py-2.5 bg-cream hover:bg-cream-dark text-espresso font-display font-medium rounded-sm border border-espresso cursor-pointer transition-colors"
          >
            Dismiss
          </button>
        </div>
      </div>
    </div>
  );
}
