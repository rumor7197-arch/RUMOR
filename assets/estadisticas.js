(() => {
    const game = /^\/videojuego(?:\/|$)/.test(location.pathname);
    const page = game ? 'game_view' : 'site_view';
    const endpoint = '/estadisticas/evento';

    function send(event, fields = {}) {
        const body = new URLSearchParams({ event, ...fields });
        try { if (navigator.sendBeacon?.(endpoint, body)) return; } catch {}
        fetch(endpoint, { method: 'POST', body, keepalive: true }).catch(() => {});
    }

    if (document.visibilityState === 'prerender') return;
    let referrer = '';
    try { referrer = new URL(document.referrer).hostname; } catch {}
    send(page, { referrer });

    if (game) {
        window.rumorGameStats = send;
        return;
    }

    document.addEventListener('click', event => {
        const link = event.target.closest?.('a[href]');
        if (link?.pathname === '/videojuego') send('game_click');
        if (link?.pathname === '/assets/rumor-dossier.pdf') send('dossier_click');
        if (link?.hostname === 'open.spotify.com' || link?.hostname === 'music.youtube.com') send('music_click');
    }, { passive: true });
})();
