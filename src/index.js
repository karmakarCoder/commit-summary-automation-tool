/**
 * index.js — Main entry point
 * Usage:
 *   npm start               → Start the daily scheduler
 *   node src/index.js --now → Send report immediately (for testing)
 */

const cron = require("node-cron");
require("dotenv").config();

const { getTodaysCommits } = require("./github");
const { analyzeCommits } = require("./analyzer");
const { sendToTelegram, disconnect } = require("./telegram");
const { formatStatusReport } = require("./formatter");

const GREEN = "\x1b[32m";
const YELLOW = "\x1b[33m";
const CYAN = "\x1b[36m";
const RED = "\x1b[31m";
const BOLD = "\x1b[1m";
const DIM = "\x1b[2m";
const RESET = "\x1b[0m";

const config = {
  githubToken: process.env.GITHUB_TOKEN,
  githubUsername: process.env.GITHUB_USERNAME,
  telegramTarget: process.env.TELEGRAM_TARGET || "me",
  sendTime: process.env.SEND_TIME || "0 20 * * *",
  timezone: process.env.TIMEZONE || "Asia/Dhaka",
  reposFilter: process.env.REPOS_FILTER
    ? process.env.REPOS_FILTER.split(",")
        .map((r) => r.trim())
        .filter(Boolean)
    : [],
};

function validateConfig() {
  const missing = [];
  if (
    !config.githubToken ||
    config.githubToken === "ghp_your_personal_access_token_here"
  )
    missing.push("GITHUB_TOKEN");
  if (
    !config.githubUsername ||
    config.githubUsername === "your_github_username"
  )
    missing.push("GITHUB_USERNAME");
  if (!process.env.TELEGRAM_API_ID || process.env.TELEGRAM_API_ID === "123456")
    missing.push("TELEGRAM_API_ID");
  if (
    !process.env.TELEGRAM_API_HASH ||
    process.env.TELEGRAM_API_HASH === "your_api_hash_here"
  )
    missing.push("TELEGRAM_API_HASH");
  if (!process.env.TELEGRAM_SESSION)
    missing.push("TELEGRAM_SESSION (run: node src/login.js)");
  if (
    !process.env.OPENAI_API_KEY ||
    process.env.OPENAI_API_KEY === "sk-your_openai_api_key_here"
  )
    missing.push("OPENAI_API_KEY");

  if (missing.length > 0) {
    console.error(`\n${RED}${BOLD}❌ Missing required configuration:${RESET}`);
    missing.forEach((m) => console.error(`   ${RED}• ${m}${RESET}`));
    console.error(
      `\n${DIM}Please fill in your .env file and try again.${RESET}\n`,
    );
    process.exit(1);
  }
}

function printBanner() {
  console.log(`
${CYAN}${BOLD}╔══════════════════════════════════════════════════╗
║     Daily Status Report → Telegram              ║
║     Sending as YOUR personal account            ║
╚══════════════════════════════════════════════════╝${RESET}
`);
}

async function runDailyReport() {
  console.log(`\n${CYAN}${BOLD}━━━ Generating Daily Status Report ━━━${RESET}`);
  console.log(`${DIM}${new Date().toLocaleString()}${RESET}\n`);

  console.log(`${YELLOW}[1/4]${RESET} Fetching commits from GitHub...`);
  const commits = await getTodaysCommits(
    config.githubUsername,
    config.githubToken,
    config.reposFilter,
  );
  console.log(`${GREEN}   ✓ Found ${commits.length} commit(s) today${RESET}`);

  console.log(`\n${YELLOW}[2/4]${RESET} Analyzing with OpenAI...`);
  const reports = await analyzeCommits(commits, config.githubUsername);
  console.log(`${GREEN}   ✓ Analysis done${RESET}`);

  console.log(`\n${YELLOW}[3/4]${RESET} Formatting status report...`);
  const message = formatStatusReport(reports, new Date());
  console.log(`${GREEN}   ✓ Message ready${RESET}`);
  console.log(`\n${DIM}--- Preview ---\n${message}\n--- End ---${RESET}`);

  console.log(`\n${YELLOW}[4/4]${RESET} Sending to Telegram...`);
  await sendToTelegram(config.telegramTarget, message);
  console.log(`${GREEN}   ✓ Sent to: ${config.telegramTarget}${RESET}`);

  console.log(`\n${GREEN}${BOLD}✅ Done!${RESET}\n`);
}

async function main() {
  printBanner();
  validateConfig();

  const args = process.argv.slice(2);

  if (args.includes("--now")) {
    try {
      await runDailyReport();
    } finally {
      await disconnect();
    }
    process.exit(0);
  }

  // Scheduler mode
  console.log(`${BOLD}Configuration:${RESET}`);
  console.log(`  ${DIM}GitHub user:${RESET}     ${config.githubUsername}`);
  console.log(
    `  ${DIM}Client name:${RESET}     ${process.env.CLIENT_NAME || config.githubUsername}`,
  );
  console.log(
    `  ${DIM}Wing:${RESET}            ${process.env.RELATED_WING || "Frontend"}`,
  );
  console.log(`  ${DIM}Telegram target:${RESET} ${config.telegramTarget}`);
  console.log(
    `  ${DIM}Schedule:${RESET}        ${config.sendTime} (${config.timezone})`,
  );
  console.log();

  if (!cron.validate(config.sendTime)) {
    console.error(
      `${RED}❌ Invalid cron expression: "${config.sendTime}"${RESET}\n`,
    );
    process.exit(1);
  }

  const job = cron.schedule(
    config.sendTime,
    async () => {
      try {
        await runDailyReport();
      } catch (err) {
        console.error(`${RED}❌ Report failed:${RESET}`, err.message);
      }
    },
    { timezone: config.timezone },
  );

  console.log(`${GREEN}${BOLD}🚀 Scheduler running!${RESET}`);
  console.log(
    `${DIM}   Report will send at: ${config.sendTime} (${config.timezone})${RESET}`,
  );
  console.log(`${DIM}   Press Ctrl+C to stop\n${RESET}`);

  process.on("SIGINT", async () => {
    console.log(`\n${YELLOW}Shutting down...${RESET}`);
    job.stop();
    await disconnect();
    process.exit(0);
  });
}

main().catch(async (err) => {
  console.error(`\n${RED}${BOLD}Fatal error:${RESET}`, err.message);
  await disconnect();
  process.exit(1);
});
