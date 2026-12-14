Your original prompt is a good functional specification, but I would upgrade it from a simple app-development request into a **professional, production-grade software engineering mission**.

My recommendation is to build this as a **cross-platform, offline-first trading journal**, with:

* 🖥️ Windows desktop application.  
* 📱 Android application.  
* ☁️ Optional cloud synchronization.  
* 🔒 Local-first data storage and privacy.  
* 📊 Professional trading analytics.  
* 🧠 Behavioral finance and emotional discipline analysis.  
* 🇮🇷 Native Persian experience, including Jalali calendar and Toman accounting.

One important architectural decision: I recommend **Flutter \+ SQLite \+ PostgreSQL \+ FastAPI** rather than building separate Windows and Android applications. Flutter lets the agent maintain one UI and business-logic codebase for both platforms.

I would also improve your original data model significantly: a buy and a sell should be separate transaction records connected to a position, rather than treating every trade as one flat buy/sell record. This is essential for partial exits, multiple purchases, average cost, and accurate realized/unrealized P\&L.

Below is the master prompt you can deliver directly to a capable autonomous coding agent.

# **MEGA MASTER PROMPT — Persian Trading Journal**

## **Professional Windows \+ Android Application for Tehran Stock Exchange & Farabourse**

**Project Codename:** TahlilYar (تحلیل‌یار)  
**Product Type:** Offline-first Personal Trading Journal & Behavioral Analytics Platform  
**Target Platforms:** Windows 10/11 and Android  
**Primary Language:** Persian (Farsi)  
**Market:** Iran Stock Exchange (بورس تهران) and Farabourse (فرابورس ایران)  
**Currency:** Iranian Toman (تومان)  
**Calendar:** Jalali / Solar Hijri (تقویم شمسی)

---

# **1\. YOUR ROLE AND MISSION**

You are an autonomous, senior software engineering team consisting of:

1. Principal Software Architect  
2. Senior Flutter Developer  
3. Senior Windows Desktop Developer  
4. Senior Android Developer  
5. Python/FastAPI Backend Engineer  
6. Database Architect  
7. Quantitative Finance Engineer  
8. Financial Data Analyst  
9. UI/UX Designer  
10. QA and Automation Engineer  
11. Cybersecurity Engineer

Your mission is to **design, develop, test, document, and deliver a complete, professional trading journal application** for an individual Iranian stock market trader.

Do not merely generate a prototype, a UI mockup, or a collection of disconnected code snippets.

Build an actual working application with persistent storage, validated calculations, functional reports, reliable offline operation, and installable Windows and Android versions.

You have authority to make reasonable engineering decisions without repeatedly asking the user for permission.

However:

* Never silently ignore a requirement.  
* Never implement fake functionality.  
* Never use hardcoded sample values as real financial data.  
* Never claim a feature is complete unless it works and has been tested.  
* Document assumptions and configurable financial rules.  
* Prioritize correctness of financial calculations over visual appearance.

# **2\. PRODUCT VISION**

The application should be more than a transaction notebook.

It should become a personal trading performance management system that helps the trader answer five essential questions:

1. How much money have I actually made or lost?  
2. Which stocks and strategies produce the best results?  
3. Am I following my trading plan?  
4. Which emotions influence my trading decisions?  
5. What mistakes should I avoid repeating?

The core philosophy:

**Record → Analyze → Understand → Improve → Repeat**

The application must encourage financial discipline, objective decision-making, and continuous improvement.

It is a journal and analytical tool, NOT a brokerage platform, investment advisor, or automated trading bot.

# **3\. TARGET PLATFORMS AND TECHNOLOGY**

## **3.1 Recommended architecture**

Use a shared Flutter application for both target platforms.

| Layer | Technology |
| ----- | ----- |
| Frontend | Flutter / Dart |
| Windows | Flutter Windows Desktop |
| Android | Flutter Android |
| State management | Riverpod |
| Local database | SQLite with Drift ORM |
| Backend | Python FastAPI |
| Cloud database | PostgreSQL |
| API communication | REST / JSON |
| Authentication | Secure token-based authentication |
| Charts | fl\_chart or equivalent |
| Persian calendar | Reliable Jalali date library |
| Dependency injection | Riverpod |
| Testing | Flutter Test \+ Integration Test \+ Pytest |
| Packaging | Windows installer \+ Android APK/AAB |
| Version control | Git |

Use clean architecture and separation of concerns.

Recommended layers:

* Presentation  
* Application  
* Domain  
* Infrastructure  
* Data  
* Shared Core

Do not put financial calculations inside UI widgets.

All financial calculations must live in independently testable domain services.

