/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Customer } from '../types';
import { Search, UserPlus, Phone, Mail, Calendar, TrendingUp, Sparkles, Filter } from 'lucide-react';

interface CustomersProps {
  customers: Customer[];
  onAddCustomer: (customer: Omit<Customer, 'id' | 'registeredAt' | 'visits' | 'totalSpent'>) => void;
  isOwner: boolean;
}

export default function Customers({ customers, onAddCustomer, isOwner }: CustomersProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterSort, setFilterSort] = useState<'name' | 'spent' | 'visits'>('name');
  
  // Registration Form State
  const [showAddForm, setShowAddForm] = useState(false);
  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newPhone.trim()) {
      setErrorMsg('Name and Phone Number are required.');
      return;
    }
    onAddCustomer({
      name: newName,
      phone: newPhone,
      email: newEmail,
    });
    setNewName('');
    setNewPhone('');
    setNewEmail('');
    setErrorMsg('');
    setShowAddForm(false);
  };

  const filteredCustomers = customers
    .filter((c) =>
      c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.phone.includes(searchQuery) ||
      (c.email && c.email.toLowerCase().includes(searchQuery.toLowerCase()))
    )
    .sort((a, b) => {
      if (filterSort === 'spent') return b.totalSpent - a.totalSpent;
      if (filterSort === 'visits') return b.visits - a.visits;
      return a.name.localeCompare(b.name);
    });

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
    }).format(val);
  };

  // High-level CRM averages
  const totalCRMSpend = customers.reduce((acc, c) => acc + c.totalSpent, 0);
  const totalCRMVisits = customers.reduce((acc, c) => acc + c.visits, 0);
  const averageTicket = totalCRMVisits > 0 ? totalCRMSpend / totalCRMVisits : 0;

  return (
    <div className="space-y-6">
      {/* Top Banner and Stats cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-cream border-2 border-espresso p-5 shadow-[4px_4px_0px_0px_rgba(62,39,35,1)] flex flex-col justify-between">
          <div>
            <span className="text-[10px] font-mono tracking-widest text-espresso/60 uppercase block mb-1">CRM Database</span>
            <h3 className="font-display text-2xl font-bold text-espresso">{customers.length}</h3>
          </div>
          <p className="text-xs text-coffee-brown font-medium mt-3 flex items-center gap-1">
            <Sparkles className="w-3.5 h-3.5 text-caramel fill-caramel/20" /> Registered Gen Z Patrons
          </p>
        </div>

        <div className="bg-cream border-2 border-espresso p-5 shadow-[4px_4px_0px_0px_rgba(62,39,35,1)] flex flex-col justify-between">
          <div>
            <span className="text-[10px] font-mono tracking-widest text-espresso/60 uppercase block mb-1">Highlands Loyalty Revenue</span>
            <h3 className="font-display text-2xl font-bold text-caramel">{formatCurrency(totalCRMSpend)}</h3>
          </div>
          <p className="text-xs text-coffee-brown font-medium mt-3 flex items-center gap-1">
            <TrendingUp className="w-3.5 h-3.5 text-emerald-700 stroke-[2.5]" /> Total customer-linked transactions
          </p>
        </div>

        <div className="bg-cream border-2 border-espresso p-5 shadow-[4px_4px_0px_0px_rgba(62,39,35,1)] flex flex-col justify-between">
          <div>
            <span className="text-[10px] font-mono tracking-widest text-espresso/60 uppercase block mb-1">Average Sopo Ticket</span>
            <h3 className="font-display text-2xl font-bold text-espresso">{formatCurrency(averageTicket)}</h3>
          </div>
          <p className="text-xs text-coffee-brown font-medium mt-3">
            Average spent per customer visit
          </p>
        </div>
      </div>

      {/* Control bar */}
      <div className="flex flex-col sm:flex-row gap-3 justify-between items-stretch sm:items-center bg-cream border-2 border-espresso p-4 shadow-[4px_4px_0px_0px_rgba(62,39,35,1)]">
        <div className="relative flex-1">
          <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <Search className="h-4 w-4 text-espresso/55" />
          </span>
          <input
            type="text"
            placeholder="Search by name, phone or email..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-cream border border-espresso focus:outline-none focus:ring-1 focus:ring-caramel text-espresso placeholder-espresso/40 font-sans text-xs"
          />
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 border border-espresso py-1.5 px-3 bg-cream-dark/40 text-xs">
            <Filter className="w-3.5 h-3.5 text-espresso/60" />
            <select
              value={filterSort}
              onChange={(e) => setFilterSort(e.target.value as any)}
              className="bg-transparent text-espresso font-display font-medium border-none focus:outline-none"
            >
              <option value="name">Sort by: Name</option>
              <option value="spent">Sort by: High Spender</option>
              <option value="visits">Sort by: Frequency</option>
            </select>
          </div>

          <button
            onClick={() => setShowAddForm(true)}
            className="px-4 py-2 bg-espresso hover:bg-coffee-brown text-cream font-display font-medium text-xs rounded-sm border border-espresso flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <UserPlus className="w-3.5 h-3.5" /> Register Patron
          </button>
        </div>
      </div>

      {/* Customer Registry List */}
      <div className="bg-cream border-2 border-espresso shadow-[6px_6px_0px_0px_rgba(62,39,35,1)] overflow-hidden">
        <div className="overflow-x-auto text-xs">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-espresso text-cream font-display tracking-wider uppercase border-b border-espresso">
                <th className="p-3.5">Customer Name</th>
                <th className="p-3.5">Contact Detail</th>
                <th className="p-3.5">Registered</th>
                <th className="p-3.5 text-center">Visits</th>
                <th className="p-3.5 text-right">Total Spent</th>
                <th className="p-3.5 text-right">Avg / Visit</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-espresso/20">
              {filteredCustomers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-espresso/50 font-sans italic">
                    No registered customers found matching "{searchQuery}".
                  </td>
                </tr>
              ) : (
                filteredCustomers.map((cust) => {
                  const avg = cust.visits > 0 ? cust.totalSpent / cust.visits : 0;
                  return (
                    <tr key={cust.id} className="hover:bg-cream-dark/30 transition-colors font-sans">
                      <td className="p-3.5">
                        <div className="font-display font-bold text-espresso text-[13px]">{cust.name}</div>
                        <span className="text-[9px] font-mono text-espresso/45 uppercase bg-cream-dark px-1.5 py-0.5 mt-1 inline-block">ID: {cust.id}</span>
                      </td>
                      <td className="p-3.5 space-y-1">
                        <div className="flex items-center gap-1.5 text-espresso/80 font-mono text-[11px]">
                          <Phone className="w-3 h-3 text-caramel" /> {cust.phone}
                        </div>
                        {cust.email && (
                          <div className="flex items-center gap-1.5 text-espresso/60 text-[11px]">
                            <Mail className="w-3 h-3 text-espresso/40" /> {cust.email}
                          </div>
                        )}
                      </td>
                      <td className="p-3.5 text-espresso/70">
                        <div className="flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 text-espresso/40" />
                          {new Date(cust.registeredAt).toLocaleDateString('id-ID', { year: 'numeric', month: 'short', day: 'numeric' })}
                        </div>
                      </td>
                      <td className="p-3.5 text-center">
                        <span className="inline-block py-0.5 px-2 bg-cream-dark border border-espresso/20 rounded-full font-mono font-bold text-espresso">
                          {cust.visits}
                        </span>
                      </td>
                      <td className="p-3.5 text-right font-mono font-bold text-espresso">
                        {formatCurrency(cust.totalSpent)}
                      </td>
                      <td className="p-3.5 text-right font-mono text-caramel font-semibold">
                        {formatCurrency(avg)}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Registration Modal Dialog */}
      {showAddForm && (
        <div className="fixed inset-0 bg-espresso/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-cream border-2 border-espresso max-w-md w-full p-6 shadow-[8px_8px_0px_0px_rgba(62,39,35,1)]">
            <h3 className="font-display text-lg font-bold text-espresso tracking-tight uppercase mb-4 border-b pb-2 border-espresso/30">
              Register New Patron
            </h3>

            {errorMsg && (
              <div className="p-3 mb-4 bg-rose-50 border border-rose-300 text-rose-800 text-xs font-sans">
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleRegister} className="space-y-4 text-xs">
              <div className="space-y-1">
                <label className="font-display font-medium text-espresso uppercase block">Full Name *</label>
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="w-full p-2 bg-cream border border-espresso text-espresso placeholder-espresso/45 focus:outline-none focus:ring-1 focus:ring-caramel"
                  placeholder="e.g. Samuel Sitorus"
                />
              </div>

              <div className="space-y-1">
                <label className="font-display font-medium text-espresso uppercase block">Phone Number *</label>
                <input
                  type="text"
                  required
                  value={newPhone}
                  onChange={(e) => setNewPhone(e.target.value)}
                  className="w-full p-2 bg-cream border border-espresso text-espresso placeholder-espresso/45 focus:outline-none focus:ring-1 focus:ring-caramel font-mono"
                  placeholder="e.g. 08123456789"
                />
              </div>

              <div className="space-y-1">
                <label className="font-display font-medium text-espresso uppercase block">Email Address (Optional)</label>
                <input
                  type="email"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  className="w-full p-2 bg-cream border border-espresso text-espresso placeholder-espresso/45 focus:outline-none focus:ring-1 focus:ring-caramel font-sans"
                  placeholder="e.g. samuel@gmail.com"
                />
              </div>

              <div className="flex gap-2.5 pt-4">
                <button
                  type="submit"
                  className="flex-1 py-2.5 bg-caramel hover:bg-caramel-light text-cream font-display font-medium rounded-sm border border-espresso cursor-pointer active:translate-y-0.5 transition-transform"
                >
                  Register Patron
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
