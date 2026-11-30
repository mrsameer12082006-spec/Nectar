-- ==============================================================================
-- NECTAR SMART FINANCE - SUPABASE POSTGRESQL DATABASE SCHEMA
-- ==============================================================================
-- Project: Nectar Smart Expense Tracker & 50/30/20 Insights Dashboard
-- Database: PostgreSQL 15+ (Hosted on Supabase)
-- Created for: Production & Academic Viva / Presentation
-- ==============================================================================

-- 1. EXTENSIONS
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ==============================================================================
-- 2. TABLE DEFINITIONS
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- TABLE: profiles
-- Description: Extends Supabase auth.users with app-specific financial profile data.
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    full_name TEXT,
    email TEXT,
    avatar_url TEXT,
    monthly_take_home_income NUMERIC(12, 2) DEFAULT 80000.00,
    currency VARCHAR(10) DEFAULT 'INR',
    created_at TIMESTAMPTZ DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

COMMENT ON TABLE public.profiles IS 'User financial profile linked 1:1 with auth.users';

-- ------------------------------------------------------------------------------
-- TABLE: expenses
-- Description: Stores individual income and expenditure transactions.
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.expenses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    amount NUMERIC(12, 2) NOT NULL CHECK (amount > 0),
    category TEXT NOT NULL,
    type TEXT NOT NULL CHECK (type IN ('needs', 'wants', 'savings')),
    payment_method TEXT DEFAULT 'UPI / GPay',
    date DATE NOT NULL DEFAULT CURRENT_DATE,
    notes TEXT,
    is_recurring BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

COMMENT ON TABLE public.expenses IS 'Individual user financial transactions categorized by 50/30/20 rule';

-- ------------------------------------------------------------------------------
-- TABLE: budgets
-- Description: Stores user-level monthly spending ceiling and category limits.
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.budgets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
    monthly_limit NUMERIC(12, 2) NOT NULL DEFAULT 60000.00 CHECK (monthly_limit >= 0),
    monthly_income NUMERIC(12, 2) NOT NULL DEFAULT 80000.00 CHECK (monthly_income >= 0),
    category_limits JSONB DEFAULT '{
        "Housing": 30000,
        "Groceries": 12000,
        "Dining": 8000,
        "Transport": 5000,
        "Subscriptions": 2000,
        "Utilities": 4000,
        "Shopping": 6000,
        "Wellness": 4000,
        "Savings": 15000
    }'::jsonb,
    created_at TIMESTAMPTZ DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

COMMENT ON TABLE public.budgets IS 'User monthly spending caps and flexible category ceilings in JSONB';

-- ------------------------------------------------------------------------------
-- TABLE: recurring_reminders
-- Description: Tracks recurring monthly commitments (rent, SIPs, streaming).
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.recurring_reminders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    amount NUMERIC(12, 2) NOT NULL CHECK (amount > 0),
    category TEXT NOT NULL,
    frequency TEXT NOT NULL DEFAULT 'monthly' CHECK (frequency IN ('weekly', 'monthly', 'quarterly', 'yearly')),
    due_day SMALLINT CHECK (due_day BETWEEN 1 AND 31),
    is_active BOOLEAN DEFAULT TRUE,
    auto_debit BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

COMMENT ON TABLE public.recurring_reminders IS 'Subscriptions and scheduled recurring financial commitments';

-- ==============================================================================
-- 3. PERFORMANCE INDEXES
-- ==============================================================================

-- Accelerate user-scoped expense filtering & ordering
CREATE INDEX IF NOT EXISTS idx_expenses_user_id ON public.expenses(user_id);
CREATE INDEX IF NOT EXISTS idx_expenses_date ON public.expenses(date DESC);
CREATE INDEX IF NOT EXISTS idx_expenses_category ON public.expenses(category);
CREATE INDEX IF NOT EXISTS idx_expenses_type ON public.expenses(type);
CREATE INDEX IF NOT EXISTS idx_expenses_composite ON public.expenses(user_id, date DESC);

-- Accelerate budget lookups
CREATE INDEX IF NOT EXISTS idx_budgets_user_id ON public.budgets(user_id);

-- Accelerate recurring reminders lookups
CREATE INDEX IF NOT EXISTS idx_recurring_user_id ON public.recurring_reminders(user_id);
CREATE INDEX IF NOT EXISTS idx_recurring_due_day ON public.recurring_reminders(due_day) WHERE is_active = TRUE;

