import React, { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useNavigate, Link, useSearchParams } from 'react-router-dom';

const isValidEmail = (value) =>
  /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(String(value || '').trim());

export default function Login() {
  const [searchParams] = useSearchParams();
  const paramMode = searchParams.get('mode');
  const validModes = ['login', 'signup', 'verify-otp', 'complete-signup', 'forgot', 'reset-otp', 'force-reset'];
  const initialMode = validModes.includes(paramMode) ? paramMode : 'login';

  const [mode, setMode] = useState(initialMode);
  const [allowPublicSignup, setAllowPublicSignup] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [popup, setPopup] = useState(null);

  const [signupForm, setSignupForm] = useState({
    password: '',
    confirmPassword: '',
    full_name: '',
    phone: '',
    address: '',
    account_type: 'Standard',
    currency: 'USD'
  });

  const navigate = useNavigate();

  useEffect(() => {
    const m = searchParams.get('mode');
    if (validModes.includes(m)) setMode(m);
  }, [searchParams]);

  useEffect(() => {
    (async () => {
      const { data } = await supabase
        .from('app_settings')
        .select('value')
        .eq('key', 'allow_public_signup')
        .maybeSingle();
      if (data && data.value === false) {
        setAllowPublicSignup(false);
      }
    })();
  }, []);

  const clearMessages = () => {
    setError('');
    setNotice('');
  };

  const checkEmailOrPopup = (value) => {
    if (!isValidEmail(value)) {
      setPopup({
        title: 'Invalid Email Address',
        message: 'Please enter a valid email address to continue.'
      });
      return false;
    }
    return true;
  };

  const routeAfterAuth = async (user) => {
    const { data: admin } = await supabase
      .from('admins')
      .select('id')
      .eq('id', user.id)
      .maybeSingle();

    if (admin) {
      navigate('/admin');
      return;
    }

    if (user?.user_metadata?.must_change_password) {
      setNewPassword('');
      setConfirmPassword('');
      setMode('force-reset');
      setNotice('Please set a new password to continue.');
      return;
    }

    navigate('/dashboard');
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    clearMessages();
    if (!checkEmailOrPopup(email)) return;

    setLoading(true);
    try {
      const { data: authData, error: loginError } = await supabase.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password
      });

      if (loginError) {
        setError('Invalid email or password.');
        return;
      }

      await routeAfterAuth(authData.user);
    } catch (err) {
      setError(err.message || 'Could not sign in.');
    } finally {
      setLoading(false);
    }
  };

  const handleSendSignupOtp = async (e) => {
    e.preventDefault();
    clearMessages();

    if (!allowPublicSignup) {
      setPopup({
        title: 'Registration Unavailable',
        message: 'New account registration is currently unavailable.'
      });
      return;
    }

    if (!checkEmailOrPopup(email)) return;

    setLoading(true);
    try {
      const { data, error: fnError } = await supabase.functions.invoke('auth-otp-signup', {
        body: {
          action: 'send_otp',
          email: email.trim().toLowerCase()
        }
      });

      if (fnError) {
        let errMsg = fnError.message;
        try {
          const parsed = await fnError.context?.json();
          if (parsed?.error === 'ALREADY_REGISTERED') {
            setPopup({
              title: 'Email Already Registered',
              message: 'An account with this email already exists. Please sign in.'
            });
            return;
          }
          if (parsed?.error === 'INVALID_EMAIL') {
            setPopup({
              title: 'Invalid Email Address',
              message: 'Please enter a valid email address.'
            });
            return;
          }
          if (parsed?.message) errMsg = parsed.message;
        } catch (_) {}
        throw new Error(errMsg);
      }

      if (data?.error === 'ALREADY_REGISTERED') {
        setPopup({
          title: 'Email Already Registered',
          message: 'An account with this email already exists. Please sign in.'
        });
        return;
      }

      if (!data?.success) {
        throw new Error(data?.message || 'Could not send verification code.');
      }

      setOtp('');
      setMode('verify-otp');
      setNotice('A 5-digit verification code has been sent to your email.');
    } catch (err) {
      setError(err.message || 'Could not send verification code.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifySignupOtp = async (e) => {
    e.preventDefault();
    clearMessages();
    if (!checkEmailOrPopup(email)) return;

    setLoading(true);
    try {
      const { data, error: fnError } = await supabase.functions.invoke('auth-otp-signup', {
        body: {
          action: 'verify_otp',
          email: email.trim().toLowerCase(),
          otp: otp.trim()
        }
      });

      if (fnError) {
        let errMsg = 'Invalid or expired verification code.';
        try {
          const parsed = await fnError.context?.json();
          if (parsed?.message) errMsg = parsed.message;
        } catch (_) {}
        throw new Error(errMsg);
      }

      if (!data?.verified) {
        throw new Error(data?.message || 'Invalid verification code.');
      }

      setMode('complete-signup');
      setNotice('Email verified. Complete your account details below.');
    } catch (err) {
      setError(err.message || 'Invalid or expired verification code.');
    } finally {
      setLoading(false);
    }
  };

  const handleCompleteSignup = async (e) => {
    e.preventDefault();
    clearMessages();

    if (signupForm.password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (signupForm.password !== signupForm.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    if (!signupForm.full_name.trim()) {
      setError('Full name is required.');
      return;
    }

    setLoading(true);
    try {
      const cleanEmail = email.trim().toLowerCase();
      const { data, error: fnError } = await supabase.functions.invoke('auth-otp-signup', {
        body: {
          action: 'complete_signup',
          email: cleanEmail,
          password: signupForm.password,
          full_name: signupForm.full_name.trim(),
          phone: signupForm.phone.trim(),
          address: signupForm.address.trim(),
          account_type: signupForm.account_type,
          currency: signupForm.currency
        }
      });

      if (fnError) {
        let errMsg = 'Could not complete registration.';
        try {
          const parsed = await fnError.context?.json();
          if (parsed?.error === 'OTP_REQUIRED') {
            setMode('verify-otp');
            setError('Verification expired. Please verify your code again.');
            return;
          }
          if (parsed?.message) errMsg = parsed.message;
        } catch (_) {}
        throw new Error(errMsg);
      }

      if (!data?.success) {
        throw new Error(data?.message || 'Could not create account.');
      }

      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password: signupForm.password
      });

      if (signInError) {
        setMode('login');
        setNotice('Account created. Please sign in.');
        return;
      }

      navigate('/dashboard');
    } catch (err) {
      setError(err.message || 'Could not complete account creation.');
    } finally {
      setLoading(false);
    }
  };

  const handleForceResetPassword = async (e) => {
    e.preventDefault();
    clearMessages();
    if (newPassword.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      const { error: updateError } = await supabase.auth.updateUser({
        password: newPassword,
        data: { must_change_password: false }
      });
      if (updateError) throw updateError;
      navigate('/dashboard');
    } catch (err) {
      setError(err.message || 'Could not update password.');
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async (e) => {
    e.preventDefault();
    clearMessages();
    if (!checkEmailOrPopup(email)) return;

    setLoading(true);
    try {
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(
        email.trim().toLowerCase()
      );
      if (resetError) throw resetError;

      setOtp('');
      setNewPassword('');
      setMode('reset-otp');
      setNotice('A reset code has been sent to your email.');
    } catch (err) {
      setError(err.message || 'Could not send reset code.');
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    clearMessages();
    if (newPassword.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setLoading(true);
    try {
      const { error: verifyError } = await supabase.auth.verifyOtp({
        email: email.trim().toLowerCase(),
        token: otp.trim(),
        type: 'recovery'
      });
      if (verifyError) throw verifyError;

      const { error: updateError } = await supabase.auth.updateUser({
        password: newPassword,
        data: { must_change_password: false }
      });
      if (updateError) throw updateError;

      await supabase.auth.signOut();
      setPassword('');
      setMode('login');
      setNotice('Password updated. Please sign in.');
    } catch (err) {
      setError(err.message || 'Invalid code or could not update password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F9FC] flex flex-col items-center justify-center px-4 py-10">
      <Link to="/" className="flex items-center gap-2 sm:gap-4 mb-8 min-w-0">
        <img
          src="/logo.png"
          alt="FundFort Bank"
          className="w-[72px] h-[72px] sm:w-[105px] sm:h-[105px] object-contain flex-shrink-0"
        />

        <div className="min-w-0">
          <h1 className="text-[22px] sm:text-[36px] font-black text-[#002147] tracking-tight leading-none whitespace-nowrap">
            FundFort Bank
          </h1>

          <div className="flex items-center gap-2 mt-3">
            <span className="h-[3px] w-7 sm:w-12 bg-[#C49A45]"></span>
            <span className="text-[8px] sm:text-[11px] font-extrabold text-slate-500 uppercase tracking-[0.16em] sm:tracking-[0.22em] whitespace-nowrap">
              Banking &amp; Wealth
            </span>
          </div>
        </div>
      </Link>

      <div className="w-full max-w-md bg-white border border-slate-200 shadow-sm overflow-hidden">
        <div className="h-1 w-full bg-gradient-to-r from-[#C49A45] via-[#E9CE91] to-[#C49A45]"></div>

        <div className="p-7 sm:p-9">
          {error && (
            <div className="mb-5 border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
              {error}
            </div>
          )}
          {notice && (
            <div className="mb-5 border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-700">
              {notice}
            </div>
          )}

          {/* SIGN IN */}
          {mode === 'login' && (
            <>
              <h2 className="text-xl font-bold text-[#002147]">Sign In</h2>
              <p className="text-slate-500 text-xs mt-1 mb-6">
                Enter your email and password to access your account.
              </p>

              <form onSubmit={handleLogin} noValidate className="space-y-4">
                <div>
                  <label className="text-xs font-semibold text-[#002147] block mb-1.5">
                    Email Address
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    placeholder="name@email.com"
                    className="w-full border border-slate-300 px-3.5 py-3 text-sm text-slate-800 focus:border-[#002147] outline-none"
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-semibold text-[#002147]">Password</label>
                    <button
                      type="button"
                      onClick={() => { clearMessages(); setMode('forgot'); }}
                      className="text-xs font-semibold text-[#002147] hover:text-[#C49A45] transition"
                    >
                      Forgot password?
                    </button>
                  </div>
                  <div className="relative">
                    <input
                      type={show ? 'text' : 'password'}
                      required
                      value={password}
                      placeholder="Enter password"
                      className="w-full border border-slate-300 px-3.5 py-3 pr-14 text-sm text-slate-800 focus:border-[#002147] outline-none"
                      onChange={(e) => setPassword(e.target.value)}
                    />
                    <button
                      type="button"
                      onClick={() => setShow(!show)}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-semibold text-slate-500 hover:text-[#002147]"
                    >
                      {show ? 'Hide' : 'Show'}
                    </button>
                  </div>
                </div>

                <button
                  disabled={loading}
                  className="w-full bg-[#002147] text-white py-3.5 text-xs font-bold uppercase tracking-widest hover:bg-[#07345F] transition disabled:opacity-50 cursor-pointer"
                >
                  {loading ? 'Signing in...' : 'Sign In'}
                </button>
              </form>

              <p className="mt-6 pt-5 border-t border-slate-100 text-center text-xs text-slate-500">
                New to FundFort Bank?{' '}
                <button
                  type="button"
                  onClick={() => { clearMessages(); setMode('signup'); }}
                  className="font-bold text-[#002147] hover:text-[#C49A45] transition cursor-pointer"
                >
                  Open an Account
                </button>
              </p>
            </>
          )}

          {/* OPEN ACCOUNT - EMAIL */}
          {mode === 'signup' && (
            <>
              <h2 className="text-xl font-bold text-[#002147]">Open an Account</h2>
              <p className="text-slate-500 text-xs mt-1 mb-6">
                Enter your email address to receive a verification code.
              </p>

              {!allowPublicSignup && (
                <div className="border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-800 mb-4">
                  New account registration is currently unavailable.
                </div>
              )}

              <form onSubmit={handleSendSignupOtp} noValidate className="space-y-4">
                <div>
                  <label className="text-xs font-semibold text-[#002147] block mb-1.5">
                    Email Address
                  </label>
                  <input
                    type="email"
                    required
                    disabled={!allowPublicSignup}
                    value={email}
                    placeholder="name@email.com"
                    className="w-full border border-slate-300 px-3.5 py-3 text-sm text-slate-800 focus:border-[#002147] outline-none disabled:bg-slate-100"
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>

                <button
                  disabled={loading || !allowPublicSignup}
                  className="w-full bg-[#002147] text-white py-3.5 text-xs font-bold uppercase tracking-widest hover:bg-[#07345F] transition disabled:opacity-50 cursor-pointer"
                >
                  {loading ? 'Sending code...' : 'Continue'}
                </button>
              </form>

              <p className="mt-6 pt-5 border-t border-slate-100 text-center text-xs text-slate-500">
                Already have an account?{' '}
                <button
                  type="button"
                  onClick={() => { clearMessages(); setMode('login'); }}
                  className="font-bold text-[#002147] hover:text-[#C49A45] transition cursor-pointer"
                >
                  Sign In
                </button>
              </p>
            </>
          )}

          {/* VERIFY OTP */}
          {mode === 'verify-otp' && (
            <>
              <h2 className="text-xl font-bold text-[#002147]">Verify Email</h2>
              <p className="text-slate-500 text-xs mt-1 mb-6">
                Enter the 5-digit code sent to <strong className="text-slate-700">{email}</strong>.
              </p>

              <form onSubmit={handleVerifySignupOtp} noValidate className="space-y-4">
                <div>
                  <label className="text-xs font-semibold text-[#002147] block mb-1.5">
                    Verification Code
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    required
                    maxLength={5}
                    value={otp}
                    placeholder="12345"
                    className="w-full border border-slate-300 px-3.5 py-3 text-center font-mono text-xl tracking-[0.4em] text-slate-800 focus:border-[#002147] outline-none"
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                  />
                </div>

                <button
                  disabled={loading || otp.length < 5}
                  className="w-full bg-[#002147] text-white py-3.5 text-xs font-bold uppercase tracking-widest hover:bg-[#07345F] transition disabled:opacity-50 cursor-pointer"
                >
                  {loading ? 'Verifying...' : 'Verify Code'}
                </button>
              </form>

              <div className="mt-6 pt-5 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                <button
                  type="button"
                  disabled={loading}
                  onClick={handleSendSignupOtp}
                  className="font-semibold text-[#002147] hover:text-[#C49A45] cursor-pointer"
                >
                  Resend Code
                </button>
                <button
                  type="button"
                  onClick={() => { clearMessages(); setMode('signup'); }}
                  className="font-semibold hover:text-[#002147] cursor-pointer"
                >
                  Change Email
                </button>
              </div>
            </>
          )}

          {/* COMPLETE ACCOUNT */}
          {mode === 'complete-signup' && (
            <>
              <h2 className="text-xl font-bold text-[#002147]">Account Details</h2>
              <p className="text-slate-500 text-xs mt-1 mb-5">
                {email}
              </p>

              <form onSubmit={handleCompleteSignup} className="space-y-3.5">
                <div>
                  <label className="text-xs font-semibold text-[#002147] block mb-1">Full Name</label>
                  <input
                    type="text"
                    required
                    value={signupForm.full_name}
                    placeholder="Full name"
                    className="w-full border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-[#002147]"
                    onChange={(e) => setSignupForm({ ...signupForm, full_name: e.target.value })}
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-[#002147] block mb-1">Password</label>
                  <input
                    type={show ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={signupForm.password}
                    placeholder="Minimum 6 characters"
                    className="w-full border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-[#002147]"
                    onChange={(e) => setSignupForm({ ...signupForm, password: e.target.value })}
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-[#002147] block mb-1">Confirm Password</label>
                  <input
                    type={show ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={signupForm.confirmPassword}
                    placeholder="Re-enter password"
                    className="w-full border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-[#002147]"
                    onChange={(e) => setSignupForm({ ...signupForm, confirmPassword: e.target.value })}
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-[#002147] block mb-1">Phone Number</label>
                  <input
                    type="tel"
                    required
                    value={signupForm.phone}
                    placeholder="Phone number"
                    className="w-full border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-[#002147]"
                    onChange={(e) => setSignupForm({ ...signupForm, phone: e.target.value })}
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-[#002147] block mb-1">Address</label>
                  <input
                    type="text"
                    required
                    value={signupForm.address}
                    placeholder="Residential address"
                    className="w-full border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-[#002147]"
                    onChange={(e) => setSignupForm({ ...signupForm, address: e.target.value })}
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-[#002147] block mb-1">Account Type</label>
                    <select
                      value={signupForm.account_type}
                      onChange={(e) => setSignupForm({ ...signupForm, account_type: e.target.value })}
                      className="w-full border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-[#002147]"
                    >
                      {['Standard', 'Silver', 'Gold', 'Platinum'].map((x) => (
                        <option key={x}>{x}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-[#002147] block mb-1">Currency</label>
                    <select
                      value={signupForm.currency}
                      onChange={(e) => setSignupForm({ ...signupForm, currency: e.target.value })}
                      className="w-full border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-[#002147]"
                    >
                      {['USD', 'NGN', 'GBP', 'EUR', 'CAD', 'AUD'].map((x) => (
                        <option key={x}>{x}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <button
                  disabled={loading}
                  className="w-full bg-[#002147] text-white py-3.5 text-xs font-bold uppercase tracking-widest hover:bg-[#07345F] transition disabled:opacity-50 mt-2 cursor-pointer"
                >
                  {loading ? 'Creating Account...' : 'Create Account'}
                </button>
              </form>
            </>
          )}

          {/* FORCE RESET PASSWORD */}
          {mode === 'force-reset' && (
            <>
              <h2 className="text-xl font-bold text-[#002147]">Set New Password</h2>
              <p className="text-slate-500 text-xs mt-1 mb-6">
                Create a new password for your account.
              </p>

              <form onSubmit={handleForceResetPassword} className="space-y-4">
                <div>
                  <label className="text-xs font-semibold text-[#002147] block mb-1.5">New Password</label>
                  <input
                    type={show ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={newPassword}
                    placeholder="Minimum 6 characters"
                    className="w-full border border-slate-300 px-3.5 py-3 text-sm focus:border-[#002147] outline-none"
                    onChange={(e) => setNewPassword(e.target.value)}
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-[#002147] block mb-1.5">Confirm New Password</label>
                  <input
                    type={show ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={confirmPassword}
                    placeholder="Re-enter new password"
                    className="w-full border border-slate-300 px-3.5 py-3 text-sm focus:border-[#002147] outline-none"
                    onChange={(e) => setConfirmPassword(e.target.value)}
                  />
                </div>

                <button
                  disabled={loading}
                  className="w-full bg-[#002147] text-white py-3.5 text-xs font-bold uppercase tracking-widest hover:bg-[#07345F] transition disabled:opacity-50 cursor-pointer"
                >
                  {loading ? 'Saving...' : 'Save Password'}
                </button>
              </form>
            </>
          )}

          {/* FORGOT PASSWORD */}
          {mode === 'forgot' && (
            <>
              <h2 className="text-xl font-bold text-[#002147]">Reset Password</h2>
              <p className="text-slate-500 text-xs mt-1 mb-6">
                Enter your email address to receive a reset code.
              </p>

              <form onSubmit={handleForgotPassword} noValidate className="space-y-4">
                <div>
                  <label className="text-xs font-semibold text-[#002147] block mb-1.5">
                    Email Address
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    placeholder="name@email.com"
                    className="w-full border border-slate-300 px-3.5 py-3 text-sm focus:border-[#002147] outline-none"
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>

                <button
                  disabled={loading}
                  className="w-full bg-[#002147] text-white py-3.5 text-xs font-bold uppercase tracking-widest hover:bg-[#07345F] transition disabled:opacity-50 cursor-pointer"
                >
                  {loading ? 'Sending...' : 'Send Reset Code'}
                </button>
              </form>

              <p className="mt-6 pt-5 border-t border-slate-100 text-center text-xs text-slate-500">
                <button
                  type="button"
                  onClick={() => { clearMessages(); setMode('login'); }}
                  className="font-bold text-[#002147] hover:text-[#C49A45] transition cursor-pointer"
                >
                  Back to Sign In
                </button>
              </p>
            </>
          )}

          {/* RESET WITH OTP */}
          {mode === 'reset-otp' && (
            <>
              <h2 className="text-xl font-bold text-[#002147]">Set New Password</h2>
              <p className="text-slate-500 text-xs mt-1 mb-6">
                Enter the code sent to <strong className="text-slate-700">{email}</strong>.
              </p>

              <form onSubmit={handleResetPassword} className="space-y-4">
                <div>
                  <label className="text-xs font-semibold text-[#002147] block mb-1.5">Reset Code</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    required
                    maxLength={10}
                    value={otp}
                    placeholder="Enter code"
                    className="w-full border border-slate-300 px-3.5 py-3 text-center font-mono text-lg tracking-[0.3em] focus:border-[#002147] outline-none"
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-[#002147] block mb-1.5">New Password</label>
                  <input
                    type={show ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={newPassword}
                    placeholder="Minimum 6 characters"
                    className="w-full border border-slate-300 px-3.5 py-3 text-sm focus:border-[#002147] outline-none"
                    onChange={(e) => setNewPassword(e.target.value)}
                  />
                </div>

                <button
                  disabled={loading}
                  className="w-full bg-[#002147] text-white py-3.5 text-xs font-bold uppercase tracking-widest hover:bg-[#07345F] transition disabled:opacity-50 cursor-pointer"
                >
                  {loading ? 'Updating...' : 'Reset Password'}
                </button>
              </form>

              <p className="mt-6 pt-5 border-t border-slate-100 text-center text-xs text-slate-500">
                <button
                  type="button"
                  onClick={() => { clearMessages(); setMode('login'); }}
                  className="font-bold text-[#002147] hover:text-[#C49A45] transition cursor-pointer"
                >
                  Back to Sign In
                </button>
              </p>
            </>
          )}
        </div>
      </div>

      {/* POPUP MODAL */}
      {popup && (
        <div className="fixed inset-0 z-[5000] flex items-center justify-center bg-slate-900/60 p-6 backdrop-blur-sm">
          <div className="w-full max-w-sm bg-white border border-slate-200 p-7 text-center shadow-2xl">
            <h3 className="text-lg font-bold text-[#002147]">{popup.title}</h3>
            <p className="mt-2 text-xs leading-6 text-slate-500">{popup.message}</p>
            <button
              onClick={() => setPopup(null)}
              className="mt-6 w-full bg-[#002147] py-3 text-xs font-bold uppercase tracking-widest text-white hover:bg-[#07345F] transition cursor-pointer"
            >
              OK
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
