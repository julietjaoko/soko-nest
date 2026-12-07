# Soko Nest — Technical Specification (SPEC.md)

## 1. Product Overview & Tech Stack

Soko Nest is an operating system, safety layer, and verified-impact ledger designed for market-edge childcare across Kenya, serving ages 2–5 organized into developmental cohorts: **Seed** (2–3 yrs), **Sprout** (3–4 yrs), and **Bloom** (4–5 yrs).

- **Framework:** Single Next.js (App Router) + Tailwind CSS Progressive Web App (PWA) repository deployed on Vercel.
- **Core Application Routes:**
  - `/parent`: Lightweight feature-phone interface featuring a USSD simulator, SMS Inbox preview (for Pickup OTP and Wrong-OTP alerts), and Kiswahili voice callback playback.
  - `/tablet`: Offline-first caregiver kiosk interface for hub check-ins, daily roster, and audio-guided physical Activity Cards (100% screen-free for children).
  - `/sponsor`: Live impact verification dashboard and municipal ledger.
  - *Navigation Utility:* Discrete global top-bar switcher enabled for cross-role hackathon evaluation.
- **Data Layer & Real-Time Sync:** Firebase or Supabase backend. Includes a resilient `localStorage` and `BroadcastChannel` real-time sync fallback, ensuring instantaneous multi-tab state alignment without external internet access or environment credentials.
- **Telephony & Audio Engine:** Africa's Talking USSD sandbox simulator coupled with pre-recorded native Kiswahili voice synthesis.
- **Privacy & Child Safety Guardrails:** Strict zero-PII storage policy. System uses synthetic aliases exclusively; no biometric records, government identifiers of minors, or photographic assets are stored.

## 2. Shared Data Collections

- `nests`: `id`, `name`, `location`, `capacity` (fixed default: 20), `active_caregivers`
- `parents`: `id`, `name`, `phone`, `secret_word`, `national_id_last4`
- `children`: `id`, `name`, `age`, `level` (`Seed` | `Sprout` | `Bloom`), `parent_id`, `consecutive_mastered_count`
- `bookings`: `id`, `child_id`, `parent_id`, `date`, `fee_kes` (100), `payment_status` (`pending` | `paid`), `pickup_otp`
- `sessions`: `id`, `booking_id`, `child_id`, `otp_code`, `check_in_time`, `check_out_time`, `override_used` (boolean), `override_reason`, `verified` (boolean)
- `reports`: `id`, `child_id`, `date`, `skill_area`, `status` (`Emerging` | `Developing` | `Mastered`), `voice_file_url`, `level_up_suggested` (boolean)
- `payments`: `id`, `booking_id`, `amount_kes`, `method` (`M-Pesa STK`), `status` (`simulated_paid`), `timestamp`

**Anti-Collusion Verification Rule:** A `verified child-day` is finalized and unlocks sponsor capital allocations only when two independent conditions are fulfilled:

1. **Financial Commitment:** The maternal M-Pesa fee clears successfully, guaranteeing baseline parental buy-in.
2. **Temporal Cadence:** Caregiver 1-tap check-in timestamp and secret Pickup OTP check-out timestamp must reflect an elapsed interval of at least 4 hours (keeping the Pickup OTP strictly secret from the caregiver until pickup). A persistent fast-forward/bypass toggle is exposed on `/tablet` strictly for rapid jury verification during evaluation demos.

## 3. Prototype Scope

| Priority | Feature | Implementation Details |
| :--- | :--- | :--- |
| **MUST** | Book & Pay (`/parent`) | USSD simulator paired with an SMS Inbox preview (no smartphone web chat); triggers simulated M-Pesa STK push (KES 100) and delivers a secret 4-digit Pickup OTP via SMS. |
| **MUST** | Hub Tablet Check-In/Out (`/tablet`) | 1-tap Check-In for paid bookings at drop-off (keeping the Pickup OTP secret); secret 4-digit Pickup OTP input at check-out to terminate and verify the child-day. Features immediate visual error states for invalid OTPs (sending an SMS alert to `/parent`) and an authenticated Dead-Phone Fallback Override (National ID last 4 + verbal passphrase), creating an audit log entry. |
| **MUST** | Daily Roster & Milestone Tracking (`/tablet`) | Checklists for intake, fortified nutritional feed, structured play, rest intervals, and release. Features single-touch assessment (`Emerging` / `Developing` / `Mastered`); 3 successive `Mastered` inputs raise an elevation prompt for caregiver review. |
| **MUST** | Caregiver Audio-Guided Activity Cards (`/tablet`) | Offline-ready Seed (2–3 yrs), Sprout (3–4 yrs), and Bloom (4–5 yrs) physical activity cards (e.g., *Soko Count* with bottle caps, *Herufi za Matunda* with market fruits). Includes 30-second audio coaching prompts in Kiswahili/English, low-cost materials checklist, 15-minute activity timer, and 1-tap Emerging/Developing/Mastered logging. Children stay 100% screen-free. |
| **MUST** | Voice Report Callback (`/parent`) | USSD-triggered synthetic voice callback in Kiswahili delivered to the simulator interface. Designed to batch run on level-ups or weekly closures in production to maintain telecom margins. |
| **MUST** | Impact & Subsidy Ledger (`/sponsor`) | Reactive streaming counters tracking Verified Child-Days, Cumulative Selling Hours Unlocked, Disbursed Institutional Subsidies (KES 40/day), Platform Service Charges (10%), and an integrated "Sponsor a Nest" onboarding module. |
| **MUST** | Unit Economic Modeling Engine (`/sponsor`) | Dynamic parameter modeling suite (daily rate, enrolled density, labor count, nutritional overhead, take-rate) initialized to baseline Nairobi market conditions. |
| **ROADMAP** | Longitudinal Extension | After-school engagement tracks (ages 6–12), production Daraja M-Pesa + IVR pipeline, WhatsApp Business API endpoints, and community SACCO micro-underwriting models. |

