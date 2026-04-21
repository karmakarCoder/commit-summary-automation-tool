/**
 * telegram.js — Sends messages as YOUR personal Telegram account (not a bot)
 * Uses GramJS (MTProto API)
 */

const { TelegramClient } = require('telegram');
const { StringSession } = require('telegram/sessions');
require('dotenv').config();

let _client = null; // Reuse client across calls to avoid reconnecting

/**
 * Get or create a connected Telegram client
 */
async function getClient() {
  const apiId = parseInt(process.env.TELEGRAM_API_ID);
  const apiHash = process.env.TELEGRAM_API_HASH;
  const sessionString = process.env.TELEGRAM_SESSION;

  if (!apiId || !apiHash) {
    throw new Error('TELEGRAM_API_ID and TELEGRAM_API_HASH must be set in .env');
  }

  if (!sessionString) {
    throw new Error(
      'TELEGRAM_SESSION is not set in .env\nRun: npm run login  to generate your session string'
    );
  }

  if (_client && _client.connected) {
    return _client;
  }

  const client = new TelegramClient(
    new StringSession(sessionString),
    apiId,
    apiHash,
    {
      connectionRetries: 5,
      retryDelay: 1000,
    }
  );

  await client.connect();

  // Verify the session is valid
  const me = await client.getMe();
  console.log(`   Connected as: ${me.firstName} ${me.lastName || ''} (@${me.username || 'no username'})`);

  _client = client;
  return client;
}

/**
 * Send a message to a Telegram target as your personal account
 * @param {string} target  - @username, -100XXXXXXXX group ID, or 'me'
 * @param {string} text    - Message text (supports Telegram markdown)
 * @returns {Promise<void>}
 */
async function sendToTelegram(target, text) {
  const client = await getClient();

  // Resolve the target
  let resolvedTarget;
  if (target === 'me') {
    resolvedTarget = 'me';
  } else if (target.startsWith('@')) {
    resolvedTarget = target; // GramJS handles @username directly
  } else if (target.startsWith('-') || /^\d+$/.test(target)) {
    // Numeric ID — GramJS needs it as a number
    resolvedTarget = parseInt(target);
  } else {
    resolvedTarget = target;
  }

  await client.sendMessage(resolvedTarget, {
    message: text,
    parseMode: 'md',
  });
}

/**
 * Disconnect the client (call on process exit)
 */
async function disconnect() {
  if (_client && _client.connected) {
    await _client.disconnect();
    _client = null;
  }
}

/**
 * Resolve a group username to its numeric ID (useful for setup)
 */
async function resolveTarget(target) {
  const client = await getClient();
  const entity = await client.getEntity(target);
  return {
    id: entity.id,
    title: entity.title || entity.firstName,
    username: entity.username,
    type: entity.className,
  };
}

module.exports = { sendToTelegram, disconnect, resolveTarget };
