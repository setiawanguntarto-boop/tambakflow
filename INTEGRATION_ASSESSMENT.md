# Technical Feasibility & Integration Assessment: `tambakflow` × Odoo 19 CE Shrimp Open Ledger

**Date:** 2026-12-04  
**Frontend:** `C:\Users\User\projects\tambakflow` (Vite 5 + React 18 + TypeScript + Tailwind + shadcn/ui + Recharts + `@tanstack/react-query`)  
**Backend:** `C:\Users\User\Downloads\STP-20261204T043510Z-1-001\STP` (Odoo 19 CE `aqua-ledger` on `http://localhost:8079`, DB `aqua_demo`)  
**Verdict:** **HIGH FEASIBILITY (Est. 1–2 days to wire live).** `tambakflow` is a pure static-mock React prototype with `@tanstack/react-query` and `recharts` already installed and a split-screen WhatsApp + Manager Dashboard layout that maps directly onto our live Odoo 19 CE Control Tower and WhatsApp webhook.

---

## 1. Frontend Audit Summary (`tambakflow`)

- **State Management:** 100% hardcoded static arrays inside React components (`DashboardMain.tsx`, `LogbookTable.tsx`, `PhChart.tsx`, `WhatsAppMockup.tsx`, `Demo.tsx`). Zero `localStorage`, zero Supabase, zero API calls. `@tanstack/react-query` (`QueryClientProvider`) is already wired in `src/App.tsx`.
- **Vite Dev Port:** Currently configured on `port: 8080` in `vite.config.ts` (note: not `5173`, though either works cleanly with a Vite `/api` proxy).
- **Positioning Gap:** Current copy and widgets ("Tambak Mutiara", "pH Pagi", "Salinitas", "Kecerahan", "Tanya Tambaksmart") read like a generic pond-recording clone that overlaps with JALA App. To position as a **Bankable Biological Asset & Supply-Chain Financing Cockpit**, we keep the split-screen shell + `shadcn/ui` primitives and replace generic water-quality cards with **PSAK 69 WIP (`11510`), All-in HPP/kg, `Area × DPP` Overhead Absorption, 48h Feed-Drop Guards, and Gated SCF Tranches**.

---

## 2. Component-to-Model Mapping Table

| `tambakflow` File / Route | Current Behavior | Action | Target Odoo 19 CE Model(s) & Endpoint |
|---|---|---|---|
| `src/pages/Dashboard.tsx` (`/dashboard`) | Split-screen shell: 1/3 WhatsApp mockup + 2/3 Manager dashboard | **REUSE & MAKE DEFAULT** (`/` or `/dashboard`) | Orchestrates `useDashboard()` + live query invalidation on WA send |
| `src/components/WhatsAppMockup.tsx` | Auto-plays 5 hardcoded messages; `<input>` is `disabled` | **UPGRADE TO LIVE** | `POST /api/v1/aqua/wa-webhook` → `aqua.wa.message`, `aqua.daily.log`, `account.move` (`11510`/`11410`), `aqua.harvest.event` (draft), `aqua.anomaly.alert` |
| `src/components/DashboardMain.tsx` | 3 hardcoded ponds + hardcoded detail cards (`Status Siklus`, `Performa Panen`, `Indikator Kunci`) | **REPLACE DATA + ADD KPI BAR & SCF TAB** | `GET /api/v1/aqua/dashboard` → `aqua.pond.cycle.get_control_tower_data()` (`POND-A1..A4`) |
| `src/components/PondCard.tsx` | Shows DOC, SR, ABW, FCR/pH badge; click opens detail | **EXTEND** | `aqua.pond.cycle` (`wip_valuation_idr`, `hpp_per_kg`, `efcr`, `doc_days`, `state`, `critical_alert_count`, `facility_health`) |
| `src/components/LogbookTable.tsx` | 4 hardcoded water-quality log rows (`pH`, `Salinitas`, `Kecerahan`) | **REPURPOSE → DAILY LOG & PSAK 69 LEDGER TABLE** | `GET /api/v1/aqua/pond/<pond_code>/ledger` → `aqua.daily.log` + `account.move.line` (`11510` WIP, `52910`/`52920` OH, `51100` HPP) |
| `src/components/PhChart.tsx` | Hand-coded CSS div bars for 5 days of pH | **REPLACE WITH RECHARTS** | `GET /api/v1/aqua/pond/<pond_code>/ledger` → Recharts chart of **WIP Build-up (Feed + PL + Overhead) & HPP/kg** or **Feed-Drop Anomaly** |
| *(New)* `src/components/ScfFacilitiesPanel.tsx` | Does not exist in `tambakflow` | **CREATE** | `GET /api/v1/aqua/scf/facilities` → `aqua.credit.facility`, `aqua.credit.tranche` (`T1`/`T2`/`T3` gates, `POND-A2` hold reason), escrow waterfall (`11120` → `21120`/`21190`/`11100`) |
| *(New)* `src/components/OverheadPoolSummary.tsx` | Does not exist in `tambakflow` | **CREATE** | `GET /api/v1/aqua/pond/<pond_code>/ledger` → `aqua.overhead.pool` & `aqua.overhead.pool.line` (`Area m² × DPP`, `51300` idle capacity) |
| `src/pages/Demo.tsx` (`/demo`) | Hardcoded auto-looping bot ("Daftarkan Plasma", "Tanya Tambaksmart") | **CUT / REDIRECT TO `/dashboard`** | Overlaps with JALA App chatbot; redundant once `WhatsAppMockup` is live |
| `src/pages/Index.tsx`, `About.tsx`, `Features.tsx`, `Workflow.tsx` | Generic Lovable marketing landing pages | **CUT OR MINIMIZE FOR PITCH** | Keep `/` pointing directly to the live Cockpit (or a 1-screen hero CTA into `/dashboard`) |