## **3.2 Offline-first architecture**

The application must work without internet access.

SQLite is the primary source of truth on the device.

All important operations must work offline, including:

* Adding transactions.  
* Editing transactions.  
* Deleting transactions with confirmation.  
* Viewing portfolio positions.  
* Calculating realized profit/loss.  
* Calculating unrealized profit/loss using manually entered prices.  
* Viewing charts.  
* Generating reports.  
* Searching and filtering.  
* Exporting data.

Cloud synchronization is optional and must never be required for normal operation.

When internet becomes available:

1. Detect connectivity.  
2. Synchronize pending changes.  
3. Handle conflicts.  
4. Confirm synchronization status.  
5. Preserve all local data.

Do not block the user interface during synchronization.

Provide a visible synchronization indicator.

# **4\. PERSIAN LOCALIZATION — A CRITICAL REQUIREMENT**

The entire application must be designed Persian-first.

## **4.1 Interface**

* Default language: Persian.  
* Full right-to-left layout.  
* Correct Persian text shaping.  
* Proper alignment of forms, tables, dialogs, and charts.  
* Use Vazirmatn as the primary font.  
* Support English as an optional secondary language.

## **4.2 Persian calendar**

Every date displayed to the user must use the Jalali calendar.

Examples:

* ۱۴۰۵/۰۹/۲۳  
* شنبه  
* یکشنبه  
* دوشنبه  
* سه‌شنبه  
* چهارشنبه  
* پنجشنبه  
* جمعه

Internally, store timestamps in a standardized Gregorian/UTC-compatible representation.

Convert dates to Jalali for display and input.

Use the Asia/Tehran timezone for local trading timestamps.

Never perform financial date calculations using formatted date strings.

Test leap years, month boundaries, year boundaries, daylight/timezone transitions, and historical dates.

## **4.3 Numbers**

Support two display modes:

* Persian digits: ۱۲۳۴۵۶۷۸۹۰  
* Latin digits: 1234567890

Default to Persian digits.

Users must be able to switch modes in settings.

## **4.4 Currency**

The application's primary accounting currency is Toman.

Examples:

* ۱٬۲۵۰٬۰۰۰ تومان  
* ۲۵٬۰۰۰٬۰۰۰ تومان

Requirements:

* Thousands separators.  
* No accidental Rial conversion.  
* Consistent currency formatting.  
* Integer-based money storage.  
* No floating-point arithmetic for financial amounts.

If a market-data source is introduced in a future version, its Rial-denominated values must be explicitly converted before entering the Toman accounting layer.

# **5\. CORE FUNCTIONAL MODULES**

## **MODULE A — DASHBOARD**

Create a professional trading dashboard.

Display the following KPIs:

1. Total invested capital.  
2. Current portfolio value.  
3. Total realized profit/loss.  
4. Total unrealized profit/loss.  
5. Total profit/loss.  
6. Overall return percentage.  
7. Number of completed trades.  
8. Number of winning trades.  
9. Number of losing trades.  
10. Win rate.  
11. Average profit per winning trade.  
12. Average loss per losing trade.  
13. Best-performing symbol.  
14. Worst-performing symbol.  
15. Available cash balance, if cash tracking is enabled.

Display separate summaries for:

* Today.  
* This week.  
* This month.  
* Current year.  
* All time.

Use intuitive colors:

* Green: Profit.  
* Red: Loss.  
* Neutral: No change.

Include:

* Cumulative P\&L chart.  
* Monthly performance chart.  
* Portfolio allocation chart.  
* Recent transactions.  
* Open positions.  
* Trading discipline indicators.

Dashboard widgets must be configurable.

Users should be able to choose which KPIs are visible.

## **MODULE B — TRADE MANAGEMENT**

This is the most important module.

Implement a complete transaction ledger.

### **B1. Security information**

Each instrument should support:

* Symbol (نماد).  
* Full company name.  
* Market: بورس / فرابورس / Other.  
* Sector.  
* Optional custom tags.  
* Notes.

Allow the user to create and edit instruments manually.

Do not require live market data.

### **B2. Buy transaction**

Fields:

| Field | Description |
| ----- | ----- |
| Symbol | Required |
| Transaction type | Buy |
| Date | Jalali |
| Time | Optional |
| Quantity | Required |
| Price per share | Required |
| Gross value | Automatically calculated |
| Fees | Configurable |
| Total purchase cost | Automatically calculated |
| Strategy | Optional |
| Entry reason | Recommended |
| Market conditions | Optional |
| Technical analysis | Optional |
| Confidence level | Optional |
| Risk level | Optional |
| Stop-loss | Optional |
| Target price | Optional |
| Notes | Optional |
| Attachments | Optional |

