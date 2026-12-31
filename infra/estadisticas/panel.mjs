const headers = {
  'Cache-Control': 'private, no-store',
  'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'",
  'Referrer-Policy': 'same-origin',
  'X-Content-Type-Options': 'nosniff',
  'X-Robots-Tag': 'noindex, nofollow',
};

export function response(body, status = 200, extraHeaders = {}) {
  return new Response(body, { status, headers: { ...headers, ...extraHeaders } });
}

const css = `
  :root { color-scheme: dark; font: 16px/1.5 system-ui,sans-serif; background: #0d0d0d; color: #f2f0e9; }
  * { box-sizing: border-box; }
  body { margin: 0; }
  main { width: min(1100px, 92vw); margin: clamp(1.75rem, 6vw, 4rem) auto; }
  header { display: flex; justify-content: space-between; align-items: start; flex-wrap: wrap; gap: 1rem; border-bottom: 2px solid #b05d56; padding-bottom: 1.2rem; }
  h1, h2 { font-family: Impact, 'Arial Narrow', sans-serif; font-weight: 800; text-transform: uppercase; line-height: 1.06; letter-spacing: .02em; }
  h1 { font-size: clamp(2.2rem, 6vw, 4rem); margin: 0; }
  h2 { font-size: clamp(1.8rem, 4vw, 2.7rem); margin: 0 0 1rem; }
  h3 { font-size: 1rem; margin: 0 0 .7rem; }
  p { margin: .7rem 0; }
  section { margin-block: 2.5rem; }
  nav { display: flex; flex-wrap: wrap; gap: .5rem; margin: 1rem 0; }
  a, button { color: inherit; }
  a:focus-visible, button:focus-visible, input:focus-visible { outline: 2px solid #e3a09a; outline-offset: 3px; }
  nav a, button { display: inline-block; padding: .55rem .8rem; border: 1px solid #6e6662; background: #171513; text-decoration: none; font: inherit; }
  button { cursor: pointer; }
  nav a[aria-current], button.primary { background: #f2f0e9; color: #141311; border-color: #f2f0e9; }
  .metrics, .tables { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 235px), 1fr)); gap: .8rem; margin-block: 1rem; }
  .metric, .data { padding: .9rem 1rem; background: #171513; border: 1px solid #393430; }
  .metric strong { display: block; margin-top: .2rem; font-size: 1.7rem; }
  .muted, .metric span, .empty { color: #c6bbb5; }
  .error { color: #f2aaa4; }
  .login { max-width: 430px; }
  .login form { display: grid; gap: .7rem; margin-top: 1.25rem; }
  input { width: 100%; padding: .65rem .7rem; font: inherit; background: #171513; color: inherit; border: 1px solid #6e6662; }
  .scroll { overflow: auto; }
  table { border-collapse: collapse; width: 100%; font-variant-numeric: tabular-nums; }
  th, td { text-align: left; padding: .36rem 0; border-bottom: 1px solid #393430; }
  th + th, td + td { padding-left: .7rem; text-align: right; }
  .wide th, .wide td { padding: .45rem .7rem; }
`;

const escape = value => String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const formatNumber = new Intl.NumberFormat('es-CL');
const countries = new Intl.DisplayNames(['es'], { type: 'region' });
const dateLabel = new Intl.DateTimeFormat('es-CL', { timeZone: 'UTC', day: 'numeric', month: 'short' });

function document(title, content, status) {
  return response(`<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex, nofollow"><title>${title}</title><style>${css}</style></head><body>${content}</body></html>`,
    status, { 'Content-Type': 'text/html; charset=utf-8' });
}

export function login(message = '', status = 200) {
  return document('Estadísticas privadas · RUMOR', `<main class="login"><header><h1>Estadísticas</h1></header>
    <p class="muted">Acceso privado de RUMOR</p>
    ${message ? `<p class="error" role="alert">${escape(message)}</p>` : ''}
    <form action="/estadisticas/entrar" method="post">
      <label for="password">Contraseña</label>
      <input id="password" name="password" type="password" autocomplete="current-password" required maxlength="256">
      <button class="primary" type="submit">Entrar</button>
    </form></main>`, status);
}

