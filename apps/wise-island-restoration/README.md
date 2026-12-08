# Wise Island Exterior Restoration — Full Launch & Dispatch Suite

Production-ready static web application, print-to-PDF commercial flyer with dynamic QR code, mobile customer authorization waiver with touch signature pad, subcontractor dispatch & 50/50 margin hub, and Google Apps Script automation backend.

**Zero build step required** — open locally or deploy straight to Cloudflare Pages, Netlify, or Vercel in under 5 minutes.

---

## Project Structure

```text
wise-island-restoration/
├── index.html                   # Public Commercial Landing Page + Before/After Slider + Live Quote Calculator
├── flyer.html                   # 8.5" x 11" Print-to-PDF Commercial Flyer, Rate Card & Dynamic SVG QR Code
├── waiver.html                  # Mobile Customer Property Authorization & Liability Waiver + Signature Pad
├── dispatch.html                # Internal Subcontractor Dispatch, 50/50 Margin Calculator & COI Tracker
├── css/
│   └── styles.css               # Shared Dark-Industrial Design System (#121417 / #1C2026 / #F59E0B / #10B981)
├── js/
│   ├── settings.js              # Global Business Settings (LocalStorage + Modal) updating all pages
│   ├── landing.js               # Interactive Before/After Slider, Quote Pricing Engine & Webhook Submit
│   ├── qrcode.js                # Zero-dependency pure-JS SVG QR Code Generator
│   ├── waiver.js                # Retina HTML5 Canvas Touch Signature Pad & Local Waiver History
│   └── dispatch.js              # 50/50 Margin Split, SMS Work-Order Generator & COI Roster Tracker
├── assets/
│   └── README.txt               # Drop your 4 generated split-screen images here
├── google-apps-script/
│   └── Code.gs                  # Google Sheets Tracker + Webhook + Gmail Draft Automation
└── README.md
```

---

## 5-Minute Launch & Asset Wiring Guide

### Step 1: Drop Your 4 Generated Before/After Images into `/assets/`
Place your 4 horizontal split-screen images (Left half = Before/Tagged, Right half = After/Restored) into the `assets/` folder with these exact filenames:

1. `assets/cinderblock-ba.jpg` — *Painted Cinderblock Walls*
2. `assets/rollgate-ba.jpg` — *Metal Roll-Down Security Gates*
3. `assets/stucco-ba.jpg` — *Textured Exterior Stucco*
4. `assets/woodfence-ba.jpg` — *Wooden Privacy Fencing*

> **Automatic Fallback:** Until those 4 files are placed in `assets/`, `index.html` automatically renders crisp procedural Before/After canvases so the site is immediately demo-ready. The moment you add a file, the slider detects it and switches to your live image automatically.

---

### Step 2: Wire Up Google Sheets & Gmail Auto-Drafts (`Code.gs`)
1. Create a new Google Sheet named **Wise Island — Dispatch & Quote Tracker**.
2. Go to **Extensions → Apps Script**.
3. Delete any starter code and paste the full contents of `google-apps-script/Code.gs`.
4. Update `BUSINESS_CONFIG` at the top of `Code.gs` with your live phone number, email, and domain.
5. Select `setupTrackerHeaders` from the function dropdown and click **Run** (approve permissions when prompted). This creates and styles the **Leads & Quotes** and **Dispatch Ledger** tabs.
6. Click **Deploy → New deployment → Web app**:
   - **Execute as:** `Me`
   - **Who has access:** `Anyone`
7. Copy the generated **Web App URL** (`https://script.google.com/macros/s/.../exec`).

---

### Step 3: Enter Your Live Details in "Business Settings"
Open `index.html` (or any page) and click **⚙ Business Settings** in the top navigation bar:
- **Business Phone Number** (updates every `sms:`, `tel:`, flyer phone, QR code, and dispatch footer)
- **Business Email** (updates every `mailto:` link, flyer, and waiver header)
- **Website Domain** (updates flyer QR code and contact blocks)
- **Google Apps Script Web App URL** (connects the live quote calculator form to Google Sheets + Gmail drafts)

---

### Step 4: Deploy Live for Free (Under 5 Minutes)

#### Option A: Netlify Drop (Fastest — 60 seconds)
1. Go to [app.netlify.com/drop](https://app.netlify.com/drop).
2. Drag and drop the entire `wise-island-restoration` folder onto the page.
3. Attach your custom domain (`wiseislandrestoration.com`) under **Domain Management**.

#### Option B: Cloudflare Pages
1. Push this folder to a GitHub repository (or upload directly via **Workers & Pages → Create → Pages → Direct Upload**).
2. Build command: *(leave blank)* • Output directory: `.` (root).
3. Add your custom domain under **Custom domains**.

#### Option C: Vercel
1. Run `npx vercel` inside the `wise-island-restoration` folder (or import the GitHub repo in Vercel).
2. Framework preset: **Other** (static HTML, zero build step).

---

## Quick Operational Tips
- **Printing the Flyer (`flyer.html`):** Click **Print / Save as PDF**, set Margins to **None**, and enable **Background graphics** for an edge-to-edge 8.5" × 11" commercial rate card. Switch **QR Target** between *Website Quote Page* and *Direct SMS Photo Quote* before printing.
- **On-Site Waivers (`waiver.html`):** Bookmark `/waiver.html` on your phone home screen. Have the property manager sign right on your phone before spraying, then tap **Export Signed Authorization PDF / Print** to save a clean black-on-white signed PDF.
- **Dispatching Crews (`dispatch.html`):** Use the 50/50 calculator to confirm materials stay in the **8–14% target**, click **Send Payout to Work Order**, pick a vetted crew with a valid green COI badge, and tap **Launch SMS Dispatch**.