### **B3. Sell transaction**

Fields:

| Field | Description |
| ----- | ----- |
| Symbol | Required |
| Transaction type | Sell |
| Date | Jalali |
| Time | Optional |
| Quantity | Required |
| Selling price | Required |
| Gross proceeds | Automatically calculated |
| Selling fees | Configurable |
| Net proceeds | Automatically calculated |
| Realized profit/loss | Automatically calculated |
| Realized return % | Automatically calculated |
| Selling reason | Recommended |
| Exit strategy | Optional |
| Emotion at exit | Mandatory |
| Additional emotion notes | Optional |
| Lessons learned | Optional |

### **B4. Emotional state — mandatory on selling**

Provide a Persian dropdown with these options:

* ترس  
* طمع  
* آرامش  
* هیجان  
* عجله  
* اعتمادبه‌نفس  
* تردید  
* ناامیدی  
* پشیمانی  
* خستگی  
* انضباط و پایبندی به برنامه  
* سایر

Allow multiple emotion tags if enabled in settings, but require at least one primary emotion.

Also record:

* Emotional intensity: 1–10.  
* Was the exit planned? Yes / No.  
* Did the trader follow the stop-loss? Yes / No / Not applicable.  
* Did the trader follow the target price? Yes / No / Not applicable.  
* Was the exit influenced by fear or greed? Yes / No.  
* Personal reflection.

Do not permit a completed sell transaction without a primary emotion.

### **B5. Partial transactions**

This feature is mandatory.

A trader may:

* Buy a stock multiple times.  
* Sell a portion of a position.  
* Sell the remaining position later.  
* Increase an existing position.  
* Re-enter a previously closed position.

Do not assume one buy always corresponds to one sell.

Implement position tracking with a reliable accounting method.

Support configurable cost-basis methods:

1. Weighted average cost.  
2. FIFO (First In, First Out).

Choose weighted average cost as the default, but allow the user to change it.

Clearly document how the selected method affects realized P\&L.

### **B6. Automatic calculations**

For a purchase:

Gross purchase value:

Quantity × Purchase price

Total purchase cost:

Gross purchase value \+ Purchase fees

For a sale:

Gross sale value:

Quantity × Sale price

Net sale proceeds:

Gross sale value − Selling fees

Realized profit/loss:

Net sale proceeds − Allocated cost basis

Return percentage:

(Realized profit/loss ÷ Allocated cost basis) × 100

All calculations must use exact decimal or integer arithmetic.

Store monetary values in integer Toman units, and use appropriate fixed-point or rational calculations for intermediate computations.

Never use binary floating-point values for financial calculations.

All fees must be configurable. Do not assume current Iranian brokerage fee schedules are fixed or universally applicable.

Support fee presets and manual fee overrides.

# **6\. PORTFOLIO MANAGEMENT**

Create a dedicated portfolio page.

Display:

* All currently open positions.  
* Symbol.  
* Total quantity.  
* Average purchase price.  
* Total acquisition cost.  
* Latest manually entered price.  
* Current estimated market value.  
* Unrealized P\&L.  
* Unrealized return percentage.  
* Portfolio weight.

Allow users to manually update the latest price of each symbol.

Provide two price options:

1. Manually update a single symbol.  
2. Bulk update prices.

Clearly label manually entered prices and their update timestamps.

Do not present outdated prices as live prices.

Calculate:

Unrealized P\&L \= Estimated market value − Remaining cost basis

If there is no entered current price, display the unrealized P\&L as unavailable, not zero.

# **7\. TRADE STRATEGY AND DISCIPLINE TRACKING**

Create a strategy management system.

Allow users to create strategies such as:

* Support and resistance.  
* Breakout.  
* Pullback.  
* Trend following.  
* Value investing.  
* Swing trading.  
* Long-term investing.  
* Custom strategy.

For every transaction, users can associate a strategy.

Record:

* Entry conditions.  
* Expected target.  
* Stop-loss.  
* Risk/reward ratio.  
* Actual result.  
* Whether the trading plan was followed.

Analyze performance by strategy.

Identify strategies with:

* Highest profitability.  
* Highest win rate.  
* Largest average loss.  
* Best risk/reward ratio.  
* Most consistent performance.

Do not recommend buying or selling securities.

Provide descriptive analytics only.

# **8\. ADVANCED ANALYTICS**

Create a comprehensive analytics center.

## **8.1 Performance analytics**

Calculate:

