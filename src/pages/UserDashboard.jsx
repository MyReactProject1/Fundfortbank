import React, { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import Navbar from '../components/Navbar';
import { useNavigate } from 'react-router-dom';

const formatMoney = (amount, currency = 'USD') => {
  try {
    return new Intl.NumberFormat(undefined, {
      style: 'currency',
      currency: currency || 'USD'
    }).format(Number(amount || 0));
  } catch {
    return `${currency || 'USD'} ${Number(amount || 0).toLocaleString()}`;
  }
};

export default function UserDashboard() {
  const navigate = useNavigate();

  const [profile, setProfile] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [activeTab, setActiveTab] = useState('home');

  const [txFilter, setTxFilter] = useState('all');
  const [txSearch, setTxSearch] = useState('');

  const [restriction, setRestriction] = useState(null);
  const [isImpersonating, setIsImpersonating] = useState(false);

  // Balance visibility
  const [balanceVisible, setBalanceVisible] = useState(true);

  // Transfer
  const [showTransfer, setShowTransfer] = useState(false);

  const [transferForm, setTransferForm] = useState({
    account_id: '',
    amount: '',
    description: '',
    password: ''
  });

  const [recipientLookup, setRecipientLookup] = useState({
    loading: false,
    name: '',
    error: ''
  });

  const [transferLoading, setTransferLoading] = useState(false);
  const [transferError, setTransferError] = useState('');

  // Receipt
  const [activeReceipt, setActiveReceipt] = useState(null);

  // Profile
  const [editForm, setEditForm] = useState({
    full_name: '',
    phone: '',
    address: ''
  });

  const [editLoading, setEditLoading] = useState(false);
  const [editMessage, setEditMessage] = useState({
    type: '',
    text: ''
  });

  // Password
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwLoading, setPwLoading] = useState(false);

  const [pwMessage, setPwMessage] = useState({
    type: '',
    text: ''
  });

  // INITIALIZE ACCOUNT
  useEffect(() => {
    const init = async () => {
      const {
        data: { session }
      } = await supabase.auth.getSession();

      if (!session) {
        navigate('/');
        return;
      }

      const impersonatedId = localStorage.getItem(
        'impersonated_customer_id'
      );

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
        }

        localStorage.removeItem('impersonated_customer_id');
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

  // FETCH CUSTOMER DATA
  async function fetchUserData(userId) {
    const { data: cust, error } = await supabase
      .from('customers')
      .select('*')
      .eq('id', userId)
      .single();

    if (error) {
      console.error('Customer fetch error:', error);
      return;
    }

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

  // RECIPIENT ACCOUNT LOOKUP
  useEffect(() => {
    const acc = transferForm.account_id.trim();

    if (acc.length < 6) {
      setRecipientLookup({
        loading: false,
        name: '',
        error: ''
      });
      return;
    }

    let cancelled = false;

    const timer = setTimeout(async () => {
      setRecipientLookup({
        loading: true,
        name: '',
        error: ''
      });

      try {
        const { data, error } = await supabase.functions.invoke(
          'bank-transfer',
          {
            body: {
              action: 'lookup',
              account_id: acc
            }
          }
        );

        if (cancelled) return;
        if (error) throw error;

        if (data?.found) {
          setRecipientLookup({
            loading: false,
            name: data.full_name,
            error: ''
          });
        } else {
          setRecipientLookup({
            loading: false,
            name: '',
            error: data?.message || 'Account not found'
          });
        }
      } catch {
        if (!cancelled) {
          setRecipientLookup({
            loading: false,
            name: '',
            error: 'Could not verify account number'
          });
        }
      }
    }, 500);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [transferForm.account_id]);

  // TRANSFER
  const handleTransferSubmit = async (e) => {
    e.preventDefault();
    setTransferError('');

    const numericAmount = Number(transferForm.amount);

    if (!recipientLookup.name) {
      setTransferError('Please enter a valid recipient account number.');
      return;
    }

    if (!numericAmount || numericAmount <= 0) {
      setTransferError('Please enter a valid transfer amount.');
      return;
    }

    if (!transferForm.password) {
      setTransferError('Please enter your account password.');
      return;
    }

    setTransferLoading(true);

    try {
      const { data, error } = await supabase.functions.invoke(
        'bank-transfer',
        {
          body: {
            action: 'transfer',
            recipient_account_id: transferForm.account_id.trim(),
            amount: numericAmount,
            description:
              transferForm.description.trim() || 'FundFort Transfer',
            password: transferForm.password
          }
        }
      );

      if (error) {
        let msg = error.message;

        try {
          const parsed = await error.context?.json();
          if (parsed?.error) msg = parsed.error;
        } catch {}

        throw new Error(msg);
      }

      if (data?.error) throw new Error(data.error);

      setShowTransfer(false);

      setTransferForm({
        account_id: '',
        amount: '',
        description: '',
        password: ''
      });

      setRecipientLookup({
        loading: false,
        name: '',
        error: ''
      });

      setActiveReceipt(data.receipt);

      await fetchUserData(profile.id);

    } catch (err) {
      setTransferError(err.message || 'Transfer failed.');
    } finally {
      setTransferLoading(false);
    }
  };

  // PRINT RECEIPT - PROFESSIONAL BANK DESIGN
  const printReceiptPDF = (receipt) => {
    const win = window.open('', '_blank', 'width=800,height=1000');

    if (!win) {
      alert('Please allow pop-ups to print your receipt.');
      return;
    }

    const safe = (value) =>
      String(value ?? '—').replace(/[&<>"']/g, (c) => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
      }[c]));

    const dateValue = receipt.date || receipt.created_at;
    const parsedDate = dateValue ? new Date(dateValue) : null;
    const transactionDate = parsedDate && !isNaN(parsedDate.getTime())
      ? parsedDate.toLocaleString()
      : 'Date unavailable';
    const amount = formatMoney(receipt.amount, receipt.currency || profile.currency);

    win.document.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>FundFort Bank - Transaction Receipt</title>
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <style>
          * { box-sizing: border-box; }
          body { font-family: Arial, sans-serif; background: #f1f5f9; color: #172033; margin: 0; padding: 25px; }
          .receipt { max-width: 650px; margin: auto; background: white; border: 1px solid #dce3ec; border-radius: 10px; overflow: hidden; }
          .header { background: #002147; color: white; padding: 25px; display: flex; align-items: center; gap: 18px; }
          .logo { width: 65px; height: 65px; object-fit: contain; background: white; border-radius: 8px; padding: 4px; }
          .bank-name { font-size: 23px; font-weight: bold; letter-spacing: 1px; margin-bottom: 7px; }
          .subtitle { font-size: 12px; color: #dbeafe; }
          .content { padding: 28px; }
          .receipt-title { font-size: 19px; color: #002147; font-weight: bold; margin-bottom: 20px; }
          .amount-box { background: #f1f5f9; border: 1px solid #dce3ec; padding: 25px; text-align: center; border-radius: 8px; margin-bottom: 25px; }
          .amount-box small { color: #64748b; font-weight: bold; letter-spacing: 1px; }
          .amount-box h1 { color: #002147; font-size: 30px; margin: 12px 0; overflow-wrap: anywhere; }
          .status { display: inline-block; background: #dcfce7; color: #166534; padding: 6px 12px; border-radius: 20px; font-size: 11px; font-weight: bold; }
          table { width: 100%; border-collapse: collapse; font-size: 13px; }
          td { padding: 13px 8px; border-bottom: 1px solid #e2e8f0; overflow-wrap: anywhere; }
          td:first-child { color: #64748b; width: 38%; }
          td:last-child { text-align: right; font-weight: 600; }
          .footer { background: #f8fafc; text-align: center; padding: 20px; color: #64748b; font-size: 11px; border-top: 1px solid #e2e8f0; }
          @media print {
            @page { size: A4 portrait; margin: 12mm; }
            body { padding: 0; background: white; }
            .receipt { max-width: 100%; border: 1px solid #ddd; }
            .header, .amount-box, .footer { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
          }
        </style>
      </head>
      <body>
        <div class="receipt">
          <div class="header">
            <img src="${window.location.origin}/logo.png" class="logo" alt="FundFort Bank">
            <div>
              <div class="bank-name">FUNDFORT BANK</div>
              <div class="subtitle">Secure Banking • Transaction Receipt</div>
            </div>
          </div>
          <div class="content">
            <div class="receipt-title">TRANSACTION RECEIPT</div>
            <div class="amount-box">
              <small>TRANSACTION AMOUNT</small>
              <h1>${safe(amount)}</h1>
              <span class="status">${safe(receipt.status || 'COMPLETED').toUpperCase()}</span>
            </div>
            <table>
              <tr><td>Transaction Date</td><td>${safe(transactionDate)}</td></tr>
              <tr><td>Reference Number</td><td>${safe(receipt.reference || receipt.reference_number)}</td></tr>
              <tr><td>Account Holder</td><td>${safe(receipt.sender_name || profile.full_name)}</td></tr>
              <tr><td>Account Number</td><td>${safe(receipt.sender_account || profile.account_id)}</td></tr>
              ${receipt.recipient_name ? `<tr><td>Beneficiary</td><td>${safe(receipt.recipient_name)}</td></tr><tr><td>Beneficiary Account</td><td>${safe(receipt.recipient_account)}</td></tr>` : ''}
              <tr><td>Description</td><td>${safe(receipt.description)}</td></tr>
            </table>
          </div>
          <div class="footer">FUNDFORT BANK<br><br>Electronic Transaction Receipt</div>
        </div>
        <script>window.onload = () => setTimeout(() => window.print(), 500);</script>
      </body>
      </html>
    `);
    win.document.close();
  };

  // WHATSAPP RECEIPT
  const shareToWhatsApp = (receipt) => {
    const amt = formatMoney(
      receipt.amount,
      receipt.currency || profile.currency
    );

    const text = [
      '*FUNDFORT BANK — TRANSACTION RECEIPT*',
      `Status: ${String(receipt.status || 'Completed').toUpperCase()}`,
      `Amount: ${amt}`,
      receipt.recipient_name
        ? `Beneficiary: ${receipt.recipient_name} (${receipt.recipient_account})`
        : null,
      `Description: ${receipt.description || '—'}`,
      `Reference: ${receipt.reference || '—'}`,
      `Date: ${new Date(receipt.date).toLocaleString()}`
    ].filter(Boolean).join('\n');

    window.open(
      `https://wa.me/?text=${encodeURIComponent(text)}`,
      '_blank',
      'noopener,noreferrer'
    );
  };

  // STATEMENT OF ACCOUNT - PROFESSIONAL BANK DESIGN
  const printStatementOfAccount = () => {
    const win = window.open('', '_blank', 'width=900,height=1100');

    if (!win) {
      alert('Please allow pop-ups to print your statement.');
      return;
    }

    const safe = (value) =>
      String(value ?? '—').replace(/[&<>"']/g, (c) => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
      }[c]));

    const formatDate = (value) => {
      if (!value) return 'Date unavailable';
      const date = new Date(value);
      return isNaN(date.getTime()) ? 'Date unavailable' : date.toLocaleDateString();
    };

    const sortedTransactions = [...transactions].sort((a, b) =>
      new Date(b.created_at || 0) - new Date(a.created_at || 0)
    );

    const rows = sortedTransactions.map((t) => {
      const isCredit = String(t.type || '').toLowerCase() === 'credit';
      return `
        <tr>
          <td>${safe(formatDate(t.created_at))}</td>
          <td class="description">${safe(t.description || 'Transaction')}</td>
          <td><span class="type ${isCredit ? 'credit' : 'debit'}">${safe(t.type || '—')}</span></td>
          <td class="amount">${isCredit ? '+' : '-'}${safe(formatMoney(t.amount, profile.currency))}</td>
          <td>${safe(String(t.status || 'Completed').toUpperCase())}</td>
        </tr>
      `;
    }).join('');

    win.document.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>FundFort Bank - Statement of Account</title>
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <style>
          * { box-sizing: border-box; }
          body { font-family: Arial, sans-serif; background: #f1f5f9; color: #172033; margin: 0; padding: 25px; }
          .statement { max-width: 1100px; margin: auto; background: white; padding: 28px; border: 1px solid #e2e8f0; }
          .header { display: flex; align-items: center; justify-content: space-between; gap: 15px; border-bottom: 4px solid #002147; padding-bottom: 20px; }
          .brand { display: flex; align-items: center; gap: 15px; }
          .logo { width: 72px; height: 72px; object-fit: contain; }
          .bank-name { font-size: 25px; font-weight: bold; color: #002147; letter-spacing: 1px; }
          .bank-subtitle { color: #64748b; font-size: 12px; margin-top: 6px; }
          .generated { font-size: 10px; color: #64748b; text-align: right; }
          .document-title { margin: 25px 0 18px; color: #002147; font-size: 20px; font-weight: bold; }
          .meta { display: grid; grid-template-columns: 1fr 1fr; gap: 12px 25px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 7px; padding: 18px; margin-bottom: 25px; font-size: 12px; }
          .meta-item { overflow-wrap: anywhere; }
          .meta-item strong { color: #002147; }
          .balance { grid-column: 1 / -1; background: #002147; color: white; padding: 14px; border-radius: 5px; font-size: 14px; }
          .balance strong { color: white; }
          .section-title { color: #002147; font-weight: bold; font-size: 14px; margin-bottom: 12px; }
          table { width: 100%; border-collapse: collapse; table-layout: fixed; font-size: 10px; }
          th { background: #002147; color: white; padding: 10px 6px; text-align: left; font-size: 10px; }
          td { padding: 9px 6px; border-bottom: 1px solid #e2e8f0; overflow-wrap: anywhere; vertical-align: top; }
          tbody tr:nth-child(even) { background: #f8fafc; }
          .amount { text-align: right; font-weight: bold; }
          .type { font-weight: bold; text-transform: uppercase; font-size: 9px; }
          .credit { color: #15803d; }
          .debit { color: #b91c1c; }
          .footer { margin-top: 25px; padding-top: 15px; border-top: 1px solid #e2e8f0; text-align: center; color: #64748b; font-size: 10px; line-height: 1.7; }
          @media print {
            @page { size: A4 portrait; margin: 10mm; }
            body { background: white; padding: 0; }
            .statement { max-width: none; padding: 0; border: none; }
            .header, th, .balance { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
            thead { display: table-header-group; }
            tr { break-inside: avoid; page-break-inside: avoid; }
            .footer { break-inside: avoid; }
          }
          @media screen and (max-width: 600px) {
            body { padding: 8px; }
            .statement { padding: 12px; }
            .bank-name { font-size: 18px; }
            .logo { width: 54px; height: 54px; }
            .meta { gap: 10px; padding: 12px; }
            table { font-size: 8px; }
            th, td { padding: 6px 3px; }
          }
        </style>
      </head>
      <body>
        <div class="statement">
          <div class="header">
            <div class="brand">
              <img src="${window.location.origin}/logo.png" class="logo" alt="FundFort Bank Logo">
              <div>
                <div class="bank-name">FUNDFORT BANK</div>
                <div class="bank-subtitle">Your Trusted Banking Partner</div>
              </div>
            </div>
            <div class="generated">GENERATED ON<br>${safe(new Date().toLocaleString())}</div>
          </div>
          <div class="document-title">STATEMENT OF ACCOUNT</div>
          <div class="meta">
            <div class="meta-item"><strong>Account Name:</strong><br>${safe(profile.full_name)}</div>
            <div class="meta-item"><strong>Account Number:</strong><br>${safe(profile.account_id)}</div>
            <div class="meta-item"><strong>Email Address:</strong><br>${safe(profile.email)}</div>
            <div class="meta-item"><strong>Currency:</strong><br>${safe(profile.currency || 'USD')}</div>
            <div class="balance"><strong>AVAILABLE BALANCE:</strong> ${safe(formatMoney(profile.balance, profile.currency))}</div>
          </div>
          <div class="section-title">TRANSACTION HISTORY</div>
          <table>
            <thead><tr>
              <th style="width:15%">Date</th>
              <th style="width:32%">Description</th>
              <th style="width:12%">Type</th>
              <th style="width:23%;text-align:right;">Amount</th>
              <th style="width:18%">Status</th>
            </tr></thead>
            <tbody>${rows || '<tr><td colspan="5" style="text-align:center;padding:25px;">No transactions recorded.</td></tr>'}</tbody>
          </table>
          <div class="footer">FUNDFORT BANK<br>Statement of Account<br>This document was generated electronically.</div>
        </div>
        <script>window.onload = () => setTimeout(() => window.print(), 500);</script>
      </body>
      </html>
    `);
    win.document.close();
  };

  // EXIT ADMIN VIEW
  const handleExitImpersonation = () => {
    localStorage.removeItem('impersonated_customer_id');
    navigate('/admin');
  };

  // UPDATE PROFILE
  const handleSaveBasicInfo = async (e) => {
    e.preventDefault();

    setEditMessage({ type: '', text: '' });

    if (profile?.profile_edit_locked) {
      setEditMessage({
        type: 'error',
        text: 'Profile editing is currently locked.'
      });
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
          description: 'Your account profile details were updated.'
        }
      });

      await fetchUserData(profile.id);

      setEditMessage({
        type: 'success',
        text: 'Account information updated successfully.'
      });

    } catch (err) {
      setEditMessage({
        type: 'error',
        text: err.message || 'Could not update information.'
      });
    } finally {
      setEditLoading(false);
    }
  };

  // CHANGE PASSWORD
  const handleChangePassword = async (e) => {
    e.preventDefault();

    setPwMessage({ type: '', text: '' });

    if (newPassword.length < 6) {
      setPwMessage({
        type: 'error',
        text: 'Password must be at least 6 characters.'
      });
      return;
    }

    if (newPassword !== confirmPassword) {
      setPwMessage({
        type: 'error',
        text: 'Passwords do not match.'
      });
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

      setPwMessage({
        type: 'success',
        text: 'Password updated successfully.'
      });

    } catch (err) {
      setPwMessage({
        type: 'error',
        text: err.message || 'Could not update password.'
      });
    } finally {
      setPwLoading(false);
    }
  };

  // QUICK ACTIONS
  const handleQuickAction = (action) => {
    if (action === 'external-transfer') {
      setRestriction({
        title: 'Other Bank Transfers Unavailable',
        reason: 'Transfers to other financial institutions are currently unavailable on your account. Please visit your nearest FundFort Bank branch or contact customer service for assistance.'
      });
      return;
    }

    if (action === 'transfer') {
      if (profile.account_status === 'frozen') {
        setRestriction({
          title: 'Account Frozen',
          reason: 'Your account is currently frozen. Please contact support.'
        });
        return;
      }

      if (profile.transfer_restricted) {
        setRestriction({
          title: 'Transfer Unavailable',
          reason: profile.transfer_reason || 'Transfers are restricted.'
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

    if (action === 'withdraw') {
      if (
        profile.account_status === 'frozen' ||
        profile.withdraw_restricted
      ) {
        setRestriction({
          title: 'Withdrawal Unavailable',
          reason: profile.withdraw_reason || 'Withdrawals are currently restricted.'
        });
      } else {
        setRestriction({
          title: 'Withdrawal Service',
          reason: 'Please contact the bank for withdrawal assistance.'
        });
      }
    }
  };

  // LOADING
  if (!profile) {
    return (
      <div className="min-h-screen bg-[#F5F7FB] flex items-center justify-center">
        <div className="text-center">

          <img
            src="/logo.png"
            alt="FundFort"
            className="w-14 h-14 object-contain mx-auto mb-4"
          />

          <p className="text-sm font-medium text-slate-500">
            Loading your account...
          </p>

        </div>
      </div>
    );
  }

  const firstName = (profile.full_name || 'Customer').split(' ')[0];

  const accountLast4 = String(profile.account_id || '0000').slice(-4);

  const maskedBalance = '••••••••';

  const filteredTransactions = transactions.filter((t) => {
    const matchesType =
      txFilter === 'all' || t.type === txFilter;

    const query = txSearch.trim().toLowerCase();

    const matchesQuery =
      !query ||
      String(t.description || '').toLowerCase().includes(query) ||
      String(t.status || '').toLowerCase().includes(query) ||
      String(t.amount || '').includes(query);

    return matchesType && matchesQuery;
  });

  const cardClass =
    'bg-white border border-slate-200/80 rounded-2xl shadow-[0_8px_30px_-22px_rgba(15,35,60,0.35)]';

  const buttonClass =
    'rounded-xl transition duration-200 cursor-pointer active:scale-[0.99]';

  return (
    <div className="min-h-screen bg-[#F3F6FA] text-slate-800 pb-24 md:pb-12">

      {/* ADMIN VIEW */}
      {isImpersonating && (
        <div className="bg-amber-100 border-b border-amber-200 px-4 py-3 text-xs font-semibold text-amber-900 flex items-center justify-between gap-3">

          <span>
            Admin session: Viewing {profile.full_name}
          </span>

          <button
            onClick={handleExitImpersonation}
            className="bg-[#002147] text-white px-4 py-2 rounded-lg"
          >
            Exit Admin View
          </button>

        </div>
      )}

      <Navbar
        userType={
          isImpersonating
            ? 'Super Admin (Viewing Customer)'
            : 'Standard User'
        }
      />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 md:pt-9">

        {/* BRAND AND USER HEADER */}
        <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-5 mb-8 rounded-2xl border border-slate-200/80 bg-white px-5 py-5 sm:px-6 shadow-sm">

          <div className="flex items-center gap-3">

            <img
              src="/logo.png"
              alt="FundFort Bank"
              className="w-14 h-14 object-contain flex-shrink-0 rounded-xl bg-slate-50 p-1"
            />

            <div>

              <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-slate-500">
                FundFort Bank
              </p>

              <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#09284A]">
                Welcome, {firstName}
              </h1>

              <p className="text-xs text-slate-500 mt-1">
                Your personal banking dashboard
              </p>

            </div>

          </div>

          <div className="flex items-center gap-3">

            <img
              src={
                profile.avatar_url ||
                `https://ui-avatars.com/api/?name=${encodeURIComponent(profile.full_name || 'Customer')}&background=002147&color=fff`
              }
              alt="Account holder"
              className="w-11 h-11 rounded-full border-2 border-white shadow-sm object-cover"
            />

            <div className="min-w-0">

              <p className="font-bold text-sm text-[#002147] truncate">
                {profile.full_name}
              </p>

              <p className="text-xs text-slate-500">
                {profile.account_type || 'Standard'} Account
              </p>

            </div>

            <button
              onClick={() => setActiveTab(activeTab === 'more' ? 'home' : 'more')}
              className={`hidden md:block ${buttonClass} border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-[#002147] hover:bg-slate-50`}
            >
              {activeTab === 'more' ? '← Overview' : 'Settings'}
            </button>

          </div>

        </header>

        {activeTab === 'more' ? (

          /* SETTINGS PAGE */
          <div className="space-y-6">

            {/* ACCOUNT SUMMARY */}
            <section className={`${cardClass} overflow-hidden`}>

              <div className="p-6 sm:p-7">

                <div className="flex items-center justify-between mb-6">

                  <div>
                    <h2 className="text-lg font-bold text-[#002147]">
                      Account Overview
                    </h2>

                    <p className="text-xs text-slate-500 mt-1">
                      Your registered banking information
                    </p>
                  </div>

                  <span className="bg-emerald-50 text-emerald-700 text-[10px] font-bold uppercase px-3 py-1.5 rounded-full">
                    {profile.account_status || 'Active'}
                  </span>

                </div>

                <div className="grid sm:grid-cols-2 gap-x-10">

                  {[
                    ['Account Holder', profile.full_name],
                    ['Email Address', profile.email],
                    ['Account Number', profile.account_id],
                    ['Account Type', profile.account_type || 'Standard'],
                    ['Currency', profile.currency || 'USD'],
                    ['Account Status', profile.account_status || 'Active']
                  ].map(([label, value]) => (

                    <div
                      key={label}
                      className="py-4 border-b border-slate-100"
                    >

                      <p className="text-xs text-slate-400 mb-1">
                        {label}
                      </p>

                      <p className="text-sm font-semibold text-slate-800 break-all">
                        {value || '—'}
                      </p>

                    </div>

                  ))}

                </div>

                <button
                  onClick={printStatementOfAccount}
                  className={`${buttonClass} mt-6 w-full sm:w-auto bg-[#002147] text-white px-6 py-3.5 text-xs font-bold hover:bg-[#07345F]`}
                >
                  Download Account Statement
                </button>

              </div>
            </section>

            {/* PROFILE DETAILS */}
            <section className={`${cardClass} p-6 sm:p-7`}>

              <div className="mb-6">

                <h3 className="text-lg font-bold text-[#002147]">
                  Personal Information
                </h3>

                <p className="text-xs text-slate-500 mt-1">
                  Manage your registered contact information.
                </p>

              </div>

              {profile.profile_edit_locked && (
                <div className="mb-4 rounded-lg bg-rose-50 border border-rose-200 p-3 text-xs text-rose-700">
                  Profile editing is currently locked by the administrator.
                </div>
              )}

              {editMessage.text && (
                <div className={`mb-4 rounded-lg p-3 text-xs ${
                  editMessage.type === 'error'
                    ? 'bg-rose-50 text-rose-700'
                    : 'bg-emerald-50 text-emerald-700'
                }`}>
                  {editMessage.text}
                </div>
              )}

              <form
                onSubmit={handleSaveBasicInfo}
                className="grid sm:grid-cols-2 gap-5"
              >

                {[
                  ['Full Name', 'full_name', 'text'],
                  ['Phone Number', 'phone', 'tel'],
                  ['Residential Address', 'address', 'text']
                ].map(([label, key, type]) => (

                  <div
                    key={key}
                    className={key === 'address' ? 'sm:col-span-2' : ''}
                  >

                    <label className="block text-xs font-semibold text-slate-600 mb-2">
                      {label}
                    </label>

                    <input
                      type={type}
                      required={key === 'full_name'}
                      disabled={profile.profile_edit_locked}
                      value={editForm[key]}
                      onChange={(e) =>
                        setEditForm({
                          ...editForm,
                          [key]: e.target.value
                        })
                      }
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-[#002147] focus:bg-white disabled:opacity-50"
                    />

                  </div>

                ))}

                <div className="sm:col-span-2">

                  <button
                    disabled={editLoading || profile.profile_edit_locked}
                    className={`${buttonClass} bg-[#002147] text-white px-7 py-3.5 text-xs font-bold hover:bg-[#07345F] disabled:opacity-50`}
                  >
                    {editLoading ? 'Saving...' : 'Save Changes'}
                  </button>

                </div>

              </form>
            </section>

            {/* PASSWORD */}
            {!isImpersonating && (
              <section className={`${cardClass} p-6 sm:p-7`}>

                <div className="mb-6">

                  <h3 className="text-lg font-bold text-[#002147]">
                    Security & Password
                  </h3>

                  <p className="text-xs text-slate-500 mt-1">
                    Keep your account secure by updating your password.
                  </p>

                </div>

                {pwMessage.text && (
                  <div className={`mb-4 rounded-lg p-3 text-xs ${
                    pwMessage.type === 'error'
                      ? 'bg-rose-50 text-rose-700'
                      : 'bg-emerald-50 text-emerald-700'
                  }`}>
                    {pwMessage.text}
                  </div>
                )}

                <form
                  onSubmit={handleChangePassword}
                  className="grid sm:grid-cols-2 gap-5"
                >

                  <div>

                    <label className="block text-xs font-semibold text-slate-600 mb-2">
                      New Password
                    </label>

                    <input
                      type="password"
                      required
                      minLength={6}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Minimum 6 characters"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-[#002147]"
                    />

                  </div>

                  <div>

                    <label className="block text-xs font-semibold text-slate-600 mb-2">
                      Confirm Password
                    </label>

                    <input
                      type="password"
                      required
                      minLength={6}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Confirm new password"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-[#002147]"
                    />

                  </div>

                  <div className="sm:col-span-2">

                    <button
                      disabled={pwLoading}
                      className={`${buttonClass} bg-[#002147] text-white px-7 py-3.5 text-xs font-bold hover:bg-[#07345F] disabled:opacity-50`}
                    >
                      {pwLoading ? 'Updating...' : 'Update Password'}
                    </button>

                  </div>

                </form>
              </section>
            )}

          </div>

        ) : (

          /* MAIN DASHBOARD */
          <>

            {/* BALANCE CARD */}
            <section className="relative overflow-hidden rounded-[28px] bg-gradient-to-br from-[#071F3D] via-[#103B63] to-[#06172D] text-white shadow-[0_22px_55px_-25px_rgba(4,25,51,0.65)] mb-8 border border-white/10">

              <div className="absolute -right-20 -top-24 w-80 h-80 border border-white/10 rounded-full"></div>

              <div className="absolute -right-5 -bottom-36 w-72 h-72 border border-white/10 rounded-full"></div>

              <div className="relative z-10 p-6 sm:p-9 lg:p-10">

                <div className="flex items-center justify-between gap-3 mb-6">

                  <div>

                    <p className="text-xs text-slate-300 font-medium">
                      Available Balance
                    </p>

                    <div className="flex items-center gap-2 mt-2">

                      <span className="text-[10px] font-bold uppercase tracking-wider bg-white/10 text-[#E7C778] px-3 py-1.5 rounded-full">
                        {profile.currency || 'USD'}
                      </span>

                      <span className="text-[10px] text-emerald-300 flex items-center gap-1">
                        <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full"></span>
                        Account balance
                      </span>

                    </div>

                  </div>

                  {/* HIDE / SHOW BALANCE */}
                  <button
                    type="button"
                    onClick={() => setBalanceVisible(!balanceVisible)}
                    aria-label={balanceVisible ? 'Hide balance' : 'Show balance'}
                    className="flex items-center gap-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/10 px-4 py-2.5 text-xs font-semibold transition cursor-pointer"
                  >

                    {balanceVisible ? (

                      <>
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          width="18"
                          height="18"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7Z"/>
                          <circle cx="12" cy="12" r="3"/>
                        </svg>

                        Hide
                      </>

                    ) : (

                      <>
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          width="18"
                          height="18"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <path d="M3 3l18 18"/>
                          <path d="M10.6 10.6a2 2 0 0 0 2.8 2.8"/>
                          <path d="M9.9 5.2A10.8 10.8 0 0 1 12 5c6.4 0 10 7 10 7a14 14 0 0 1-3 3.8"/>
                          <path d="M6.2 6.2C3.5 8 2 12 2 12s3.6 7 10 7c1.3 0 2.5-.3 3.6-.8"/>
                        </svg>

                        Show
                      </>

                    )}

                  </button>

                </div>

                <h2 className="text-3xl sm:text-5xl lg:text-[3.4rem] font-semibold tracking-tight break-all tabular-nums">
                  {balanceVisible
                    ? formatMoney(profile.balance, profile.currency)
                    : maskedBalance}
                </h2>

                <div className="mt-9 pt-6 border-t border-white/20 flex flex-wrap items-center justify-between gap-4">

                  <div>

                    <p className="text-[10px] uppercase tracking-widest text-slate-400 mb-1">
                      Account Number
                    </p>

                    <p className="font-mono text-sm font-semibold tracking-wider">
                      {balanceVisible
                        ? profile.account_id || '—'
                        : `•••• •••• ${accountLast4}`}
                    </p>

                  </div>

                  <div className="text-right">

                    <p className="text-[10px] uppercase tracking-widest text-slate-400 mb-1">
                      Account Status
                    </p>

                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-300 capitalize">
                      <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full"></span>
                      {profile.account_status || 'Active'}
                    </span>

                  </div>

                </div>

              </div>
            </section>

            {/* ACCOUNT SERVICE NOTICES */}
            {(profile.account_status === 'frozen' || profile.transfer_restricted || profile.withdraw_restricted) && (
              <section className="mb-8 rounded-2xl border border-amber-200 bg-[#FFF9EC] p-4 sm:p-5 shadow-sm">
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-800 text-lg" aria-hidden="true">! </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold text-[#714B0B]">Account service notice</h3>
                    <p className="mt-1 text-xs sm:text-sm leading-relaxed text-[#795B2A]">
                      {profile.account_status === 'frozen'
                        ? 'Some services on your account are temporarily unavailable. Please contact FundFort Bank for assistance.'
                        : profile.transfer_restricted && profile.withdraw_restricted
                        ? 'Transfers and withdrawals are currently restricted. Please contact FundFort Bank for assistance.'
                        : profile.transfer_restricted
                        ? 'Transfers from your account are currently restricted. Please contact FundFort Bank for assistance.'
                        : 'Withdrawals from your account are currently restricted. Please contact FundFort Bank for assistance.'}
                    </p>
                  </div>
                </div>
              </section>
            )}

            {/* QUICK ACTIONS */}
            <section className="mb-8">

              <div className="flex items-center justify-between mb-4">

                <h3 className="text-base font-bold text-[#002147]">
                  Quick Actions
                </h3>

                <span className="text-xs text-slate-400">
                  Banking services
                </span>

              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">

                {[
                  {
                    title: 'Transfer',
                    icon: '↗',
                    action: () => handleQuickAction('transfer'),
                    primary: true
                  },
                  {
                    title: 'Other Banks',
                    icon: '⇄',
                    action: () => handleQuickAction('external-transfer')
                  },
                  {
                    title: 'Statement',
                    icon: '▤',
                    action: () => handleQuickAction('statement')
                  },
                  {
                    title: 'Withdraw',
                    icon: '↓',
                    action: () => handleQuickAction('withdraw')
                  },
                  {
                    title: 'Settings',
                    icon: '⚙',
                    action: () => setActiveTab('more')
                  }
                ].map((item) => (

                  <button
                    key={item.title}
                    onClick={item.action}
                    className={`${buttonClass} p-5 sm:p-6 text-left border rounded-2xl min-h-[142px] ${
                      item.primary
                        ? 'bg-[#002147] border-[#002147] text-white shadow-md'
                        : 'bg-white border-slate-200 text-[#002147] hover:border-[#002147]'
                    }`}
                  >

                    <div className={`w-11 h-11 flex items-center justify-center rounded-2xl text-xl mb-4 ${
                      item.primary
                        ? 'bg-white/10 text-[#E7C778]'
                        : 'bg-[#F0F4F9] text-[#002147]'
                    }`}>
                      {item.icon}
                    </div>

                    <p className="text-sm font-bold">
                      {item.title}
                    </p>

                    <p className={`text-[10px] mt-1 ${
                      item.primary ? 'text-slate-300' : 'text-slate-400'
                    }`}>
                      {item.title === 'Transfer'
                        ? 'Send money'
                        : item.title === 'Statement'
                        ? 'View records'
                        : item.title === 'Withdraw'
                        ? 'Access funds'
                        : item.title === 'Other Banks'
                        ? 'International transfers'
                        : 'Manage account'}
                    </p>

                  </button>

                ))}

              </div>
            </section>

            {/* TRANSACTION HISTORY */}
            <section className={`${cardClass} overflow-hidden`}>

              <div className="p-5 sm:p-7 lg:p-8">

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">

                  <div>

                    <h3 className="text-lg font-bold text-[#002147]">
                      Recent Transactions
                    </h3>

                    <p className="text-xs text-slate-500 mt-1">
                      Monitor your account activity.
                    </p>

                  </div>

                  <button
                    onClick={printStatementOfAccount}
                    className={`${buttonClass} bg-[#F0F4F9] hover:bg-[#E4EBF3] text-[#002147] px-4 py-2.5 text-xs font-bold`}
                  >
                    Download Statement ↓
                  </button>

                </div>

                {/* SEARCH AND FILTER */}
                <div className="flex flex-col sm:flex-row gap-3 mb-5">

                  <div className="relative flex-1">

                    <svg
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                      width="17"
                      height="17"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    >
                      <circle cx="11" cy="11" r="8"/>
                      <path d="m21 21-4.35-4.35"/>
                    </svg>

                    <input
                      type="text"
                      value={txSearch}
                      onChange={(e) => setTxSearch(e.target.value)}
                      placeholder="Search transactions..."
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-4 py-3 text-xs outline-none focus:border-[#002147] focus:bg-white"
                    />

                  </div>

                  <div className="flex gap-1 bg-slate-100 rounded-xl p-1">

                    {[
                      ['all', 'All'],
                      ['credit', 'Credits'],
                      ['debit', 'Debits']
                    ].map(([key, label]) => (

                      <button
                        key={key}
                        type="button"
                        onClick={() => setTxFilter(key)}
                        className={`px-3 py-2 rounded-lg text-[11px] font-bold transition ${
                          txFilter === key
                            ? 'bg-white text-[#002147] shadow-sm'
                            : 'text-slate-500 hover:text-[#002147]'
                        }`}
                      >
                        {label}
                      </button>

                    ))}

                  </div>

                </div>

                {/* TRANSACTION LIST */}
                <div className="divide-y divide-slate-100">

                  {filteredTransactions.map((t) => (

                    <button
                      key={t.id}
                      type="button"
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
                      className="w-full py-4 flex items-center justify-between gap-3 text-left hover:bg-slate-50 transition px-2 rounded-xl"
                    >

                      <div className="flex items-center gap-3 min-w-0">

                        <div className={`w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0 text-lg font-bold ${
                          t.type === 'credit'
                            ? 'bg-emerald-50 text-emerald-600'
                            : 'bg-slate-100 text-[#002147]'
                        }`}>
                          {t.type === 'credit' ? '↓' : '↑'}
                        </div>

                        <div className="min-w-0">

                          <p className="text-sm font-semibold text-slate-800 truncate">
                            {t.description || 'Account Transaction'}
                          </p>

                          <p className="text-[11px] text-slate-400 mt-1">
                            {new Date(t.created_at).toLocaleDateString(undefined, {
                              day: 'numeric',
                              month: 'short',
                              year: 'numeric'
                            })}

                            {' · '}

                            <span className="capitalize">
                              {t.status || 'Completed'}
                            </span>
                          </p>

                        </div>

                      </div>

                      <div className="text-right flex-shrink-0">

                        <p className={`text-sm font-bold ${
                          t.type === 'credit'
                            ? 'text-emerald-600'
                            : 'text-slate-800'
                        }`}>
                          {t.type === 'credit' ? '+' : '−'}
                          {formatMoney(t.amount, profile.currency)}
                        </p>

                        <p className="text-[10px] text-slate-400 mt-1">
                          View receipt →
                        </p>

                      </div>

                    </button>

                  ))}

                  {filteredTransactions.length === 0 && (

                    <div className="py-14 text-center">

                      <div className="w-14 h-14 rounded-full bg-slate-100 flex items-center justify-center mx-auto mb-3 text-2xl">
                        ▤
                      </div>

                      <p className="text-sm font-semibold text-slate-600">
                        No transactions found
                      </p>

                      <p className="text-xs text-slate-400 mt-1">
                        Your account activity will appear here.
                      </p>

                    </div>

                  )}

                </div>

              </div>
            </section>

          </>

        )}

      </main>

      {/* MOBILE NAVIGATION */}
      <nav className="fixed bottom-0 left-0 right-0 bg-white/95 backdrop-blur-xl border-t border-slate-200 grid grid-cols-4 px-2 py-3 md:hidden z-[900] shadow-lg">

        {[
          ['home', 'Home', '⌂'],
          ['transfer', 'Transfer', '↗'],
          ['statement', 'Statement', '▤'],
          ['more', 'Settings', '⚙']
        ].map(([key, label, icon]) => (

          <button
            key={key}
            onClick={() => {

              if (key === 'transfer') {
                handleQuickAction('transfer');
              } else if (key === 'statement') {
                handleQuickAction('statement');
              } else {
                setActiveTab(key);
              }

            }}
            className={`flex flex-col items-center gap-1 ${
              activeTab === key
                ? 'text-[#002147]'
                : 'text-slate-400'
            }`}
          >

            <span className="text-xl leading-none">
              {icon}
            </span>

            <span className="text-[10px] font-bold">
              {label}
            </span>

          </button>

        ))}

      </nav>

      {/* TRANSFER MODAL */}
      {showTransfer && (

        <div className="fixed inset-0 z-[5000] flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4">

          <div className="w-full max-w-md max-h-[90vh] flex flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">

            <header className="flex items-center justify-between bg-[#002147] px-6 py-5 text-white">

              <div>

                <p className="text-[10px] font-bold uppercase tracking-widest text-[#E7C778]">
                  FundFort Banking
                </p>

                <h3 className="text-lg font-bold mt-1">
                  Send Money
                </h3>

              </div>

              <button
                onClick={() => setShowTransfer(false)}
                aria-label="Close transfer"
                className="w-9 h-9 rounded-full bg-white/10 text-2xl hover:bg-white/20"
              >
                ×
              </button>

            </header>

            <div className="overflow-y-auto p-6">

              {transferError && (
                <div className="mb-4 rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs text-rose-700">
                  {transferError}
                </div>
              )}

              <form onSubmit={handleTransferSubmit} className="space-y-5">

                <div>

                  <label className="block text-xs font-semibold text-slate-600 mb-2">
                    Recipient Account Number
                  </label>

                  <input
                    type="text"
                    required
                    value={transferForm.account_id}
                    onChange={(e) =>
                      setTransferForm({
                        ...transferForm,
                        account_id: e.target.value
                      })
                    }
                    placeholder="Enter account number"
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-[#002147]"
                  />

                  {recipientLookup.loading && (
                    <p className="mt-2 text-xs text-slate-400">
                      Verifying account...
                    </p>
                  )}

                  {recipientLookup.name && (
                    <div className="mt-3 rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-xs font-semibold text-emerald-700">
                      ✓ Verified Beneficiary: {recipientLookup.name}
                    </div>
                  )}

                  {recipientLookup.error && (
                    <p className="mt-2 text-xs text-rose-600">
                      {recipientLookup.error}
                    </p>
                  )}

                </div>

                <div>

                  <label className="block text-xs font-semibold text-slate-600 mb-2">
                    Transfer Amount ({profile.currency || 'USD'})
                  </label>

                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    required
                    value={transferForm.amount}
                    onChange={(e) =>
                      setTransferForm({
                        ...transferForm,
                        amount: e.target.value
                      })
                    }
                    placeholder="0.00"
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 text-lg font-bold outline-none focus:border-[#002147]"
                  />

                </div>

                <div>

                  <label className="block text-xs font-semibold text-slate-600 mb-2">
                    Payment Description
                  </label>

                  <input
                    type="text"
                    value={transferForm.description}
                    onChange={(e) =>
                      setTransferForm({
                        ...transferForm,
                        description: e.target.value
                      })
                    }
                    placeholder="What is this payment for?"
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-[#002147]"
                  />

                </div>

                <div className="rounded-xl bg-slate-50 p-4 border border-slate-200">

                  <label className="block text-xs font-semibold text-slate-600 mb-2">
                    Confirm Account Password
                  </label>

                  <input
                    type="password"
                    required
                    value={transferForm.password}
                    onChange={(e) =>
                      setTransferForm({
                        ...transferForm,
                        password: e.target.value
                      })
                    }
                    placeholder="Enter password"
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-[#002147]"
                  />

                </div>

                <button
                  type="submit"
                  disabled={transferLoading || !recipientLookup.name}
                  className={`w-full ${buttonClass} bg-[#002147] text-white py-4 text-sm font-bold hover:bg-[#07345F] disabled:opacity-50`}
                >
                  {transferLoading ? 'Processing Transfer...' : 'Continue Transfer'}
                </button>

              </form>

            </div>

          </div>

        </div>

      )}

      {/* RECEIPT MODAL */}
      {activeReceipt && (

        <div className="fixed inset-0 z-[5500] flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4">

          <div className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-2xl bg-white shadow-2xl">

            <div className="bg-gradient-to-br from-[#002147] to-[#07345F] p-7 text-center text-white">

              <img
                src="/logo.png"
                alt="FundFort"
                className="w-12 h-12 object-contain mx-auto mb-3"
              />

              <p className="text-[10px] font-bold uppercase tracking-widest text-[#E7C778]">
                Transaction Receipt
              </p>

              <h3 className="text-3xl font-bold mt-3">
                {formatMoney(activeReceipt.amount, activeReceipt.currency)}
              </h3>

              <span className="inline-block mt-3 rounded-full bg-emerald-500/20 text-emerald-300 px-3 py-1 text-[10px] font-bold uppercase">
                {activeReceipt.status}
              </span>

            </div>

            <div className="p-6 space-y-4">

              {[
                [
                  'Beneficiary',
                  activeReceipt.recipient_name
                    ? `${activeReceipt.recipient_name} (${activeReceipt.recipient_account})`
                    : null
                ],
                ['Description', activeReceipt.description || '—'],
                ['Reference', activeReceipt.reference || '—'],
                ['Date & Time', new Date(activeReceipt.date).toLocaleString()]
              ].filter(([, value]) => value !== null).map(([label, value]) => (

                <div
                  key={label}
                  className="flex justify-between gap-4 border-b border-slate-100 pb-3"
                >

                  <span className="text-xs text-slate-400">
                    {label}
                  </span>

                  <span className="text-xs font-semibold text-slate-800 text-right break-all">
                    {value}
                  </span>

                </div>

              ))}

              <div className="grid grid-cols-2 gap-3 pt-3">

                <button
                  onClick={() => shareToWhatsApp(activeReceipt)}
                  className={`${buttonClass} bg-emerald-600 text-white py-3 text-xs font-bold hover:bg-emerald-700`}
                >
                  WhatsApp
                </button>

                <button
                  onClick={() => printReceiptPDF(activeReceipt)}
                  className={`${buttonClass} bg-[#002147] text-white py-3 text-xs font-bold hover:bg-[#07345F]`}
                >
                  Print Receipt
                </button>

              </div>

              <button
                onClick={() => setActiveReceipt(null)}
                className={`w-full ${buttonClass} border border-slate-200 py-3 text-xs font-bold text-slate-600 hover:bg-slate-50`}
              >
                Close Receipt
              </button>

            </div>

          </div>

        </div>

      )}

      {/* RESTRICTION MODAL */}
      {restriction && (

        <div className="fixed inset-0 z-[6000] flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-5">

          <div className="w-full max-w-sm rounded-2xl bg-white p-7 text-center shadow-2xl">

            <div className="w-14 h-14 rounded-full bg-amber-50 text-amber-600 flex items-center justify-center text-2xl mx-auto mb-4">
              !
            </div>

            <h3 className="text-lg font-bold text-[#002147]">
              {restriction.title}
            </h3>

            <p className="text-xs leading-6 text-slate-500 mt-3 mb-6">
              {restriction.reason}
            </p>

            <button
              onClick={() => setRestriction(null)}
              className={`w-full ${buttonClass} bg-[#002147] text-white py-3.5 text-xs font-bold hover:bg-[#07345F]`}
            >
              Understood
            </button>

          </div>

        </div>

      )}

    </div>
  );
}