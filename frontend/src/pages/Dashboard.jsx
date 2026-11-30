import React, { useState } from 'react';
import { useDispatch } from 'react-redux';
import { 
  TrendingUp, 
  Calendar, 
  ShieldAlert, 
  PieChart, 
  ArrowUpRight, 
  ArrowDownRight,
  Send,
  Zap,
  Sparkles,
  Utensils,
  Car,
  Check
} from 'lucide-react';
import { useFinancialInsights } from '../hooks/useFinancialInsights';
import { addExpense } from '../redux/slices/expenseSlice';
import { formatCurrency, formatPercent } from '../utils/formatters';
import CategoryPieChart from '../components/CategoryPieChart';
import DailyTrendChart from '../components/DailyTrendChart';
import InsightCard from '../components/InsightCard';
import BudgetAlerts from '../components/BudgetAlerts';
import { getTodayLocalDate, parseQuickExpense } from '../utils/expenseAutomation';

export default function Dashboard() {
  const dispatch = useDispatch();
  const {
    totalSpending,
    needsTotal,
    wantsTotal,
    savingsTotal,
    categoryData,
    dailyTrendData,
    topCategory,
    momChange,
    monthlyLimit,
    isBudgetExceeded,
    isBudgetLimitReached,
    budgetUtilizationPercent,
    dailySafeSpend,
    insights
  } = useFinancialInsights();

  const [quickInput, setQuickInput] = useState('');
  const [quickInputError, setQuickInputError] = useState('');
  const [successToast, setSuccessToast] = useState('');

  const sampleExpenses = [
    {
      id: 'sample-1',
      title: 'Dinner at Social',
      category: 'Food and dining',
      time: 'Just now',
      amount: 450,
      icon: Utensils,
      prompt: '₹450 dinner at Social',
      type: 'wants'
    },
    {
      id: 'sample-2',
      title: 'Uber',
      category: 'Transport',
      time: '2h ago',
      amount: 280,
      icon: Car,
      prompt: 'Uber ₹280',
      type: 'needs'
    },
    {
      id: 'sample-3',
      title: 'Electricity',
      category: 'Bills',
      time: 'Yesterday',
      amount: 650,
      icon: Zap,
      prompt: '₹650 electricity',
      type: 'needs'
    }
  ];

  const handleCardClick = (sample) => {
    setQuickInput(sample.prompt);
    setQuickInputError('');

    dispatch(addExpense({
      id: `tx-${Date.now()}`,
      title: sample.title,
      amount: sample.amount,
      category: sample.category === 'Food and dining' ? 'Dining' : sample.category === 'Bills' ? 'Utilities' : 'Transport',
      type: sample.type,
      paymentMethod: 'UPI / GPay',
      date: getTodayLocalDate(),
      notes: 'Quick AI Parsed'
    }));

    setSuccessToast(`Added "${sample.title}" (${formatCurrency(sample.amount)}) to expenses!`);
    setTimeout(() => {
      setSuccessToast('');
    }, 3000);
  };

  const handleQuickAdd = (e) => {
    e.preventDefault();
    if (!quickInput.trim()) return;

    const parsedExpense = parseQuickExpense(quickInput.trim());
    if (!parsedExpense) {
      setQuickInputError('Include an amount and expense description, like “₹450 dinner”.');
      return;
    }

    dispatch(addExpense({
      id: `tx-${Date.now()}`,
      ...parsedExpense,
      paymentMethod: 'Credit Card',
      date: getTodayLocalDate(),
      notes: 'Quick AI Parsed'
    }));

    setSuccessToast(`Added "${parsedExpense.title}" (${formatCurrency(parsedExpense.amount)}) to expenses!`);
    setTimeout(() => {
      setSuccessToast('');
    }, 3000);

    setQuickInput('');
    setQuickInputError('');
  };

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* Hero Welcome & Quick Smart Entry */}
      <div className="bg-gradient-to-br from-[#064e2e] via-[#0b683e] to-[#043620] text-white rounded-3xl p-6 sm:p-9 lg:px-10 lg:py-9 shadow-nectar-float relative overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-center gap-8">
        <div className="relative z-10 lg:col-span-7 max-w-xl">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md text-nectar-mint text-xs font-semibold mb-3 border border-white/10">
            <Sparkles className="w-3.5 h-3.5" />
            <span>AI Natural Language Parser</span>
          </div>

          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-serif font-medium tracking-tight mb-2.5 leading-tight">
            Turn everyday spending into clarity.
          </h2>
          <p className="text-sm text-emerald-100/90 mb-6 leading-relaxed">
            Type anything into the smart input bar e.g. <span className="text-nectar-mint font-semibold">"₹450 dinner at Social"</span> or <span className="text-nectar-mint font-semibold">"Uber ₹280"</span>.
          </p>

          <form onSubmit={handleQuickAdd} className="flex items-center gap-2 bg-white rounded-full p-1.5 pl-5 shadow-xl max-w-lg text-gray-800">
            <input
              type="text"
              value={quickInput}
              onChange={(e) => {
                setQuickInput(e.target.value);
                setQuickInputError('');
              }}
              placeholder="e.g. ₹650 electricity, ₹240 lunch..."
              className="w-full text-xs sm:text-sm font-medium bg-transparent focus:outline-none"
            />
            <button
              type="submit"
              className="p-2.5 rounded-full bg-nectar-forest hover:bg-nectar-emerald text-white transition-transform active:scale-95 flex-shrink-0"
              title="Quick Add Expense"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>

          {quickInputError && (
            <p role="alert" className="mt-2 text-xs font-medium text-red-200">
              {quickInputError}
            </p>
          )}

          {successToast && (
            <div className="mt-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-500/25 border border-emerald-400/30 text-emerald-100 text-xs font-semibold animate-fadeIn">
              <Check className="w-3.5 h-3.5 text-nectar-mint" />
              <span>{successToast}</span>
            </div>
          )}
        </div>

        {/* Right Stacked Preview / Quick-Log Cards */}
        <div className="relative z-10 lg:col-span-5 flex flex-col items-center lg:items-end justify-center w-full py-1">
          {/* Subtle circular backdrop behind cards */}
          <div className="hidden lg:block absolute right-2 top-1/2 -translate-y-1/2 w-72 h-72 rounded-full bg-white/[0.06] pointer-events-none" />

          <div className="relative flex flex-col items-center lg:items-end w-full max-w-[350px] gap-2.5 lg:gap-0">
            {sampleExpenses.map((sample, idx) => {
              const Icon = sample.icon;
              const layerStyles = [
                'bg-white z-30 lg:-rotate-[1.5deg] lg:-translate-x-4 shadow-2xl',
                'bg-[#ecf7f1]/95 backdrop-blur-md z-20 lg:rotate-[1deg] lg:translate-x-1 lg:-mt-2.5 shadow-xl',
                'bg-[#d3eee0]/90 backdrop-blur-md z-10 lg:-rotate-[1deg] lg:-translate-x-2 lg:-mt-2.5 shadow-lg'
              ][idx];

              return (
                <div
                  key={sample.id}
                  onClick={() => handleCardClick(sample)}
                  className={`group cursor-pointer text-gray-900 rounded-2xl px-4 py-3 flex items-center justify-between gap-4 w-full ${layerStyles} hover:z-40 hover:rotate-0 hover:bg-white hover:scale-[1.03] hover:shadow-2xl active:scale-95 transition-all duration-200 select-none border border-white/60`}
                  title="Click to automatically add this expense"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-emerald-100/90 flex items-center justify-center text-emerald-800 flex-shrink-0 group-hover:bg-emerald-200 transition-colors">
                      <Icon className="w-5 h-5 stroke-[2.1]" />
                    </div>
                    <div className="min-w-0">
                      <h4 className="text-xs sm:text-sm font-bold text-gray-900 truncate group-hover:text-nectar-forest transition-colors">
                        {sample.title}
                      </h4>
                      <p className="text-[11px] text-gray-500 font-medium truncate">
                        {sample.category} &bull; {sample.time}
                      </p>
                    </div>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <span className="text-sm sm:text-base font-bold font-mono text-gray-900">
                      ₹{sample.amount}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Decorative ambient glow */}
        <div className="absolute -right-12 -bottom-12 w-72 h-72 bg-nectar-mint/15 rounded-full blur-3xl pointer-events-none" />
      </div>

      {/* KPI Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        {/* KPI 1: Monthly Total Spending */}
        <div className="card-interactive bg-white dark:bg-nectar-darkCard p-6 rounded-3xl border border-nectar-forest/10 dark:border-nectar-darkBorder shadow-nectar">
          <div className="flex items-center justify-between text-gray-500 dark:text-gray-400 text-xs font-bold uppercase tracking-wider mb-2">
            <span>Total Monthly Spend</span>
            <Calendar className="w-4 h-4 text-nectar-emerald" />
          </div>
          <div className="text-2xl sm:text-3xl font-serif font-bold text-nectar-forest dark:text-nectar-mint mb-2">
            {formatCurrency(totalSpending)}
          </div>
          <div className="flex items-center gap-1.5 text-xs">
            <span className={`flex items-center font-bold ${Number(momChange) >= 0 ? 'text-amber-600' : 'text-emerald-600'}`}>
              {Number(momChange) >= 0 ? <ArrowUpRight className="w-3.5 h-3.5" /> : <ArrowDownRight className="w-3.5 h-3.5" />}
              {Math.abs(Number(momChange))}% MoM
            </span>
            <span className="text-gray-400">vs benchmark</span>
          </div>
        </div>

        {/* KPI 2: Daily Safe Spend */}
        <div className="card-interactive bg-white dark:bg-nectar-darkCard p-6 rounded-3xl border border-nectar-forest/10 dark:border-nectar-darkBorder shadow-nectar">
          <div className="flex items-center justify-between text-gray-500 dark:text-gray-400 text-xs font-bold uppercase tracking-wider mb-2">
            <span>Daily Safe-to-Spend</span>
            <Zap className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-2xl sm:text-3xl font-serif font-bold text-gray-900 dark:text-white mb-2">
            {formatCurrency(dailySafeSpend)}
          </div>
          <p className="text-xs text-gray-400">
            Per day allowance without exceeding target
          </p>
        </div>

        {/* KPI 3: Top Category */}
        <div className="card-interactive bg-white dark:bg-nectar-darkCard p-6 rounded-3xl border border-nectar-forest/10 dark:border-nectar-darkBorder shadow-nectar">
          <div className="flex items-center justify-between text-gray-500 dark:text-gray-400 text-xs font-bold uppercase tracking-wider mb-2">
            <span>Top Category</span>
            <PieChart className="w-4 h-4 text-purple-500" />
          </div>
          <div className="text-2xl sm:text-3xl font-serif font-bold text-nectar-forest dark:text-nectar-mint mb-2 truncate">
            {topCategory.name}
          </div>
          <p className="text-xs text-gray-400">
            {formatCurrency(topCategory.value)} ({totalSpending > 0 ? formatPercent((topCategory.value / totalSpending) * 100) : '0%'} of total)
          </p>
        </div>

        {/* KPI 4: Budget Capacity */}
        <div className="card-interactive bg-white dark:bg-nectar-darkCard p-6 rounded-3xl border border-nectar-forest/10 dark:border-nectar-darkBorder shadow-nectar">
          <div className="flex items-center justify-between text-gray-500 dark:text-gray-400 text-xs font-bold uppercase tracking-wider mb-2">
            <span>Budget Utilization</span>
            <ShieldAlert className={`w-4 h-4 ${isBudgetLimitReached ? 'text-red-500' : 'text-nectar-emerald'}`} />
          </div>
          <div className={`text-2xl sm:text-3xl font-serif font-bold mb-2 ${isBudgetLimitReached ? 'text-red-600 dark:text-red-400' : 'text-gray-900 dark:text-white'}`}>
            {budgetUtilizationPercent}%
          </div>
          <div className="w-full h-2 bg-gray-100 dark:bg-nectar-darkBg rounded-full overflow-hidden">
            <div 
              className={`h-full transition-all duration-500 ${isBudgetExceeded ? 'bg-red-500' : 'bg-nectar-emerald'}`}
              style={{ width: `${Math.min(100, budgetUtilizationPercent)}%` }}
            />
          </div>
        </div>
      </div>

      <BudgetAlerts />

      {/* Visual Analytics Grid: Pie/Donut & Trend Curve */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Category Pie Chart Card */}
        <div className="card-interactive bg-white dark:bg-nectar-darkCard p-6 sm:p-8 rounded-3xl border border-nectar-forest/10 dark:border-nectar-darkBorder shadow-nectar">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-lg font-bold font-serif text-nectar-forest dark:text-nectar-mint">
                Category Distribution
              </h3>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Expenditure breakdown across distinct spending pillars
              </p>
            </div>
          </div>
          <CategoryPieChart data={categoryData} />
        </div>

        {/* Daily Spending Trend Line Card */}
        <div className="card-interactive bg-white dark:bg-nectar-darkCard p-6 sm:p-8 rounded-3xl border border-nectar-forest/10 dark:border-nectar-darkBorder shadow-nectar">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-lg font-bold font-serif text-nectar-forest dark:text-nectar-mint">
                Daily Spending Trajectory
              </h3>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Cumulative velocity across current cycle
              </p>
            </div>
            <div className="flex items-center gap-1 text-xs font-semibold text-nectar-forest dark:text-nectar-mint bg-nectar-wasabi dark:bg-nectar-forest/20 px-2.5 py-1 rounded-full">
              <TrendingUp className="w-3.5 h-3.5" />
              <span>30-Day Curve</span>
            </div>
          </div>
          <DailyTrendChart data={dailyTrendData} />
        </div>
      </div>

      {/* 50/30/20 Rule Progress & Insights Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* 50/30/20 Breakdown (2 cols) */}
        <div className="card-interactive lg:col-span-2 bg-white dark:bg-nectar-darkCard p-6 sm:p-8 rounded-3xl border border-nectar-forest/10 dark:border-nectar-darkBorder shadow-nectar space-y-6">
          <div>
            <h3 className="text-lg font-bold font-serif text-nectar-forest dark:text-nectar-mint">
              50/30/20 Financial Equilibrium
            </h3>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Nectar guideline for balanced lifestyle and compound growth
            </p>
          </div>

          <div className="space-y-4">
            {/* Needs */}
            <div>
              <div className="flex justify-between text-xs font-bold mb-1.5">
                <span className="text-gray-700 dark:text-gray-300">Essential Needs (50% Target)</span>
                <span className="font-mono text-nectar-forest dark:text-nectar-mint">{formatCurrency(needsTotal)}</span>
              </div>
              <div className="w-full h-3 bg-gray-100 dark:bg-nectar-darkBg rounded-full overflow-hidden">
                <div 
                  className="h-full bg-nectar-forest dark:bg-nectar-emerald rounded-full transition-all duration-500" 
                  style={{ width: `${Math.min(100, (needsTotal / (monthlyLimit * 0.5)) * 100)}%` }}
                />
              </div>
            </div>

            {/* Wants */}
            <div>
              <div className="flex justify-between text-xs font-bold mb-1.5">
                <span className="text-gray-700 dark:text-gray-300">Lifestyle Wants (30% Target)</span>
                <span className="font-mono text-amber-700 dark:text-amber-400">{formatCurrency(wantsTotal)}</span>
              </div>
              <div className="w-full h-3 bg-gray-100 dark:bg-nectar-darkBg rounded-full overflow-hidden">
                <div 
                  className="h-full bg-amber-500 rounded-full transition-all duration-500" 
                  style={{ width: `${Math.min(100, (wantsTotal / (monthlyLimit * 0.3)) * 100)}%` }}
                />
              </div>
            </div>

            {/* Savings */}
            <div>
              <div className="flex justify-between text-xs font-bold mb-1.5">
                <span className="text-gray-700 dark:text-gray-300">Savings & Growth (20% Goal)</span>
                <span className="font-mono text-emerald-700 dark:text-emerald-400">{formatCurrency(savingsTotal)}</span>
              </div>
              <div className="w-full h-3 bg-gray-100 dark:bg-nectar-darkBg rounded-full overflow-hidden">
                <div 
                  className="h-full bg-emerald-500 rounded-full transition-all duration-500" 
                  style={{ width: `${Math.min(100, (savingsTotal / (monthlyLimit * 0.2)) * 100)}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Rule-Based Insights (1 col) */}
        <div className="bg-white dark:bg-nectar-darkCard p-6 sm:p-8 rounded-3xl border border-nectar-forest/10 dark:border-nectar-darkBorder shadow-nectar space-y-4">
          <div>
            <h3 className="text-lg font-bold font-serif text-nectar-forest dark:text-nectar-mint">
              Smart Advice
            </h3>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Rule-based real-time insights
            </p>
          </div>

          <div className="space-y-3">
            {insights.map((insight) => (
              <InsightCard key={insight.id} insight={insight} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