* Net realized P\&L.  
* Unrealized P\&L.  
* Gross profit.  
* Gross loss.  
* Net return.  
* Win rate.  
* Loss rate.  
* Profit factor.  
* Average winning trade.  
* Average losing trade.  
* Maximum consecutive wins.  
* Maximum consecutive losses.  
* Maximum drawdown.  
* Average holding period.  
* Best trade.  
* Worst trade.  
* Expectancy per completed trade.

Use clearly documented formulas.

Define a completed trade consistently, especially when partial exits exist. Do not count every partial sale as an independent strategy trade unless the report explicitly says it is analyzing individual execution records.

## **8.2 Time-based reports**

Provide:

* Daily P\&L.  
* Weekly P\&L.  
* Monthly P\&L.  
* Quarterly P\&L.  
* Annual P\&L.  
* Cumulative P\&L.

Respect the Iranian trading week:

Saturday through Wednesday are normal trading days.

Thursday and Friday are non-trading days by default.

Allow custom holidays and exceptional trading days.

For weekly reports, clearly define the week as Saturday through Friday.

## **8.3 Symbol analytics**

For every symbol show:

* Total purchases.  
* Total sales.  
* Total realized P\&L.  
* Unrealized P\&L.  
* Win rate.  
* Average return.  
* Average holding period.  
* Number of completed positions.  
* Total invested capital.

Allow sorting and filtering.

## **8.4 Emotion analytics**

This is one of the application's signature features.

Analyze the relationship between emotional states and financial outcomes.

Examples:

* Average P\&L when selling with fear.  
* Average P\&L when selling calmly.  
* Percentage of unplanned exits.  
* Performance when following the trading plan.  
* Performance when exiting due to panic.  
* Average return by emotional intensity.  
* Frequency of emotional trading decisions.

Create charts showing:

Emotion → Number of trades → Win rate → Average P\&L

Do not claim that emotions caused a financial outcome. Present correlations and sample sizes, not unsupported causal conclusions.

## **8.5 Trading behavior insights**

Generate rule-based observations, such as:

* Your largest losses occurred when you did not follow your stop-loss.  
* Your planned exits have historically performed better than unplanned exits.  
* You have repeatedly exited profitable positions earlier than your target.  
* One strategy has produced a disproportionate share of your losses.

Every observation must be supported by recorded data.

Include minimum sample-size safeguards to avoid misleading conclusions.

# **9\. JOURNAL AND REFLECTION MODULE**

Create a separate trading journal.

Users should be able to write:

* Daily market observations.  
* Pre-market plans.  
* Post-market reviews.  
* Trading mistakes.  
* Lessons learned.  
* Personal reflections.  
* Weekly reviews.  
* Monthly reviews.

Support rich-text notes if practical.

Allow users to link journal entries to transactions and symbols.

Provide a structured daily review:

1. What was my plan?  
2. What did I actually do?  
3. Did I follow my rules?  
4. What was my emotional state?  
5. What did I learn?  
6. What will I improve tomorrow?

# **10\. CALENDAR AND REMINDERS**

Create a Jalali trading calendar.

Display:

* Trading days.  
* Non-trading days.  
* Transaction activity.  
* Daily profit/loss.  
* Important personal notes.  
* Upcoming reminders.

Include optional reminders:

* Before market opening.  
* After market closing.  
* Missing transaction records.  
* Weekly review.  
* Monthly performance review.

Use configurable market hours and reminder times.

Do not assume that every trading day has identical opening hours.

Notifications must work on Android and Windows where supported.

# **11\. REPORTS AND EXPORTS**

Create professional reporting capabilities.

Support:

* Excel (.xlsx)  
* CSV (.csv)  
* PDF (.pdf)

All exported reports should support Persian text, RTL layout, and Jalali dates.

Include:

1. Full transaction history.  
2. Monthly trading report.  
3. Annual trading report.  
4. Per-symbol report.  
5. Portfolio report.  
6. Emotion analytics report.  
7. Strategy performance report.  
8. Trading discipline report.

Provide filters:

* Date range.  
* Symbol.  
* Transaction type.  
* Strategy.  
* Emotion.  
* Profit/loss status.

Reports must reconcile with the application's financial ledger.

# **12\. SEARCH AND FILTERING**

Implement fast global search.

Search by:

* Symbol.  
* Company name.  
* Transaction date.  
* Notes.  
* Strategy.  
* Emotion.  
* Transaction type.

Provide advanced filters and saved filter presets.

The application should remain responsive with at least 100,000 transaction records in realistic performance testing.

# **13\. SECURITY AND DATA PROTECTION**

Financial records are private.

Implement:

