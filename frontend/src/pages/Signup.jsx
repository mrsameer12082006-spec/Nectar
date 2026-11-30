import React, { useState, useEffect, useRef } from 'react';
import { useDispatch } from 'react-redux';
import { Link, useNavigate } from 'react-router-dom';
import {
  Leaf,
  Lock,
  Mail,
  User,
  IndianRupee,
  ArrowRight,
  Check,
  Sparkles,
  Coins,
  Loader2
} from 'lucide-react';
import { loginSuccess } from '../redux/slices/authSlice';
import { updateBudget, syncFromBackend } from '../redux/slices/expenseSlice';
import { apiService } from '../services/apiService';

const BURST_PARTICLES = [
  { bx: '-58px', by: '-52px', color: 'bg-amber-300', size: 'w-2.5 h-2.5' },
  { bx: '56px', by: '-48px', color: 'bg-nectar-mint', size: 'w-2.5 h-2.5' },
  { bx: '-28px', by: '-72px', color: 'bg-yellow-200', size: 'w-2 h-2' },
  { bx: '26px', by: '-76px', color: 'bg-emerald-300', size: 'w-2 h-2' },
  { bx: '-76px', by: '-18px', color: 'bg-amber-400', size: 'w-1.5 h-1.5' },
  { bx: '74px', by: '-16px', color: 'bg-nectar-mint', size: 'w-1.5 h-1.5' },
  { bx: '0px', by: '-84px', color: 'bg-amber-200', size: 'w-3 h-3' },
  { bx: '-42px', by: '-28px', color: 'bg-emerald-200', size: 'w-1.5 h-1.5' },
  { bx: '44px', by: '-30px', color: 'bg-amber-300', size: 'w-1.5 h-1.5' },
];

