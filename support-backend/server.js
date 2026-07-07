require('dotenv').config();
const fs = require('fs');
const path = require('path');
const express = require('express');
const cors = require('cors');
const TelegramBot = require('node-telegram-bot-api');

const PORT = Number(process.env.PORT || 3030);
const ORIGIN = process.env.PUBLIC_SITE_ORIGIN || '*';
const TOKEN = process.env.TELEGRAM_BOT_TOKEN;
const ADMIN_CHAT_ID = String(process.env.TELEGRAM_ADMIN_CHAT_ID || '');
const DB_FILE = path.join(__dirname, 'support-db.json');

if (!TOKEN || !ADMIN_CHAT_ID) {
  console.error('Заполните TELEGRAM_BOT_TOKEN и TELEGRAM_ADMIN_CHAT_ID в .env');
  process.exit(1);
}

function loadDb() {
  try { return JSON.parse(fs.readFileSync(DB_FILE, 'utf8')); }
  catch { return { messages: [], telegramMap: {} }; }
}
function saveDb() { fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2)); }
const db = loadDb();

const app = express();
app.use(cors({ origin: ORIGIN === '*' ? true : ORIGIN }));
app.use(express.json({ limit: '100kb' }));

const bot = new TelegramBot(TOKEN, { polling: true });

function nextId() {
  const last = db.messages[db.messages.length - 1];
  return last ? Number(last.id) + 1 : 1;
}
function addMessage(sessionId, from, text) {
  const message = { id: nextId(), sessionId, from, text, createdAt: new Date().toISOString() };
  db.messages.push(message);
  saveDb();
  return message;
}

app.get('/health', (req, res) => res.json({ ok: true, service: 'Cold Clan Support' }));

app.post('/api/support/message', async (req, res) => {
  const sessionId = String(req.body.sessionId || '').slice(0, 80);
  const text = String(req.body.text || '').trim().slice(0, 2000);
  const page = String(req.body.page || '').slice(0, 500);
  if (!sessionId || !text) return res.status(400).json({ ok: false, message: 'Некорректное сообщение' });

  const saved = addMessage(sessionId, 'client', text);
  const tgText = `💬 Новое сообщение с сайта Cold Clan\n\nЗаявка #${sessionId}\nСтраница: ${page || 'не указана'}\n\n${text}\n\nОтветьте reply на это сообщение или командой:\n/reply ${sessionId} ваш ответ`;
  const sent = await bot.sendMessage(ADMIN_CHAT_ID, tgText);
  db.telegramMap[String(sent.message_id)] = sessionId;
  saveDb();
  res.json({ ok: true, id: saved.id });
});

app.get('/api/support/messages', (req, res) => {
  const sessionId = String(req.query.sessionId || '').slice(0, 80);
  const after = Number(req.query.after || 0);
  if (!sessionId) return res.status(400).json({ ok: false, message: 'Нет sessionId' });
  const messages = db.messages
    .filter(m => m.sessionId === sessionId && m.from === 'staff' && Number(m.id) > after)
    .map(m => ({ id: m.id, from: m.from, text: m.text, createdAt: m.createdAt }));
  res.json({ ok: true, messages });
});

bot.on('message', async (msg) => {
  if (String(msg.chat.id) !== ADMIN_CHAT_ID) return;
  const text = String(msg.text || '').trim();
  if (!text) return;

  let sessionId = '';
  let answer = '';

  const commandMatch = text.match(/^\/reply\s+(\S+)\s+([\s\S]+)/i);
  if (commandMatch) {
    sessionId = commandMatch[1];
    answer = commandMatch[2].trim();
  } else if (msg.reply_to_message) {
    sessionId = db.telegramMap[String(msg.reply_to_message.message_id)] || '';
    if (!sessionId) {
      const original = String(msg.reply_to_message.text || '');
      const found = original.match(/Заявка #(\S+)/);
      if (found) sessionId = found[1];
    }
    answer = text;
  }

  if (!sessionId || !answer) return;
  const saved = addMessage(sessionId, 'staff', answer);
  await bot.sendMessage(ADMIN_CHAT_ID, `✅ Ответ отправлен на сайт\nЗаявка #${sessionId}\nСообщение #${saved.id}`);
});

app.listen(PORT, () => console.log(`Cold Clan support backend started on port ${PORT}`));