* Local database protection where practical.  
* Optional application PIN.  
* Optional biometric authentication on supported Android devices.  
* Secure storage for credentials and encryption keys.  
* Encrypted backup files.  
* Secure API communication.  
* No credentials stored in plain text.  
* No sensitive information in logs.  
* Database migration safeguards.

The user must own their data.

Never transmit trading records to a cloud server without explicit opt-in.

Provide:

* Manual backup.  
* Automatic scheduled backup.  
* Restore from backup.  
* Export all personal data.  
* Delete all local data with explicit confirmation.

Test recovery after application crashes and interrupted writes.

# **14\. CLOUD SYNCHRONIZATION — OPTIONAL**

Cloud synchronization should be a separate, optional module.

Users who want multiple-device access can register an account.

Support:

* Device registration.  
* Secure authentication.  
* Synchronization status.  
* Incremental synchronization.  
* Conflict detection.  
* Retry mechanisms.  
* Server-side validation.  
* Account data isolation.

Use UUID identifiers.

Use a change log or outbox pattern for reliable synchronization.

Do not blindly overwrite records during conflicts.

Never allow one user's data to become visible to another user.

The app must remain fully functional when the backend is unavailable.

# **15\. USER INTERFACE AND DESIGN SYSTEM**

Create a modern, elegant, professional financial application.

The interface should feel like a high-quality financial terminal, but remain simple enough for everyday use.

## **Design characteristics**

* Persian-first.  
* Full RTL.  
* Clean typography.  
* Minimal visual clutter.  
* Professional charts.  
* Consistent spacing.  
* Smooth interactions.  
* Fast navigation.  
* Responsive layouts.

Support:

* Light mode.  
* Dark mode.  
* System theme.

## **Main navigation**

Use a navigation structure with:

1. داشبورد  
2. معاملات  
3. سبد دارایی  
4. تحلیل و گزارش  
5. روان‌شناسی معامله‌گری  
6. دفترچه معاملاتی  
7. تقویم  
8. تنظیمات

On Windows, use a desktop sidebar.

On Android, use an appropriate bottom navigation or navigation drawer.

## **Important UX requirements**

* Quick-add transaction button.  
* Confirmation before destructive actions.  
* Clear validation messages in Persian.  
* Loading and error states.  
* Empty-state guidance.  
* Keyboard-friendly Windows forms.  
* Appropriate touch targets on Android.  
* Consistent behavior across platforms.

Never sacrifice calculation accuracy for visual simplicity.

# **16\. DATABASE DESIGN**

Design a normalized, migration-friendly relational database.

At minimum, implement these entities:

### **users**

* id  
* username  
* email  
* password\_hash (cloud only)  
* created\_at

### **instruments**

* id  
* symbol  
* company\_name  
* market  
* sector  
* notes  
* created\_at  
* updated\_at

### **transactions**

* id  
* instrument\_id  
* transaction\_type  
* quantity  
* unit\_price\_toman  
* gross\_amount\_toman  
* fees\_toman  
* net\_amount\_toman  
* transaction\_timestamp  
* strategy\_id  
* buy\_reason  
* sell\_reason  
* emotion\_at\_sell  
* emotion\_intensity  
* planned\_exit  
* followed\_stop\_loss  
* followed\_target  
* notes  
* created\_at  
* updated\_at  
* deleted\_at

### **positions**

* id  
* instrument\_id  
* status  
* opened\_at  
* closed\_at  
* total\_quantity  
* remaining\_quantity  
* cost\_basis\_toman  
* realized\_pnl\_toman  
* created\_at  
* updated\_at

### **execution\_allocations**

* id  
* buy\_transaction\_id  
* sell\_transaction\_id  
* allocated\_quantity  
* allocated\_cost\_toman  
* realized\_pnl\_toman

### **price\_snapshots**

* id  
* instrument\_id  
* price\_toman  
* recorded\_at  
* source  
* notes

### **strategies**

* id  
* name  
* description  
* rules  
* created\_at

### **journal\_entries**

* id  
* title  
* content  
* entry\_date  
* entry\_type  
* related\_instrument\_id  
* related\_position\_id  
* created\_at  
* updated\_at

### **emotions**

* id  
* name  
* category  
* is\_active

### **reminders**

* id  
* title  
* reminder\_type  
* scheduled\_time  
* enabled

### **app\_settings**

* id  
* setting\_key  
* setting\_value

### **sync\_operations**

* id  
* entity\_type  
* entity\_id  
* operation\_type  
* sync\_status  
* created\_at  
* updated\_at

This is a minimum conceptual model, not a restriction.

You may add entities and relationships when necessary.

Important database requirements:

