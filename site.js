const radio = document.querySelector('#radio');
const track = document.querySelector('#track');
const status = document.querySelector('#radio-status');

function selectTrack(index, play) {
  track.selectedIndex = (index + track.length) % track.length;
  const number = String(track.selectedIndex + 1).padStart(2, '0');
  radio.src = '/assets/music/' + number + '.mp3';
  status.textContent = '';
  if (play) {
    radio.play().catch(error => {
      if (error.name !== 'AbortError') status.textContent = 'Pulsa reproducir para iniciar la canción.';
    });
  }
}

track.addEventListener('change', () => selectTrack(track.selectedIndex, !radio.paused));
document.querySelector('#prev').addEventListener('click', () => selectTrack(track.selectedIndex - 1, true));
document.querySelector('#next').addEventListener('click', () => selectTrack(track.selectedIndex + 1, true));
radio.addEventListener('ended', () => selectTrack(track.selectedIndex + 1, true));
radio.addEventListener('error', () => {
  status.textContent = 'No se pudo cargar la canción. Prueba otra pista o vuelve a intentarlo.';
});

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
