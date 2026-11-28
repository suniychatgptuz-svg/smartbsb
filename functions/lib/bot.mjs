// Telegram bot (@smartbsbuzbot) — umumiy qism: tg-bot (webhook) va admin-api (botsetup) ishlatadi.
// Alohida server kerak emas: Telegram har bir xabarni webhook orqali tg-bot funksiyasiga yuboradi.
import crypto from 'node:crypto';

const BOT = () => process.env.BOT_TOKEN || '';
// Webhook maxfiy so'zi BOT_TOKEN dan hosil qilinadi (yangi env kerak emas). Telegram uni har so'rovda sarlavhada qaytaradi.
export const hookSecret = () => crypto.createHmac('sha256', 'smartbsb-webhook').update(BOT()).digest('hex').slice(0, 48);

export const LINKS = {
  yt: 'https://www.youtube.com/watch?v=EtqChj_EW5I',
  grp: 'https://t.me/smartbsb',
  buy: 'https://t.me/smartbsbuz',
};

export async function tg(method, payload) {
  if (!BOT()) return {ok: false, description: 'no BOT_TOKEN'};
  const r = await fetch(`https://api.telegram.org/bot${BOT()}/${method}`, {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify(payload || {}),
  });
  return r.json().catch(() => ({ok: false, description: 'bad json'}));
}

// Bir marta sozlash (admin panel «Botni ulash»): webhook + buyruqlar ro'yxati + pastki menyu tugmasi
export async function setup(origin) {
  const url = origin + '/.netlify/functions/tg-bot';
  const hook = await tg('setWebhook', {url, secret_token: hookSecret(), allowed_updates: ['message'], drop_pending_updates: true});
  const cmds = await tg('setMyCommands', {commands: [
    {command: 'start', description: 'Bosh menyu'},
    {command: 'balans', description: 'Token balansim'},
    {command: 'yordam', description: 'Yordam va aloqa'},
  ]});
  const menu = await tg('setChatMenuButton', {menu_button: {type: 'web_app', text: 'Saytni ochish', web_app: {url: origin + '/kabinet.html'}}});
  const info = await tg('getWebhookInfo', {});
  return {
    ok: !!(hook.ok && cmds.ok && menu.ok),
    url,
    webhook: hook.ok ? 'ok' : hook.description,
    commands: cmds.ok ? 'ok' : cmds.description,
    menu: menu.ok ? 'ok' : menu.description,
    pending: info.result ? info.result.pending_update_count : null,
    lastError: info.result ? info.result.last_error_message || '' : '',
  };
}

// Botni uzish (admin panel «Botni uzish»): xabarlar endi saytga kelmaydi, buyruqlar va menyu tugmasi olib tashlanadi.
// PDF'ni botga yuborish (kabinet) bunga bog'liq emas — u ishlashda davom etadi.
export async function unhook() {
  const hook = await tg('deleteWebhook', {drop_pending_updates: true});
  const cmds = await tg('deleteMyCommands', {});
  const menu = await tg('setChatMenuButton', {menu_button: {type: 'default'}});
  return {ok: !!(hook.ok && cmds.ok && menu.ok), webhook: hook.ok ? 'ok' : hook.description, commands: cmds.ok ? 'ok' : cmds.description, menu: menu.ok ? 'ok' : menu.description};
}