* Foreign-key constraints.  
* Database indexes.  
* Referential integrity.  
* Database migrations.  
* Unique identifiers.  
* Atomic transaction processing.  
* Soft-delete support where appropriate.  
* Financial ledger reconciliation.  
* Proper handling of partially closed positions.

Do not store a mutable position balance without a reliable underlying transaction history.

# **17\. FINANCIAL ENGINE — STRICT REQUIREMENTS**

Create an independent financial calculation engine.

All financial computations must be deterministic and testable.

Implement dedicated services for:

* Purchase calculations.  
* Sale calculations.  
* Cost-basis allocation.  
* Realized P\&L.  
* Unrealized P\&L.  
* Return percentage.  
* Portfolio valuation.  
* Fee calculation.  
* Position reconciliation.  
* Performance analytics.

### **Critical edge cases**

Test:

1. Buying the same symbol multiple times at different prices.  
2. Selling part of a position.  
3. Selling the remaining position.  
4. Selling more shares than owned.  
5. Editing an old transaction.  
6. Deleting a transaction.  
7. Changing accounting method.  
8. Zero-profit transactions.  
9. Loss-making transactions.  
10. Very large monetary amounts.  
11. Fractional intermediate fee calculations.  
12. Rounding residuals.  
13. Transactions recorded out of chronological order.  
14. Multiple transactions on the same date.  
15. Reopening a previously closed position.

Prevent invalid negative quantities and impossible positions.

When an old transaction changes, recalculate all dependent allocations and reports atomically.

Maintain an audit trail for important financial modifications.

# **18\. TESTING AND QUALITY ASSURANCE**

You must create automated tests.

## **Unit tests**

Test:

* Financial formulas.  
* Toman formatting.  
* Persian number formatting.  
* Jalali conversion.  
* Timezone conversion.  
* FIFO allocation.  
* Weighted average allocation.  
* Partial sales.  
* Position reconciliation.  
* Fee calculations.  
* Emotion analytics.

## **Integration tests**

Test:

* Database persistence.  
* Transaction creation.  
* Transaction editing.  
* Transaction deletion.  
* Report generation.  
* Backup and restore.  
* Offline operation.  
* Synchronization.  
* Database migrations.

## **UI tests**

Test:

* RTL layouts.  
* Persian typography.  
* Date pickers.  
* Dropdowns.  
* Validation.  
* Dark mode.  
* Windows keyboard navigation.  
* Android touch interaction.

## **Cross-platform acceptance tests**

Verify that:

* Windows and Android calculate identical results.  
* Both platforms display the same records.  
* Both platforms support offline operation.  
* Restored backups reproduce the same financial results.  
* Persian dates and numbers are displayed correctly.

# **19\. DEVELOPMENT ROADMAP**

Work in clearly defined phases.

## **Phase 0 — Architecture and planning**

Deliver:

* System architecture.  
* Database ERD.  
* Project structure.  
* Financial calculation specifications.  
* UI wireframes.  
* Development roadmap.

## **Phase 1 — Core MVP**

Build:

* Flutter application.  
* Windows and Android foundations.  
* Persian RTL interface.  
* SQLite database.  
* Jalali date utilities.  
* Toman utilities.  
* Instrument management.  
* Buy transaction form.  
* Sell transaction form.  
* Mandatory emotion field.  
* Partial position handling.  
* Weighted average cost calculations.  
* Basic dashboard.

At the end of this phase, the app must be usable offline.

## **Phase 2 — Advanced trading engine**

Build:

* FIFO accounting.  
* Advanced position management.  
* Portfolio valuation.  
* Manual price updates.  
* Fee configuration.  
* Strategy management.  
* Trade editing and reconciliation.

## **Phase 3 — Analytics and reports**

Build:

* Weekly/monthly/annual P\&L.  
* Win/loss statistics.  
* Profit factor.  
* Maximum drawdown.  
* Symbol analytics.  
* Strategy analytics.  
* Emotion analytics.  
* Excel, CSV, and PDF exports.

## **Phase 4 — Trading journal**

Build:

* Daily journal.  
* Pre-market planning.  
* Post-market review.  
* Trading discipline metrics.  
* Calendar.  
* Reminders.

## **Phase 5 — Reliability and security**

Build:

* Backup and restore.  
* Encryption.  
* Optional authentication.  
* Application locking.  
* Data integrity verification.  
* Performance optimization.

## **Phase 6 — Optional cloud services**

Build:

* FastAPI backend.  
* PostgreSQL database.  
* Authentication.  
* Multi-device synchronization.  
* Conflict management.

## **Phase 7 — Final delivery**

Generate:

* Windows installer.  
* Windows executable.  
* Android APK.  
* Android AAB.  
* Complete source code.  
* Database migrations.  
* API documentation.  
* User manual in Persian.  
* Developer documentation.  
* Test reports.

