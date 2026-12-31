import { login, dashboard, response } from './panel.mjs';

const root = '/estadisticas';
const cookie = '__Secure-rumor-estadisticas';
const sessionSeconds = 4 * 60 * 60;
const encode = new TextEncoder();
const dateInChile = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Santiago', year: 'numeric', month: '2-digit', day: '2-digit',
});
const validEvents = new Set([
  'site_view', 'game_view', 'game_click', 'dossier_click', 'music_click',
  'game_start', 'game_stage', 'game_over', 'game_win',
]);
const characters = new Set(['erik', 'grillo', 'rey', 'ricky']);

function today() {
  const parts = Object.fromEntries(dateInChile.formatToParts(new Date()).map(({ type, value }) => [type, value]));
  return `${parts.year}-${parts.month}-${parts.day}`;
}

function device(request) {
  const agent = request.headers.get('User-Agent') || '';
  if (!agent) return 'Sin datos';
  if (/iPad|Tablet|Android(?!.*Mobile)/i.test(agent)) return 'Tablet';
  return /Mobile|iPhone|Android/i.test(agent) ? 'Celular' : 'Computador';
}

function source(host) {
  const name = (host || '').toLowerCase().replace(/^www\./, '');
  if (!name) return 'Directo o sin referencia';
  const is = domain => name === domain || name.endsWith(`.${domain}`);
  if (is('losrumor.cl')) return 'Sitio Rumor';
  if (is('instagram.com')) return 'Instagram';
  if (is('facebook.com') || is('fb.com')) return 'Facebook';
  if (is('youtube.com') || is('youtu.be')) return 'YouTube';
  if (is('google.com') || is('google.cl') || is('bing.com')) return 'Buscadores';
  return 'Otros sitios';
}

async function postForm(request, maxBytes) {
  if (request.headers.get('Origin') !== new URL(request.url).origin) return null;
  if (!request.headers.get('Content-Type')?.startsWith('application/x-www-form-urlencoded')) return null;
  if (!request.body || Number(request.headers.get('Content-Length')) > maxBytes) return null;

  const reader = request.body.getReader();
  const bytes = new Uint8Array(maxBytes);
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return new URLSearchParams(new TextDecoder().decode(bytes.subarray(0, size)));
    if (size + value.length > maxBytes) {
      await reader.cancel();
      return null;
    }
    bytes.set(value, size);
    size += value.length;
  }
}

async function collect(request, env) {
  const allowed = await env.EVENT_LIMIT.limit({ key: request.headers.get('CF-Connecting-IP') || 'unknown' });
  if (!allowed.success) return response(null, 429);
  const fields = await postForm(request, 512);
  const event = fields?.get('event');
  if (!validEvents.has(event)) return response(null, 400);

  const view = event === 'site_view' || event === 'game_view';
  const player = fields.get('character');
  const stage = Number(fields.get('stage'));
  if (event === 'game_start' && !characters.has(player)) return response(null, 400);
  if (event === 'game_stage' && (!Number.isInteger(stage) || stage < 1 || stage > 20)) return response(null, 400);
  const country = request.cf?.country || '';
  await env.DB.prepare(`
    INSERT INTO daily_counts (day, event, country, region, city, device, source, character, stage)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT DO UPDATE SET count = count + 1
  `).bind(
    today(), event,
    view && /^[A-Z]{2}$/.test(country) && country !== 'XX' ? country : '',
    view ? (request.cf?.region || '').slice(0, 80) : '',
    view ? (request.cf?.city || '').slice(0, 80) : '',
    view ? device(request) : '', view ? source(fields.get('referrer')) : '',
    event === 'game_start' ? player : '', event === 'game_stage' ? stage : 0,
  ).run();
  return response(null, 204);
}

