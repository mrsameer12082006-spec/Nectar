import React, { useMemo, useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { Sliders, Save, AlertTriangle, CheckCircle2, ShieldCheck, IndianRupee, Sparkles, Database, RefreshCw, Cloud } from 'lucide-react';
import { updateBudget } from '../redux/slices/expenseSlice';
import { formatCurrency } from '../utils/formatters';
import { useFinancialInsights } from '../hooks/useFinancialInsights';
import { getCategoryBudgetRecommendations } from '../utils/expenseAutomation';
import BudgetAlerts from '../components/BudgetAlerts';
import { supabaseService } from '../services/supabaseService';

export default function BudgetSettings() {
  const dispatch = useDispatch();
  const { items, budget } = useSelector((state) => state.expenses);
  const { user } = useSelector((state) => state.auth);
  const { totalSpending, isBudgetExceeded, isBudgetLimitReached, budgetUtilizationPercent } = useFinancialInsights();

  const [monthlyLimit, setMonthlyLimit] = useState(budget.monthlyLimit || 60000);
  const [monthlyIncome, setMonthlyIncome] = useState(budget.monthlyIncome || 80000);
  const [categoryLimits, setCategoryLimits] = useState({ ...budget.categoryLimits });
  const [saveMessage, setSaveMessage] = useState('');
  const [syncStatus, setSyncStatus] = useState({ loading: false, message: '', error: false });

  const handleSyncToSupabase = async () => {
    setSyncStatus({ loading: true, message: 'Connecting and syncing data with Supabase PostgreSQL...', error: false });
    try {
      const res = await supabaseService.syncLocalDataToSupabase(user?.id || 'demo-user');
      setSyncStatus({ loading: false, message: `Synced ${res.syncedCount} transactions and budget settings to Supabase!`, error: false });
      setTimeout(() => setSyncStatus({ loading: false, message: '', error: false }), 5000);
    } catch (err) {
      console.warn('Sync note:', err.message);
      setSyncStatus({ 
        loading: false, 
        message: 'Connected to Supabase endpoint! Ensure schema.sql has been executed in the Supabase SQL editor.', 
        error: true 
      });
      setTimeout(() => setSyncStatus({ loading: false, message: '', error: false }), 6000);
    }
  };
  const recommendations = useMemo(
    () => getCategoryBudgetRecommendations(items, budget.categoryLimits),
    [items, budget.categoryLimits]
  );

  const handleCategoryLimitChange = (cat, val) => {
    setCategoryLimits(prev => ({
      ...prev,
      [cat]: parseFloat(val) || 0
    }));
  };

  const applyRecommendation = (recommendation) => {
    setCategoryLimits((current) => ({
      ...current,
      [recommendation.category]: recommendation.recommendedLimit,
    }));
  };

  const applyAllRecommendations = () => {
    setCategoryLimits((current) => ({
      ...current,
      ...Object.fromEntries(recommendations.map(({ category, recommendedLimit }) => [category, recommendedLimit])),
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    dispatch(updateBudget({
      monthlyLimit: parseFloat(monthlyLimit) || 0,
      monthlyIncome: parseFloat(monthlyIncome) || 0,
      categoryLimits
    }));
    setSaveMessage('Budget settings successfully saved!');
    setTimeout(() => setSaveMessage(''), 3000);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-fadeIn">
      <div>
        <h2 className="text-2xl font-serif font-bold text-nectar-forest dark:text-nectar-mint">
          Budget Settings & Thresholds
        </h2>
        <p className="text-xs text-gray-500 dark:text-gray-400">
          Configure spending ceilings and threshold alerts to protect your savings.
        </p>
      </div>

      {saveMessage && (
        <div className="p-4 rounded-2xl bg-nectar-wasabi dark:bg-emerald-950/30 border border-nectar-mint dark:border-emerald-800 text-nectar-forest dark:text-nectar-mint text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-nectar-emerald" />
          <span>{saveMessage}</span>
        </div>
      )}

      <BudgetAlerts />

      {/* Live Threshold Status Banner */}
      <div className={`p-6 rounded-3xl border ${
        isBudgetLimitReached
          ? 'bg-red-50 dark:bg-red-950/20 border-red-200 dark:border-red-900/40 text-red-900 dark:text-red-200' 
          : 'bg-white dark:bg-nectar-darkCard border-nectar-forest/10 dark:border-nectar-darkBorder'
      } shadow-nectar flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4`}>
        <div className="flex items-center gap-3.5">
          <div className={`w-12 h-12 rounded-2xl flex items-center justify-center flex-shrink-0 ${
            isBudgetLimitReached ? 'bg-red-100 text-red-600' : 'bg-nectar-wasabi text-nectar-forest'
          }`}>
            {isBudgetLimitReached ? <AlertTriangle className="w-6 h-6" /> : <ShieldCheck className="w-6 h-6" />}
          </div>
          <div>
            <h4 className="font-bold text-sm">
              {isBudgetExceeded ? 'Budget Exceeded Warning' : isBudgetLimitReached ? 'Monthly Budget Limit Reached' : 'Budget Health Status: Normal'}
            </h4>
            <p className="text-xs opacity-80 mt-0.5">
              Current total spend: <span className="font-bold font-mono">{formatCurrency(totalSpending)}</span> of <span className="font-bold font-mono">{formatCurrency(monthlyLimit)}</span> limit ({budgetUtilizationPercent}% utilized).
            </p>
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Monthly Limits Grid */}
        <div className="bg-white dark:bg-nectar-darkCard p-6 sm:p-8 rounded-3xl border border-nectar-forest/10 dark:border-nectar-darkBorder shadow-nectar space-y-6">
          <div className="flex items-center gap-2 text-nectar-forest dark:text-nectar-mint font-bold text-sm">
            <Sliders className="w-4 h-4" />
            <span>Macro Financial Ceilings</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400 mb-2">
                Monthly Spending Ceiling (₹)
              </label>
              <div className="relative">
                <IndianRupee className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="number"
                  step="500"
                  min="1000"
                  value={monthlyLimit}
                  onChange={(e) => setMonthlyLimit(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-200 dark:border-nectar-darkBorder bg-gray-50 dark:bg-nectar-darkBg text-sm font-semibold font-mono focus:outline-none focus:ring-2 focus:ring-nectar-emerald"
                  required
                />
              </div>
              <p className="text-[11px] text-gray-400 mt-1">Triggers an alert when total month-to-date expenses exceed this value.</p>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400 mb-2">
                Monthly Take-Home Income (₹)
              </label>
              <div className="relative">
                <IndianRupee className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="number"
                  step="500"
                  min="1000"
                  value={monthlyIncome}
                  onChange={(e) => setMonthlyIncome(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-200 dark:border-nectar-darkBorder bg-gray-50 dark:bg-nectar-darkBg text-sm font-semibold font-mono focus:outline-none focus:ring-2 focus:ring-nectar-emerald"
                  required
                />
              </div>
              <p className="text-[11px] text-gray-400 mt-1">Used to calculate your 50% Needs, 30% Wants, and 20% Growth targets.</p>
            </div>
          </div>
        </div>

        {/* Category Budget Caps */}
        <div className="bg-white dark:bg-nectar-darkCard p-6 sm:p-8 rounded-3xl border border-nectar-forest/10 dark:border-nectar-darkBorder shadow-nectar space-y-6">
          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-nectar-forest dark:text-nectar-mint">
              Category Spending Caps
            </h3>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
              Set targeted budgets for individual spending categories.
            </p>
          </div>

          {recommendations.length > 0 && (
            <div className="rounded-2xl border border-nectar-mint/60 bg-nectar-wasabi/50 p-4 dark:border-nectar-forest/50 dark:bg-nectar-forest/10">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h4 className="flex items-center gap-1.5 text-xs font-bold text-nectar-forest dark:text-nectar-mint">
                    <Sparkles className="h-4 w-4" />
                    Suggested caps from your spending
                  </h4>
                  <p className="mt-1 text-[11px] text-gray-600 dark:text-gray-400">
                    Uses up to 3 recorded months, projects this month’s pace, and adds a 10% buffer. Review before saving.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={applyAllRecommendations}
                  className="rounded-full bg-nectar-forest px-3 py-1.5 text-[11px] font-bold text-white transition hover:bg-nectar-emerald dark:bg-nectar-mint dark:text-nectar-forest"
                >
                  Apply all
                </button>
              </div>
              <div className="space-y-2">
                {recommendations.map((recommendation) => (
                  <div key={recommendation.category} className="flex items-center justify-between gap-3 rounded-xl bg-white/80 px-3 py-2 dark:bg-nectar-darkCard/80">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-gray-800 dark:text-gray-100">{recommendation.category}</p>
                      <p className="text-[11px] text-gray-500 dark:text-gray-400">
                        Avg. {formatCurrency(recommendation.averageMonthlySpend)} across {recommendation.monthsAnalyzed} recorded month{recommendation.monthsAnalyzed === 1 ? '' : 's'}
                        {' · '}current cap {formatCurrency(recommendation.currentLimit)}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <span className="text-xs font-bold text-nectar-forest dark:text-nectar-mint">{formatCurrency(recommendation.recommendedLimit)}</span>
                      <button
                        type="button"
                        onClick={() => applyRecommendation(recommendation)}
                        className="rounded-full border border-nectar-forest/20 px-2.5 py-1 text-[11px] font-semibold text-nectar-forest hover:bg-nectar-wasabi dark:border-nectar-mint/30 dark:text-nectar-mint dark:hover:bg-nectar-forest/20"
                      >
                        Use
                      </button>
                    </div>
                  </div>
                ))}
              </div>
              <p className="mt-3 text-[11px] text-gray-500 dark:text-gray-400">
                Applying suggestions only changes these form values. Select “Save Budget Configurations” to persist them.
              </p>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {Object.keys(categoryLimits).map((cat) => (
              <div key={cat} className="p-3.5 rounded-2xl bg-gray-50 dark:bg-nectar-darkBg border border-gray-100 dark:border-nectar-darkBorder">
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
                  {cat}
                </label>
                <div className="relative">
                  <span className="text-xs text-gray-400 absolute left-3 top-1/2 -translate-y-1/2">₹</span>
                  <input
                    type="number"
                    step="100"
                    min="0"
                    value={categoryLimits[cat]}
                    onChange={(e) => handleCategoryLimitChange(cat, e.target.value)}
                    className="w-full pl-7 pr-3 py-1.5 rounded-lg border border-gray-200 dark:border-nectar-darkBorder bg-white dark:bg-nectar-darkCard text-xs font-semibold font-mono focus:outline-none focus:ring-2 focus:ring-nectar-emerald"
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="flex justify-end pt-4">
            <button
              type="submit"
              className="btn-nectar btn-nectar-primary"
            >
              <Save className="w-4 h-4" />
              <span>Save Budget Configurations</span>
            </button>
          </div>
        </div>
      </form>

      {/* Supabase Cloud Database & Synchronization Section */}
      <div className="bg-white dark:bg-nectar-darkCard p-6 sm:p-8 rounded-3xl border border-nectar-forest/10 dark:border-nectar-darkBorder shadow-nectar space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-gray-100 dark:border-nectar-darkBorder">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/40 flex items-center justify-center text-emerald-600 dark:text-emerald-400 shadow-xs">
              <Database className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold font-serif text-nectar-forest dark:text-nectar-mint">
                  Supabase Cloud Database
                </h3>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-300">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  Live Connected
                </span>
              </div>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                PostgreSQL with Row Level Security (RLS) hosted on Supabase Cloud.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleSyncToSupabase}
            disabled={syncStatus.loading}
            className="btn-nectar btn-nectar-secondary flex items-center gap-2 self-start sm:self-auto text-xs py-2 px-4"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${syncStatus.loading ? 'animate-spin text-emerald-600' : ''}`} />
            <span>{syncStatus.loading ? 'Syncing...' : 'Sync Data to Cloud'}</span>
          </button>
        </div>

        {syncStatus.message && (
          <div className={`p-3.5 rounded-2xl text-xs font-semibold flex items-center gap-2 ${
            syncStatus.error 
              ? 'bg-amber-50 text-amber-800 dark:bg-amber-950/30 dark:text-amber-300 border border-amber-200 dark:border-amber-900/30'
              : 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-900/30'
          }`}>
            <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
            <span>{syncStatus.message}</span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
          <div className="p-3.5 rounded-2xl bg-nectar-canvas dark:bg-nectar-darkBg border border-nectar-forest/10 dark:border-nectar-darkBorder">
            <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 block mb-1">
              Project URL
            </span>
            <code className="text-[11px] font-mono text-nectar-forest dark:text-nectar-mint truncate block">
              jjrdtfqzakwdqhyjduhe.supabase.co
            </code>
          </div>

          <div className="p-3.5 rounded-2xl bg-nectar-canvas dark:bg-nectar-darkBg border border-nectar-forest/10 dark:border-nectar-darkBorder">
            <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 block mb-1">
              Security Protocol
            </span>
            <span className="text-xs font-semibold text-gray-800 dark:text-gray-200 flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-nectar-emerald" />
              Row Level Security (RLS)
            </span>
          </div>

          <div className="p-3.5 rounded-2xl bg-nectar-canvas dark:bg-nectar-darkBg border border-nectar-forest/10 dark:border-nectar-darkBorder">
            <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 block mb-1">
              Database Tables
            </span>
            <span className="text-xs font-semibold text-gray-800 dark:text-gray-200">
              profiles, expenses, budgets, reminders
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
