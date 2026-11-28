// Telegram bot webhook (2026-11-28). Telegram o'qituvchi yozgan har bir xabarni shu yerga yuboradi.
//   /start  -> salom + tugmalar (Kabinet Mini App, Video qo'llanma, Guruh, Token sotib olish)
//   /balans -> token balansi (lib/tokens.mjs, Telegram ID bo'yicha)
//   /yordam -> qisqa yordam va aloqa
// Javob to'g'ridan-to'g'ri webhook javobida qaytariladi (qo'shimcha so'rov yo'q). Sozlash: admin panel -> Statistika -> «Botni ulash».
import crypto from 'node:crypto';
import {LINKS, hookSecret} from './lib/bot.mjs';
import {getAcct} from './lib/tokens.mjs';

const ok = () => new Response('ok', {status: 200});
const reply = (chat_id, text, keyboard) =>
  new Response(JSON.stringify({method: 'sendMessage', chat_id, text, parse_mode: 'HTML', disable_web_page_preview: true, ...(keyboard ? {reply_markup: {inline_keyboard: keyboard}} : {})}), {
    status: 200,
    headers: {'Content-Type': 'application/json'},
  });
const esc = (s) => String(s || '').replace(/[&<>]/g, (c) => ({'&': '&amp;', '<': '&lt;', '>': '&gt;'})[c]).slice(0, 64);
const same = (a, b) => {
  const x = Buffer.from(String(a || '')), y = Buffer.from(String(b || ''));
  return x.length === y.length && x.length > 0 && crypto.timingSafeEqual(x, y);
};

export default async (req) => {
  if (req.method !== 'POST' || !process.env.BOT_TOKEN) return new Response('', {status: 404});
  // Faqat Telegram'dan kelgan so'rov (maxfiy sarlavha) qabul qilinadi
  if (!same(req.headers.get('x-telegram-bot-api-secret-token'), hookSecret())) return new Response('', {status: 401});
  const u = await req.json().catch(() => null);
  const m = u && u.message;
  if (!m || !m.chat || m.chat.type !== 'private' || !m.from) return ok();

  const origin = new URL(req.url).origin;
  const app = origin + '/kabinet.html';
  const id = String(m.from.id);
  const name = esc(m.from.first_name);
  const cmd = String(m.text || '').trim().split(/[\s@]/)[0].toLowerCase();
  const menu = [
    [{text: '📊 Kabinetni ochish', web_app: {url: app}}],
    [{text: '▶️ Video qo‘llanma', url: LINKS.yt}, {text: '👥 Guruhga qo‘shilish', url: LINKS.grp}],
    [{text: '💳 Token sotib olish', url: LINKS.buy}],
  ];

  if (cmd === '/balans') {
    const a = await getAcct(id).catch(() => null);
    if (!a) return reply(m.chat.id, 'Siz hali kabinetga kirmagansiz.\nPastdagi «📊 Kabinetni ochish» tugmasini bosing — birinchi kirishda <b>5 ta token sovg‘a</b> qilinadi.', [menu[0]]);
    return reply(m.chat.id, `💰 Balansingiz: <b>${+a.bal || 0} token</b>\n\n1 fayl = 1 token · CHSB tahlil PDF = 2 token · Sifat tahlili = 5 token.\nToken sotib olish uchun pastdagi tugmani bosing.`, [menu[0], menu[2]]);
  }
  if (cmd === '/yordam' || cmd === '/help') {
    return reply(m.chat.id, '❓ <b>Yordam</b>\n\n• Hisobot tayyorlash: «📊 Kabinetni ochish» → BSB yoki CHSB → 4 qadam.\n• Bot ichida yuklangan PDF shu chatga keladi.\n• Token sotib olish va savollar: @smartbsbuz\n• Hamkasblar bilan savol-javob: t.me/smartbsb\n\nBuyruqlar: /start — bosh menyu, /balans — token balansi.', menu);
  }
  // /start va boshqa har qanday xabar -> bosh menyu (+ token balansi)
  const acct = await getAcct(id).catch(() => null);
  const bal = acct ? `💰 Balansingiz: <b>${+acct.bal || 0} token</b>` : '🎁 Birinchi kirishda <b>5 ta token sovg‘a</b>';
  return reply(
    m.chat.id,
    `Assalomu alaykum${name ? ', ' + name : ''}! 👋\n\n<b>smartbsb.uz</b> — BSB, CHSB va Diagnostika hisobotlarini avtomatik tayyorlaydi: eMaktab jurnalidan ro‘yxat o‘zi tushadi, ballarni kiritasiz — foiz, baho va PDF tayyor.\n\n🔒 eMaktab parolingiz so‘ralmaydi.\n${bal}\n\nBoshlash uchun «📊 Kabinetni ochish» ni bosing.`,
    menu
  );
};