---

## 3. Odoo 19 CE API Audit (`aqua_wa_scf_bridge`)

### Existing Endpoint
- `POST /api/v1/aqua/wa-webhook` (`addons/aqua_wa_scf_bridge/controllers/wa_webhook.py`):
  - **Working:** `auth="public"`, `csrf=False`, constant-time `X-Aqua-Api-Key` check (`hmac.compare_digest`), idempotency via `provider_message_id`, Indonesian grammar (`PREP`, `TEBAR`, `PAKAN`, `SAMPLING`, `PANEN`), unit suffix stripping (`48KG`).
  - **Gaps to close:**
    1. No `OPTIONS` preflight handler or CORS response headers (`Access-Control-Allow-Origin`, `Access-Control-Allow-Headers`).
    2. Response JSON returns `log_id` / `harvest_id` / `alert_id`, but does **not** yet include the posted `account.move` reference (`move_name`, `wip_amount`, `debit_account`, `credit_account`) needed for instant accounting proof in the chat bubble.

### Missing Endpoints to Add (in `addons/aqua_wa_scf_bridge/controllers/api_cockpit.py`)
1. `GET /api/v1/aqua/dashboard` — Reuses `aqua.pond.cycle.get_control_tower_data()` + returns open `aqua.anomaly.alert` records and latest posted `aqua.overhead.pool` summary.
2. `GET /api/v1/aqua/pond/<string:pond_code>/ledger` — Returns the pond's active/latest cycle details, validated `aqua.daily.log` rows, posted `account.move.line` entries tagged with `cycle.analytic_account_id` (PSAK 69 `11510` WIP, `52910`/`52920` OH, `51100` HPP, `51200` re-anchor/FVLCTS), `aqua.overhead.pool.line` rows (`Area × DPP`), and `aqua.harvest.event` records.
3. `GET /api/v1/aqua/scf/facilities` — Returns all `aqua.credit.facility` records with `lender_name`, `limit_amount`, `principal_outstanding` (`21120`), `margin_outstanding` (`21190`), `health`, `state`, `tranches[]` (including `POND-A2` T2 `held` + `hold_reason` + `gate_snapshot`), and posted escrow waterfall entries (`11120`).

---

## 4. Risk & Scope Stress-Test

1. **Multi-Database Routing Trap (HIGH RISK):**
   - `aqua-ledger-db-1` hosts multiple databases (`aqua_demo`, `aqua_showcase`, `aqua_fresh2`, `aqua_test`). In Odoo 19, when `dbfilter` is not set and multiple DBs exist, an unauthenticated `GET/POST /api/v1/aqua/...` request with no session cookie can fail with `404` because Odoo cannot pick a database.
   - **Fix:** Pass `X-Odoo-Database: aqua_demo` or `?db=aqua_demo` via Vite's `server.proxy` (or set `db_name = aqua_demo` / `dbfilter = ^aqua_demo$` in `aqua-ledger` for demo day).
2. **CORS & API Key Handling (MEDIUM RISK):**
   - Vite dev server (`localhost:8080` or `5173`) calling Odoo (`localhost:8079`) triggers browser CORS preflight (`OPTIONS`) because of the custom `X-Aqua-Api-Key` header.
   - **Fix:** Add Vite `server.proxy` (`/api` → `http://localhost:8079`) for zero-CORS local dev **AND** add `OPTIONS` + CORS headers in Odoo controllers for direct cross-origin deployments. Keep the dev API key in `tambakflow/.env.local` (`VITE_AQUA_API_KEY`, gitignored).
