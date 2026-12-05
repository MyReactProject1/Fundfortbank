import React from 'react';
import { Link } from 'react-router-dom';

export default function Home() {
  return (
    <div className="min-h-screen bg-white">

      {/* Premium Banking Header */}
      <nav className="sticky top-0 z-[100] bg-white border-b border-slate-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="h-20 flex items-center">

            {/* Brand Identity */}
            <div className="flex items-center gap-3 sm:gap-4">

              {/* FundFort Logo */}
              <div className="flex-shrink-0">
                <img
                  src="/logo.png"
                  alt="FundFort Bank Logo"
                  className="w-16 h-16 sm:w-[72px] sm:h-[72px] object-contain rounded-lg"
                />
              </div>

              {/* Bank Name */}
              <div className="flex flex-col justify-center">

                <h1 className="text-[23px] sm:text-[29px] font-extrabold text-[#002147] tracking-tight leading-none">
                  FundFort Bank
                </h1>

                <div className="flex items-center gap-2 mt-2">
                  <span className="h-[2px] w-7 bg-[#C49A45]"></span>

                  <span className="text-[9px] sm:text-[10px] font-bold text-slate-500 uppercase tracking-[0.22em]">
                    Banking & Wealth
                  </span>
                </div>

              </div>
            </div>

          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <header className="max-w-7xl mx-auto px-4 py-12 md:py-24 grid md:grid-cols-2 gap-12 items-center">

        <div className="text-center md:text-left">

          <span className="text-[10px] font-bold text-emerald-600 uppercase tracking-[0.3em] mb-4 block">
            UK Institutional Wealth Management
          </span>

          <h2 className="text-4xl md:text-6xl font-bold text-[#002147] leading-tight mb-6">
            Global Assets. <br /> Dedicated Security.
          </h2>

          <p className="text-slate-500 text-lg mb-10 max-w-lg mx-auto md:mx-0">
            Secure multi-currency accounts and wealth management for private individuals and corporate partners.
          </p>

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row gap-3 justify-center md:justify-start">

            <Link
              to="/login?mode=signup"
              className="inline-block bg-[#002147] text-white px-8 py-4 font-bold text-sm uppercase tracking-widest hover:bg-emerald-700 transition-all text-center"
            >
              Open an Account
            </Link>

            <Link
              to="/login"
              className="inline-block border border-[#002147] text-[#002147] px-8 py-4 font-bold text-sm uppercase tracking-widest hover:bg-slate-50 transition-all text-center"
            >
              Sign In
            </Link>

          </div>
        </div>

        {/* Banking Image */}
        <div className="hidden md:block bg-slate-100 h-[400px] border border-slate-200">
          <img
            src="https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?q=80&w=1000&auto=format&fit=crop"
            className="w-full h-full object-cover grayscale"
            alt="Bank Headquarters"
          />
        </div>

      </header>

      {/* Banking Features */}
      <section className="bg-slate-50 border-y border-slate-200 py-16 px-4">

        <div className="max-w-7xl mx-auto grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-8">

          {/* Feature 1 */}
          <div className="bg-white p-8 border border-slate-200">

            <h4 className="font-bold text-[#002147] uppercase text-sm mb-3">
              Swift Liquidity
            </h4>

            <p className="text-slate-500 text-sm">
              International wire transfers processed via secure SWIFT/SEPA gateways.
            </p>

          </div>

          {/* Feature 2 */}
          <div className="bg-white p-8 border border-slate-200">

            <h4 className="font-bold text-[#002147] uppercase text-sm mb-3">
              Wealth Protection
            </h4>

            <p className="text-slate-500 text-sm">
              High-tier encryption protocols ensuring total anonymity of ledger records.
            </p>

          </div>

          {/* Feature 3 */}
          <div className="bg-white p-8 border border-slate-200 sm:col-span-2 md:col-span-1">

            <h4 className="font-bold text-[#002147] uppercase text-sm mb-3">
              Relationship Management
            </h4>

            <p className="text-slate-500 text-sm">
              Dedicated case managers available 24/7 for all premier account holders.
            </p>

          </div>

        </div>

      </section>

      {/* Office Details */}
      <section className="max-w-7xl mx-auto px-4 py-20 text-center">

        <h3 className="text-2xl font-bold text-[#002147] mb-4">
          Contact Our London Office
        </h3>

        <p className="text-slate-500 text-sm mb-8">
          25 Canada Square, Canary Wharf, London, E14 5LB
        </p>

        <p className="font-bold text-[#002147]">
          support@fundfort.online
        </p>

      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200 py-10 text-center text-slate-400 text-[10px] uppercase font-bold tracking-widest px-4">

        &copy; 2026 FundFort Bank S.A. | Twitter: @fundfortbank | LinkedIn: /fundfortbank

      </footer>

    </div>
  );
}