# RandomChat 🌐

> **Real-Time 1-on-1 Anonymous Video, Voice & Text Chat Application**  
> Complete with WebSockets (Socket.IO), WebRTC P2P Video/Voice, AI Face Privacy Blur, Telegram Bot integration, and MongoDB auth.

[![Telegram Bot](https://img.shields.io/badge/Telegram-@RandomChatXOBot-24A1DE?style=for-the-badge&logo=telegram)](http://t.me/RandomChatXOBot)
[![Node.js CI](https://github.com/haresh1a/RandomChat/actions/workflows/main_randomchat1.yml/badge.svg)](https://github.com/haresh1a/RandomChat/actions)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg?style=for-the-badge)](https://opensource.org/licenses/MIT)

---

## 🤖 Telegram Bot Integration

RandomChat is also available directly on Telegram!
👉 **Official Bot:** [http://t.me/RandomChatXOBot](http://t.me/RandomChatXOBot) (`@RandomChatXOBot`)

## 🚀 Features

- ♂️♀️ **Step 1: Gender Selection**: Select your gender (Male / Female) before entering the matching pool.
- 🛡️ **Step 2: Mandatory 18+ Verification Modal**: Enforces an 18+ age agreement and community guidelines verification before allowing entry into the chat.
- ⚡ **Instant 1-on-1 Random Pairing**: Automatically pairs waiting users globally in private, anonymous chat rooms.
- ⏭️ **Omegle Skip Controls**: Dual-function `Stop` ➔ `Really?` ➔ `New Partner` button workflow with instant `ESC` key shortcut support.
- 💬 **Real-time Typing Indicators**: Live `Stranger is typing...` animated indicator across the top status badge, bottom control bar, and in-stream chat message list.
- 🎨 **Modern Glassmorphism UI**: High-contrast dark theme built with CSS variables, smooth blur effects, glowing status badges, and full mobile responsiveness.
- ☁️ **Azure App Service & GitHub Actions**: Ready for automated CI/CD deployment with Azure Student Pack and WebSocket support.

---

## 🛠️ Tech Stack

- **Backend**: Node.js, Express, Socket.IO, Dotenv
- **Frontend**: HTML5, Vanilla CSS3 (Glassmorphism & Design Tokens), JavaScript ES6+
- **Cloud & Deployment**: Azure App Service (Linux), GitHub Actions CI/CD

---

## 📁 Project Structure

```plaintext
RandomChat/
├── app.js                     # Express server & Socket.IO random pairing handlers
├── utils/
│   ├── users.js               # Waiting queue & active 1-on-1 pairing sessions
│   └── messages.js            # Message formatting helper
├── public/
│   ├── index.html             # Landing page with Gender & 18+ verification modals
│   ├── chat.html              # Omegle-style 1-on-1 chat interface
│   ├── js/main.js             # Client Socket.IO state machine & typing logic
│   └── css/style.css          # Glassmorphism dark design system & responsive UI
└── .github/workflows/
    └── main_randomchat1.yml   # Azure App Service CI/CD deployment pipeline
```

---

## 💻 Getting Started Locally

### Prerequisites

- [Node.js](https://nodejs.org/) (v18 or higher)
- npm

### Installation

1. **Clone the repository**:
   ```bash
   git clone https://github.com/your-username/RandomChat.git
   cd RandomChat
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Start the server**:
   ```bash
   # Development mode (with nodemon)
   npm run dev

   # Production mode
   npm start
   ```

4. **Access the web app**:
   Open your browser and navigate to `http://localhost:3000`. Open two browser windows (or incognito) to test the 1-on-1 random pairing and real-time typing indicators!

---

## ☁️ Deploying to Azure App Service (Student Pack)

1. **Create Web App**:
   - Go to [Azure Portal](https://portal.azure.com) -> Create Web App.
   - Choose **Node 18 LTS** or **Node 20 LTS**, **Linux**, and **Free F1 / Basic** tier.
2. **Connect Deployment Center**:
   - Under **Deployment Center**, select **GitHub**, choose your repository, and set branch to `main`.
3. **Set Publish Profile Secret**:
   - Download the publish profile from Azure Portal.
   - In GitHub repository **Settings** -> **Secrets and variables** -> **Actions**, add a secret named `AZUREAPPSERVICE_PUBLISHPROFILE` with the contents of the file.
4. **Enable WebSockets**:
   - In Azure Portal -> **Settings** -> **Configuration** -> **General settings**, set **Web sockets** to **On**.

---

## 📝 License

Distributed under the ISC License. See `package.json` for details.