## 4. The 90-Second Live Demo Story

1. **Book & Pay (`/parent`):** Mercy, an open-air market tomato vendor, books a slot via the USSD simulator, validates the simulated KES 100 M-Pesa STK prompt, and receives her secret 4-digit Pickup OTP in the SMS Inbox preview.
2. **Check-In & Activity Cards (`/tablet`):** The caregiver taps Check In next to Mercy's paid booking (never seeing the secret Pickup OTP), opens today's offline-ready Seed/Sprout/Bloom Activity Card (e.g., *Soko Count* using real bottle caps), plays the 30-second audio coaching prompt, and starts the 15-minute physical activity timer—keeping the children 100% screen-free.
3. **Hero Trust Moment ("Mama Sees Without Reading"):** The caregiver registers a `Mastered` milestone. Mercy triggers "Report" via USSD on her feature phone interface and immediately receives a contextualized audio summary in Kiswahili outlining her child's daily developmental progress.
4. **Security & Protocol Enforcement (`/tablet`):** At pickup, the presenter enters an invalid OTP to trigger the immediate high-visibility security alert state (and Wrong-OTP SMS alert on **`/parent`**), followed by successful validation using Mercy's secret Pickup OTP (or the Dead-Phone Fallback Override) to mark the child-day as verified.
5. **Live Impact & Capital Realization (`/sponsor`):** Navigating to `/sponsor` demonstrates reactive metrics: the Verified Child-Days counter increments, Selling Hours Unlocked updates, and Institutional Subsidies release instantaneously, concluding with an exploration of the interactive Business Calculator.

## 5. Business Model & Calculator Defaults

### Revenue Architecture

- **Direct Vendor Fees:** Mothers pay KES 100/day via micro-M-Pesa payments (materially lower than the KES 150–300/day in forfeited trade revenue caused by unsupervised childcare).
- **Institutional Outcome Funding:** County administrations, NGO partners, and FMCG brands contribute KES 40/verified child-day in verifiable, leakage-free programmatic subsidies.
- **Platform Take-Rate:** Soko Nest retains a 10% operational platform fee on gross aggregate hub throughput.

### Monthly Hub Economics (Baseline: 20 Children × 26 Market Days = 520 Child-Days)

| Line Item | Calculation Basis | Monthly (KES) |
| :--- | :--- | ---: |
| **Mother Daily Fees** | KES 100 × 520 child-days | 52,000 |
| **Verified Partner Subsidy** | KES 40 × 520 verified child-days | 20,800 |
| **Gross Hub Revenue** | Total Hub Inflow | **72,800** |
| 2 Paid Core Caregivers | KES 23,000 × 2 (inclusive of statutory benefits/housing) | 46,000 |
| Fortified Porridge (10:00 AM) | KES 15 × 520 child-days | 7,800 |
| Host Facility Space/Utilities | Dedicated weekday church or community annex allotment | 5,000 |
| Sanitation, Teaching Supplies & Cellular Data | Soap, sanitizers, chalk, consumables, KES 500 data allowance | 3,500 |
| Child Accident Micro-Insurance | KES 3 × 520 child-days | 1,560 |
| Soko Nest Platform Software Fee (10%) | 10% of Gross Hub Revenue | 7,280 |
| **Total Hub Operational Costs** | Total Hub Outflow | **71,140** |
| **Hub Net Surplus** | Retained locally by community hub host & care staff | **+1,660** |

### Calculator Formulas & CapEx Parameters

- **Unit Cost per Child-Day:** $\text{Monthly Hub Costs} \div (\text{Enrolled Children} \times 26\text{ Operating Days})$
- **Institutional Funding Gap per Child-Day:** $\text{Cost per Child-Day} - \text{Mother Daily Fee}$
- **One-Time Hub Launch Kit ("Sponsor a Nest" Initial CapEx):** KES 27,000 (~$210 USD total)
  - 1 Ruggedized Android tablet + shock-absorbing bumper + 20,000mAh power bank: KES 11,000
  - Interlocking high-density EVA foam play and nap flooring: KES 6,000
  - Tactile Montessori equipment (wooden counting boards, abacuses, tracing sets): KES 5,500
  - Recreational physical assets and ruggedized Bluetooth audio speaker: KES 2,500
  - Baseline medical kit, pediatric sanitation station, and art chalkboards: KES 2,000
- **Network Unit Economics at Scale:** Yields approximately KES 6,000 net margin per hub monthly following localized telecommunication carrier charges (~KES 1,280/hub/month). Operating a cluster of 35–40 active market nests generates KES 210,000–240,000 monthly net platform revenue.
