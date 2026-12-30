const dialog = document.querySelector('#photo-dialog');
const large = document.querySelector('#photo-large');

if (dialog && large && typeof dialog.showModal === 'function') {
    document.querySelectorAll('.gallery a').forEach(a => {
        a.addEventListener('click', e => {
            if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
            e.preventDefault();
            large.src = a.href;
            large.alt = a.querySelector('img')?.alt || '';
            dialog.showModal();
        });
    });

    dialog.addEventListener('click', e => {
        if (e.target === dialog) dialog.close();
    });
}

document.querySelectorAll('.product-form').forEach(form => {
    const select = form.querySelector('select');
    const link = form.querySelector('a');

    const update = () => {
        link.href = 'mailto:rumor7197@gmail.com?subject=' +
            encodeURIComponent(
                'Consulta polera ' + form.dataset.model +
                ' / talla ' + select.value
            );
    };

    select.addEventListener('change', update);
    update();
});

const demoToggle = document.querySelector('.demo-toggle');
const demoTracks = document.querySelector('#demo-tracks');

if (demoToggle && demoTracks) {
    demoToggle.addEventListener('click', () => {
        const expanded = demoToggle.getAttribute('aria-expanded') === 'true';
        demoToggle.setAttribute('aria-expanded', String(!expanded));
        demoTracks.hidden = expanded;
    });
}
const gamePreview = document.querySelector('.game-preview');

if (gamePreview && 'IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    let started = false;
    const observer = new IntersectionObserver(([entry]) => {
        if (entry.isIntersecting && !started) {
            started = true;
            gamePreview.play().catch(() => {});
        } else if (!entry.isIntersecting && started) {
            gamePreview.pause();
            observer.disconnect();
        }
    }, { threshold: 0.35 });

    observer.observe(gamePreview);
}
