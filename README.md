# BharatScreen — AI Indian Stock Screener

AI-powered NSE/BSE stock screener with live Nifty 50, Midcap & Smallcap signals, portfolio tracker, and broker integration (Upstox / Angel One).

---

## Features

- **AI signals** — Claude-powered buy/hold/sell analysis for every stock
- **Live data** — Real-time polling from Upstox or Angel One APIs
- **Portfolio tracker** — Holdings, P&L, sector allocation, 7-day chart
- **Order placement** — Place market/limit orders directly from the dashboard
- **Secure login** — Google OAuth, restricted to your email only
- **Fully hosted** — Deploy to Vercel in under 5 minutes

---

## Quick Start (local)

```bash
# 1. Install dependencies
npm install

# 2. Copy env template
cp .env.local.example .env.local

# 3. Fill in your credentials (see below)
nano .env.local

# 4. Run dev server
npm run dev
# → Open http://localhost:3000
```

---

## Environment Variables

Copy `.env.local.example` to `.env.local` and fill in each value:

### 1. Authentication (required)

Generate a random secret:
```bash
openssl rand -base64 32
```

```env
NEXTAUTH_SECRET=paste_output_here
NEXTAUTH_URL=http://localhost:3000   # change to your Vercel URL after deploy
ALLOWED_EMAILS=your@gmail.com        # only this email can log in
```

### 2. Google OAuth (required for login)

1. Go to [console.cloud.google.com](https://console.cloud.google.com)
2. Create a new project → Enable "Google+ API"
3. Credentials → Create OAuth 2.0 Client ID → Web application
4. Add Authorized redirect URIs:
   - `http://localhost:3000/api/auth/callback/google`
   - `https://yourapp.vercel.app/api/auth/callback/google`
5. Copy Client ID and Client Secret

```env
GOOGLE_CLIENT_ID=your_client_id
GOOGLE_CLIENT_SECRET=your_client_secret
```

### 3. Upstox API (pick one broker)

1. Register at [developer.upstox.com](https://developer.upstox.com)
2. Create an app → copy API Key and API Secret
3. Complete OAuth2 login to get access token:
   ```
   https://api.upstox.com/v2/login/authorization/dialog?response_type=code&client_id=YOUR_KEY&redirect_uri=YOUR_REDIRECT
   ```
4. Exchange code for access token via POST to `/v2/login/authorization/token`

```env
UPSTOX_API_KEY=your_api_key
UPSTOX_API_SECRET=your_api_secret
UPSTOX_ACCESS_TOKEN=your_access_token
ACTIVE_BROKER=upstox
```

### 4. Angel One SmartAPI (alternative broker)

1. Login at [smartapi.angelbroking.com](https://smartapi.angelbroking.com)
2. My Apps → Create App → copy API Key
3. Enable TOTP in your Angel One mobile app → save the secret key
4. Generate JWT token via SmartAPI login endpoint

```env
ANGEL_API_KEY=your_api_key
ANGEL_CLIENT_ID=your_client_id
ANGEL_JWT_TOKEN=your_jwt_token
ACTIVE_BROKER=angelone
```

### 5. Anthropic (Claude AI)

1. Get API key at [console.anthropic.com](https://console.anthropic.com)

```env
ANTHROPIC_API_KEY=sk-ant-...
```

---

## Deploy to Vercel

### Step 1 — Push to GitHub

```bash
git init
git add .
git commit -m "initial commit"
gh repo create bharatscreen --public
git push -u origin main
```

### Step 2 — Import to Vercel

1. Go to [vercel.com](https://vercel.com) → New Project
2. Import your GitHub repo
3. Framework preset: **Next.js** (auto-detected)
4. Click **Deploy**

### Step 3 — Add environment variables

In Vercel dashboard → your project → **Settings → Environment Variables**, add every variable from `.env.local.example`.

Change `NEXTAUTH_URL` to your live Vercel URL:
```
NEXTAUTH_URL=https://bharatscreen.vercel.app
```

### Step 4 — Update Google OAuth

Back in Google Cloud Console, add your Vercel URL as an authorized redirect URI:
```
https://bharatscreen.vercel.app/api/auth/callback/google
```

### Step 5 — Redeploy

Vercel → Deployments → Redeploy (to pick up env vars).

**Your app is live!** 🎉

---

## Custom Domain (optional)

1. Buy a `.in` domain (~₹800/year) on GoDaddy, Namecheap, or BigRock
2. In Vercel → Settings → Domains → Add your domain
3. Point your domain's DNS to Vercel (they give you exact records)
4. Update `NEXTAUTH_URL` to your custom domain

---

## Project Structure

```
bharatscreen/
├── app/
│   ├── api/
│   │   ├── auth/[...nextauth]/   # Google OAuth
│   │   ├── quote/                # Live stock prices
│   │   ├── order/                # Place orders
│   │   ├── portfolio/            # Holdings
│   │   └── ai/                   # Claude analysis
│   ├── dashboard/                # Main dashboard UI
│   ├── login/                    # Login page
│   ├── layout.js
│   └── globals.css
├── components/
│   └── Providers.js              # Session wrapper
├── lib/
│   ├── broker.js                 # Upstox + Angel One API
│   ├── ai.js                     # Claude AI integration
│   └── stocks.js                 # Stock list + instrument keys
├── .env.local.example            # Env template
└── package.json
```

---

## Safety Features

- Max order value limit (configurable, default ₹50,000)
- All API keys stored server-side — never exposed to browser
- Email allowlist — only your email can log in
- Orders require explicit confirmation before execution
- Simulated mode when broker not configured

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | Next.js 14 (App Router) |
| Auth | NextAuth.js + Google OAuth |
| Styling | Tailwind CSS |
| Charts | Recharts |
| AI | Anthropic Claude Sonnet |
| Broker A | Upstox API v2 |
| Broker B | Angel One SmartAPI |
| Hosting | Vercel (free) |
