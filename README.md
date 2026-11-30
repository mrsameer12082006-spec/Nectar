# 🌿 Nectar &bull; Smart Expense Tracker & Financial Insights Dashboard

[![License: MIT](https://img.shields.io/badge/License-MIT-emerald.svg)](LICENSE)
[![React](https://img.shields.io/badge/React-18.3.1-61dafb.svg)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-6.0.1-646cff.svg)](https://vitejs.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3.4.15-38bdf8.svg)](https://tailwindcss.com/)
[![shadcn/ui compatible](https://img.shields.io/badge/shadcn%2Fui-compatible-black.svg)](https://ui.shadcn.com/)

A modern, open-source personal finance tracking architecture that turns paycheck anxiety into automated financial clarity. Designed with serene aesthetic tokens, glassmorphism, fluid micro-interactions, and offline zero-telemetry client-side privacy.

---

## ✨ Highlights & Features

### 1. 🧭 Morphing Glassmorphic Navbar & Smooth Navigation
- **Scroll-Driven Retraction**: The navigation bar smoothly morphs between a full-width header at the top of the page into an edge-frosted, floating capsule pill as you scroll down.
- **Hardware-Accelerated Indicator Pill**: A GPU-composited sliding green indicator pill dynamically glides across navigation links with zero subpixel jitter.
- **ScrollSpy with Conflict Locking (`lockSpy`)**: Programmatic navigation clicks lock the active section tracker during travel, preventing intermediate sections from hijacking state.

### 2. 📊 Executive Financial Insights Dashboard
- **Daily Safe-to-Spend Velocity**: Automatically calculates your guilt-free daily allowance based on remaining discretionary budget and billing days left.
- **50/30/20 Financial Equilibrium**: Automatically splits monthly net income into Essential Needs ($50\%$), Lifestyle Wants ($30\%$), and Wealth/Savings Growth ($20\%$).
- **Visual Analytics (Recharts)**: Interactive hoverable Category Distribution Donut Chart and 30-Day Spending Trajectory Area Curve.
- **Natural Language Parsing**: Log expenses effortlessly by typing casually (e.g. *"₹450 dinner with team"* or *"Uber ₹280"*).
- **Automatic Expense Categorization**: Expense titles suggest a category and 50/30/20 group as you type; quick entry parses amounts and descriptions without guessing missing values.
- **Budget Threshold Alerts**: Dashboard and budget settings show dismissible alerts when monthly or category budgets reach 80% or are exceeded.
- **Recurring Payment Reminders**: Detects stable monthly expense patterns and lets you opt into in-app reminders; Nectar never creates transactions automatically.
- **Spending-Based Budget Suggestions**: Budget settings estimates category caps from up to three recorded months, projects the current month’s pace, and adds a reviewable buffer.

### 3. 🎨 High-End Animations & Micro-Interactions
- **Ambient Drifting Auras**: Multi-layered organic floating gradient blobs (`animate-ambient-drift-1` & `2`) that breathe depth into backgrounds.
- **Interactive Cursor-Following Glow**: Dynamic ambient radial green aura that fluidly follows your mouse across the authentication and landing pages.
- **Luxury Button Sheen (`.btn-shine`)**: $45^\circ$ specular light-sweep reflection gliding across primary CTA buttons on hover.
- **Apple-Style Spring Modals**: Modal drawers pop smoothly into view using physics-inspired cubic-bezier spring easing.
- **Interactive Stacked Ratio Bar**: Real-time visual 50/30/20 breakdown that updates live as you drag the income calculator slider.

### 4. 🔒 Zero-Telemetry Client-Side Privacy
- Your financial records never leave your browser.
- Full CRUD operations, budget ceilings, and CSV export operate completely client-side in browser `localStorage`.

### 5. 🧩 shadcn/ui & TypeScript Architecture
- Standardized `components/ui` directory for atomic reusable primitives.
- Path aliases configured (`@/*` mapping to `./src/*`) with `components.json` and `src/lib/utils.ts` (`cn` helper).
- Fully supports `.tsx` TypeScript components out-of-the-box.

---

## 🚀 Tech Stack

- **Framework**: React 18 + Vite 6
- **Backend API Server**: Node.js + Express 5 + SQLite (WAL mode, foreign keys, prepared statements)
- **Authentication**: JWT (JSON Web Tokens) + bcrypt password hashing
- **State Management**: Redux Toolkit + React Redux (with dual online API + resilient offline fallback)
- **Routing**: React Router DOM (v6) with code-splitting (`React.lazy` / `Suspense`)
- **Styling**: Tailwind CSS (with custom Nectar palette & CSS variables)
- **Visualizations**: Recharts (PieChart, ResponsiveContainer, AreaChart)
- **Testing**: Node.js built-in test runner (`node --test`) for fast integration & unit testing
- **Icons**: Lucide React
- **Utilities**: `clsx`, `tailwind-merge`

---

## 📁 Directory Structure

```
nectar/
├── .env.example             # Environment configuration template
├── components.json          # shadcn/ui configuration
├── tsconfig.json            # TypeScript path resolution (@/*)
├── tailwind.config.js       # Design tokens & semantic HSL variables
├── vite.config.js           # Vite config with API proxy (/api -> :5000)
├── LICENSE                  # Open-source MIT License
├── README.md
├── server/                  # Complete Backend API Engine
│   ├── app.js               # Express application & CORS configuration
│   ├── index.js             # Server startup & graceful shutdown
│   ├── config/
│   │   ├── env.js           # Environment configuration
│   │   └── database.js      # SQLite connection & schema migrations
│   ├── controllers/         # Request handling & HTTP response logic
│   │   ├── authController.js
│   │   ├── expenseController.js
│   │   ├── budgetController.js
│   │   ├── analyticsController.js
│   │   └── recurringController.js
│   ├── middleware/          # JWT auth, error handling, validator
│   │   ├── auth.js
│   │   ├── errorHandler.js
│   │   └── validator.js
│   ├── routes/              # Modular Express REST endpoints
│   │   ├── authRoutes.js
│   │   ├── expenseRoutes.js
│   │   ├── budgetRoutes.js
│   │   ├── analyticsRoutes.js
│   │   ├── recurringRoutes.js
│   │   └── healthRoutes.js
│   ├── services/            # Core business logic & database queries
│   │   ├── authService.js
│   │   ├── expenseService.js
│   │   ├── budgetService.js
│   │   ├── analyticsService.js
│   │   └── recurringService.js
│   └── tests/               # Backend automated test suite (29 tests)
│       ├── auth.test.js
│       ├── expenses.test.js
│       ├── budget.test.js
│       ├── analytics.test.js
│       └── recurring.test.js
└── src/                     # React Frontend Application
    ├── App.jsx              # App layout, lazy routes & theme wrapper
    ├── index.css            # Glassmorphism, keyframes & animations
    ├── main.jsx             # React DOM root & Redux Provider
    ├── components/
    │   ├── ui/              # Reusable shadcn/ui primitives
    │   ├── CategoryPieChart.jsx
    │   ├── DailyTrendChart.jsx
    │   ├── ExpenseModal.jsx
    │   ├── InsightCard.jsx
    │   ├── Navbar.jsx
    │   ├── Pagination.jsx
    │   └── Sidebar.jsx
    ├── hooks/
    │   ├── useDebounce.js
    │   ├── useFinancialInsights.js
    │   ├── useNavIndicator.js
    │   └── useScrollSpy.js
    ├── lib/
    │   └── utils.ts         # shadcn cn() class combiner
    ├── pages/
    │   ├── BudgetSettings.jsx
    │   ├── Dashboard.jsx
    │   ├── Expenses.jsx
    │   ├── Home.jsx         # Landing page with interactive engine
    │   ├── Login.jsx
    │   └── Signup.jsx       # Register with cursor-following aura
    ├── redux/
    │   ├── store.js
    │   └── slices/
    │       ├── authSlice.js
    │       ├── expenseSlice.js
    │       └── themeSlice.js
    ├── services/
    │   ├── api.js           # Full REST API client with offline fallback
    │   └── localStorageService.js
    └── utils/
        ├── csvExport.js
        ├── expenseAutomation.js
        ├── formatters.js
        └── smoothScroll.js
```

---

## 🛠️ Quick Start

### 1. Clone the repository
```bash
git clone https://github.com/mrsameer12082006-spec/Nectar.git
cd Nectar
```

### 2. Install dependencies
```bash
npm install
```

### 3. Run full application (Frontend + Backend)
```bash
npm run dev:all
```
This concurrently starts:
- The **Backend Express API** on `http://localhost:5000` with hot-reload watch mode.
- The **Frontend Vite dev server** on `http://localhost:3000` with proxy support for `/api`.

You can also run them independently if desired:
```bash
# Run backend server only
npm run server:dev

# Run frontend client only
npm run dev
```

### 4. Run tests
```bash
# Run both frontend automations and all backend API tests
npm test

# Run backend API test suites only (29 tests)
npm run test:server
```

### 5. Build for production
```bash
npm run build
```
Creates an optimized production bundle inside the `dist/` directory.

### 6. Build and preview production
```bash
npm run start:prod
```
This builds the app and serves the production bundle on port `4173`, opening it in the browser. To preview an already-built bundle, use `npm run preview`.

### 7. Verify changes
```bash
npm run check
```
Runs both the complete test suite (33 tests) and the production build verification.

---

## 🌐 REST API Reference

All protected endpoints require an `Authorization: Bearer <token>` header.

### Authentication (`/api/auth`)
| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| `POST` | `/api/auth/register` | Register new account & auto-initialize proportional budget | No |
| `POST` | `/api/auth/login` | Sign in with email and password | No |
| `POST` | `/api/auth/demo` | Instant demo login (`alex@nectar.com` / `mindful123`) | No |
| `GET` | `/api/auth/me` | Fetch authenticated user profile | Yes |
| `PUT` | `/api/auth/profile` | Update profile settings (name, avatar, currency) | Yes |

### Expenses Management (`/api/expenses`)
| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| `GET` | `/api/expenses` | List expenses (supports `q`, `category`, `type`, `startDate`, `endDate`, `sortField`, `sortOrder`, `page`, `pageSize`) | Yes |
| `POST` | `/api/expenses` | Create new expense record (auto-categorizes if omitted) | Yes |
| `GET` | `/api/expenses/:id` | Retrieve single expense by ID | Yes |
| `PUT` | `/api/expenses/:id` | Update expense details | Yes |
| `DELETE`| `/api/expenses/:id` | Delete expense | Yes |
| `POST` | `/api/expenses/quick-add` | Natural Language expense parser (e.g. `"₹450 dinner"`) | Yes |
| `GET` | `/api/expenses/export/csv` | Export user's transactions as downloadable CSV | Yes |
| `POST` | `/api/expenses/reset-demo` | Reset user expenses to initial 12 sample transactions | Yes |
| `DELETE`| `/api/expenses/clear-all` | Clear all expense records for user | Yes |

### Budget Settings (`/api/budget`)
| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| `GET` | `/api/budget` | Retrieve user's budget, income, and category ceilings | Yes |
| `PUT` | `/api/budget` | Update monthly limit, income, and category limits | Yes |
| `GET` | `/api/budget/recommendations` | Get calculated recommendations from spending history | Yes |

### Analytics & Financial Insights (`/api/analytics`)
| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| `GET` | `/api/analytics/summary` | Executive financial summary (velocity, 50/30/20, alerts) | Yes |
| `GET` | `/api/analytics/category-distribution`| Category totals, counts, percentages, and color tokens | Yes |
| `GET` | `/api/analytics/daily-trend` | 30-day cumulative spending trajectory curve | Yes |

### Recurring Payments (`/api/recurring`)
| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| `GET` | `/api/recurring/detect` | Auto-detect stable monthly recurring patterns from history | Yes |
| `GET` | `/api/recurring/reminders` | Fetch saved opt-in reminders | Yes |
| `POST` | `/api/recurring/reminders` | Add an opt-in reminder | Yes |
| `DELETE`| `/api/recurring/reminders/:key` | Remove an opt-in reminder | Yes |

### System Health
| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| `GET` | `/api/health` | Service uptime, timestamp, environment status | No |

---

## 🤝 Contributing

Contributions, issues, and feature requests are welcome!
Feel free to check the [issues page](https://github.com/your-username/nectar-smart-finance/issues) if you want to contribute.

1. Fork the project
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

---

## 📄 License

This project is open source and available under the [MIT License](LICENSE).

Copyright &copy; 2026 Nectar Contributors.