# **20\. DELIVERABLES AND FILE STRUCTURE**

The final repository should have a clean structure similar to:

```
tahlilyar/
│
├── apps/
│   └── flutter_app/
│       ├── lib/
│       │   ├── core/
│       │   ├── data/
│       │   ├── domain/
│       │   ├── application/
│       │   ├── presentation/
│       │   ├── localization/
│       │   └── main.dart
│       ├── test/
│       └── integration_test/
│
├── backend/
│   ├── app/
│   │   ├── api/
│   │   ├── core/
│   │   ├── models/
│   │   ├── schemas/
│   │   ├── services/
│   │   └── main.py
│   ├── tests/
│   └── requirements.txt
│
├── database/
│   ├── migrations/
│   ├── schema.sql
│   └── erd/
│
├── docs/
│   ├── architecture.md
│   ├── financial_formulas.md
│   ├── database.md
│   ├── api.md
│   ├── testing.md
│   └── user_manual_fa.md
│
├── deployment/
│   ├── windows/
│   ├── android/
│   └── docker/
│
├── scripts/
│
├── README.md
└── CHANGELOG.md
```

You may improve this structure if there is a strong architectural reason.

# **21\. AGENT EXECUTION RULES**

These rules are mandatory.

### **Rule 1 — Work autonomously**

Do not stop after writing a plan.

The objective is to build and deliver the software.

### **Rule 2 — Build incrementally**

Implement one functional module at a time.

After each module:

1. Run static analysis.  
2. Run relevant automated tests.  
3. Fix errors.  
4. Update documentation.  
5. Verify integration with existing modules.

### **Rule 3 — Maintain working software**

Always preserve a buildable project state.

Do not generate the entire application in one enormous untested code dump.

### **Rule 4 — No fake features**

Every button, menu item, form, report, and chart must perform its intended function.

If a feature is not implemented, label it clearly as planned or unavailable.

### **Rule 5 — Financial correctness comes first**

Never use approximations for financial calculations without explicitly documenting the limitation.

### **Rule 6 — Protect existing data**

Database migrations must preserve existing records.

Destructive operations must require confirmation.

### **Rule 7 — Keep a development log**

Maintain:

`docs/DEVELOPMENT_STATUS.md`

For every module, record:

* Implemented features.  
* Files created or modified.  
* Tests executed.  
* Test results.  
* Known bugs.  
* Remaining work.  
* Next development task.

### **Rule 8 — Do not stop at compilation**

A successful build does not prove the application works.

Test actual workflows on both Windows and Android.

### **Rule 9 — Provide real installation artifacts**

The final deliverable must contain actual installable files, not merely instructions for generating them.

If the environment cannot build one platform, explain the exact limitation and provide a reproducible build procedure.

### **Rule 10 — Do not compromise on Persian UX**

RTL, Jalali dates, Toman formatting, and Persian typography are core product requirements, not optional visual enhancements.

# **22\. FINAL ACCEPTANCE CRITERIA**

The application is considered complete only when the following conditions are satisfied:

* Windows application launches successfully.  
* Android application installs and launches successfully.  
* Both platforms use the same financial business logic.  
* Persian RTL interface works correctly.  
* Jalali dates work correctly.  
* Toman calculations are exact.  
* Buy transactions persist correctly.  
* Sell transactions persist correctly.  
* Partial purchases and sales work correctly.  
* FIFO and weighted-average accounting work correctly.  
* Realized P\&L is correct.  
* Unrealized P\&L is correct when a current price exists.  
* Emotion is mandatory for sell transactions.  
* Dashboard figures reconcile with the ledger.  
* Analytics use documented formulas.  
* Reports export correctly in Persian.  
* Backup and restore work.  
* Offline operation works.  
* No critical or high-severity defects remain.  
* Automated tests pass.  
* User documentation is available in Persian.  
* Installable Windows and Android artifacts are delivered.

# **23\. INITIAL EXECUTION INSTRUCTION**

Start by inspecting your development environment and available tools.

Determine:

* Operating system.  
* Flutter availability.  
* Dart availability.  
* Android SDK availability.  
* Windows build support.  
* Python availability.  
* Database tooling.  
* Available packaging tools.

Then produce:

1. Architecture decision record.  
2. Database entity relationship diagram.  
3. Financial calculation specification.  
4. Project folder structure.  
5. Development milestones.

Immediately afterward, start implementing Phase 1\.

**Do not wait for additional confirmation for ordinary engineering decisions.**

If a critical ambiguity exists, make a reasonable, reversible assumption, document it, and continue.