function country(code) {
  return code ? countries.of(code) : 'Sin datos';
}

function table(title, rows, label, unit = 'Vistas') {
  return `<div class="data"><h3>${title}</h3>${rows.length ? `<table><thead><tr><th scope="col">Detalle</th><th scope="col">${unit}</th></tr></thead><tbody>${rows.map(row =>
    `<tr><td>${escape(label(row))}</td><td>${formatNumber.format(row.total)}</td></tr>`).join('')}</tbody></table>` : '<p class="empty">Sin datos en este período.</p>'}</div>`;
}

function viewBreakdown(countryRows, cities, devices, sources) {
  return `<div class="tables">
    ${table('Países', countryRows, row => country(row.country))}
    ${table('Ciudades y regiones', cities, row => [row.city, row.region !== row.city ? row.region : '', row.country && country(row.country)].filter(Boolean).join(', ') || 'Sin datos')}
    ${table('Dispositivos', devices, row => row.device)}
    ${table('Procedencia', sources, row => row.source)}
  </div>`;
}

function timeline(rows) {
  const events = new Map();
  for (const { day, event, total } of rows) {
    if (!events.has(day)) events.set(day, {});
    events.get(day)[event] = total;
  }
  return `<div class="scroll data">${events.size ? `<table class="wide"><thead><tr><th scope="col">Fecha</th><th scope="col">Vistas del sitio</th><th scope="col">Vistas del juego</th><th scope="col">Partidas</th></tr></thead><tbody>${Array.from(events, ([day, counts]) =>
    `<tr><td>${dateLabel.format(new Date(`${day}T00:00:00Z`))}</td><td>${formatNumber.format(counts.site_view || 0)}</td><td>${formatNumber.format(counts.game_view || 0)}</td><td>${formatNumber.format(counts.game_start || 0)}</td></tr>`).join('')}</tbody></table>` : '<p class="empty">Sin datos en este período.</p>'}</div>`;
}

export function dashboard(days, [totals, daily, siteCountries, siteCities, siteDevices, siteSources, gameCountries, gameCities, gameDevices, gameSources, players, stages]) {
  const counts = Object.fromEntries(totals.map(row => [row.event, row.total]));
  const metric = (label, key) => `<div class="metric"><span>${label}</span><strong>${formatNumber.format(counts[key] || 0)}</strong></div>`;
  const names = { erik: 'Erik', grillo: 'Javier', rey: 'Rey', ricky: 'Ricky' };
  return document('Estadísticas · RUMOR', `<main><header><h1>Estadísticas</h1><form action="/estadisticas/salir" method="post"><button type="submit">Cerrar sesión</button></form></header>
    <nav aria-label="Período y secciones">
      ${[7, 30, 90].map(n => `<a href="?dias=${n}"${n === days ? ' aria-current="true"' : ''}>${n} días</a>`).join('')}
      <a href="#sitio">Sitio</a><a href="#juego">Videojuego</a>
    </nav>
    <p class="muted">Recuentos agregados por día en horario de Chile. Una vista es una carga de página. La ubicación es aproximada.</p>
    <section id="sitio"><h2>Sitio</h2><div class="metrics">
      ${metric('Vistas', 'site_view')}${metric('Clics al videojuego', 'game_click')}${metric('Clics al dossier', 'dossier_click')}${metric('Clics a plataformas musicales', 'music_click')}
    </div>${viewBreakdown(siteCountries, siteCities, siteDevices, siteSources)}</section>
    <section id="juego"><h2>Videojuego</h2><div class="metrics">
      ${metric('Vistas', 'game_view')}${metric('Partidas iniciadas', 'game_start')}${metric('Victorias', 'game_win')}${metric('Pantallas de derrota', 'game_over')}
    </div>${viewBreakdown(gameCountries, gameCities, gameDevices, gameSources)}
    <div class="tables">${table('Personajes elegidos', players, row => names[row.character] || 'Sin datos', 'Partidas')}${table('Etapas alcanzadas', stages, row => `Etapa ${row.stage}`, 'Partidas')}</div></section>
    <section><h2>Actividad por día</h2>${timeline(daily)}</section>
  </main>`, 200);
}
