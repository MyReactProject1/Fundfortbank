import React, { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import Navbar from '../components/Navbar';
import { useNavigate } from 'react-router-dom';

const formatMoney = (amount, currency = 'USD') =>
  new Intl.NumberFormat(undefined, { style: 'currency', currency: currency || 'USD' })
    .format(Number(amount || 0));

export default function UserDashboard() {
  const navigate = useNavigate();
  const [profile, setProfile] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [activeTab, setActiveTab] = useState('home');
  const [txFilter, setTxFilter] = useState('all'); // 'all' | 'credit' | 'debit'
  const [txSearch, setTxSearch] = useState('');
  const [restriction, setRestriction] = useState(null);
  const [isImpersonating, setIsImpersonating] = useState(false);

  // Transfer Modal state
  const [showTransfer, setShowTransfer] = useState(false);
  const [transferForm, setTransferForm] = useState({
    account_id: '',
    amount: '',
    description: '',
    password: ''
  });
  const [recipientLookup, setRecipientLookup] = useState({ loading: false, name: '', error: '' });
  const [transferLoading, setTransferLoading] = useState(false);
  const [transferError, setTransferError] = useState('');

  // Receipt Modal state
  const [activeReceipt, setActiveReceipt] = useState(null);

  // Basic Profile Edit state
  const [editForm, setEditForm] = useState({ full_name: '', phone: '', address: '' });
  const [editLoading, setEditLoading] = useState(false);
  const [editMessage, setEditMessage] = useState({ type: '', text: '' });

  // Change Password state
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwLoading, setPwLoading] = useState(false);
  const [pwMessage, setPwMessage] = useState({ type: '', text: '' });

  useEffect(() => {
    const init = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        navigate('/');
        return;
      }

      const impersonatedId = localStorage.getItem('impersonated_customer_id');
      if (impersonatedId) {
        const { data: adminRow } = await supabase
          .from('admins')
          .select('id')
          .eq('id', session.user.id)
          .maybeSingle();

        if (adminRow) {
          setIsImpersonating(true);
          fetchUserData(impersonatedId);
          return;
        } else {
          localStorage.removeItem('impersonated_customer_id');
        }
      }

      if (session.user?.user_metadata?.must_change_password) {
        navigate('/login?mode=force-reset');
        return;
      }

      if (session.user?.user_metadata?.profile_completed === false) {
        navigate('/login?mode=complete-profile');
        return;
      }

      fetchUserData(session.user.id);
    };
    init();
  }, [navigate]);

  async function fetchUserData(userId) {
    const { data: cust } = await supabase
      .from('customers')
      .select('*')
      .eq('id', userId)
      .single();

    if (cust) {
      setProfile(cust);
      setEditForm({
        full_name: cust.full_name || '',
        phone: cust.phone || '',
        address: cust.address || ''
      });
    }

    const { data: trans } = await supabase
      .from('transactions')
      .select('*')
      .eq('customer_id', userId)
      .order('created_at', { ascending: false });
    setTransactions(trans || []);
  }

  // --- AUTO-LOOKUP RECIPIENT NAME WHEN ACCOUNT NUMBER IS TYPED ---
  useEffect(() => {
    const acc = transferForm.account_id.trim();
    if (acc.length < 6) {
      setRecipientLookup({ loading: false, name: '', error: '' });
      return;
    }

    let cancelled = false;
    const timer = setTimeout(async () => {
      setRecipientLookup({ loading: true, name: '', error: '' });
      try {
        const { data, error } = await supabase.functions.invoke('bank-transfer', {
          body: { action: 'lookup', account_id: acc }
        });
        if (cancelled) return;
        if (error) throw error;
        if (data?.found) {
          setRecipientLookup({ loading: false, name: data.full_name, error: '' });
        } else {
          setRecipientLookup({ loading: false, name: '', error: data?.message || 'Account not found' });
        }
      } catch (_) {
        if (!cancelled) {
          setRecipientLookup({ loading: false, name: '', error: 'Could not verify account number' });
        }
      }
    }, 500);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [transferForm.account_id]);

  // --- EXECUTE INTRA-BANK TRANSFER ---
  const handleTransferSubmit = async (e) => {
    e.preventDefault();
    setTransferError('');

    const numericAmount = Number(transferForm.amount);
    if (!recipientLookup.name) {
      setTransferError('Please enter a valid recipient account number first.');
      return;
    }
    if (!numericAmount || numericAmount <= 0) {
      setTransferError('Please enter a valid transfer amount.');
      return;
    }
    if (!transferForm.password) {
      setTransferError('Please enter your account password to authorize this transfer.');
      return;
    }

    setTransferLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('bank-transfer', {
        body: {
          action: 'transfer',
          recipient_account_id: transferForm.account_id.trim(),
          amount: numericAmount,
          description: transferForm.description.trim() || 'FundFort Transfer',
          password: transferForm.password
        }
      });

      if (error) {
        let msg = error.message;
        try {
          const parsed = await error.context?.json();
          if (parsed?.error) msg = parsed.error;
        } catch (_) {}
        throw new Error(msg);
      }

      if (data?.error) throw new Error(data.error);

      setShowTransfer(false);
      setTransferForm({ account_id: '', amount: '', description: '', password: '' });
      setRecipientLookup({ loading: false, name: '', error: '' });
      setActiveReceipt(data.receipt);
      await fetchUserData(profile.id);
    } catch (err) {
      setTransferError(err.message || 'Transfer failed.');
    } finally {
      setTransferLoading(false);
    }
  };

  // --- PRINT / DOWNLOAD INDIVIDUAL TRANSACTION RECEIPT AS PDF ---
  const printReceiptPDF = (receipt) => {
    const win = window.open('', '_blank', 'width=720,height=900');
    if (!win) return;
    const formattedAmt = formatMoney(receipt.amount, receipt.currency || profile.currency);
    win.document.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>Transaction Receipt - ${receipt.reference || 'FundFort Bank'}</title>
        <style>
          body { font-family: Arial, sans-serif; padding: 32px; color: #0f172a; background: #fff; }
          .card { max-width: 560px; margin: 0 auto; border: 1px solid #cbd5e1; border-radius: 14px; overflow: hidden; }
          .header { background: #002147; color: #fff; padding: 24px; display: flex; justify-content: space-between; align-items: center; }
          .body { padding: 28px; }
          .amount { text-align: center; background: #f8fafc; padding: 20px; border-radius: 10px; margin-bottom: 24px; }
          .amount h1 { margin: 6px 0 0; font-size: 32px; color: #002147; }
          table { width: 100%; border-collapse: collapse; font-size: 13px; }
          td { padding: 12px 0; border-bottom: 1px solid #e2e8f0; }
          td:last-child { text-align: right; font-weight: bold; }
          .footer { text-align: center; font-size: 11px; color: #64748b; padding: 16px; background: #f8fafc; }
          @media print { body { padding: 0; } .card { border: none; } }
        </style>
      </head>
      <body>
        <div class="card">
          <div class="header">
            <div><strong style="font-size:18px;">FUNDFORT BANK</strong><br><span style="font-size:11px;opacity:0.8;">Official Transaction Receipt</span></div>
            <div style="font-size:11px;font-weight:bold;background:#059669;padding:4px 10px;border-radius:20px;">${String(receipt.status || 'COMPLETED').toUpperCase()}</div>
          </div>
          <div class="body">
            <div class="amount">
              <span style="font-size:11px;text-transform:uppercase;color:#64748b;font-weight:bold;">${receipt.type === 'credit' ? 'Credit Amount' : 'Debit Amount'}</span>
              <h1>${formattedAmt}</h1>
            </div>
            <table>
              <tr><td>Date &amp; Time</td><td>${new Date(receipt.date).toLocaleString()}</td></tr>
              <tr><td>Reference</td><td style="font-family:monospace;">${receipt.reference || '—'}</td></tr>
              <tr><td>Account Holder</td><td>${receipt.sender_name || profile.full_name}</td></tr>
              <tr><td>Account Number</td><td style="font-family:monospace;">${receipt.sender_account || profile.account_id}</td></tr>
              ${receipt.recipient_name ? `<tr><td>Beneficiary</td><td>${receipt.recipient_name} (${receipt.recipient_account})</td></tr>` : ''}
              <tr><td>Description</td><td>${receipt.description || '—'}</td></tr>
            </table>
          </div>
          <div class="footer">Generated by FundFort Bank • Electronic Transaction Receipt</div>
        </div>
        <script>window.onload = () => { window.print(); };</script>
      </body>
      </html>
    `);
    win.document.close();
  };

  // --- SHARE RECEIPT TO WHATSAPP ---
  const shareToWhatsApp = (receipt) => {
    const amt = formatMoney(receipt.amount, receipt.currency || profile.currency);
    const text = [
      `*FUNDFORT BANK — TRANSACTION RECEIPT*`,
      `Status: ${String(receipt.status || 'Completed').toUpperCase()}`,
      `Amount: ${amt}`,
      receipt.recipient_name ? `Beneficiary: ${receipt.recipient_name} (${receipt.recipient_account})` : null,
      `Description: ${receipt.description || '—'}`,
      receipt.reference ? `Reference: ${receipt.reference}` : null,
      `Date: ${new Date(receipt.date).toLocaleString()}`
    ].filter(Boolean).join('\n');

    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
  };

  // --- PRINT / DOWNLOAD FULL STATEMENT OF ACCOUNT (PDF) ---
  const printStatementOfAccount = () => {
    const win = window.open('', '_blank', 'width=850,height=1000');
    if (!win) return;
    const rows = transactions.map((t) => `
      <tr>
        <td>${new Date(t.created_at).toLocaleDateString()}</td>
        <td>${t.description || 'Transaction'}</td>
        <td style="text-transform:capitalize;">${t.type}</td>
        <td style="text-align:right;font-weight:bold;color:${t.type === 'credit' ? '#059669' : '#0f172a'};">
          ${t.type === 'credit' ? '+' : '-'}${formatMoney(t.amount, profile.currency)}
        </td>
        <td>${t.status || 'completed'}</td>
      </tr>
    `).join('');

    win.document.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>Statement of Account - ${profile.account_id}</title>
        <style>
          body { font-family: Arial, sans-serif; padding: 32px; color: #0f172a; }
          .top { display: flex; justify-content: space-between; border-bottom: 3px solid #002147; padding-bottom: 16px; margin-bottom: 24px; }
          .meta { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; background: #f8fafc; padding: 16px; border-radius: 8px; margin-bottom: 24px; font-size: 13px; }
          table { width: 100%; border-collapse: collapse; font-size: 12px; }
          th { background: #002147; color: #fff; text-align: left; padding: 10px; }
          td { padding: 10px; border-bottom: 1px solid #e2e8f0; }
          .footer { margin-top: 32px; font-size: 11px; color: #64748b; text-align: center; }
        </style>
      </head>
      <body>
        <div class="top">
          <div>
            <h1 style="margin:0;color:#002147;font-size:22px;">FUNDFORT BANK</h1>
            <p style="margin:4px 0 0;font-size:12px;color:#64748b;">Official Statement of Account</p>
          </div>
          <div style="text-align:right;font-size:12px;">
            <strong>Generated:</strong> ${new Date().toLocaleString()}<br>
            <strong>Currency:</strong> ${profile.currency || 'USD'}
          </div>
        </div>
        <div class="meta">
          <div><strong>Account Name:</strong> ${profile.full_name}</div>
          <div><strong>Account Number:</strong> ${profile.account_id}</div>
          <div><strong>Email:</strong> ${profile.email}</div>
          <div><strong>Available Balance:</strong> ${formatMoney(profile.balance, profile.currency)}</div>
        </div>
        <table>
          <thead>
            <tr><th>Date</th><th>Description</th><th>Type</th><th style="text-align:right;">Amount</th><th>Status</th></tr>
          </thead>
          <tbody>
            ${rows || '<tr><td colspan="5" style="text-align:center;padding:24px;color:#94a3b8;">No transactions recorded.</td></tr>'}
          </tbody>
        </table>
        <div class="footer">FundFort Bank • Official Statement of Account</div>
        <script>window.onload = () => { window.print(); };</script>
      </body>
      </html>
    `);
    win.document.close();
  };

  const handleExitImpersonation = () => {
    localStorage.removeItem('impersonated_customer_id');
    navigate('/admin');
  };

  // --- SAVE BASIC PROFILE & SEND ACCOUNT CHANGE ALERT ---
  const handleSaveBasicInfo = async (e) => {
    e.preventDefault();
    setEditMessage({ type: '', text: '' });

    if (profile?.profile_edit_locked) {
      setEditMessage({ type: 'error', text: 'Profile editing is currently locked by the administrator.' });
      return;
    }

    setEditLoading(true);
    try {
      const { error } = await supabase
        .from('customers')
        .update({
          full_name: editForm.full_name.trim(),
          phone: editForm.phone.trim() || null,
          address: editForm.address.trim() || null
        })
        .eq('id', profile.id);

      if (error) throw error;

      await supabase.functions.invoke('send-bank-alert', {
        body: {
          customer_id: profile.id,
          event_type: 'security_alert',
          description: 'Your account profile details (name, phone, or address) were updated.'
        }
      });

      await fetchUserData(profile.id);
      setEditMessage({ type: 'success', text: 'Account information updated and alert sent.' });
    } catch (err) {
      setEditMessage({ type: 'error', text: err.message || 'Could not update account information.' });
    } finally {
      setEditLoading(false);
    }
  };

  // --- CHANGE PASSWORD & SEND SECURITY ALERT ---
  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPwMessage({ type: '', text: '' });

    if (newPassword.length < 6) {
      setPwMessage({ type: 'error', text: 'Password must be at least 6 characters.' });
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwMessage({ type: 'error', text: 'Passwords do not match.' });
      return;
    }

    setPwLoading(true);
    try {
      const { error } = await supabase.auth.updateUser({
        password: newPassword,
        data: { must_change_password: false }
      });
      if (error) throw error;

      await supabase.functions.invoke('send-bank-alert', {
        body: {
          customer_id: profile.id,
          event_type: 'security_alert',
          description: 'Your FundFort Bank login password was changed.'
        }
      });

      setNewPassword('');
      setConfirmPassword('');
      setPwMessage({ type: 'success', text: 'Password updated and security alert sent.' });
    } catch (err) {
      setPwMessage({ type: 'error', text: err.message || 'Could not update password.' });
    } finally {
      setPwLoading(false);
    }
  };

  const handleQuickAction = (action) => {
    if (action === 'transfer') {
      if (profile.account_status === 'frozen') {
        setRestriction({ title: 'Account Frozen', reason: 'Your account is currently frozen. Please contact support.' });
        return;
      }
      if (profile.transfer_restricted) {
        setRestriction({
          title: 'Transfer Unavailable',
          reason: profile.transfer_reason || 'Transfers are currently restricted on this account.'
        });
        return;
      }
      setTransferError('');
      setShowTransfer(true);
      return;
    }
    if (action === 'statement') {
      printStatementOfAccount();
      return;
    }
    if (action === 'withdraw' && profile.withdraw_restricted) {
      setRestriction({
        title: 'Withdrawal Unavailable',
        reason: profile.withdraw_reason || 'Withdrawals are currently restricted on this account.'
      });
    }
  };

  if (!profile) {
    return (
      <div className="min-h-screen bg-[#F7F9FC] flex items-center justify-center text-slate-400 text-sm font-medium">
        Loading account...
      </div>
    );
  }

  const firstName = (profile.full_name || 'Customer').split(' ')[0];
  const accountLast4 = String(profile.account_id || '0000').slice(-4);

  const filteredTransactions = transactions.filter((t) => {
    const matchesType = txFilter === 'all' || t.type === txFilter;
    const query = txSearch.trim().toLowerCase();
    const matchesQuery =
      !query ||
      String(t.description || '').toLowerCase().includes(query) ||
      String(t.status || '').toLowerCase().includes(query) ||
      String(t.amount || '').includes(query);
    return matchesType && matchesQuery;
  });

  return (
    <div className="min-h-screen bg-[#F7F9FC] text-slate-800 pb-28 md:pb-12">
      {isImpersonating && (
        <div className="bg-[#C49A45] text-[#002147] px-4 py-2.5 text-xs font-bold flex items-center justify-between gap-3">
          <span>Admin Session: Viewing {profile.full_name} ({profile.email})</span>
          <button
            onClick={handleExitImpersonation}
            className="bg-[#002147] text-white px-3 py-1 text-[11px] font-bold uppercase tracking-wider hover:bg-[#07345F] whitespace-nowrap cursor-pointer"
          >
            Exit to Admin
          </button>
        </div>
      )}

      <Navbar userType={isImpersonating ? 'Super Admin (Viewing Customer)' : 'Standard User'} />

      <main className="max-w-2xl mx-auto px-4 pt-6 md:pt-10">
        {/* ACCOUNT HEADER */}
        <header className="flex items-center justify-between gap-4 mb-7">
          <div className="flex items-center gap-3.5 min-w-0">
            <img
              src={profile.avatar_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(profile.full_name || 'Customer')}`}
              alt={profile.full_name || 'Account holder'}
              className="w-12 h-12 rounded-full border border-slate-200 object-cover flex-shrink-0"
            />
            <div className="min-w-0">
              <h1 className="text-xl sm:text-2xl font-bold text-[#002147] truncate">
                Hello, {firstName}
              </h1>
              <p className="text-xs text-slate-500 font-medium truncate">
                {profile.account_type || 'Standard'} Account • {profile.account_id || `•••• ${accountLast4}`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-shrink-0">
            <button
              onClick={() => setActiveTab(activeTab === 'more' ? 'home' : 'more')}
              className="hidden md:inline-flex items-center gap-1.5 border border-slate-300 bg-white px-4 py-2 text-xs font-bold uppercase tracking-wider text-[#002147] hover:border-[#002147] transition cursor-pointer"
            >
              {activeTab === 'more' ? '← Overview' : 'Settings'}
            </button>
          </div>
        </header>

        {activeTab === 'more' ? (
          <div className="space-y-6">
            {/* ACCOUNT SUMMARY */}
            <section className="bg-white border border-slate-200 shadow-sm overflow-hidden">
              <div className="h-1 w-full bg-gradient-to-r from-[#C49A45] via-[#E9CE91] to-[#C49A45]"></div>
              <div className="p-6">
                <h2 className="text-base font-bold text-[#002147] mb-4">Account Summary</h2>
                <dl className="divide-y divide-slate-100 text-xs sm:text-sm">
                  <div className="py-3 flex justify-between gap-4">
                    <dt className="text-slate-500">Account Holder</dt>
                    <dd className="font-semibold text-slate-900 text-right">{profile.full_name}</dd>
                  </div>
                  <div className="py-3 flex justify-between gap-4">
                    <dt className="text-slate-500">Email Address</dt>
                    <dd className="font-semibold text-slate-900 text-right break-all">{profile.email}</dd>
                  </div>
                  <div className="py-3 flex justify-between gap-4">
                    <dt className="text-slate-500">Account Number</dt>
                    <dd className="font-mono font-bold text-[#002147]">{profile.account_id || '—'}</dd>
                  </div>
                  <div className="py-3 flex justify-between gap-4">
                    <dt className="text-slate-500">Account Type</dt>
                    <dd className="font-semibold text-slate-900">{profile.account_type || 'Standard'}</dd>
                  </div>
                  <div className="py-3 flex justify-between gap-4">
                    <dt className="text-slate-500">Currency</dt>
                    <dd className="font-semibold text-slate-900">{profile.currency || 'USD'}</dd>
                  </div>
                  <div className="py-3 flex justify-between gap-4">
                    <dt className="text-slate-500">Status</dt>
                    <dd className="font-bold uppercase text-xs text-emerald-700">
                      {profile.account_status || 'active'}
                    </dd>
                  </div>
                </dl>

                <button
                  onClick={printStatementOfAccount}
                  className="mt-5 w-full bg-[#002147] py-3.5 text-xs font-bold uppercase tracking-widest text-white hover:bg-[#07345F] transition cursor-pointer"
                >
                  Download Statement (PDF)
                </button>
              </div>
            </section>

            {/* EDIT BASIC INFORMATION */}
            <section className="bg-white border border-slate-200 p-6 shadow-sm">
              <div className="flex items-center justify-between gap-2 mb-1">
                <h3 className="text-base font-bold text-[#002147]">Profile Details</h3>
                {profile.profile_edit_locked && (
                  <span className="bg-rose-50 border border-rose-200 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-rose-700">
                    Locked
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 mb-5">
                {profile.profile_edit_locked
                  ? 'Profile updates are currently restricted by the administrator.'
                  : 'Keep your contact information up to date.'}
              </p>

              {editMessage.text && (
                <div
                  className={`mb-4 border px-4 py-3 text-xs font-medium ${
                    editMessage.type === 'error'
                      ? 'border-rose-200 bg-rose-50 text-rose-700'
                      : 'border-emerald-200 bg-emerald-50 text-emerald-700'
                  }`}
                >
                  {editMessage.text}
                </div>
              )}

              <form onSubmit={handleSaveBasicInfo} className="space-y-4">
                <div>
                  <label className="text-xs font-semibold text-[#002147] block mb-1.5">Full Name</label>
                  <input
                    type="text"
                    required
                    disabled={profile.profile_edit_locked}
                    value={editForm.full_name}
                    onChange={(e) => setEditForm({ ...editForm, full_name: e.target.value })}
                    className="w-full border border-slate-300 px-3.5 py-3 text-sm outline-none focus:border-[#002147] disabled:bg-slate-100"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#002147] block mb-1.5">Phone Number</label>
                  <input
                    type="tel"
                    disabled={profile.profile_edit_locked}
                    value={editForm.phone}
                    onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                    className="w-full border border-slate-300 px-3.5 py-3 text-sm outline-none focus:border-[#002147] disabled:bg-slate-100"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#002147] block mb-1.5">Residential Address</label>
                  <input
                    type="text"
                    disabled={profile.profile_edit_locked}
                    value={editForm.address}
                    onChange={(e) => setEditForm({ ...editForm, address: e.target.value })}
                    className="w-full border border-slate-300 px-3.5 py-3 text-sm outline-none focus:border-[#002147] disabled:bg-slate-100"
                  />
                </div>
                <button
                  disabled={editLoading || profile.profile_edit_locked}
                  className="w-full bg-[#002147] text-white py-3.5 text-xs font-bold uppercase tracking-widest hover:bg-[#07345F] transition disabled:opacity-50 cursor-pointer"
                >
                  {editLoading ? 'Saving...' : 'Save Changes'}
                </button>
              </form>
            </section>

            {/* CHANGE PASSWORD */}
            {!isImpersonating && (
              <section className="bg-white border border-slate-200 p-6 shadow-sm">
                <h3 className="text-base font-bold text-[#002147] mb-1">Security &amp; Password</h3>
                <p className="text-xs text-slate-500 mb-5">Change your account sign-in password.</p>

                {pwMessage.text && (
                  <div
                    className={`mb-4 border px-4 py-3 text-xs font-medium ${
                      pwMessage.type === 'error'
                        ? 'border-rose-200 bg-rose-50 text-rose-700'
                        : 'border-emerald-200 bg-emerald-50 text-emerald-700'
                    }`}
                  >
                    {pwMessage.text}
                  </div>
                )}

                <form onSubmit={handleChangePassword} className="space-y-4">
                  <div>
                    <label className="text-xs font-semibold text-[#002147] block mb-1.5">New Password</label>
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Minimum 6 characters"
                      className="w-full border border-slate-300 px-3.5 py-3 text-sm outline-none focus:border-[#002147]"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-[#002147] block mb-1.5">Confirm New Password</label>
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Re-enter new password"
                      className="w-full border border-slate-300 px-3.5 py-3 text-sm outline-none focus:border-[#002147]"
                    />
                  </div>
                  <button
                    disabled={pwLoading}
                    className="w-full bg-[#002147] text-white py-3.5 text-xs font-bold uppercase tracking-widest hover:bg-[#07345F] transition disabled:opacity-50 cursor-pointer"
                  >
                    {pwLoading ? 'Updating...' : 'Update Password'}
                  </button>
                </form>
              </section>
            )}
          </div>
        ) : (
          <>
            {/* BALANCE CARD */}
            <section className="bg-[#002147] text-white shadow-lg mb-7 relative overflow-hidden border border-[#002147]">
              <div className="h-1 w-full bg-gradient-to-r from-[#C49A45] via-[#E9CE91] to-[#C49A45]"></div>
              <div className="p-7 sm:p-8 relative z-10">
                <div className="flex items-center justify-between gap-2 mb-2">
                  <p className="text-[#E7C778] text-[11px] font-bold uppercase tracking-[0.2em]">
                    Available Balance
                  </p>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-300">
                    {profile.currency || 'USD'}
                  </span>
                </div>

                <h2 className="text-3xl sm:text-5xl font-black tracking-tight">
                  {formatMoney(profile.balance, profile.currency)}
                </h2>

                <div className="mt-7 pt-5 border-t border-white/15 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <span className="font-mono text-slate-200">
                    Account No: <strong className="text-white">{profile.account_id || '—'}</strong>
                  </span>
                  <span className="uppercase tracking-wider text-[11px] font-bold text-[#E7C778]">
                    {profile.account_status || 'active'}
                  </span>
                </div>
              </div>
              <div className="absolute -right-16 -top-16 w-56 h-56 rounded-full border border-white/10 pointer-events-none"></div>
            </section>

            {/* QUICK ACTIONS */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-8">
              <button
                onClick={() => handleQuickAction('transfer')}
                className="bg-[#002147] text-white p-4 text-left hover:bg-[#07345F] transition cursor-pointer"
              >
                <span className="block text-base font-bold text-[#E7C778] mb-1">⇄</span>
                <span className="block text-xs font-bold uppercase tracking-wider">Transfer</span>
              </button>

              <button
                onClick={() => handleQuickAction('statement')}
                className="bg-white border border-slate-200 text-[#002147] p-4 text-left hover:border-[#002147] transition cursor-pointer"
              >
                <span className="block text-base font-bold text-[#C49A45] mb-1">▤</span>
                <span className="block text-xs font-bold uppercase tracking-wider">Statement</span>
              </button>

              <button
                onClick={() => handleQuickAction('withdraw')}
                className="bg-white border border-slate-200 text-[#002147] p-4 text-left hover:border-[#002147] transition cursor-pointer"
              >
                <span className="block text-base font-bold text-[#C49A45] mb-1">↓</span>
                <span className="block text-xs font-bold uppercase tracking-wider">Withdraw</span>
              </button>

              <button
                onClick={() => setActiveTab('more')}
                className="bg-white border border-slate-200 text-[#002147] p-4 text-left hover:border-[#002147] transition cursor-pointer"
              >
                <span className="block text-base font-bold text-[#C49A45] mb-1">⚙</span>
                <span className="block text-xs font-bold uppercase tracking-wider">Settings</span>
              </button>
            </div>

            {/* RECENT TRANSACTIONS */}
            <section className="bg-white border border-slate-200 p-6 shadow-sm">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
                <div>
                  <h3 className="text-base font-bold text-[#002147]">Transaction History</h3>
                  <p className="text-xs text-slate-500">Select any transaction to view or print its receipt.</p>
                </div>

                <button
                  onClick={printStatementOfAccount}
                  className="text-xs font-bold uppercase tracking-wider text-[#002147] hover:text-[#C49A45] transition self-start sm:self-auto cursor-pointer"
                >
                  Print PDF →
                </button>
              </div>

              {/* FILTER & SEARCH */}
              <div className="flex flex-col sm:flex-row gap-3 mb-5">
                <input
                  type="text"
                  value={txSearch}
                  onChange={(e) => setTxSearch(e.target.value)}
                  placeholder="Search description or amount..."
                  className="flex-1 border border-slate-300 px-3.5 py-2 text-xs text-slate-800 outline-none focus:border-[#002147]"
                />
                <div className="flex border border-slate-300 divide-x divide-slate-300 self-start">
                  {[
                    ['all', 'All'],
                    ['credit', 'Credits'],
                    ['debit', 'Debits']
                  ].map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setTxFilter(key)}
                      className={`px-3 py-2 text-xs font-bold transition cursor-pointer ${
                        txFilter === key
                          ? 'bg-[#002147] text-white'
                          : 'bg-white text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="divide-y divide-slate-100">
                {filteredTransactions.map((t) => (
                  <div
                    key={t.id}
                    onClick={() =>
                      setActiveReceipt({
                        reference: t.id?.slice(0, 12).toUpperCase(),
                        amount: t.amount,
                        currency: profile.currency,
                        type: t.type,
                        status: t.status || 'completed',
                        date: t.created_at,
                        sender_name: profile.full_name,
                        sender_account: profile.account_id,
                        description: t.description
                      })
                    }
                    className="py-3.5 flex items-center justify-between gap-4 cursor-pointer hover:bg-slate-50 px-2 -mx-2 transition"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div
                        className={`w-9 h-9 flex-shrink-0 flex items-center justify-center text-xs font-bold border ${
                          t.type === 'credit'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-slate-50 text-[#002147] border-slate-200'
                        }`}
                      >
                        {t.type === 'credit' ? '+' : '−'}
                      </div>
                      <div className="min-w-0">
                        <p className="font-semibold text-sm text-slate-900 truncate">
                          {t.description || 'Transaction'}
                        </p>
                        <p className="text-[11px] text-slate-400">
                          {new Date(t.created_at).toLocaleDateString(undefined, {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric'
                          })}{' '}
                          • <span className="capitalize">{t.status || 'completed'}</span>
                        </p>
                      </div>
                    </div>

                    <p
                      className={`font-bold text-sm whitespace-nowrap ${
                        t.type === 'credit' ? 'text-emerald-700' : 'text-slate-900'
                      }`}
                    >
                      {t.type === 'credit' ? '+' : '-'}
                      {formatMoney(t.amount, profile.currency)}
                    </p>
                  </div>
                ))}

                {filteredTransactions.length === 0 && (
                  <p className="text-center py-10 text-slate-400 text-xs">
                    No matching transactions found.
                  </p>
                )}
              </div>
            </section>
          </>
        )}
      </main>

      {/* MOBILE BOTTOM BAR */}
      <nav className="fixed bottom-0 left-0 right-0 w-full bg-white border-t border-slate-200 px-4 py-2.5 grid grid-cols-4 md:hidden z-[900]">
        <button
          onClick={() => setActiveTab('home')}
          className={`py-1 text-center text-[11px] font-bold ${
            activeTab === 'home' ? 'text-[#002147]' : 'text-slate-400'
          }`}
        >
          Home
        </button>
        <button
          onClick={() => handleQuickAction('transfer')}
          className="py-1 text-center text-[11px] font-bold text-slate-600"
        >
          Transfer
        </button>
        <button
          onClick={printStatementOfAccount}
          className="py-1 text-center text-[11px] font-bold text-slate-600"
        >
          Statement
        </button>
        <button
          onClick={() => setActiveTab('more')}
          className={`py-1 text-center text-[11px] font-bold ${
            activeTab === 'more' ? 'text-[#002147]' : 'text-slate-400'
          }`}
        >
          Settings
        </button>
      </nav>

      {/* INTRA-BANK TRANSFER MODAL */}
      {showTransfer && (
        <div className="fixed inset-0 z-[5000] flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
          <div className="flex max-h-[90vh] w-full max-w-md flex-col overflow-hidden bg-white border border-slate-200 shadow-2xl">
            <header className="flex shrink-0 items-center justify-between bg-[#002147] px-6 py-4 text-white">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#E7C778]">
                  FundFort Transfer
                </p>
                <h3 className="text-base font-bold mt-0.5">Send Money</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowTransfer(false)}
                aria-label="Close transfer modal"
                className="text-2xl leading-none text-white/80 hover:text-white cursor-pointer"
              >
                &times;
              </button>
            </header>

            <div className="overflow-y-auto p-6">
              {transferError && (
                <div className="mb-4 border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700">
                  {transferError}
                </div>
              )}

              <form onSubmit={handleTransferSubmit} className="space-y-4">
                <div>
                  <label className="text-xs font-semibold text-[#002147] block mb-1.5">
                    Recipient Account Number
                  </label>
                  <input
                    type="text"
                    required
                    value={transferForm.account_id}
                    onChange={(e) => setTransferForm({ ...transferForm, account_id: e.target.value })}
                    placeholder="Enter account number"
                    className="w-full border border-slate-300 px-3.5 py-2.5 font-mono text-sm outline-none focus:border-[#002147]"
                  />
                  {recipientLookup.loading && (
                    <p className="mt-1.5 text-xs text-slate-400">Verifying account...</p>
                  )}
                  {recipientLookup.name && (
                    <div className="mt-2 bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs font-bold text-emerald-800">
                      Beneficiary: {recipientLookup.name}
                    </div>
                  )}
                  {recipientLookup.error && (
                    <p className="mt-1.5 text-xs font-semibold text-rose-600">{recipientLookup.error}</p>
                  )}
                </div>

                <div>
                  <label className="text-xs font-semibold text-[#002147] block mb-1.5">
                    Amount ({profile.currency || 'USD'})
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    required
                    value={transferForm.amount}
                    onChange={(e) => setTransferForm({ ...transferForm, amount: e.target.value })}
                    placeholder="0.00"
                    className="w-full border border-slate-300 px-3.5 py-2.5 text-base font-bold outline-none focus:border-[#002147]"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-[#002147] block mb-1.5">
                    Description
                  </label>
                  <input
                    type="text"
                    value={transferForm.description}
                    onChange={(e) => setTransferForm({ ...transferForm, description: e.target.value })}
                    placeholder="Payment narration"
                    className="w-full border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-[#002147]"
                  />
                </div>

                <div className="bg-slate-50 border border-slate-200 p-3.5">
                  <label className="text-xs font-bold text-[#002147] block mb-1.5">
                    Confirm Password
                  </label>
                  <input
                    type="password"
                    required
                    value={transferForm.password}
                    onChange={(e) => setTransferForm({ ...transferForm, password: e.target.value })}
                    placeholder="Enter your password"
                    className="w-full border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-[#002147]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={transferLoading || !recipientLookup.name}
                  className="w-full bg-[#002147] text-white py-3.5 text-xs font-bold uppercase tracking-widest hover:bg-[#07345F] transition disabled:opacity-50 cursor-pointer"
                >
                  {transferLoading ? 'Processing...' : 'Send Money'}
                </button>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* TRANSACTION RECEIPT MODAL */}
      {activeReceipt && (
        <div className="fixed inset-0 z-[5500] flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md overflow-hidden bg-white border border-slate-200 shadow-2xl">
            <div className="bg-[#002147] p-6 text-center text-white">
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#E7C778]">
                Transaction Receipt
              </p>
              <h3 className="mt-2 text-3xl font-black">
                {formatMoney(activeReceipt.amount, activeReceipt.currency)}
              </h3>
            </div>

            <div className="p-6 space-y-3 text-xs">
              <div className="flex justify-between border-b border-slate-100 pb-2.5">
                <span className="text-slate-500">Status</span>
                <span className="font-bold uppercase text-emerald-700">{activeReceipt.status}</span>
              </div>
              {activeReceipt.recipient_name && (
                <div className="flex justify-between border-b border-slate-100 pb-2.5">
                  <span className="text-slate-500">Beneficiary</span>
                  <span className="font-bold text-slate-900 text-right">
                    {activeReceipt.recipient_name} ({activeReceipt.recipient_account})
                  </span>
                </div>
              )}
              <div className="flex justify-between border-b border-slate-100 pb-2.5">
                <span className="text-slate-500">Description</span>
                <span className="font-semibold text-slate-900 text-right max-w-[60%]">
                  {activeReceipt.description || '—'}
                </span>
              </div>
              <div className="flex justify-between border-b border-slate-100 pb-2.5">
                <span className="text-slate-500">Reference</span>
                <span className="font-mono font-bold text-slate-800">{activeReceipt.reference || '—'}</span>
              </div>
              <div className="flex justify-between pb-2">
                <span className="text-slate-500">Date &amp; Time</span>
                <span className="text-slate-700">{new Date(activeReceipt.date).toLocaleString()}</span>
              </div>

              <div className="pt-3 grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => shareToWhatsApp(activeReceipt)}
                  className="bg-emerald-600 py-3 text-xs font-bold uppercase tracking-wider text-white hover:bg-emerald-700 transition cursor-pointer"
                >
                  WhatsApp
                </button>
                <button
                  type="button"
                  onClick={() => printReceiptPDF(activeReceipt)}
                  className="bg-[#002147] py-3 text-xs font-bold uppercase tracking-wider text-white hover:bg-[#07345F] transition cursor-pointer"
                >
                  Print PDF
                </button>
              </div>

              <button
                type="button"
                onClick={() => setActiveReceipt(null)}
                className="w-full border border-slate-300 py-2.5 text-xs font-bold uppercase tracking-wider text-slate-700 hover:bg-slate-50 transition cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* RESTRICTION MODAL */}
      {restriction && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-[5000] p-6">
          <div className="bg-white border border-slate-200 p-7 max-w-sm w-full text-center shadow-2xl">
            <h3 className="text-lg font-bold mb-2 text-[#002147]">{restriction.title}</h3>
            <p className="text-slate-500 mb-6 text-xs leading-6">{restriction.reason}</p>
            <button
              type="button"
              onClick={() => setRestriction(null)}
              className="w-full bg-[#002147] text-white py-3 text-xs font-bold uppercase tracking-widest hover:bg-[#07345F] transition cursor-pointer"
            >
              OK
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