export default function Signup() {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [income, setIncome] = useState('');
  const [agreeTerms, setAgreeTerms] = useState(true);
  const [error, setError] = useState('');
  const [shakeCoin, setShakeCoin] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Piggy bank coin-drop animation state: 'idle' | 'flying' | 'landed'
  const [depositPhase, setDepositPhase] = useState('idle');
  const [flightData, setFlightData] = useState(null);

  const coinRef = useRef(null);
  const slotRef = useRef(null);

  // Cursor-following ambient green aura state
  const [glowPos, setGlowPos] = useState({ x: -400, y: -400 });
  const [isOutsideForm, setIsOutsideForm] = useState(true);
  const [hasMoved, setHasMoved] = useState(false);

  useEffect(() => {
    let animationFrameId;
    let targetX = -400;
    let targetY = -400;
    let currentX = -400;
    let currentY = -400;

    const handleMouseMove = (e) => {
      targetX = e.clientX;
      targetY = e.clientY;
      if (!hasMoved) {
        currentX = e.clientX;
        currentY = e.clientY;
        setHasMoved(true);
      }
    };

    const updatePosition = () => {
      currentX += (targetX - currentX) * 0.12;
      currentY += (targetY - currentY) * 0.12;
      setGlowPos({ x: currentX, y: currentY });
      animationFrameId = requestAnimationFrame(updatePosition);
    };

    window.addEventListener('mousemove', handleMouseMove);
    animationFrameId = requestAnimationFrame(updatePosition);

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      cancelAnimationFrame(animationFrameId);
    };
  }, [hasMoved]);

  // Calculate how "minted" the coin is as user fills details
  const completedSteps = [
    name.trim().length > 0,
    email.trim().includes('@'),
    password.length >= 6,
    agreeTerms
  ].filter(Boolean).length;
  const mintPercent = Math.round((completedSteps / 4) * 100);

  const userInitials = name.trim()
    ? name.trim().split(' ').filter(Boolean).map((p) => p[0]).slice(0, 2).join('').toUpperCase()
    : '₹';

  const triggerError = (msg) => {
    setError(msg);
    setShakeCoin(true);
    setTimeout(() => setShakeCoin(false), 450);
  };

  const handleSignup = async (e) => {
    e.preventDefault();
    if (depositPhase !== 'idle' || isSubmitting) return;

    if (!name.trim()) {
      triggerError('Please provide your name.');
      return;
    }
    if (!email.trim() || !email.includes('@')) {
      triggerError('Please provide a valid email address.');
      return;
    }
    if (!password || password.length < 6) {
      triggerError('Password must be at least 6 characters.');
      return;
    }
    if (!agreeTerms) {
      triggerError('Please accept the terms to proceed.');
      return;
    }

    setError('');
    setIsSubmitting(true);

    let registeredUser;
    try {
      const res = await apiService.register({
        name: name.trim(),
        email: email.trim(),
        password
      });
      registeredUser = res.user;
    } catch (err) {
      setIsSubmitting(false);
      triggerError(err.message || 'Registration failed. Please try again.');
      return;
    }

    const numIncome = parseFloat(income);

    // Measure exact coin center -> piggy bank slot center vector
    if (coinRef.current && slotRef.current) {
      const coinRect = coinRef.current.getBoundingClientRect();
      const slotRect = slotRef.current.getBoundingClientRect();
      const startX = coinRect.left + coinRect.width / 2;
      const startY = coinRect.top + coinRect.height / 2;
      const endX = slotRect.left + slotRect.width / 2;
      const endY = slotRect.top + slotRect.height / 2;

      setFlightData({
        startX,
        startY,
        dx: endX - startX,
        dy: endY - startY,
      });
    }

    setDepositPhase('flying');

    // Coin hits the piggy bank slot
    setTimeout(() => {
      setDepositPhase('landed');
    }, 850);

    // Complete login & enter dashboard
    setTimeout(() => {
      dispatch(loginSuccess(registeredUser));
      if (!isNaN(numIncome) && numIncome > 0) {
        dispatch(updateBudget({
          monthlyIncome: numIncome,
          monthlyLimit: numIncome * 0.8
        }));
      } else {
        dispatch(syncFromBackend());
      }
      navigate('/dashboard');
    }, 1750);
  };

  // SVG Ring progress circumference (radius = 49 in 100x100 viewBox)
  const ringCircumference = 2 * Math.PI * 49;
  const ringOffset = ringCircumference - (mintPercent / 100) * ringCircumference;

  return (
    <div className="min-h-screen bg-nectar-canvas dark:bg-nectar-darkBg flex items-center justify-center p-4 sm:p-6 lg:p-8 transition-colors relative overflow-hidden">
      {/* Floating Interactive Cursor-Tracking Green Aura */}
      <div
        className={`pointer-events-none fixed -translate-x-1/2 -translate-y-1/2 rounded-full blur-3xl will-change-transform z-0 ${
          hasMoved ? (isOutsideForm ? 'opacity-85 scale-100' : 'opacity-35 scale-110') : 'opacity-0'
        }`}
        style={{
          left: `${glowPos.x}px`,
          top: `${glowPos.y}px`,
          width: isOutsideForm ? '480px' : '560px',
          height: isOutsideForm ? '480px' : '560px',
          background: 'radial-gradient(circle, rgba(97, 188, 118, 0.50) 0%, rgba(209, 250, 223, 0.40) 35%, rgba(11, 116, 67, 0.18) 65%, transparent 85%)',
          transition: 'opacity 0.35s ease, transform 0.35s ease, width 0.4s ease, height 0.4s ease',
        }}
      />

      {/* Organic drifting backdrop auras */}
      <div className="absolute top-1/4 left-1/4 w-[650px] h-[360px] bg-gradient-to-tr from-nectar-mint/45 via-emerald-100/35 to-nectar-peach/25 rounded-full blur-3xl pointer-events-none animate-ambient-drift-1" />
      <div className="absolute bottom-1/4 right-1/4 w-[540px] h-[300px] bg-gradient-to-br from-nectar-leaf/25 via-nectar-wasabi/40 to-nectar-peachLight/30 rounded-full blur-3xl pointer-events-none animate-ambient-drift-2" />

      {/* Flying Minted Gold-Emerald Coin Overlay */}
      {depositPhase === 'flying' && flightData && (
        <div
          className="fixed z-50 pointer-events-none animate-coin-flight"
          style={{
            left: `${flightData.startX}px`,
            top: `${flightData.startY}px`,
            '--dx': `${flightData.dx}px`,
            '--dy': `${flightData.dy}px`,
          }}
        >
          <div className="w-24 h-24 rounded-full bg-gradient-to-br from-amber-300 via-yellow-400 to-amber-600 p-1.5 shadow-[0_0_40px_rgba(251,191,36,0.75)] flex items-center justify-center border-2 border-amber-100">
            <div className="w-full h-full rounded-full border-2 border-dashed border-amber-800/50 bg-gradient-to-tr from-amber-500/80 to-yellow-200/80 flex flex-col items-center justify-center text-amber-950">
              <span className="text-xl font-serif font-black leading-none">{userInitials}</span>
              <span className="text-[9px] font-bold tracking-widest uppercase mt-0.5">NECTAR</span>
            </div>
          </div>
        </div>
      )}

      {/* Main Vault Container */}
      <div
        onMouseEnter={() => setIsOutsideForm(false)}
        onMouseLeave={() => setIsOutsideForm(true)}
        className="relative z-10 w-full max-w-[1060px] bg-white/85 dark:bg-nectar-darkCard/85 backdrop-blur-2xl rounded-[36px] border border-nectar-forest/15 dark:border-nectar-darkBorder shadow-nectar-float overflow-hidden grid grid-cols-1 lg:grid-cols-12 transition-all duration-300"
      >
        {/* ============================================================
             LEFT COLUMN: THE NECTAR PIGGY BANK VAULT
            ============================================================ */}
        <div className="lg:col-span-5 bg-gradient-to-br from-nectar-forest via-nectar-emerald to-emerald-950 p-7 sm:p-9 text-white flex flex-col justify-between relative overflow-hidden">
          <div className="relative z-10 space-y-4">
            <Link to="/" className="inline-flex items-center gap-2 group">
              <div className="w-8 h-8 rounded-full bg-white/10 backdrop-blur-md flex items-center justify-center text-nectar-mint group-hover:scale-105 transition-transform">
                <Leaf className="w-4 h-4" />
              </div>
              <span className="font-bold text-white tracking-tight text-base">
                Nectar
              </span>
            </Link>

            <div>
              <h3 className="text-2xl sm:text-3xl font-serif font-medium tracking-tight leading-tight">
                Mint your coin.<br />
                <span className="text-nectar-mint italic font-normal">Drop it in the vault.</span>
              </h3>
              <p className="text-xs text-emerald-100/80 mt-2 leading-relaxed">
                Enter your details on the golden Nectar coin, then hit Complete Registration to lock your personal finance vault.
              </p>
            </div>
          </div>

          {/* Interactive Piggy Bank Centerpiece */}
          <div className="relative z-10 my-6 flex flex-col items-center justify-center">
            {/* Ambient Pedestal Glow */}
            <div className={`w-48 h-48 rounded-full blur-2xl absolute transition-all duration-500 pointer-events-none ${
              depositPhase === 'landed'
                ? 'bg-amber-400/35 scale-125'
                : 'bg-nectar-mint/20 scale-100'
            }`} />

            <div className={`relative transition-transform duration-300 ${
              depositPhase === 'landed' ? 'animate-piggy-bounce' : 'animate-piggy-float'
            }`}>
              {/* Coin Slot Target Anchor + Celebration Sparkles */}
              <div
                ref={slotRef}
                className="absolute left-[49%] top-[19%] -translate-x-1/2 -translate-y-1/2 w-14 h-4 pointer-events-none z-20"
              >
                {depositPhase === 'landed' && BURST_PARTICLES.map((p, i) => (
                  <span
                    key={i}
                    className={`absolute left-1/2 top-1/2 rounded-full ${p.color} ${p.size} animate-sparkle-burst shadow-md`}
                    style={{ '--bx': p.bx, '--by': p.by }}
                  />
                ))}
              </div>

              {/* Detailed Ceramic Emerald & Gold Piggy Bank SVG */}
              <svg
                viewBox="0 0 260 210"
                className="w-56 sm:w-64 h-auto drop-shadow-[0_20px_28px_rgba(0,0,0,0.4)]"
                aria-label="Nectar Piggy Bank Vault"
              >
                <defs>
                  <linearGradient id="piggyBodyGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#d1fae5" />
                    <stop offset="48%" stopColor="#6ee7b7" />
                    <stop offset="100%" stopColor="#10b981" />
                  </linearGradient>
                  <linearGradient id="piggyBellyGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor="#ffffff" stopOpacity="0.45" />
                    <stop offset="100%" stopColor="#047857" stopOpacity="0.35" />
                  </linearGradient>
                  <linearGradient id="goldAccent" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#fde68a" />
                    <stop offset="50%" stopColor="#f59e0b" />
                    <stop offset="100%" stopColor="#b45309" />
                  </linearGradient>
                </defs>

                {/* Floor Shadow */}
                <ellipse cx="130" cy="192" rx="72" ry="10" fill="rgba(0,0,0,0.28)" />

                {/* Curly Tail */}
                <path
                  d="M 48 112 C 30 108, 26 92, 36 86 C 44 82, 48 94, 38 98 C 28 102, 22 92, 26 80"
                  fill="none"
                  stroke="#a7f3d0"
                  strokeWidth="5"
                  strokeLinecap="round"
                />

                {/* Back Legs */}
                <rect x="78" y="148" width="22" height="36" rx="10" fill="#059669" />
                <rect x="148" y="148" width="22" height="36" rx="10" fill="#059669" />

                {/* Back Ear */}
                <path d="M 164 56 Q 174 30 188 46 Q 190 62 176 68 Z" fill="#34d399" />

                {/* Main Piggy Body */}
                <ellipse cx="128" cy="112" rx="76" ry="56" fill="url(#piggyBodyGrad)" />
                <ellipse cx="128" cy="112" rx="76" ry="56" fill="url(#piggyBellyGrad)" />

                {/* Front Legs */}
                <rect x="86" y="152" width="22" height="36" rx="10" fill="#34d399" />
                <rect x="156" y="152" width="22" height="36" rx="10" fill="#34d399" />
                {/* Hooves */}
                <path d="M 86 178 Q 97 188 108 178 L 108 182 Q 97 190 86 182 Z" fill="#065f46" />
                <path d="M 156 178 Q 167 188 178 178 L 178 182 Q 167 190 156 182 Z" fill="#065f46" />

                {/* Snout */}
                <ellipse cx="204" cy="112" rx="18" ry="22" fill="#a7f3d0" stroke="#10b981" strokeWidth="2" />
                <ellipse cx="202" cy="107" rx="3.2" ry="5.5" fill="#064e3b" />
                <ellipse cx="211" cy="107" rx="3.2" ry="5.5" fill="#064e3b" />

                {/* Front Ear */}
                <path d="M 148 58 Q 154 26 174 42 Q 176 60 162 66 Z" fill="#a7f3d0" stroke="#10b981" strokeWidth="1.5" />

                {/* Expressive Eye */}
                <circle cx="176" cy="92" r="5.5" fill="#064e3b" />
                <circle cx="177.8" cy="90" r="2" fill="#ffffff" />

                {/* Warm Cheek Blush */}
                <ellipse cx="168" cy="106" rx="7" ry="4" fill="#fbbf24" opacity="0.35" />

                {/* Glossy Ceramic Specular Highlight */}
                <path
                  d="M 74 86 Q 94 64 128 64"
                  fill="none"
                  stroke="#ffffff"
                  strokeWidth="5"
                  strokeLinecap="round"
                  opacity="0.55"
                />

                {/* Golden Coin Slot on Back */}
                <rect
                  x="104"
                  y="54"
                  width="46"
                  height="9"
                  rx="4.5"
                  fill="#022c22"
                  stroke="url(#goldAccent)"
                  strokeWidth="2.5"
                />
                {depositPhase !== 'idle' && (
                  <rect
                    x="107"
                    y="56"
                    width="40"
                    height="5"
                    rx="2.5"
                    fill="#fbbf24"
                    opacity={depositPhase === 'landed' ? '0.95' : '0.45'}
                  />
                )}

                {/* Embossed Golden Coin Seal on Side */}
                <circle cx="122" cy="116" r="18" fill="url(#goldAccent)" opacity="0.92" />
                <circle cx="122" cy="116" r="14" fill="none" stroke="#fef3c7" strokeWidth="1.2" strokeDasharray="3 2" />
                <text
                  x="122"
                  y="122"
                  textAnchor="middle"
                  fontSize="16"
                  fontWeight="800"
                  fill="#451a03"
                  fontFamily="serif"
                >
                  ₹
                </text>
              </svg>
            </div>

            {/* Live Vault Readiness Status Pill */}
            <div className={`mt-4 inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-semibold border transition-all duration-300 ${
              depositPhase === 'landed'
                ? 'bg-amber-400/20 border-amber-300/60 text-amber-200 scale-105'
                : 'bg-white/10 border-white/15 text-nectar-mint'
            }`}>
              {depositPhase === 'landed' ? (
                <>
                  <Check className="w-3.5 h-3.5 text-amber-300" />
                  <span>Coin Deposited! Opening your dashboard...</span>
                </>
              ) : depositPhase === 'flying' ? (
                <>
                  <Coins className="w-3.5 h-3.5 text-amber-300 animate-spin" />
                  <span>Depositing your coin into Nectar vault...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                  <span>
                    {mintPercent === 100
                      ? 'Coin 100% Minted — Ready to Drop!'
                      : `Minting Coin: ${mintPercent}% Complete`}
                  </span>
                </>
              )}
            </div>
          </div>

          {/* Concise Benefits Footer */}
          <div className="relative z-10 pt-5 border-t border-white/15 space-y-2 text-[11px] text-emerald-100/85">
            <div className="flex items-center gap-2">
              <Check className="w-3.5 h-3.5 text-nectar-mint flex-shrink-0" />
              <span>Automated 50/30/20 allocation out of the box</span>
            </div>
            <div className="flex items-center gap-2">
              <Check className="w-3.5 h-3.5 text-nectar-mint flex-shrink-0" />
              <span>Real-time daily safe-to-spend & category alerts</span>
            </div>
          </div>

          <div className="absolute -right-12 -bottom-12 w-48 h-48 bg-nectar-mint/20 rounded-full blur-2xl pointer-events-none" />
        </div>

        {/* ============================================================
             RIGHT COLUMN: ENTER DETAILS ON THE SCULPTED MINT COIN
            ============================================================ */}
        <div className="lg:col-span-7 p-4 sm:p-7 flex items-center justify-center relative">
          <div
            ref={coinRef}
            className={`relative w-full max-w-[440px] sm:max-w-[560px] sm:w-[560px] sm:h-[560px] rounded-[36px] sm:rounded-full p-5 sm:p-7 flex flex-col items-center justify-center transition-all duration-500 ${
              shakeCoin ? 'animate-coin-shake' : ''
            } ${
              depositPhase !== 'idle'
                ? 'scale-[0.22] opacity-0 rotate-12 pointer-events-none'
                : 'scale-100 opacity-100'
            }`}
            style={{
              background: 'linear-gradient(145deg, rgba(251, 191, 36, 0.22) 0%, rgba(16, 185, 129, 0.16) 50%, rgba(245, 158, 11, 0.24) 100%)',
              boxShadow: '0 20px 50px -12px rgba(6, 78, 59, 0.28), inset 0 2px 6px rgba(255, 255, 255, 0.35)',
            }}
          >
            {/* Outer SVG Circular Mint Progress Ring (Visible on Circular Coin Mode sm+) */}
            <svg
              viewBox="0 0 100 100"
              className="hidden sm:block pointer-events-none absolute inset-0 w-full h-full -rotate-90"
            >
              <circle
                cx="50"
                cy="50"
                r="49"
                fill="none"
                stroke="rgba(251, 191, 36, 0.20)"
                strokeWidth="1.4"
              />
              <circle
                cx="50"
                cy="50"
                r="49"
                fill="none"
                stroke="url(#coinRingGrad)"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeDasharray={ringCircumference}
                strokeDashoffset={ringOffset}
                className="transition-all duration-500 ease-out"
              />
              <defs>
                <linearGradient id="coinRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#fbbf24" />
                  <stop offset="100%" stopColor="#10b981" />
                </linearGradient>
              </defs>
            </svg>

            {/* Inner Coin Face Container with Knurled Dashed Ridge */}
            <div className="w-full h-full rounded-[28px] sm:rounded-full bg-white/95 dark:bg-[#0b1912]/95 backdrop-blur-xl border-2 border-dashed border-amber-500/40 dark:border-amber-300/30 shadow-inner px-5 py-6 sm:px-14 sm:py-8 flex flex-col justify-center items-center relative overflow-hidden">
              {/* Coin Engraved Top Stamp */}
              <div className="hidden sm:flex items-center justify-center gap-1.5 text-[9px] font-bold tracking-[0.25em] uppercase text-amber-600/80 dark:text-amber-300/75 mb-1 select-none">
                <span>•</span>
                <span>Nectar Mint Coin</span>
                <span>•</span>
              </div>

              <div className="text-center mb-2.5 max-w-[290px]">
                <h2 className="text-xl sm:text-2xl font-serif font-bold text-nectar-forest dark:text-nectar-mint leading-tight">
                  Create Your Account
                </h2>
                <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5">
                  Inscribe your details on this coin to begin.
                </p>
              </div>

              {error && (
                <div className="mb-2 p-1.5 px-3 rounded-xl bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-400 text-[11px] font-semibold text-center max-w-[300px]">
                  {error}
                </div>
              )}

              <form onSubmit={handleSignup} className="space-y-2 w-full max-w-[320px] mx-auto flex flex-col items-center">
                {/* Full Name */}
                <div className="w-full">
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400 mb-0.5">
                    Full Name
                  </label>
                  <div className="relative">
                    <User className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Enter your full name"
                      className="w-full pl-9 pr-3 py-1.5 rounded-xl border border-gray-200 dark:border-nectar-darkBorder bg-gray-50 dark:bg-nectar-darkBg text-xs focus:outline-none focus:ring-2 focus:ring-nectar-emerald"
                      required
                    />
                  </div>
                </div>

                {/* Email */}
                <div className="w-full">
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400 mb-0.5">
                    Email Address
                  </label>
                  <div className="relative">
                    <Mail className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@example.com"
                      className="w-full pl-9 pr-3 py-1.5 rounded-xl border border-gray-200 dark:border-nectar-darkBorder bg-gray-50 dark:bg-nectar-darkBg text-xs focus:outline-none focus:ring-2 focus:ring-nectar-emerald"
                      required
                    />
                  </div>
                </div>

                {/* Password */}
                <div className="w-full">
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400 mb-0.5">
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="•••••••• (6+ characters)"
                      className="w-full pl-9 pr-3 py-1.5 rounded-xl border border-gray-200 dark:border-nectar-darkBorder bg-gray-50 dark:bg-nectar-darkBg text-xs focus:outline-none focus:ring-2 focus:ring-nectar-emerald"
                      required
                    />
                  </div>
                </div>

                {/* Take-Home Income (Optional) */}
                <div className="w-full">
                  <div className="flex justify-between items-center mb-0.5">
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400">
                      Monthly Income (₹)
                    </label>
                    <span className="text-[9px] text-gray-400 font-medium">Optional</span>
                  </div>
                  <div className="relative">
                    <IndianRupee className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="number"
                      step="500"
                      min="0"
                      value={income}
                      onChange={(e) => setIncome(e.target.value)}
                      placeholder="e.g. 80000 (50/30/20 setup)"
                      className="w-full pl-9 pr-3 py-1.5 rounded-xl border border-gray-200 dark:border-nectar-darkBorder bg-gray-50 dark:bg-nectar-darkBg text-xs font-mono focus:outline-none focus:ring-2 focus:ring-nectar-emerald"
                    />
                  </div>
                </div>

                {/* Terms checkbox */}
                <div className="flex items-center justify-center gap-2 pt-0.5">
                  <input
                    type="checkbox"
                    id="terms"
                    checked={agreeTerms}
                    onChange={(e) => setAgreeTerms(e.target.checked)}
                    className="w-3.5 h-3.5 accent-nectar-forest rounded cursor-pointer"
                  />
                  <label htmlFor="terms" className="text-[11px] text-gray-500 cursor-pointer select-none">
                    I agree to the <span className="font-semibold text-nectar-forest dark:text-nectar-mint">Terms & Privacy</span>.
                  </label>
                </div>

                {/* Primary Submit - Sized to fit cleanly inside bottom coin arc */}
                <button
                  type="submit"
                  disabled={isSubmitting || depositPhase !== 'idle'}
                  className="w-full max-w-[248px] btn-nectar btn-nectar-primary btn-shine py-2.5 px-5 text-xs sm:text-sm mt-0.5 shadow-md disabled:opacity-75"
                >
                  {isSubmitting && depositPhase === 'idle' ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin text-amber-300 flex-shrink-0" />
                      <span>Minting Coin...</span>
                    </>
                  ) : (
                    <>
                      <Coins className="w-4 h-4 text-amber-300 flex-shrink-0" />
                      <span>Complete Registration</span>
                      <ArrowRight className="w-4 h-4 flex-shrink-0" />
                    </>
                  )}
                </button>
              </form>

              <div className="text-center mt-2.5 text-[11px] text-gray-500">
                Already have an account?{' '}
                <Link to="/login" className="font-bold text-nectar-forest dark:text-nectar-mint hover:underline">
                  Sign In
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