-- ==============================================================================
-- 4. AUTOMATED TRIGGERS & PROCEDURES
-- ==============================================================================

-- A. Automatically update the updated_at column on row modification
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = TIMEZONE('utc'::text, NOW());
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE TRIGGER trg_profiles_updated_at
    BEFORE UPDATE ON public.profiles
    FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE OR REPLACE TRIGGER trg_expenses_updated_at
    BEFORE UPDATE ON public.expenses
    FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE OR REPLACE TRIGGER trg_budgets_updated_at
    BEFORE UPDATE ON public.budgets
    FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE OR REPLACE TRIGGER trg_recurring_updated_at
    BEFORE UPDATE ON public.recurring_reminders
    FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- B. Automatically create a profile and default budget upon auth.users signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    -- 1. Insert Profile
    INSERT INTO public.profiles (id, full_name, email, avatar_url, monthly_take_home_income)
    VALUES (
        NEW.id,
        COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)),
        NEW.email,
        COALESCE(NEW.raw_user_meta_data->>'avatar_url', 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80'),
        80000.00
    )
    ON CONFLICT (id) DO NOTHING;

    -- 2. Insert Default Budget
    INSERT INTO public.budgets (user_id, monthly_limit, monthly_income)
    VALUES (NEW.id, 60000.00, 80000.00)
    ON CONFLICT (user_id) DO NOTHING;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger attached to Supabase Auth system table
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ==============================================================================
-- 5. ROW LEVEL SECURITY (RLS) POLICIES
-- ==============================================================================

-- Enable RLS across all tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.expenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.budgets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recurring_reminders ENABLE ROW LEVEL SECURITY;

-- ------------------------------------------------------------------------------
-- POLICIES: profiles
-- ------------------------------------------------------------------------------
CREATE POLICY "Users can view their own profile"
    ON public.profiles FOR SELECT
    USING (auth.uid() = id);

CREATE POLICY "Users can update their own profile"
    ON public.profiles FOR UPDATE
    USING (auth.uid() = id)
    WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can insert their own profile"
    ON public.profiles FOR INSERT
    WITH CHECK (auth.uid() = id);

-- ------------------------------------------------------------------------------
-- POLICIES: expenses
-- ------------------------------------------------------------------------------
CREATE POLICY "Users can view their own expenses"
    ON public.expenses FOR SELECT
    USING (auth.uid() = user_id OR user_id IS NULL);

CREATE POLICY "Users can insert their own expenses"
    ON public.expenses FOR INSERT
    WITH CHECK (auth.uid() = user_id OR user_id IS NULL);

CREATE POLICY "Users can update their own expenses"
    ON public.expenses FOR UPDATE
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own expenses"
    ON public.expenses FOR DELETE
    USING (auth.uid() = user_id);

-- ------------------------------------------------------------------------------
-- POLICIES: budgets
-- ------------------------------------------------------------------------------
CREATE POLICY "Users can view their own budget"
    ON public.budgets FOR SELECT
    USING (auth.uid() = user_id OR user_id IS NULL);

CREATE POLICY "Users can insert their own budget"
    ON public.budgets FOR INSERT
    WITH CHECK (auth.uid() = user_id OR user_id IS NULL);

CREATE POLICY "Users can update their own budget"
    ON public.budgets FOR UPDATE
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

-- ------------------------------------------------------------------------------
-- POLICIES: recurring_reminders
-- ------------------------------------------------------------------------------
CREATE POLICY "Users can view their own recurring reminders"
    ON public.recurring_reminders FOR SELECT
    USING (auth.uid() = user_id OR user_id IS NULL);

CREATE POLICY "Users can insert their own recurring reminders"
    ON public.recurring_reminders FOR INSERT
    WITH CHECK (auth.uid() = user_id OR user_id IS NULL);

CREATE POLICY "Users can update their own recurring reminders"
    ON public.recurring_reminders FOR UPDATE
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own recurring reminders"
    ON public.recurring_reminders FOR DELETE
    USING (auth.uid() = user_id);

-- ==============================================================================
-- 6. PRODUCTION CLEAN STATE
-- ==============================================================================
-- Zero demo or dummy data inserted. Tables are clean for live user entries.