3. **Schema Mismatches Between `tambakflow` and Odoo (MEDIUM RISK):**
   - `tambakflow` displays `salinity` (ppt) and `clarity` (cm) in `LogbookTable.tsx`, which are **not** fields on `aqua.daily.log` (which tracks `feed_kg`, `anco_pct`, `do_mg_l`, `ph`, `mortality_pcs`, `abw_gr`, `wip_amount`).
   - `tambakflow` uses non-anonymized mock farm names (`Tambak Mutiara`, `Jaya Makmur`, `Bintang Timur`) and `IP` (Index Performance).
   - **Fix:** Replace `salinity`/`clarity`/`IP` columns with Odoo's real fields (`feed_kg`, `anco_pct`, `do_mg_l`, `mortality_pcs`, `wip_amount`, `account_move` ref) and strictly display Odoo's anonymized identifiers (`SITE-NORTH-01`, `POND-A1..A4`, `LENDER-SCF-01`, `BUYER-COLDSTORAGE-01`).
4. **Scope Creep Before Jan 5 JALA Deadline (LOW-MEDIUM RISK):**
   - Do **not** rebuild Odoo back-office CRUD forms (chart of accounts editor, overhead wizard, harvest posting) in React. Keep `tambakflow` as a **read-only CFO/Lender Cockpit + Live WhatsApp Command Sender**, with deep-links ("Open in Odoo Ledger →") to `http://localhost:8079` for supervisor approval actions (e.g., posting a WA-drafted `PANEN` harvest or disbursing an eligible SCF tranche).

---

## 5. 3-Step Execution Plan

### Step 1: Extend Odoo 19 CE REST API (`addons/aqua_wa_scf_bridge`)
- `addons/aqua_wa_scf_bridge/controllers/wa_webhook.py`:
  - Add shared CORS helper (`_cors_headers()` + `OPTIONS` preflight support).
  - Enrich `POST /api/v1/aqua/wa-webhook` response with `move_refs` and `wip_amount` from the created `aqua.daily.log`.
- `addons/aqua_wa_scf_bridge/controllers/api_cockpit.py` (new) + register in `controllers/__init__.py`:
  - Implement `GET /api/v1/aqua/dashboard`, `GET /api/v1/aqua/pond/<pond_code>/ledger`, and `GET /api/v1/aqua/scf/facilities`, all protected by the same constant-time `X-Aqua-Api-Key` check and CORS headers.
- Add HTTP controller test cases in `addons/aqua_wa_scf_bridge/tests/test_wa_scf_bridge.py` (`HttpCase`) and verify `47+` tests pass.

### Step 2: Create Typed API Client & Proxy in `tambakflow`
- `tambakflow/vite.config.ts`: Add `server.proxy` forwarding `/api` → `http://localhost:8079` (with `?db=aqua_demo` fallback if needed).
- `tambakflow/src/lib/odooClient.ts` (new): Typed TypeScript client + React Query hooks (`useAquaDashboard`, `usePondLedger`, `useScfFacilities`, `useSendWaCommand`) reading `VITE_ODOO_URL` and `VITE_AQUA_API_KEY`.

### Step 3: Wire `tambakflow` Cockpit UI to Live Odoo Data
- `tambakflow/src/components/WhatsAppMockup.tsx`: Enable the message input + quick-command chips (`PAKAN POND-A1 48KG ANCO 80 DO 5.4 MATI 12`, `SAMPLING POND-A1 ABW 18,5`, `PANEN POND-A1 PARSIAL 500 SIZE 55 HARGA 75000`); on submit, call `POST /api/v1/aqua/wa-webhook`, display the real bot reply + `account.move` WIP journal entry ref, and invalidate `['aqua-dashboard']`, `['aqua-ledger']`, and `['aqua-scf']`.
- `tambakflow/src/components/DashboardMain.tsx` & `PondCard.tsx`: Replace static arrays with `useAquaDashboard()` KPI bar (`Total WIP 11510`, `Avg HPP/kg`, `Critical Alerts`, `SCF Principal 21120`) and live `POND-A1..A4` cards.
- `tambakflow/src/components/LogbookTable.tsx` & `PhChart.tsx`: Wire to `usePondLedger(pondCode)` to show real PSAK 69 WIP journal lines (`11510`/`11410`/`52910`/`52920`), `Area × DPP` overhead absorption, partial-harvest HPP, and a Recharts WIP/HPP chart.
- `tambakflow/src/components/ScfFacilitiesPanel.tsx` (new): Render `useScfFacilities()` showing `LENDER-SCF-01` tranches (`POND-A1` T1–T2 disbursed, `POND-A2` T2 **HELD** with red feed-drop alert reason, `POND-A4` **SETTLED** via escrow waterfall).
- `tambakflow/src/App.tsx`: Route `/` directly to the live Cockpit (retiring `/demo`, `/about`, `/features`, `/workflow` from the main pitch flow).
