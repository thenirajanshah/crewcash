# Crewcash

[![CI](https://github.com/thenirajanshah/crewcash/actions/workflows/ci.yml/badge.svg)](https://github.com/thenirajanshah/crewcash/actions/workflows/ci.yml)

A modern, responsive, mobile-first bill-splitting and group expense tracking web app built with React, Vite, TypeScript, and Tailwind CSS.

Crewcash lets friends, roommates, and trip crews track shared expenses, split bills fairly across diverse methods, and automatically calculates the minimal number of payments needed to settle all debts.

---

##  Features

1. **Groups Management**
   - Create, edit, and delete groups (e.g. *"Goa Trip 🏖️"*, *"Flat 402 Roomies 🏠"*).
   - Add and remove members dynamically with custom UPI IDs and avatar accents.
   - Confirmation dialogs protect against accidental group or expense deletion.

2. **Rich Expense Recording**
   - Record expenses with title, amount, date, category (Food, Travel, Stay, Groceries, Entertainment, Utilities, Shopping, General), and optional notes.
   - **Single or Multiple Payers**: Support expenses paid by one person or split across multiple contributors.

3. **Flexible Split Types (Always Accurate & Validated)**
   - **= Equal**: Splits the bill evenly, fairly distributing remainder paise (e.g. ₹100 split 3 ways is distributed as 33.34, 33.33, 33.33).
   - **₹ Exact**: Explicit custom amounts per member, with live validation that the sum matches the total.
   - **% Percentage**: Split by percentages using Hamilton's largest-remainder method.
   - **÷ Shares**: Proportional shares (e.g. 2 shares for person A, 1 for person B).

4. **Group Balances & Net Summary**
   - See who is owed money and who owes money.
   - Individual member breakdown of total money paid vs total share consumed.

5. **Greedy Debt Simplification Algorithm**
   - Minimizes the number of transactions needed to settle a group to at most $N - 1$.
   - Displays clear direct actions: *"A pays B ₹X"*.

6. **Settle Up / Record Payment**
   - Record peer-to-peer settlements that instantly update and clear balances.
   - Automatically pre-fills suggested transfer amounts from simplified debts.

7. **Pay via UPI (Optional / Deep Link)**
   - Native `upi://pay` integration with pre-filled payee name, UPI VPA, amount, and notes.
   - Compatible with Google Pay, PhonePe, Paytm, BHIM, and Cred. Includes one-click link copy.

8. **Activity Feed**
   - Chronological timeline tracking expenses, edits, settlements, and member changes.

9. **Friends View Dashboard**
   - Cross-group aggregate dashboard showing total owed and owing across all circles and trips.
   - Inspect individual balances and shared groups for every friend.

10. **CSV Export**
    - One-click export of group expenses formatted according to RFC 4180.

11. **Currency Support & Precise Integer Math**
    - Default INR (₹), with support for USD ($), EUR (€), GBP (£), and AED.
    - Money is stored and computed in integer subunits (paise / cents) to completely eliminate floating-point rounding errors.

12. **Dark Mode & Persona Switcher**
    - Sleek dark and light mode toggle with local storage persistence.
    - User persona switcher in the header to simulate the app from any friend's perspective.
    - Seeded demo data on first load with a "Reset Demo" button in the navbar.

---

## 🛠️ Tech Stack & Architecture

- **Framework**: React 18 + Vite 6 + TypeScript 5
- **Styling**: Tailwind CSS 3 (mobile-first responsive design, dark mode)
- **Routing**: React Router v6
- **Icons**: Lucide React
- **Unit Testing**: Vitest 2
- **Data Access Layer**: `DataStore` interface with `LocalStorageStore` implementation. Ready to be swapped for Supabase or Firebase without altering any UI components.

### Folder Structure

```
crewcash/
├── src/
│   ├── types/
│   │   └── index.ts                 # Group, Expense, SplitType, Category, Member, Balance
│   ├── utils/
│   │   ├── currency.ts              # Integer paise math, formatters, category constants
│   │   ├── splits.ts                # Pure split calculators (Equal, Exact, %, Shares)
│   │   ├── debts.ts                 # Balance calculation & greedy debt simplifier
│   │   ├── upi.ts                   # UPI deep link generator
│   │   └── exportCsv.ts             # CSV generator & download handler
│   ├── services/
│   │   └── storage/
│   │       ├── types.ts             # DataStore interface (DAL)
│   │       ├── localStorageStore.ts # LocalStorage implementation
│   │       ├── demoData.ts          # Rich demo seed (Goa Trip, Flat 402)
│   │       └── index.ts             # Storage singleton
│   ├── context/
│   │   └── AppContext.tsx           # Global state, actions, toast notifications
│   ├── components/
│   │   ├── layout/
│   │   │   ├── Navbar.tsx           # Header, dark mode toggle, persona switcher
│   │   │   └── BottomNav.tsx        # Mobile tab bar
│   │   ├── common/
│   │   │   ├── Button.tsx           # Reusable accessible button
│   │   │   ├── Modal.tsx            # Accessible modal dialog
│   │   │   ├── ConfirmDialog.tsx    # Deletion confirmation dialog
│   │   │   ├── EmptyState.tsx       # Friendly empty states
│   │   │   └── ToastContainer.tsx   # Floating toast notifications
│   │   ├── group/
│   │   │   ├── GroupCard.tsx        # Home group card with balance badges
│   │   │   ├── GroupHeader.tsx      # Title, member pills, export CSV, edit/delete
│   │   │   ├── CreateGroupModal.tsx # New group creator
│   │   │   ├── EditGroupModal.tsx   # Edit group settings
│   │   │   ├── AddMemberModal.tsx   # Add members by name & UPI
│   │   │   ├── ExpenseCard.tsx      # Individual expense item
│   │   │   ├── ExpenseList.tsx      # Searchable, categorizable expense list
│   │   │   ├── BalancesView.tsx     # Member net balances
│   │   │   ├── SimplifiedDebts.tsx  # Greedy simplified debt transfers & UPI pay
│   │   │   └── ActivityFeed.tsx     # Chronological audit log
│   │   ├── expense/
│   │   │   └── AddExpenseModal.tsx  # Dynamic multi-split modal
│   │   ├── settlement/
│   │   │   └── SettleUpModal.tsx    # Peer-to-peer settlement modal
│   │   └── friends/
│   │       └── FriendsDashboard.tsx # Global cross-group friend view
│   ├── pages/
│   │   ├── HomePage.tsx             # Groups list & aggregate stats
│   │   ├── GroupDetailPage.tsx      # Expenses | Balances | Activity tabs & FAB
│   │   └── FriendsPage.tsx          # Friends dashboard
│   ├── test/
│   │   ├── splits.test.ts           # Vitest pure tests for split algorithms
│   │   └── debts.test.ts            # Vitest pure tests for debts and settlements
│   ├── App.tsx
│   ├── index.css
│   └── main.tsx
├── package.json
├── tailwind.config.js
├── vite.config.ts
└── tsconfig.json
```

---

## 🚀 Getting Started

### Prerequisites

- Node.js (v18+)
- pnpm / npm / yarn
- (Optional) Supabase project for real-time cloud sync and multi-user sharing

### Installation & Local Run

1. Navigate to the project directory:
   ```bash
   cd C:\Projects\crewcash
   ```

2. Install dependencies:
   ```bash
   pnpm install
   ```

3. Configure Environment Variables (Optional for Supabase mode):
   - Copy `.env.example` to `.env.local`:
     ```bash
     cp .env.example .env.local
     ```
   - In `.env.local`, set your Supabase publishable key:
     ```env
     VITE_SUPABASE_URL=https://kudforchempglafdahaa.supabase.co
     VITE_SUPABASE_PUBLISHABLE_KEY=your_actual_publishable_or_anon_key
     ```
   - *Note: If `.env.local` is omitted or the key is blank, Crewcash automatically runs in LocalStorage mode with full offline functionality!*

4. Run Database Migrations (for Supabase):
   - Open your Supabase Dashboard -> **SQL Editor**.
   - Copy the contents of [`supabase/schema.sql`](supabase/schema.sql) and click **Run**.

5. Start the development server:
   ```bash
   pnpm dev
   ```
   Open your browser at `http://localhost:5173`.

6. Run unit tests:
   ```bash
   pnpm test
   ```

7. Build for production:
   ```bash
   pnpm build
   ```


---

##  Debt Simplification Example

Suppose in a group of 3 members:
- **Alice** paid ₹300 for lunch (split equally ₹100 each).
- **Bob** owes ₹100.
- **Charlie** owes ₹100.

Net balances:
- Alice: `+₹200`
- Bob: `-₹100`
- Charlie: `-₹100`

The greedy simplifier pairs the highest debtor with the highest creditor and emits:
1. `Bob pays Alice ₹100`
2. `Charlie pays Alice ₹100`

Once Bob and Charlie pay Alice (recorded via **Settle Up**), all balances return to **₹0.00 (All Settled Up 🎉)**.




## Development workflow
Changes go through feature branches and pull requests, and CI runs on every PR.

##Feature branch
Tested the branch workflow

