# 📊 GitHub Daily Summary → Telegram

Automatically analyzes your daily GitHub commits using Claude AI and sends a beautiful summary to your Telegram — **as your personal account**, not a bot.

---

## ✨ Features

- Fetches all your commits across every repo for today
- Uses Claude AI to write a human-friendly, insightful summary
- Sends as **your personal Telegram account** (not a bot)
- Scheduled at any time you choose
- Supports multiple repos, filters, timezones
- Test mode to run instantly

---

## 🛠 Setup (Step by Step)

### 1. Install Node.js
Download from https://nodejs.org (v18 or higher)

### 2. Clone and install dependencies
```bash
git clone <your-repo-url>
cd github-telegram-summary
npm install
```

### 3. Copy the example config
```bash
cp .env.example .env
```

### 4. Get your GitHub Token
1. Go to https://github.com/settings/tokens
2. Click **"Generate new token (classic)"**
3. Give it a name (e.g. "daily-summary")
4. Select scopes: ✅ `repo`
5. Click Generate and copy the token
6. Paste into `.env` → `GITHUB_TOKEN=`

### 5. Get your Telegram API credentials
1. Go to https://my.telegram.org
2. Log in with your phone number
3. Click **"API development tools"**
4. Create an app (any name, any platform)
5. Copy `api_id` → paste into `.env` → `TELEGRAM_API_ID=`
6. Copy `api_hash` → paste into `.env` → `TELEGRAM_API_HASH=`

### 6. Get your Anthropic API key
1. Go to https://console.anthropic.com
2. Click **API Keys** → Create new key
3. Paste into `.env` → `ANTHROPIC_API_KEY=`

### 7. Log in to Telegram (one time only)
```bash
npm run login
```
This will ask for your phone number and a Telegram OTP code.  
After login, your session string is **automatically saved** to `.env`.

### 8. Set your Telegram target
In `.env`, set `TELEGRAM_TARGET` to one of:
- `me` → sends to your Saved Messages (great for testing)
- `@groupusername` → a public group you're in
- `-100123456789` → a private group ID

**How to find a private group ID:**
Run this after logging in:
```bash
node -e "
const { TelegramClient } = require('telegram');
const { StringSession } = require('telegram/sessions');
require('dotenv').config();
(async () => {
  const client = new TelegramClient(new StringSession(process.env.TELEGRAM_SESSION), parseInt(process.env.TELEGRAM_API_ID), process.env.TELEGRAM_API_HASH, {});
  await client.connect();
  const dialogs = await client.getDialogs();
  dialogs.forEach(d => console.log(d.title, '->', d.id.toString()));
  await client.disconnect();
})();
"
```

### 9. Set your schedule
In `.env`, set `SEND_TIME` using cron format:
```
0 20 * * *    = every day at 8:00 PM
0 18 * * 1-5  = weekdays at 6:00 PM  
0 23 * * *    = every day at 11:00 PM
```
Also set `TIMEZONE` to your timezone (e.g. `Asia/Dhaka`, `Asia/Kolkata`, `UTC`)

---

## 🚀 Usage

### Test it right now
```bash
npm test
```
Sends a summary immediately based on today's commits.

### Verify connections work
```bash
node src/index.js --test-connection
```
Sends a test message to Telegram to confirm everything is connected.

### Start the scheduler
```bash
npm start
```
Runs in the background and sends your summary every day at the scheduled time.

### Run 24/7 with PM2 (recommended for servers)
```bash
npm install -g pm2
pm2 start src/index.js --name github-summary
pm2 save
pm2 startup   # auto-start on server reboot
pm2 logs github-summary   # view logs
```

---

## 📁 Project Structure

```
github-telegram-summary/
├── src/
│   ├── index.js      → Main scheduler & entry point
│   ├── login.js      → One-time Telegram login
│   ├── github.js     → GitHub API commit fetcher
│   ├── analyzer.js   → Claude AI analysis
│   ├── telegram.js   → Personal account sender (MTProto)
│   └── formatter.js  → Message formatter
├── .env              → Your secrets (never commit this!)
├── .env.example      → Template
└── package.json
```

---

## 🔐 Security Notes

- **Never commit `.env` to GitHub** — add it to `.gitignore`
- Your session string gives access to your Telegram account — treat it like a password
- GitHub token only needs `repo` scope — don't grant more permissions than needed

---

## 🌍 Timezone Reference

| Location | Timezone string |
|----------|----------------|
| Bangladesh | `Asia/Dhaka` |
| India | `Asia/Kolkata` |
| Pakistan | `Asia/Karachi` |
| UAE | `Asia/Dubai` |
| UK | `Europe/London` |
| US East | `America/New_York` |
| US West | `America/Los_Angeles` |
| UTC | `UTC` |

---

## 🐛 Troubleshooting

**"TELEGRAM_SESSION is not set"**
→ Run `npm run login` first

**"AUTH_KEY_UNREGISTERED" error**
→ Your session expired. Run `npm run login` again.

**No commits showing**
→ Make sure your GitHub token has `repo` scope and `GITHUB_USERNAME` matches your GitHub username exactly.

**Message not arriving in group**
→ Make sure you (your personal account) are a member of the group.
