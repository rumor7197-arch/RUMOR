const gallery = document.querySelector('.gallery');
const galleryPhotos = Array.from(gallery?.querySelectorAll('a') ?? []);
const dialog = document.querySelector('#photo-dialog');
const large = document.querySelector('#photo-large');
const photoPosition = document.querySelector('#photo-position');

if (galleryPhotos.length && dialog && large && photoPosition && typeof dialog.showModal === 'function') {
    let currentIndex = 0;

    function loadPhoto(photo) {
        large.src = photo.href;
        large.alt = photo.querySelector('img').alt;
    }

    function showPhoto(index) {
        currentIndex = (index + galleryPhotos.length) % galleryPhotos.length;
        loadPhoto(galleryPhotos[currentIndex]);
        photoPosition.textContent = (currentIndex + 1) + ' / ' + galleryPhotos.length;
    }

    const productPhotos = document.querySelectorAll('.product-photo');

    [...galleryPhotos, ...productPhotos].forEach(photo => {
        photo.addEventListener('click', e => {
            if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
            e.preventDefault();
            const isProduct = photo.classList.contains('product-photo');
            dialog.classList.toggle('photo-dialog-product', isProduct);
            dialog.setAttribute('aria-label', isProduct ? 'Foto de la polera' : 'Galería de Rumor');
            if (isProduct) {
                loadPhoto(photo);
            } else {
                showPhoto(galleryPhotos.indexOf(photo));
            }
            dialog.showModal();
        });
    });

    document.querySelector('#photo-prev').addEventListener('click', () => showPhoto(currentIndex - 1));
    document.querySelector('#photo-next').addEventListener('click', () => showPhoto(currentIndex + 1));

    dialog.addEventListener('keydown', e => {
        if (dialog.classList.contains('photo-dialog-product')) return;
        if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
        e.preventDefault();
        showPhoto(currentIndex + (e.key === 'ArrowRight' ? 1 : -1));
    });

    dialog.addEventListener('click', e => {
        if (e.target === dialog) dialog.close();
    });
}

document.querySelectorAll('.product-form').forEach(form => {
    const select = form.querySelector('select');
    const link = form.querySelector('a');

    const update = () => {
        link.href = 'mailto:contacto@losrumor.cl?subject=' +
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
const gamePreview = document.querySelector('.game-preview-grid video');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

if (!reducedMotion && 'IntersectionObserver' in window) {
    const animationObserver = new IntersectionObserver((entries, observer) => {
        entries.forEach(({ target, isIntersecting }) => {
            if (!isIntersecting) return;
            observer.unobserve(target);
            if (target === gamePreview) {
                gamePreview.play().catch(() => {});
            } else {
                gallery.classList.add('gallery-animate');
            }
        });
    }, { threshold: 0.2 });

    if (gamePreview) animationObserver.observe(gamePreview);
    if (gallery) animationObserver.observe(gallery);
}

const gameLoadingScreen = document.querySelector('#game-loading');

if (gameLoadingScreen) {
    document.querySelectorAll('a[href="/videojuego"]').forEach(link => {
        link.addEventListener('click', e => {
            if (e.defaultPrevented || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
            e.preventDefault();
            if (!gameLoadingScreen.hidden) return;
            gameLoadingScreen.hidden = false;
            requestAnimationFrame(() => requestAnimationFrame(() => location.assign(link.href)));
        });
    });

    window.addEventListener('pageshow', () => { gameLoadingScreen.hidden = true; });
}
