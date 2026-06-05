/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { User } from '../types';
import { ShieldAlert, UserCheck, UserX, RefreshCw, KeyRound, Check, RefreshCwIcon, UserPlus, Fingerprint } from 'lucide-react';

interface EmployeesProps {
  employees: User[];
  onAddEmployee: (employee: Omit<User, 'id' | 'joinedDate'> & { password?: string }) => void;
  onToggleStatus: (id: string) => void;
  onResetPassword: (id: string, newPass: string) => void;
  currentUser: User;
}

export default function Employees({ employees, onAddEmployee, onToggleStatus, onResetPassword, currentUser }: EmployeesProps) {
  const [showAddModal, setShowAddModal] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Password reset dialogue state
  const [resettingUser, setResettingUser] = useState<User | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [passwordToast, setPasswordToast] = useState('');

  const handleAddEmployee = (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password.trim() || !fullName.trim()) {
      setErrorMsg('All fields are required.');
      return;
    }
    const exists = employees.some((emp) => emp.username.toLowerCase() === username.trim().toLowerCase());
    if (exists) {
      setErrorMsg('Username is already taken.');
      return;
    }

    onAddEmployee({
      username: username.trim().toLowerCase(),
      password: password.trim(),
      name: fullName.trim(),
      role: 'cashier',
      active: true,
    });

    setUsername('');
    setPassword('');
    setFullName('');
    setErrorMsg('');
    setShowAddModal(false);
  };

  const handleResetPasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!resettingUser || !newPassword.trim()) return;
    onResetPassword(resettingUser.id, newPassword.trim());
    setPasswordToast(`Password for [${resettingUser.name}] has been successfully reset!`);
    setResettingUser(null);
    setNewPassword('');
    setTimeout(() => setPasswordToast(''), 4000);
  };

  return (
    <div className="space-y-6">
      {/* Alert Banner */}
      <div className="bg-caramel p-4 border border-espresso grid grid-cols-1 md:grid-cols-12 gap-3 items-center shadow-[4px_4px_0px_0px_rgba(62,39,35,1)] text-cream">
        <div className="md:col-span-1 flex justify-center">
          <ShieldAlert className="w-10 h-10 stroke-[2] text-espresso" />
        </div>
        <div className="md:col-span-8 text-xs text-center md:text-left space-y-1">
          <h4 className="font-display font-black tracking-tight uppercase text-[13px] text-espresso">Owner Authority Active</h4>
          <p className="font-sans leading-relaxed text-espresso/90">
            You are logged in as **{currentUser.name} (Owner)**. Only Owner credentials can provision accounts, toggle active status, or reset credentials. Cashiers cannot self-register or view employee rosters.
          </p>
        </div>
        <div className="md:col-span-3 text-center md:text-right">
          <button
            onClick={() => setShowAddModal(true)}
            className="px-4 py-2 bg-espresso hover:bg-coffee-brown text-cream font-display font-medium text-xs rounded-sm border border-cream cursor-pointer transition-colors active:translate-y-0.5"
          >
            Create Cashier
          </button>
        </div>
      </div>

      {passwordToast && (
        <div className="p-3 bg-emerald-50 border border-emerald-300 text-emerald-800 text-xs font-semibold rounded-sm font-sans flex items-center gap-2">
          <Check className="w-4 h-4 stroke-[3]" /> {passwordToast}
        </div>
      )}

      {/* Grid listing */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {employees.map((emp) => {
          const isSelf = emp.id === currentUser.id;
          return (
            <div
              key={emp.id}
              className={`bg-cream border-2 border-espresso p-5 shadow-[4px_4px_0px_0px_rgba(62,39,35,1)] relative flex flex-col justify-between transition-opacity ${
                !emp.active ? 'opacity-65' : ''
              }`}
            >
              {/* Badge */}
              <div className="absolute top-4 right-4 flex gap-1.5 items-center">
                <span
                  className={`text-[8px] font-mono tracking-widest font-black uppercase px-2 py-0.5 border border-espresso ${
                    emp.role === 'owner' ? 'bg-caramel text-cream' : 'bg-cream-dark text-espresso'
                  }`}
                >
                  {emp.role}
                </span>
                <span
                  className={`w-2.5 h-2.5 border border-espresso rounded-full ${emp.active ? 'bg-emerald-500' : 'bg-rose-500'}`}
                  title={emp.active ? 'Active Status' : 'Inactive Status'}
                />
              </div>

              {/* Head profile */}
              <div className="space-y-1.5 pt-2">
                <span className="text-[10px] font-mono font-medium text-espresso/45 uppercase tracking-widest block">
                  Sopo Crew Account
                </span>
                <h3 className="font-display text-base font-black text-espresso tracking-tight">{emp.name}</h3>
                <div className="flex gap-1.5 items-center font-mono text-[10px] text-espresso/60">
                  <Fingerprint className="w-3.5 h-3.5 text-caramel" />
                  <span>ID: {emp.username}</span>
                </div>
              </div>

              {/* Joined */}
              <div className="border-t border-espresso/20 my-4 pt-3 space-y-2 text-[11px] text-espresso bg-cream-dark/20 p-2.5 font-sans leading-none">
                <div className="flex justify-between">
                  <span>Crew Joined</span>
                  <span className="font-mono">{new Date(emp.joinedDate).toLocaleDateString()}</span>
                </div>
                <div className="flex justify-between">
                  <span>System Authority</span>
                  <span className="font-bold text-[10px] uppercase">{emp.role === 'owner' ? 'ROOT_ACCESS' : 'POS_ACCESS'}</span>
                </div>
              </div>

              {/* Actions Footer */}
              <div className="flex gap-2.5 !mt-auto pt-1 text-xs">
                {isSelf ? (
                  <div className="w-full text-center text-espresso/45 font-mono text-[10px] italic py-1 bg-cream-dark/50 border border-dotted border-espresso/25">
                    Your active login session
                  </div>
                ) : (
                  <>
                    <button
                      onClick={() => onToggleStatus(emp.id)}
                      className={`flex-1 py-1.5 border border-espresso font-display font-bold text-[11px] uppercase transition-colors flex items-center justify-center gap-1.5 cursor-pointer ${
                        emp.active
                          ? 'bg-rose-50 text-rose-800 hover:bg-rose-100'
                          : 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                      }`}
                    >
                      {emp.active ? (
                        <>
                          <UserX className="w-3.5 h-3.5" /> Deactivate
                        </>
                      ) : (
                        <>
                          <UserCheck className="w-3.5 h-3.5" /> Enable
                        </>
                      )}
                    </button>

                    <button
                      onClick={() => setResettingUser(emp)}
                      className="flex-1 py-1.5 bg-cream hover:bg-cream-dark text-espresso font-display font-medium text-[11px] border border-espresso cursor-pointer transition-colors flex items-center justify-center gap-1.5"
                    >
                      <KeyRound className="w-3.5 h-3.5 text-caramel" /> Password
                    </button>
                  </>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Add Cashier account modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-espresso/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-cream border-2 border-espresso max-w-sm w-full p-6 shadow-[8px_8px_0px_0px_rgba(62,39,35,1)]">
            <h3 className="font-display text-base font-black text-espresso tracking-tight uppercase mb-4 border-b pb-2 border-espresso/30">
              Provision Cashier
            </h3>

            {errorMsg && (
              <div className="p-3 mb-4 bg-rose-50 border border-rose-300 text-rose-800 text-xs font-sans">
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleAddEmployee} className="space-y-4 text-xs">
              <div className="space-y-1">
                <label className="font-display font-medium text-espresso uppercase block">Full Name *</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full p-2 bg-cream border border-espresso text-espresso placeholder-espresso/45 focus:outline-none focus:ring-1 focus:ring-caramel"
                  placeholder="e.g. Soni Nababan"
                />
              </div>

              <div className="space-y-1">
                <label className="font-display font-medium text-espresso uppercase block">Username *</label>
                <input
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full p-2 bg-cream border border-espresso text-espresso placeholder-espresso/45 focus:outline-none focus:ring-1 focus:ring-caramel font-mono"
                  placeholder="e.g. cashier_soni"
                />
              </div>

              <div className="space-y-1">
                <label className="font-display font-medium text-espresso uppercase block">Login Password *</label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full p-2 bg-cream border border-espresso text-espresso placeholder-espresso/45 focus:outline-none focus:ring-1 focus:ring-caramel font-mono"
                  placeholder="Choose high-security secret"
                />
              </div>

              <div className="flex gap-2.5 pt-4">
                <button
                  type="submit"
                  className="flex-1 py-2.5 bg-caramel hover:bg-caramel-light text-cream font-display font-medium rounded-sm border border-espresso cursor-pointer active:translate-y-0.5 transition-transform"
                >
                  Confirm Provision
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowAddModal(false);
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

      {/* Password resetting modal input */}
      {resettingUser && (
        <div className="fixed inset-0 bg-espresso/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-cream border-2 border-espresso max-w-sm w-full p-6 shadow-[8px_8px_0px_0px_rgba(62,39,35,1)]">
            <h3 className="font-display text-base font-black text-espresso tracking-tight uppercase mb-1.5">
              Reset Security Code
            </h3>
            <p className="text-[11px] text-espresso/60 font-sans mb-4">
              Providing new credentials for cashier: <strong className="text-espresso">{resettingUser.name}</strong>
            </p>

            <form onSubmit={handleResetPasswordSubmit} className="space-y-4 text-xs">
              <div className="space-y-1">
                <label className="font-display font-medium text-espresso uppercase block">New Password *</label>
                <input
                  type="password"
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full p-2 bg-cream border border-espresso text-espresso placeholder-espresso/45 focus:outline-none focus:ring-1 focus:ring-caramel font-mono"
                  placeholder="Define new secret"
                />
              </div>

              <div className="flex gap-2.5 pt-4">
                <button
                  type="submit"
                  className="flex-1 py-2.5 bg-caramel hover:bg-caramel-light text-cream font-display font-medium rounded-sm border border-espresso cursor-pointer active:translate-y-0.5"
                >
                  Commit Reset
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setResettingUser(null);
                    setNewPassword('');
                  }}
                  className="flex-1 py-2.5 bg-cream hover:bg-cream-dark text-espresso font-display border border-espresso cursor-pointer transition-colors"
                >
                  Abort
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
