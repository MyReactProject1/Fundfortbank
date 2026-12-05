import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';

export default function Home() {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setMenuOpen(false);
      }
    };

    const handleEscape = (event) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  const closeMenu = () => setMenuOpen(false);

  const services = [
    {
      icon: '◈',
      title: 'Personal Banking',
      description:
        'Manage your personal financial activities through a streamlined digital account experience.',
      tag: 'BANKING',
    },
    {
      icon: '⇄',
      title: 'Foreign Exchange',
      description:
        'Explore international currency conversion and foreign exchange services across supported currencies.',
      tag: 'GLOBAL FX',
    },
    {
      icon: '₿',
      title: 'Digital Assets',
      description:
        'Access supported cryptocurrency-related services, subject to verification and applicable transaction requirements.',
      tag: 'CRYPTO',
    },
    {
      icon: '◆',
      title: 'Commodity Conversion',
      description:
        'Submit eligible commodities for assessment, valuation and conversion through the applicable transaction process.',
      tag: 'ASSET SERVICES',
    },
    {
      icon: '⇧',
      title: 'International Payments',
      description:
        'Manage eligible international payment and transfer requests through the platform.',
      tag: 'PAYMENTS',
    },
    {
      icon: '▤',
      title: 'Multi-Currency Accounts',
      description:
        'View and manage supported currency balances within a unified digital banking environment.',
      tag: 'MULTI-CURRENCY',
    },
  ];

  const steps = [
    {
      number: '01',
      title: 'Submit Your Transaction',
      description:
        'Initiate a supported transaction or submit eligible assets through the designated customer process.',
    },
    {
      number: '02',
      title: 'Verification & Assessment',
      description:
        'Relevant customer, ownership, asset and transaction information undergoes the required checks.',
    },
    {
      number: '03',
      title: 'Valuation & Conversion',
      description:
        'Approved assets are assessed and converted according to the agreed transaction terms.',
    },
    {
      number: '04',
      title: 'Account Credit & Payment',
      description:
        'Following applicable approvals, processed funds are reflected in the customer account and eligible transfer requests can be submitted.',
    },
  ];

  return (
    <div className="min-h-screen bg-white text-slate-800 overflow-x-hidden">

      <style>{`

        html {
          scroll-behavior: smooth;
          scroll-padding-top: 125px;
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
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-14px); }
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

        @keyframes shine {
          0% { background-position: -200% 0; }
          100% { background-position: 200% 0; }
        }

        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: .5; }
        }

        .fade-up {
          animation: fadeUp .9s ease-out both;
        }

        .fade-in {
          animation: fadeIn 1.2s ease-out both;
        }

        .float-animation {
          animation: float 5s ease-in-out infinite;
        }

        .dropdown-animation {
          animation: slideDown .25s ease-out both;
        }

        .gold-line {
          background: linear-gradient(
            90deg,
            #C49A45,
            #E9CE91,
            #C49A45
          );
        }

        .service-card {
          transition: all .35s ease;
        }

        .service-card:hover {
          transform: translateY(-9px);
          border-color: #C49A45;
          box-shadow: 0 20px 45px rgba(0,33,71,.09);
        }

        .primary-button {
          transition: all .3s ease;
        }

        .primary-button:hover {
          transform: translateY(-3px);
          box-shadow: 0 12px 28px rgba(0,33,71,.2);
        }

        .menu-link {
          transition: all .2s ease;
        }

        .menu-link:hover {
          background: #F5F7FA;
          color: #C49A45;
          padding-left: 18px;
        }

        .step-card {
          transition: all .3s ease;
        }

        .step-card:hover {
          transform: translateY(-6px);
          border-color: #C49A45;
        }

        .image-overlay {
          background: linear-gradient(
            to top,
            rgba(0,20,45,.9),
            rgba(0,20,45,.05)
          );
        }

        @media (prefers-reduced-motion: reduce) {
          *, *::before, *::after {
            animation-duration: .01ms !important;
            transition-duration: .01ms !important;
            scroll-behavior: auto !important;
          }
        }

      `}</style>


      {/* ==========================================
          HEADER AND NAVIGATION
      ========================================== */}

      <nav className="sticky top-0 z-[1000] bg-white/95 backdrop-blur-xl border-b border-slate-200 shadow-sm">

        <div className="max-w-7xl mx-auto px-4 sm:px-6">

          <div className="min-h-[100px] sm:min-h-[125px] flex items-center justify-between gap-3">

            {/* BRAND */}

            <Link
              to="/"
              onClick={closeMenu}
              className="flex items-center gap-2 sm:gap-4 min-w-0"
            >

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
                    Banking & Wealth
                  </span>

                </div>

              </div>

            </Link>


            {/* DROPDOWN */}

            <div className="relative flex-shrink-0" ref={menuRef}>

              <button
                onClick={() => setMenuOpen(!menuOpen)}
                aria-label="Toggle navigation"
                aria-expanded={menuOpen}
                aria-controls="fundfort-dropdown"
                className="flex items-center gap-3 bg-[#002147] text-white px-4 sm:px-6 py-3.5 hover:bg-[#07345F] transition-all"
              >

                <span className="hidden sm:block text-[11px] font-bold uppercase tracking-widest">
                  Menu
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


              {menuOpen && (

                <div
                  id="fundfort-dropdown"
                  className="absolute right-0 top-full mt-4 w-[290px] sm:w-[350px] bg-white border border-slate-200 shadow-2xl dropdown-animation overflow-hidden"
                >

                  <div className="bg-[#002147] text-white p-6">

                    <p className="text-[10px] text-[#E7C778] font-bold tracking-[.3em] uppercase mb-2">
                      FUNDFORT BANK
                    </p>

                    <h3 className="text-xl font-bold">
                      Explore Our Services
                    </h3>

                    <p className="text-xs text-slate-300 mt-2">
                      Your financial world, connected.
                    </p>

                  </div>


                  <div className="p-3">

                    <p className="text-[9px] text-slate-400 font-bold uppercase tracking-widest px-3 py-2">
                      Discover
                    </p>

                    {[
                      ['Home', '#home'],
                      ['About FundFort', '#about'],
                      ['Banking Services', '#services'],
                      ['How It Works', '#process'],
                      ['Security & Compliance', '#security'],
                      ['Contact Us', '#contact'],
                    ].map(([label, href]) => (

                      <a
                        key={label}
                        href={href}
                        onClick={closeMenu}
                        className="menu-link block px-3 py-3 text-sm font-semibold text-slate-700 rounded"
                      >
                        {label}
                      </a>

                    ))}


                    <div className="border-t border-slate-200 my-3"></div>

                    <p className="text-[9px] text-slate-400 font-bold uppercase tracking-widest px-3 py-2">
                      Customer Access
                    </p>

                    <Link
                      to="/login"
                      onClick={closeMenu}
                      className="menu-link block px-3 py-3 text-sm font-bold text-[#002147]"
                    >
                      Sign In →
                    </Link>

                    <Link
                      to="/login?mode=signup"
                      onClick={closeMenu}
                      className="block bg-[#002147] text-white text-center py-4 mt-2 text-xs font-bold uppercase tracking-widest hover:bg-[#07345F] transition"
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
        className="relative bg-[#F7F9FC] overflow-hidden"
      >

        <div className="absolute top-0 right-0 w-96 h-96 bg-blue-100/50 rounded-full blur-3xl"></div>

        <div className="absolute bottom-0 left-0 w-80 h-80 bg-amber-100/30 rounded-full blur-3xl"></div>


        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 py-16 md:py-28 grid md:grid-cols-2 gap-14 items-center">

          <div className="fade-up">

            <div className="inline-flex items-center gap-2 bg-white border border-slate-200 px-4 py-3 mb-7 shadow-sm">

              <span className="w-2 h-2 rounded-full bg-emerald-500"></span>

              <span className="text-[9px] sm:text-[10px] font-bold uppercase tracking-[.2em] text-[#002147]">
                International Financial Services
              </span>

            </div>


            <h2 className="text-4xl sm:text-5xl lg:text-[64px] font-black text-[#002147] leading-[1.1] mb-7">

              Global Finance.

              <span className="block text-[#C49A45] mt-3">
                Seamless Transactions.
              </span>

            </h2>


            <p className="text-slate-500 text-base sm:text-lg leading-8 mb-9 max-w-xl">

              Discover an integrated financial services experience bringing together banking, foreign exchange, digital assets, commodity conversion and international payment solutions.

            </p>


            <div className="flex flex-col sm:flex-row gap-4">

              <Link
                to="/login"
                className="primary-button bg-[#002147] text-white px-9 py-5 font-bold text-xs uppercase tracking-widest text-center"
              >
                Access Your Account →
              </Link>

              <a
                href="#services"
                className="border border-[#002147] text-[#002147] px-9 py-5 font-bold text-xs uppercase tracking-widest text-center hover:bg-white transition"
              >
                Explore Services
              </a>

            </div>


            <div className="flex flex-wrap gap-5 mt-10 text-[9px] sm:text-[10px] font-bold uppercase tracking-widest text-slate-400">

              <span>International Services</span>

              <span className="text-[#C49A45]">◆</span>

              <span>Digital Finance</span>

              <span className="text-[#C49A45]">◆</span>

              <span>Customer Focused</span>

            </div>

          </div>


          {/* HERO IMAGE */}

          <div className="relative fade-in">

            <div className="relative h-[330px] sm:h-[470px] border-[8px] border-white shadow-2xl overflow-hidden">

              <img
                src="https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?q=80&w=1400&auto=format&fit=crop"
                alt="Modern international financial district"
                className="w-full h-full object-cover"
              />

              <div className="absolute inset-0 image-overlay"></div>

              <div className="absolute bottom-8 left-7 sm:left-10 text-white">

                <p className="text-[10px] text-[#E7C778] font-bold uppercase tracking-[.3em] mb-3">
                  Banking Beyond Borders
                </p>

                <h3 className="text-2xl sm:text-4xl font-black">
                  Finance Without Limits.
                </h3>

              </div>

            </div>


            <div className="absolute -bottom-8 -left-3 sm:-left-8 bg-white shadow-xl p-5 sm:p-6 border border-slate-100 float-animation">

              <div className="flex items-center gap-4">

                <img
                  src="/logo.png"
                  alt="FundFort"
                  className="w-14 h-14 object-contain"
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

      <section id="about" className="py-20 sm:py-24 px-4 sm:px-6">

        <div className="max-w-5xl mx-auto text-center fade-up">

          <span className="text-[#C49A45] text-xs font-bold uppercase tracking-[.3em]">
            About FundFort
          </span>

          <h2 className="text-3xl sm:text-5xl font-black text-[#002147] mt-5 mb-7">
            A Connected Approach to Global Finance.
          </h2>

          <p className="text-slate-500 text-base sm:text-lg leading-8 max-w-4xl mx-auto">

            FundFort brings together a range of financial services within one digital environment. From currency exchange and eligible asset conversion to account management and international payment requests, our platform is designed to provide a coordinated customer experience.

          </p>

          <div className="gold-line w-24 h-[3px] mx-auto mt-9"></div>

        </div>

      </section>


      {/* ==========================================
          SERVICES
      ========================================== */}

      <section
        id="services"
        className="bg-[#F5F7FA] border-y border-slate-200 py-20 sm:py-24 px-4 sm:px-6"
      >

        <div className="max-w-7xl mx-auto">

          <div className="text-center mb-14">

            <span className="text-[#C49A45] text-xs font-bold uppercase tracking-[.3em]">
              Our Services
            </span>

            <h2 className="text-3xl sm:text-5xl font-black text-[#002147] mt-5">
              Financial Services, Connected.
            </h2>

            <p className="text-slate-500 max-w-2xl mx-auto mt-5 leading-8">
              Explore the financial services available through the FundFort platform.
            </p>

          </div>


          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-7">

            {services.map((service) => (

              <div
                key={service.title}
                className="service-card bg-white p-8 border border-slate-200"
              >

                <div className="flex justify-between items-start mb-7">

                  <div className="w-14 h-14 bg-[#002147] text-[#E7C778] flex items-center justify-center text-3xl">
                    {service.icon}
                  </div>

                  <span className="text-[9px] font-bold tracking-widest text-slate-400">
                    {service.tag}
                  </span>

                </div>


                <h3 className="font-black text-[#002147] text-xl mb-4">
                  {service.title}
                </h3>

                <p className="text-slate-500 text-sm leading-7">
                  {service.description}
                </p>

                <div className="gold-line h-[2px] w-10 mt-7"></div>

              </div>

            ))}

          </div>

        </div>

      </section>


      {/* ==========================================
          COMMODITY CONVERSION
      ========================================== */}

      <section className="py-20 sm:py-24 px-4 sm:px-6">

        <div className="max-w-7xl mx-auto grid md:grid-cols-2 gap-14 items-center">

          <div className="relative h-[330px] sm:h-[440px] overflow-hidden shadow-xl">

            <img
              src="https://images.unsplash.com/photo-1610375461246-83df859d849d?q=80&w=1200&auto=format&fit=crop"
              alt="Gold commodity"
              className="w-full h-full object-cover"
            />

            <div className="absolute inset-0 bg-gradient-to-t from-[#002147]/70 to-transparent"></div>

            <div className="absolute bottom-7 left-7 text-white">

              <p className="text-[#E7C778] text-xs uppercase tracking-widest font-bold">
                Asset Services
              </p>

              <h3 className="text-3xl font-black mt-2">
                Value Beyond Currency.
              </h3>

            </div>

          </div>


          <div>

            <span className="text-[#C49A45] text-xs font-bold uppercase tracking-[.3em]">
              Commodity & Asset Conversion
            </span>

            <h2 className="text-3xl sm:text-5xl font-black text-[#002147] mt-5 mb-7 leading-tight">
              From Eligible Assets to Financial Value.
            </h2>

            <p className="text-slate-500 leading-8 mb-7">
              FundFort's commodity conversion service is designed around a structured process for receiving, assessing and valuing eligible assets before an approved conversion is processed.
            </p>

            <div className="space-y-5">

              {[
                'Customer and ownership verification',
                'Asset inspection and valuation',
                'Transaction assessment and approval',
                'Conversion and account processing',
              ].map((item, index) => (

                <div key={item} className="flex items-center gap-4">

                  <div className="w-8 h-8 flex-shrink-0 bg-[#002147] text-[#E7C778] flex items-center justify-center text-xs font-bold">
                    0{index + 1}
                  </div>

                  <p className="text-sm font-semibold text-[#002147]">
                    {item}
                  </p>

                </div>

              ))}

            </div>

          </div>

        </div>

      </section>


      {/* ==========================================
          HOW IT WORKS
      ========================================== */}

      <section
        id="process"
        className="bg-[#002147] text-white py-20 sm:py-24 px-4 sm:px-6"
      >

        <div className="max-w-7xl mx-auto">

          <div className="text-center mb-16">

            <span className="text-[#E7C778] text-xs font-bold uppercase tracking-[.3em]">
              Our Transaction Process
            </span>

            <h2 className="text-3xl sm:text-5xl font-black mt-5">
              How It Works
            </h2>

            <p className="text-slate-300 max-w-2xl mx-auto mt-5 leading-8">
              A structured transaction journey designed to support verification, transparency and appropriate approval procedures.
            </p>

          </div>


          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">

            {steps.map((step) => (

              <div
                key={step.number}
                className="step-card bg-white/5 border border-white/15 p-7"
              >

                <span className="text-4xl font-black text-[#C49A45]">
                  {step.number}
                </span>

                <h3 className="font-bold text-lg mt-7 mb-4">
                  {step.title}
                </h3>

                <p className="text-slate-300 text-sm leading-7">
                  {step.description}
                </p>

              </div>

            ))}

          </div>

        </div>

      </section>


      {/* ==========================================
          SECURITY AND COMPLIANCE
      ========================================== */}

      <section
        id="security"
        className="py-20 sm:py-24 px-4 sm:px-6 bg-white"
      >

        <div className="max-w-7xl mx-auto grid md:grid-cols-2 gap-14 items-center">

          <div>

            <span className="text-[#C49A45] text-xs font-bold uppercase tracking-[.3em]">
              Security & Compliance
            </span>

            <h2 className="text-3xl sm:text-5xl font-black text-[#002147] mt-5 mb-7 leading-tight">
              Trust Is Built Through Responsible Financial Operations.
            </h2>

            <p className="text-slate-500 leading-8 mb-9">
              Financial transactions require careful attention to customer identity, ownership, transaction history and applicable compliance obligations. FundFort's service processes are designed around appropriate verification and review.
            </p>

            <Link
              to="/login"
              className="inline-block bg-[#002147] text-white px-8 py-5 text-xs font-bold uppercase tracking-widest hover:bg-[#07345F] transition"
            >
              Access Your Account →
            </Link>

          </div>


          <div className="grid grid-cols-2 gap-5">

            {[
              ['◇', 'Identity Verification', 'Customer identification and account verification.'],
              ['⌑', 'Transaction Review', 'Review of transactions before applicable approvals.'],
              ['▤', 'Fraud Prevention', 'Procedures designed to identify suspicious activity.'],
              ['◎', 'Account Protection', 'Responsible handling of customer account information.'],
            ].map(([icon, title, description]) => (

              <div
                key={title}
                className="bg-[#F5F7FA] border border-slate-200 p-6"
              >

                <div className="text-3xl text-[#C49A45] mb-5">
                  {icon}
                </div>

                <h3 className="font-bold text-[#002147] text-sm mb-3">
                  {title}
                </h3>

                <p className="text-slate-500 text-xs leading-6">
                  {description}
                </p>

              </div>

            ))}

          </div>

        </div>

      </section>


      {/* ==========================================
          GLOBAL FINANCIAL EXPERIENCE
      ========================================== */}

      <section className="relative overflow-hidden bg-[#F5F7FA] py-20 sm:py-24 px-4 sm:px-6">

        <div className="max-w-7xl mx-auto text-center">

          <span className="text-[#C49A45] text-xs font-bold uppercase tracking-[.3em]">
            International Financial Experience
          </span>

          <h2 className="text-3xl sm:text-5xl font-black text-[#002147] mt-5 mb-7">
            Connecting Financial Services Across Borders.
          </h2>

          <p className="text-slate-500 leading-8 max-w-3xl mx-auto mb-14">
            Access supported currency services, account management and eligible international payment options through one connected platform.
          </p>


          <div className="grid grid-cols-2 md:grid-cols-4 gap-5">

            {[
              ['GBP', 'British Pound'],
              ['USD', 'US Dollar'],
              ['EUR', 'Euro'],['GBP', 'British Pound'],
  ['EUR', 'Euro'],
  ['CHF', 'Swiss Franc'],['NGN', 'Nigerian Naira'],
  ['GHS', 'Ghanaian Cedi'],
  ['KES', 'Kenyan Shilling'],
  ['SEK', 'Swedish Krona'],['CNY', 'Chinese Yuan'],
  ['JPY', 'Japanese Yen'],
  ['KRW', 'South Korean Won'],
  ['INR', 'Indian Rupee'],
  ['PKR', 'Pakistani Rupee'],
  ['NOK', 'Norwegian Krone'],
  ['CNY', 'Chinese Yuan'],
  ['JPY', 'Japanese Yen'],
  ['KRW', 'South Korean Won'],
  ['INR', 'Indian Rupee'],
  ['PKR', 'Pakistani Rupee'],
  ['BDT', 'Bangladeshi Taka'],
  ['DKK', 'Danish Krone'],
  ['PLN', 'Polish Zloty'],
         
            ].map(([currency, name]) => (

              <div
                key={currency}
                className="bg-white border border-slate-200 p-8 hover:border-[#C49A45] transition"
              >

                <h3 className="text-3xl sm:text-4xl font-black text-[#002147]">
                  {currency}
                </h3>

                <p className="text-xs text-slate-400 font-bold uppercase tracking-widest mt-3">
                  {name}
                </p>

              </div>

            ))}

          </div>

        </div>

      </section>


      {/* ==========================================
          ACCOUNT ACCESS
      ========================================== */}

      <section className="py-20 sm:py-24 px-4 sm:px-6">

        <div className="max-w-6xl mx-auto bg-[#002147] text-white p-10 sm:p-16 text-center relative overflow-hidden">

          <div className="absolute top-0 left-0 w-full h-1 gold-line"></div>

          <div className="absolute -right-20 -top-20 w-72 h-72 rounded-full border border-white/10"></div>

          <div className="relative">

            <img
              src="/logo.png"
              alt="FundFort Bank"
              className="w-24 h-24 object-contain mx-auto mb-7"
            />

            <span className="text-[#E7C778] text-xs font-bold uppercase tracking-[.3em]">
              FundFort Customer Access
            </span>

            <h2 className="text-3xl sm:text-5xl font-black mt-5 mb-7">
              Your Financial Journey Starts Here.
            </h2>

            <p className="text-slate-300 max-w-2xl mx-auto leading-8 mb-10">
              Access your FundFort account to manage your financial information, review account activity and explore available services.
            </p>


            <div className="flex flex-col sm:flex-row justify-center gap-4">

              <Link
                to="/login?mode=signup"
                className="primary-button bg-white text-[#002147] px-10 py-5 font-bold text-xs uppercase tracking-widest"
              >
                Open an Account
              </Link>

              <Link
                to="/login"
                className="border border-white/50 text-white px-10 py-5 font-bold text-xs uppercase tracking-widest hover:bg-white/10 transition"
              >
                Existing Customer Login
              </Link>

            </div>

          </div>

        </div>

      </section>


      {/* ==========================================
          CONTACT
      ========================================== */}

      <section
        id="contact"
        className="bg-[#F5F7FA] border-t border-slate-200 py-20 px-4 sm:px-6"
      >

        <div className="max-w-7xl mx-auto grid md:grid-cols-2 gap-12">

          <div>

            <div className="flex items-center gap-4 mb-6">

              <img
                src="/logo.png"
                alt="FundFort"
                className="w-16 h-16 object-contain"
              />

              <div>

                <h2 className="text-2xl font-black text-[#002147]">
                  FundFort Bank
                </h2>

                <p className="text-[9px] text-slate-400 uppercase tracking-widest font-bold mt-1">
                  Banking & Wealth
                </p>

              </div>

            </div>

            <p className="text-slate-500 leading-8 max-w-md">
              An integrated financial services platform focused on banking, foreign exchange, digital assets, commodity conversion and international payments.
            </p>

          </div>


          <div className="md:text-right">

            <h3 className="text-xl font-black text-[#002147] mb-6">
              Customer Support
            </h3>

            <p className="text-slate-500 text-sm mb-4">
              For enquiries and assistance, contact our support team.
            </p>

            <a
              href="mailto:support@fundfort.online"
              className="text-[#002147] font-bold hover:text-[#C49A45] transition"
            >
              support@fundfort.online
            </a>

            <div className="mt-7">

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

      <footer className="bg-[#00172F] text-white py-12 px-4 sm:px-6">

        <div className="max-w-7xl mx-auto">

          <div className="flex flex-col md:flex-row justify-between items-center gap-8">

            <div className="flex items-center gap-4">

              <img
                src="/logo.png"
                alt="FundFort Bank"
                className="w-14 h-14 object-contain"
              />

              <div>

                <h3 className="font-black text-xl">
                  FundFort Bank
                </h3>

                <p className="text-[9px] uppercase tracking-widest text-slate-400 mt-1">
                  Banking & Wealth
                </p>

              </div>

            </div>


            <div className="flex flex-wrap justify-center gap-6 text-[10px] font-bold uppercase tracking-widest text-slate-400">

              <a href="#home" className="hover:text-[#E7C778]">
                Home
              </a>

              <a href="#about" className="hover:text-[#E7C778]">
                About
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


          <div className="border-t border-white/10 mt-10 pt-8 text-center">

            <p className="text-[10px] text-slate-500">
              © {new Date().getFullYear()} FundFort Bank. All rights reserved.
            </p>

            <p className="text-[10px] text-slate-500 mt-3 leading-6 max-w-3xl mx-auto">
              All financial and asset-related transactions are subject to applicable eligibility requirements, verification, valuation, compliance reviews and approval procedures. Services and supported transaction types may vary.
            </p>

          </div>

        </div>

      </footer>

    </div>
  );
}