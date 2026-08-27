# RandomChat 🌐

> **Real-Time 1-on-1 Anonymous Video, Voice & Text Chat**  
> Powered by Socket.IO · WebRTC · React 19 · Node.js · MongoDB

[![Node.js CI](https://github.com/haresh1a/RandomChat/actions/workflows/main_randomchat1.yml/badge.svg)](https://github.com/haresh1a/RandomChat/actions)
[![License: ISC](https://img.shields.io/badge/License-ISC-blue.svg?style=for-the-badge)](https://opensource.org/licenses/ISC)

---

## 🚀 Features

| Feature | Details |
|---|---|
| 🎲 **Random Matching** | Instantly paired with a stranger globally in a private room |
| 💬 **Text Chat** | Real-time messaging with typing indicators |
| 🎙️ **Voice Chat** | WebRTC peer-to-peer voice calls |
| 📹 **Video Chat** | WebRTC P2P video with optional AI face-blur privacy |
| 🔍 **Gender Filter** | Opt-in partner gender preference (Male / Female / Non-binary / Any) |
| ⏭️ **Skip & Next** | Omegle-style Stop → Confirm → New Partner flow; `ESC` shortcut |
| 👤 **Auth** | Gmail-only registration with OTP email verification (hashed in DB) |
| 🤝 **Friends** | Send/accept friend requests during a live chat session |
| 💌 **Direct Messages** | Private messaging between accepted friends |
| 📊 **Match History** | Records mode, partner gender, and session duration per user |
| 🛡️ **Security** | Helmet CSP, rate limiting, httpOnly JWT cookie, bcrypt passwords & OTPs |
| ☁️ **Azure CI/CD** | GitHub Actions: Test → Build (Vite) → Deploy to Azure App Service |

---

## 🛠️ Tech Stack

### Backend
- **Runtime**: Node.js ≥ 20 (ESM modules)
- **HTTP Framework**: Express 4
- **Real-time**: Socket.IO 4
- **P2P Media**: Browser WebRTC (offer/answer/ICE relayed via Socket.IO)
- **Database**: MongoDB + Mongoose 9
- **Auth**: JWT (httpOnly cookie, 7-day expiry) + bcryptjs
- **Email**: Nodemailer (Gmail SMTP / App Passwords)
- **Security**: Helmet 8, express-rate-limit 8

### Frontend
- **Framework**: React 19 + Vite 8
- **Routing**: Hash-based SPA routing (`/#chat` / `/#`)
- **State**: React Context (AuthContext, SocketContext, WebRTCContext)
- **Icons**: Lucide React
- **AI Feature**: ONNX-based face blur hook (`useFaceBlur.js`)

### DevOps
- **CI/CD**: GitHub Actions → Azure Web App (`RandomChat1`)
- **Tests**: Vitest 4 + Supertest (80%+ line/function coverage enforced)
- **Optional Redis**: `@socket.io/redis-adapter` for multi-instance deployments

---

## 📁 Project Structure

```
RandomChat/
├── app.js                     # Entry point: Express + Socket.IO + security + routing
├── routes/
│   ├── auth.js                # POST /api/auth/{register,login,verify-otp,resend-otp,logout}
│   │                          # GET  /api/auth/me
│   ├── api.js                 # GET  /api/friends, /api/user/history, /api/dm/:userId
│   └── sockets.js             # All Socket.IO event handlers
├── middleware/
│   └── auth.js                # requireAuth() — JWT cookie guard
├── utils/
│   ├── auth.js                # JWT sign/verify, bcrypt helpers, cookie config
│   ├── db.js                  # MongoDB connection, Mongoose schemas & models
│   ├── users.js               # In-memory queue, session & pair management
│   ├── messages.js            # Message timestamp formatter
│   └── email.js               # Nodemailer OTP email sender
├── src/                       # React frontend (built to dist/ by Vite)
│   ├── main.jsx
│   ├── App.jsx                # Root component, hash routing, modal state
│   ├── context/
│   │   ├── AuthContext.jsx
│   │   ├── SocketContext.jsx
│   │   └── WebRTCContext.jsx  # Full WebRTC peer connection lifecycle
│   ├── hooks/
│   │   └── useFaceBlur.js     # AI face-blur canvas hook
│   └── components/
│       ├── layout/Navbar.jsx
│       ├── landing/Hero.jsx
│       ├── chat/              # ChatViewport, VideoViewport, VoiceViewport …
│       └── modals/            # AuthModal, GenderModal, AgeModal, PricingModal
├── public/                    # Static server-rendered pages (no build required)
│   ├── index.html, chat.html  # Legacy HTML versions (preserved for SEO/fallback)
│   ├── faq.html, privacy.html, terms.html, 404.html
│   └── robots.txt, sitemap.xml, llms.txt
├── tests/
│   ├── auth.test.js
│   ├── api.test.js
│   └── face-blur.test.js
├── .github/workflows/
│   └── main_randomchat1.yml   # CI/CD: Test → Build → Deploy
├── vite.config.js
├── vitest.config.js
└── .example.env               # Environment variable template
```

---

## 💻 Getting Started Locally

### Prerequisites
- [Node.js](https://nodejs.org/) ≥ 20
- MongoDB running locally (or a MongoDB Atlas connection string)

### Installation

```bash
# 1. Clone
git clone https://github.com/haresh1a/RandomChat.git
cd RandomChat

# 2. Install dependencies
npm install

# 3. Configure environment
cp .example.env .env
# Edit .env — set MONGODB_URI, JWT_SECRET, and SMTP_* values

# 4. Build the React frontend
npm run build

# 5. Start the server
npm run dev      # development (nodemon, Vite HMR on :5173)
npm start        # production (node app, serves dist/)
```

Open `http://localhost:3000`. Open two browser windows (or incognito) to test random pairing.

> **Tip**: In development without SMTP configured, OTP codes are printed to the console (`[OTP-DEV]`).

---

## 🔐 Authentication Flow

```
Register → OTP email (bcrypt-hashed in DB) → Verify OTP → JWT cookie set → Logged in
```

- Only `@gmail.com` / `@googlemail.com` addresses are accepted.
- Unverified accounts can re-register; a fresh OTP is issued.
- Login returns the same error for wrong email and wrong password (anti-enumeration).
- All auth endpoints are rate-limited: **15 requests / 15 minutes per IP**.

---

## 🌐 Socket.IO Events

### Client → Server
| Event | Payload | Description |
|---|---|---|
| `find-partner` | `{ gender, mode, preferredGender, preferredCountry }` | Enter matching queue |
| `next-partner` | same | Skip partner, re-queue |
| `cancel-search` | — | Leave queue |
| `chat-message` | `string` | Send text (rate-limited: 1/300ms) |
| `webrtc-offer/answer/ice-candidate` | signal object | WebRTC signaling |
| `media-toggle` | `{ audio, video }` | Notify partner of track state |
| `typing` / `stop-typing` | — | Typing indicator |
| `send-friend-request` | — | Send friend request (30s cooldown) |
| `respond-friend-request` | `{ fromUserId, accept }` | Accept or decline |
| `dm-message` | `{ toUserId, text }` | Send DM to friend |

### Server → Client
| Event | Description |
|---|---|
| `online-count` | Current connected user count |
| `waiting` / `matched` | Queue state updates |
| `partner-left` | Partner disconnected or skipped |
| `friend-request-sent/received/accepted/declined` | Friend request lifecycle |
| `friend-request-error` | Cooldown violation or validation error |
| `friend-request-already-sent` | Duplicate request detected |
| `dm-received` / `dm-sent` | DM delivery |

---

## ☁️ Deploying to Azure App Service

1. **Create Web App**: Node 20 LTS, Linux, Free F1 / Basic tier.
2. **Connect GitHub**: Deployment Center → GitHub → `main` branch.
3. **Set Publish Profile Secret**: `AZUREAPPSERVICE_PUBLISHPROFILE` in GitHub Actions secrets.
4. **Set App Settings** in Azure Portal → Configuration:
   - `NODE_ENV` = `production`
   - `MONGODB_URI` = your Atlas connection string
   - `JWT_SECRET` = strong 64-byte hex
   - `SMTP_*` = Gmail credentials
   - *(optional)* `REDIS_URL` = Azure Cache for Redis URL (enables multi-instance scaling)
   - *(optional)* `DM_TTL_DAYS` = e.g. `90` (auto-delete old DMs)
5. **Enable WebSockets**: Settings → Configuration → General settings → Web sockets: **On**.

The CI/CD pipeline automatically:
- Runs the test suite with `npm audit` on every push to `main`
- Builds the React SPA with `vite build`
- Deploys the full artifact to Azure

---

## 🧪 Running Tests

```bash
npm test                 # run all tests (verbose)
npm run test:coverage    # generate coverage report (80% thresholds enforced)
```

---

## 📝 License

Distributed under the ISC License. See `package.json` for details.