function sessionKey(env) {
  return crypto.subtle.importKey('raw', encode.encode(env.SESSION_SECRET), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
}

async function validSession(request, env) {
  const token = request.headers.get('Cookie')?.match(new RegExp(`(?:^|;\\s*)${cookie}=([^;]+)`))?.[1];
  const match = token?.match(/^(\d{10})\.([0-9a-f]{64})$/);
  if (!match || Number(match[1]) <= Date.now() / 1000) return false;
  const signature = Uint8Array.from(match[2].match(/../g), byte => Number.parseInt(byte, 16));
  return crypto.subtle.verify('HMAC', await sessionKey(env), signature, encode.encode(`session:${match[1]}`));
}

function redirect(value, seconds) {
  return response(null, 303, {
    Location: root,
    'Set-Cookie': `${cookie}=${value}; Max-Age=${seconds}; Path=${root}; Secure; HttpOnly; SameSite=Strict`,
  });
}

async function signIn(request, env) {
  const allowed = await env.LOGIN_LIMIT.limit({ key: request.headers.get('CF-Connecting-IP') || 'unknown' });
  if (!allowed.success) return login('Demasiados intentos. Vuelve a intentarlo en un minuto.', 429);
  const form = await postForm(request, 1024);
  const password = form?.get('password');
  if (!password) return login('Ingresa la contraseña del panel.', 400);

  const key = await sessionKey(env);
  const expected = await crypto.subtle.sign('HMAC', key, encode.encode(`password:${env.ADMIN_PASSWORD}`));
  if (!await crypto.subtle.verify('HMAC', key, expected, encode.encode(`password:${password}`))) {
    return login('La contraseña es incorrecta.', 401);
  }
  const expires = Math.floor(Date.now() / 1000) + sessionSeconds;
  const signed = await crypto.subtle.sign('HMAC', key, encode.encode(`session:${expires}`));
  const signature = Array.from(new Uint8Array(signed), byte => byte.toString(16).padStart(2, '0')).join('');
  return redirect(`${expires}.${signature}`, sessionSeconds);
}

async function report(url, env) {
  const selected = Number(url.searchParams.get('dias'));
  const days = [7, 30, 90].includes(selected) ? selected : 30;
  const within = 'day >= date(?, ?)';
  const since = [today(), `-${days - 1} days`];
  const query = (sql, ...parameters) => env.DB.prepare(sql).bind(...since, ...parameters);
  const totals = query(`SELECT event, SUM(count) AS total FROM daily_counts WHERE ${within} GROUP BY event`);
  const daily = query(`SELECT day, event, SUM(count) AS total FROM daily_counts WHERE ${within}
    AND event IN ('site_view', 'game_view', 'game_start') GROUP BY day, event ORDER BY day DESC`);
  const views = ['site_view', 'game_view'].flatMap(event => [
    query(`SELECT country, SUM(count) AS total FROM daily_counts WHERE ${within} AND event = ?
      GROUP BY country ORDER BY total DESC, country LIMIT 12`, event),
    query(`SELECT city, region, country, SUM(count) AS total FROM daily_counts WHERE ${within} AND event = ?
      GROUP BY city, region, country ORDER BY total DESC, city LIMIT 12`, event),
    query(`SELECT device, SUM(count) AS total FROM daily_counts WHERE ${within} AND event = ?
      GROUP BY device ORDER BY total DESC`, event),
    query(`SELECT source, SUM(count) AS total FROM daily_counts WHERE ${within} AND event = ?
      GROUP BY source ORDER BY total DESC`, event),
  ]);
  const players = query(`SELECT character, SUM(count) AS total FROM daily_counts WHERE ${within}
    AND event = 'game_start' GROUP BY character ORDER BY total DESC`);
  const stages = query(`SELECT stage, SUM(count) AS total FROM daily_counts WHERE ${within}
    AND event = 'game_stage' AND stage > 0 GROUP BY stage ORDER BY stage`);
  return dashboard(days, (await env.DB.batch([totals, daily, ...views, players, stages])).map(row => row.results));
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const { pathname } = url;
    if (request.method === 'POST' && pathname === `${root}/evento`) return collect(request, env);
    if (![root, `${root}/`, `${root}/entrar`, `${root}/salir`].includes(pathname)) return response(null, 404);
    if (!env.ADMIN_PASSWORD || !env.SESSION_SECRET) return response('Panel sin configurar.', 503);
    if (request.method === 'POST' && pathname === `${root}/entrar`) return signIn(request, env);
    if (request.method === 'POST' && pathname === `${root}/salir`) {
      if (request.headers.get('Origin') !== url.origin) return response(null, 403);
      return redirect('', 0);
    }
    if (request.method !== 'GET' || (pathname !== root && pathname !== `${root}/`)) return response(null, 405);
    return await validSession(request, env) ? report(url, env) : login();
  },
  async scheduled(_controller, env) {
    await env.DB.prepare("DELETE FROM daily_counts WHERE day < date(?, '-89 days')").bind(today()).run();
  },
};
