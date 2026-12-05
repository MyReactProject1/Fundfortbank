import React, { useState } from 'react';
import { Link } from 'react-router-dom';

export default function Home() {
  const [menuOpen, setMenuOpen] = useState(false);

  const closeMenu = () => setMenuOpen(false);

  return (
    <div className="min-h-screen bg-white text-slate-800 overflow-x-hidden">

      <style>{`

        html {
          scroll-behavior: smooth;
        }

        @keyframes fadeUp {
          from {
            opacity: 0;
            transform: translateY(35px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }

        @keyframes float {
          0%, 100% {
            transform: translateY(0);
          }
          50% {
            transform: translateY(-15px);
          }
        }

        @keyframes slideDown {
          from {
            opacity: 0;
            transform: translateY(-12px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes pulseGlow {
          0%, 100% {
            box-shadow: 0 0 0 rgba(196,154,69,0);
          }
          50% {
            box-shadow: 0 0 30px rgba(196,154,69,0.16);
          }
        }

        .animate-fade-up {
          animation: fadeUp 0.9s ease-out both;
        }

        .animate-fade-in {
          animation: fadeIn 1.2s ease-out both;
        }

        .animate-float {
          animation: float 5s ease-in-out infinite;
        }

        .animate-slide-down {
          animation: slideDown 0.25s ease-out both;
        }

        .animate-glow {
          animation: pulseGlow 4s ease-in-out infinite;
        }

        .service-card {
          transition: all 0.35s ease;
        }

        .service-card:hover {
          transform: translateY(-9px);
          border-color: #C49A45;
          box-shadow: 0 18px 40px rgba(0,33,71,0.09);
        }

        .gold-line {
          background: linear-gradient(
            90deg,
            #C49A45,
            #E7C778,
            #C49A45
          );
        }

        .nav-link {
          transition: color 0.25s ease;
        }

        .nav-link:hover {
          color: #C49A45;
        }

        .primary-button {
          transition: all 0.3s ease;
        }

        .primary-button:hover {
          transform: translateY(-3px);
          box-shadow: 0 12px 25px rgba(0,33,71,0.2);
        }

        @media (prefers-reduced-motion: reduce) {
          *, *::before, *::after {
            animation-duration: 0.01ms !important;
            transition-duration: 0.01ms !important;
            scroll-behavior: auto !important;
          }
        }

      `}</style>


      {/* ==========================================
          NAVIGATION HEADER
      ========================================== */}

      <nav className="sticky top-0 z-[1000] bg-white/95 backdrop-blur-xl border-b border-slate-200 shadow-sm">

        <div className="max-w-7xl mx-auto px-4 sm:px-6">

          <div className="min-h-[105px] sm:min-h-[125px] flex items-center justify-between">

            {/* BRAND */}

            <Link
              to="/"
              onClick={closeMenu}
              className="flex items-center gap-3 sm:gap-5"
            >

              <img
                src="/logo.png"
                alt="FundFort Bank"
                className="w-[76px] h-[76px] sm:w-[100px] sm:h-[100px] object-contain"
              />

              <div>

                <h1 className="text-[25px] sm:text-[37px] font-black text-[#002147] tracking-tight leading-none">
                  FundFort Bank
                </h1>

                <div className="flex items-center gap-2 mt-3">

                  <span className="h-[3px] w-8 sm:w-12 bg-[#C49A45]"></span>

                  <span className="text-[9px] sm:text-[12px] font-bold text-slate-500 uppercase tracking-[0.2em]">
                    Banking & Wealth
                  </span>

                </div>

              </div>

            </Link>


            {/* DROPDOWN NAVIGATION */}

            <div className="relative">

              <button
                onClick={() => setMenuOpen(!menuOpen)}
                aria-label="Open navigation menu"
                aria-expanded={menuOpen}
                aria-controls="fundfort-menu"
                className="flex items-center gap-3 bg-[#002147] text-white px-4 sm:px-6 py-3 rounded-sm hover:bg-[#07345f] transition-all"
              >

                <span className="hidden sm:block text-xs font-bold uppercase tracking-widest">
                  Navigation
                </span>

                <div className="flex flex-col gap-[5px]">

                  <span className={`w-6 h-[2px] bg-white transition-all ${
                    menuOpen ? 'rotate-45 translate-y-[7px]' : ''
                  }`}></span>

                  <span className={`w-6 h-[2px] bg-white transition-all ${
                    menuOpen ? 'opacity-0' : ''
                  }`}></span>

                  <span className={`w-6 h-[2px] bg-white transition-all ${
                    menuOpen ? '-rotate-45 -translate-y-[7px]' : ''
                  }`}></span>

                </div>

              </button>


              {/* DROPDOWN PANEL */}

              {menuOpen && (

                <div
                  id="fundfort-menu"
                  className="absolute right-0 top-full mt-4 w-[290px] sm:w-[340px] bg-white shadow-2xl border border-slate-200 rounded-sm animate-slide-down overflow-hidden"
                >

                  <div className="bg-[#002147] text-white p-6">

                    <p className="text-[10px] uppercase tracking-[0.3em] text-[#D6B66E] font-bold mb-2">
                      FUNDFORT BANK
                    </p>

                    <h3 className="text-xl font-bold">
                      Explore Our Platform
                    </h3>

                    <p className="text-xs text-slate-300 mt-2">
                      Banking and wealth management interface.
                    </p>

                  </div>


                  <div className="p-3">

                    <p className="text-[9px] uppercase tracking-widest text-slate-400 font-bold px-3 py-2">
                      Explore
                    </p>

                    <a
                      href="#home"
                      onClick={closeMenu}
                      className="block px-3 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 hover:text-[#C49A45] rounded transition"
                    >
                      Home
                    </a>

                    <a
                      href="#services"
                      onClick={closeMenu}
                      className="block px-3 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 hover:text-[#C49A45] rounded transition"
                    >
                      Banking Services
                    </a>

                    <a
                      href="#security"
                      onClick={closeMenu}
                      className="block px-3 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 hover:text-[#C49A45] rounded transition"
                    >
                      Security & Privacy
                    </a>

                    <a
                      href="#about"
                      onClick={closeMenu}
                      className="block px-3 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 hover:text-[#C49A45] rounded transition"
                    >
                      About FundFort
                    </a>

                    <a
                      href="#contact"
                      onClick={closeMenu}
                      className="block px-3 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 hover:text-[#C49A45] rounded transition"
                    >
                      Contact
                    </a>


                    <div className="border-t border-slate-200 my-3"></div>

                    <p className="text-[9px] uppercase tracking-widest text-slate-400 font-bold px-3 py-2">
                      Account Access
                    </p>

                    <Link
                      to="/login"
                      onClick={closeMenu}
                      className="block px-3 py-3 text-sm font-bold text-[#002147] hover:bg-slate-50 rounded transition"
                    >
                      Sign In →
                    </Link>

                    <Link
                      to="/login?mode=signup"
                      onClick={closeMenu}
                      className="block text-center bg-[#002147] text-white py-4 mt-2 text-xs font-bold uppercase tracking-widest hover:bg-[#07345f] transition"
                    >
                      Open an Account
                    </Link>

                  </div>

                  <div className="gold-line h-[3px]"></div>

                </div>

              )}

            </div>

          </div>

        </div>

      </nav>


      {/* ==========================================
          HERO SECTION
      ========================================== */}

      <section
        id="home"
        className="relative overflow-hidden bg-[#F8FAFC]"
      >

        {/* Decorative Background */}

        <div className="absolute top-10 right-0 w-72 h-72 bg-blue-100/50 rounded-full blur-3xl"></div>

        <div className="absolute bottom-0 left-0 w-72 h-72 bg-amber-100/30 rounded-full blur-3xl"></div>


        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 py-16 md:py-28 grid md:grid-cols-2 gap-14 items-center">

          {/* HERO TEXT */}

          <div className="text-center md:text-left animate-fade-up">

            <div className="inline-flex items-center gap-2 border border-emerald-200 bg-emerald-50 px-4 py-2 mb-7">

              <span className="w-2 h-2 rounded-full bg-emerald-500"></span>

              <span className="text-[10px] font-bold uppercase tracking-[0.22em] text-emerald-700">
                Digital Banking Concept
              </span>

            </div>


            <h2 className="text-4xl sm:text-5xl lg:text-6xl font-black text-[#002147] leading-[1.12] mb-7">

              Global Assets.

              <span className="block text-[#C49A45] mt-2">
                Dedicated Security.
              </span>

            </h2>


            <p className="text-slate-500 text-base sm:text-lg leading-8 mb-9 max-w-xl mx-auto md:mx-0">

              Discover a modern approach to digital banking, with an elegant platform concept designed around convenient account access, financial visibility and wealth management.

            </p>


            <div className="flex flex-col sm:flex-row gap-4 justify-center md:justify-start">

              <Link
                to="/login?mode=signup"
                className="primary-button bg-[#002147] text-white px-9 py-5 font-bold text-xs uppercase tracking-widest text-center"
              >
                Open an Account →
              </Link>

              <Link
                to="/login"
                className="border border-[#002147] text-[#002147] px-9 py-5 font-bold text-xs uppercase tracking-widest hover:bg-slate-100 transition text-center"
              >
                Sign In
              </Link>

            </div>


            <div className="flex flex-wrap justify-center md:justify-start gap-6 mt-10 text-[10px] font-bold uppercase tracking-widest text-slate-400">

              <span>Digital Access</span>

              <span className="text-[#C49A45]">◆</span>

              <span>Modern Interface</span>

              <span className="text-[#C49A45]">◆</span>

              <span>Financial Visibility</span>

            </div>

          </div>


          {/* HERO IMAGE */}

          <div className="relative animate-fade-in">

            <div className="relative h-[330px] sm:h-[430px] overflow-hidden shadow-2xl border-[8px] border-white">

              <img
                src="https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?q=80&w=1200&auto=format&fit=crop"
                alt="Modern financial district architecture"
                className="w-full h-full object-cover"
              />

              <div className="absolute inset-0 bg-gradient-to-t from-[#002147]/80 via-transparent to-transparent"></div>


              <div className="absolute bottom-8 left-8 text-white">

                <p className="text-[10px] tracking-[0.3em] uppercase text-[#E7C778] font-bold mb-3">
                  The FundFort Experience
                </p>

                <h3 className="text-2xl sm:text-3xl font-bold">
                  Banking Beyond Borders.
                </h3>

              </div>

            </div>


            {/* Floating Brand Card */}

            <div className="absolute -bottom-8 -left-3 sm:-left-8 bg-white shadow-xl p-5 sm:p-6 border border-slate-100 animate-float">

              <div className="flex items-center gap-4">

                <img
                  src="/logo.png"
                  alt="FundFort"
                  className="w-12 h-12 object-contain"
                />

                <div>

                  <p className="text-[#002147] font-black text-sm">
                    FundFort Bank
                  </p>

                  <p className="text-slate-400 text-[9px] uppercase tracking-widest mt-1">
                    Banking & Wealth
                  </p>

                </div>

              </div>

            </div>

          </div>

        </div>

      </section>


      {/* ==========================================
          INTRODUCTION
      ========================================== */}

      <section id="about" className="py-20 px-4 sm:px-6">

        <div className="max-w-5xl mx-auto text-center animate-fade-up">

          <span className="text-[#C49A45] text-xs font-bold uppercase tracking-[0.3em]">
            About FundFort
          </span>

          <h2 className="text-3xl sm:text-4xl font-black text-[#002147] mt-5 mb-7">
            A New Perspective on Digital Banking
          </h2>

          <p className="text-slate-500 leading-8 text-base sm:text-lg max-w-3xl mx-auto">

            FundFort is presented as a modern digital banking platform concept, bringing together a refined interface, accessible account management and a clear financial dashboard experience.

          </p>

          <div className="gold-line w-20 h-[3px] mx-auto mt-9"></div>

        </div>

      </section>


      {/* ==========================================
          BANKING SERVICES
      ========================================== */}

      <section
        id="services"
        className="bg-[#F5F7FA] py-20 px-4 sm:px-6 border-y border-slate-200"
      >

        <div className="max-w-7xl mx-auto">

          <div className="text-center mb-14">

            <span className="text-[#C49A45] text-xs font-bold uppercase tracking-[0.3em]">
              Our Platform
            </span>

            <h2 className="text-3xl sm:text-4xl font-black text-[#002147] mt-4">
              Explore Banking Services
            </h2>

            <p className="text-slate-500 mt-4 max-w-2xl mx-auto leading-7">
              Explore the different areas of the FundFort digital banking experience.
            </p>

          </div>


          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-7">


            {/* CARD 1 */}

            <div className="service-card bg-white p-8 border border-slate-200">

              <div className="w-14 h-14 bg-[#002147] text-white flex items-center justify-center text-2xl mb-7">
                ◈
              </div>

              <h3 className="font-black text-[#002147] text-lg mb-4">
                Account Management
              </h3>

              <p className="text-slate-500 text-sm leading-7">
                A streamlined account interface designed to make financial information and account activity easier to navigate.
              </p>

            </div>


            {/* CARD 2 */}

            <div className="service-card bg-white p-8 border border-slate-200">

              <div className="w-14 h-14 bg-[#002147] text-white flex items-center justify-center text-2xl mb-7">
                ⇄
              </div>

              <h3 className="font-black text-[#002147] text-lg mb-4">
                Transfers & Payments
              </h3>

              <p className="text-slate-500 text-sm leading-7">
                Explore the proposed transfers and payment interface, including transaction history and payment records.
              </p>

            </div>


            {/* CARD 3 */}

            <div className="service-card bg-white p-8 border border-slate-200">

              <div className="w-14 h-14 bg-[#002147] text-white flex items-center justify-center text-2xl mb-7">
                £
              </div>

              <h3 className="font-black text-[#002147] text-lg mb-4">
                Multi-Currency Experience
              </h3>

              <p className="text-slate-500 text-sm leading-7">
                A conceptual multi-currency interface for presenting balances and financial information across currencies.
              </p>

            </div>


            {/* CARD 4 */}

            <div className="service-card bg-white p-8 border border-slate-200">

              <div className="w-14 h-14 bg-[#002147] text-white flex items-center justify-center text-2xl mb-7">
                ▤
              </div>

              <h3 className="font-black text-[#002147] text-lg mb-4">
                Transaction Records
              </h3>

              <p className="text-slate-500 text-sm leading-7">
                A clear transaction-history experience for reviewing and organising account activity.
              </p>

            </div>


            {/* CARD 5 */}

            <div className="service-card bg-white p-8 border border-slate-200">

              <div className="w-14 h-14 bg-[#002147] text-white flex items-center justify-center text-2xl mb-7">
                ◉
              </div>

              <h3 className="font-black text-[#002147] text-lg mb-4">
                Personal Dashboard
              </h3>

              <p className="text-slate-500 text-sm leading-7">
                A personalised dashboard concept bringing important account information together in one place.
              </p>

            </div>


            {/* CARD 6 */}

            <div className="service-card bg-white p-8 border border-slate-200">

              <div className="w-14 h-14 bg-[#002147] text-white flex items-center justify-center text-2xl mb-7">
                ♙
              </div>

              <h3 className="font-black text-[#002147] text-lg mb-4">
                Customer Support
              </h3>

              <p className="text-slate-500 text-sm leading-7">
                An organised support experience designed to help users find assistance and relevant account information.
              </p>

            </div>

          </div>

        </div>

      </section>


      {/* ==========================================
          SECURITY SECTION
      ========================================== */}

      <section
        id="security"
        className="relative overflow-hidden bg-[#002147] text-white py-24 px-4 sm:px-6"
      >

        <div className="absolute top-0 right-0 w-96 h-96 bg-blue-400/10 rounded-full blur-3xl"></div>


        <div className="relative max-w-7xl mx-auto grid md:grid-cols-2 gap-14 items-center">

          <div>

            <span className="text-[#E7C778] text-xs font-bold uppercase tracking-[0.3em]">
              Security & Privacy
            </span>

            <h2 className="text-3xl sm:text-5xl font-black leading-tight mt-5 mb-7">
              Confidence Starts With Security.
            </h2>

            <p className="text-slate-300 leading-8 mb-9">
              The FundFort platform concept places emphasis on responsible account access, privacy-conscious design and a clear approach to financial information.
            </p>

            <Link
              to="/login"
              className="inline-block bg-white text-[#002147] px-8 py-4 font-bold text-xs uppercase tracking-widest hover:bg-[#E7C778] transition"
            >
              Explore Your Account →
            </Link>

          </div>


          <div className="grid grid-cols-2 gap-5">

            <div className="border border-white/15 bg-white/5 p-7 animate-glow">

              <div className="text-3xl text-[#E7C778] mb-5">◇</div>

              <h3 className="font-bold mb-3">
                Privacy
              </h3>

              <p className="text-xs text-slate-300 leading-6">
                Privacy-conscious account interface design.
              </p>

            </div>


            <div className="border border-white/15 bg-white/5 p-7 mt-10">

              <div className="text-3xl text-[#E7C778] mb-5">⌑</div>

              <h3 className="font-bold mb-3">
                Account Access
              </h3>

              <p className="text-xs text-slate-300 leading-6">
                Organised account access and navigation.
              </p>

            </div>


            <div className="border border-white/15 bg-white/5 p-7">

              <div className="text-3xl text-[#E7C778] mb-5">▤</div>

              <h3 className="font-bold mb-3">
                Transparency
              </h3>

              <p className="text-xs text-slate-300 leading-6">
                Clear presentation of account information.
              </p>

            </div>


            <div className="border border-white/15 bg-white/5 p-7 mt-10">

              <div className="text-3xl text-[#E7C778] mb-5">◎</div>

              <h3 className="font-bold mb-3">
                Accessibility
              </h3>

              <p className="text-xs text-slate-300 leading-6">
                A responsive experience across devices.
              </p>

            </div>

          </div>

        </div>

      </section>


      {/* ==========================================
          ACCOUNT REGISTRATION CTA
      ========================================== */}

      <section className="py-24 px-4 sm:px-6 bg-white">

        <div className="max-w-6xl mx-auto bg-[#F5F7FA] border border-slate-200 p-10 sm:p-16 text-center relative overflow-hidden">

          <div className="absolute top-0 left-0 w-full h-1 gold-line"></div>

          <img
            src="/logo.png"
            alt="FundFort"
            className="w-20 h-20 object-contain mx-auto mb-6"
          />

          <span className="text-[#C49A45] text-xs font-bold uppercase tracking-[0.3em]">
            Welcome to FundFort
          </span>

          <h2 className="text-3xl sm:text-5xl font-black text-[#002147] mt-5 mb-6">
            Your Financial Experience, Reimagined.
          </h2>

          <p className="text-slate-500 max-w-2xl mx-auto leading-8 mb-9">
            Discover the FundFort digital banking interface and explore its account management experience.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center">

            <Link
              to="/login?mode=signup"
              className="primary-button bg-[#002147] text-white px-10 py-5 font-bold text-xs uppercase tracking-widest"
            >
              Create Account
            </Link>

            <Link
              to="/login"
              className="border border-[#002147] text-[#002147] px-10 py-5 font-bold text-xs uppercase tracking-widest hover:bg-white transition"
            >
              Existing Customer Login
            </Link>

          </div>

        </div>

      </section>


      {/* ==========================================
          CONTACT SECTION
      ========================================== */}

      <section
        id="contact"
        className="bg-[#F5F7FA] border-t border-slate-200 py-20 px-4 sm:px-6"
      >

        <div className="max-w-7xl mx-auto grid md:grid-cols-2 gap-12">

          <div>

            <img
              src="/logo.png"
              alt="FundFort"
              className="w-16 h-16 object-contain mb-5"
            />

            <h2 className="text-3xl font-black text-[#002147] mb-5">
              FundFort Bank
            </h2>

            <p className="text-slate-500 leading-8 max-w-md">
              A modern digital banking platform concept built around an elegant interface and accessible financial tools.
            </p>

          </div>


          <div className="md:text-right">

            <h3 className="text-lg font-black text-[#002147] mb-6">
              Get in Touch
            </h3>

            <p className="text-slate-500 text-sm mb-4">
              General Enquiries
            </p>

            <a
              href="mailto:support@fundfort.online"
              className="text-[#002147] font-bold hover:text-[#C49A45] transition"
            >
              support@fundfort.online
            </a>

            <div className="mt-8">

              <Link
                to="/login"
                className="text-xs font-bold uppercase tracking-widest text-[#002147] hover:text-[#C49A45]"
              >
                Customer Login →
              </Link>

            </div>

          </div>

        </div>

      </section>


      {/* ==========================================
          FOOTER
      ========================================== */}

      <footer className="bg-[#00172F] text-white py-10 px-4 sm:px-6">

        <div className="max-w-7xl mx-auto">

          <div className="flex flex-col md:flex-row justify-between items-center gap-6">

            <div className="flex items-center gap-3">

              <img
                src="/logo.png"
                alt="FundFort"
                className="w-12 h-12 object-contain"
              />

              <div>

                <h3 className="font-black text-lg">
                  FundFort Bank
                </h3>

                <p className="text-[9px] uppercase tracking-widest text-slate-400">
                  Banking & Wealth
                </p>

              </div>

            </div>


            <div className="flex flex-wrap justify-center gap-6 text-[10px] uppercase tracking-widest text-slate-400">

              <a href="#home" className="hover:text-[#E7C778]">
                Home
              </a>

              <a href="#services" className="hover:text-[#E7C778]">
                Services
              </a>

              <a href="#security" className="hover:text-[#E7C778]">
                Security
              </a>

              <a href="#contact" className="hover:text-[#E7C778]">
                Contact
              </a>

            </div>

          </div>


          <div className="border-t border-white/10 mt-9 pt-7 text-center">

            <p className="text-[10px] text-slate-500 leading-6">
              © 2026 FundFort Bank. All rights reserved.
            </p>

            <p className="text-[10px] text-slate-500 mt-3 leading-6">
              FundFort is a fictional banking interface concept for demonstration purposes. It is not a licensed financial institution and does not provide real banking, deposits or payment services.
            </p>

          </div>

        </div>

      </footer>

    </div>
  );
}