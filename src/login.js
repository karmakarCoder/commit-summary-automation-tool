/**
 * login.js — Run this ONCE to authenticate your Telegram personal account
 * Usage: npm run login
 *
 * This generates a session string you paste into your .env file.
 * You never need to log in again after this.
 */

const { TelegramClient } = require('telegram');
const { StringSession } = require('telegram/sessions');
const input = require('input');
const path = require('path');
const fs = require('fs');
require('dotenv').config();

const BOLD = '\x1b[1m';
const GREEN = '\x1b[32m';
const YELLOW = '\x1b[33m';
const CYAN = '\x1b[36m';
const RED = '\x1b[31m';
const RESET = '\x1b[0m';
const DIM = '\x1b[2m';

function banner() {
  console.log(`
${CYAN}╔══════════════════════════════════════════════════╗
║       Telegram Personal Account Login           ║
║       GitHub Daily Summary Tool                 ║
╚══════════════════════════════════════════════════╝${RESET}

${DIM}This runs ONCE to generate your session string.
After this you will never need to log in again.${RESET}
`);
}

async function main() {
  banner();

  // Check if credentials exist
  let apiId = parseInt(process.env.TELEGRAM_API_ID);
  let apiHash = process.env.TELEGRAM_API_HASH;

  if (!apiId || !apiHash || apiHash === 'your_api_hash_here') {
    console.log(`${YELLOW}📋 You need Telegram API credentials first.${RESET}`);
    console.log(`${DIM}  1. Go to: https://my.telegram.org${RESET}`);
    console.log(`${DIM}  2. Log in with your phone number${RESET}`);
    console.log(`${DIM}  3. Click "API development tools"${RESET}`);
    console.log(`${DIM}  4. Create an app (any name is fine)${RESET}`);
    console.log(`${DIM}  5. Copy your api_id and api_hash below\n${RESET}`);

    const idInput = await input.text('Enter your api_id (numbers only): ');
    const hashInput = await input.text('Enter your api_hash: ');
    apiId = parseInt(idInput.trim());
    apiHash = hashInput.trim();
  } else {
    console.log(`${GREEN}✓ Found API credentials in .env${RESET}`);
  }

  const session = new StringSession('');
  const client = new TelegramClient(session, apiId, apiHash, {
    connectionRetries: 5,
  });

  console.log(`\n${BOLD}Starting Telegram login...${RESET}\n`);

  await client.start({
    phoneNumber: async () => {
      return await input.text('📱 Your phone number (with country code, e.g. +8801712345678): ');
    },
    password: async () => {
      return await input.text('🔐 Two-factor authentication password (press Enter if none): ');
    },
    phoneCode: async () => {
      console.log(`\n${YELLOW}📨 Telegram sent a code to your app or SMS${RESET}`);
      return await input.text('🔢 Enter the OTP code: ');
    },
    onError: (err) => {
      console.error(`${RED}❌ Login error:${RESET}`, err.message);
    },
  });

  const sessionString = client.session.save();

  console.log(`\n${GREEN}${BOLD}✅ Login successful!${RESET}\n`);
  console.log(`${YELLOW}${BOLD}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${RESET}`);
  console.log(`${BOLD}Your session string (copy this into your .env):${RESET}`);
  console.log(`${YELLOW}${BOLD}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${RESET}\n`);
  console.log(sessionString);
  console.log(`\n${YELLOW}${BOLD}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${RESET}`);

  // Auto-write to .env if it exists
  const envPath = path.join(process.cwd(), '.env');
  if (fs.existsSync(envPath)) {
    let envContent = fs.readFileSync(envPath, 'utf-8');

    if (envContent.includes('TELEGRAM_SESSION=')) {
      envContent = envContent.replace(
        /TELEGRAM_SESSION=.*/,
        `TELEGRAM_SESSION=${sessionString}`
      );
    } else {
      envContent += `\nTELEGRAM_SESSION=${sessionString}\n`;
    }

    // Also save api_id and api_hash if they were entered manually
    if (!process.env.TELEGRAM_API_ID || process.env.TELEGRAM_API_ID === '123456') {
      envContent = envContent.replace(/TELEGRAM_API_ID=.*/, `TELEGRAM_API_ID=${apiId}`);
    }
    if (!process.env.TELEGRAM_API_HASH || process.env.TELEGRAM_API_HASH === 'your_api_hash_here') {
      envContent = envContent.replace(/TELEGRAM_API_HASH=.*/, `TELEGRAM_API_HASH=${apiHash}`);
    }

    fs.writeFileSync(envPath, envContent);
    console.log(`\n${GREEN}✅ Session string automatically saved to .env${RESET}`);
  } else {
    console.log(`\n${YELLOW}⚠️  No .env file found. Please:${RESET}`);
    console.log(`${DIM}  1. Copy .env.example to .env${RESET}`);
    console.log(`${DIM}  2. Paste the session string above into TELEGRAM_SESSION=${RESET}`);
  }

  console.log(`\n${CYAN}${BOLD}Next steps:${RESET}`);
  console.log(`${DIM}  1. Fill in the rest of your .env (GitHub token, Anthropic key, target group)${RESET}`);
  console.log(`${DIM}  2. Test with: npm test${RESET}`);
  console.log(`${DIM}  3. Run scheduler: npm start${RESET}\n`);

  await client.disconnect();
  process.exit(0);
}

main().catch((err) => {
  console.error(`${RED}Fatal error:${RESET}`, err.message);
  process.exit(1);
});