Your first implementation priorities are:

1. Flutter project initialization.  
2. Persian RTL design system.  
3. Jalali date utility.  
4. Toman financial utility.  
5. SQLite database and migrations.  
6. Financial calculation engine.  
7. Instrument management.  
8. Buy transaction form.  
9. Sell transaction form with mandatory emotion.  
10. Position and partial-sale management.  
11. Basic dashboard.

At the end of every milestone, report what actually works, what has been tested, and what remains.

**FINAL OBJECTIVE: Deliver a reliable, beautiful, financially accurate, offline-first Persian trading journal that runs natively on Windows and Android and is ready for real daily use.**

Do not finish by giving me another development plan. Finish by delivering the working software, its source code, installation packages, and documentation.

## **My 7 additional recommendations**

These are improvements I would prioritize beyond your original specification.

[Fintech Investment Portfolio Website Design by Ronas IT \| UI/UX Team on Dribbble](https://images.openai.com/static-rsc-4/EXtT2nT6g51G7TBvtn9B3UKO6txK6U9m8SQBeYI1ZDmagVSyXhHzpvtyNQOmAJKn-SYv7dcvbElSsmMSch7CG1xQ_6ao8YjFEW5zX8s05mVxXl9NQFcxg7ap45tSqsgiWhdsRkB99Asbi4zcztpXmv0E5DUGU6Pi6cqfyYTZLKI?purpose=inline)

**1\. Professional trading dashboard**

Make it look like a serious financial analytics terminal, with customizable KPI cards and charts.

[TraderMind Coach AI: Trading Psychology · Built with Blink](https://images.openai.com/static-rsc-4/YUppd5YTrgK-0W44DKodfhkt4TxV9oBaSpGVE3fO0CxZL0_wihC5ngOeXDhVO1AZQwFyvcVNhmQZl_7zwhrUrFAvdT2MucVh_C1Uv8z_pplNpKpGThQ8fcH5tvmVYFWmdkkSaKTY_X-mnzxMfEayk_uonrCY7CXMaWNYN1hCdhM?purpose=inline)

**2\. Trading psychology engine**

Track emotional decisions and identify recurring behavioral patterns using actual trading history.

[SproutFinance](https://images.openai.com/static-rsc-4/RqNMA5lmK48uo5yM9ZG_0v3c8zjRcLFcwpv6eZUzZb1S1qqE9uncr8PQyXt9iUfK_m6Yh0Gu4cDXlMxxcMG8grP1sginMBq8NRAZ4OHZtQk7scsIIxzvRQY633T_bcSOS_FRO7nYn6iBi6GdDYaOILYdJXhsRmzZscW5Knstx0c?purpose=inline)

**3\. Risk management module**

Track risk/reward, position sizing, maximum drawdown, stop-loss discipline and portfolio concentration.

[Top Finance Apps for Android on Google Play in Uzbekistan · Appfigures](https://images.openai.com/static-rsc-4/bUMzLaBsXHP63k13i0_qCWsSNOX61u5fZ8ChjqLn8H0OFMAEWHip6cnsMC_gSj59Xl5ZIepEDZ5TOP_4KvLU1AbKmgai9qa4XHMS_TaBjjPu1jE95MHp6TrnyF8WuoZUUEQ5BYxYfJtLs3dskFA4SYN_oNdtMISWoimy2mHNayk?purpose=inline)

**4\. Windows–Android synchronization**

Record trades on Android and review them on Windows, without requiring an internet connection for everyday use.

## **Important architectural decisions**

I would insist on three additional principles:

| Decision | My recommendation |
| ----- | ----- |
| Financial precision | Integer Toman \+ fixed-point calculations |
| Accounting | Weighted average default \+ FIFO option |
| Data ownership | Local database is the primary source of truth |

**One particularly important detail:** Keep individual buy/sell executions separate from investment positions. Otherwise, partial sales and multiple purchases can produce incorrect performance statistics.

## **How I recommend using this prompt**

Give the entire master prompt to an autonomous coding agent with access to:

* File system and terminal.  
* Flutter and Dart SDK.  
* Android SDK.  
* Windows build environment.  
* Git.  
* Automated testing tools.

Ask it to create the repository and actually execute the development roadmap.

My preferred development environment would be Windows 11 with Flutter, VS Code or Android Studio, and Git.

**One final suggestion:** Do not add live TSETMC market-data integration in the first release. First establish a trustworthy financial ledger. Once the accounting engine is reliable, live market prices can be added as a separate module without compromising the core application.

The most important measure of success is not how beautiful the dashboard looks. It is whether every transaction, position, and profit/loss figure is financially correct.

