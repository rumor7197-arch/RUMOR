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
const photo = document.querySelector('#photo-large');
document.querySelectorAll('.gallery a').forEach(link => {
  link.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    if (typeof dialog.showModal !== 'function') return;
    event.preventDefault();
    photo.src = link.href;
    photo.alt = link.querySelector('img').alt;
    dialog.showModal();
  });
});
dialog.addEventListener('click', event => {
  if (event.target === dialog) dialog.close();
});

document.querySelectorAll('.product-form').forEach(product => {
  const select = product.querySelector('select');
  const contact = product.querySelector('a');
  function updateContact() {
    const subject = 'Polera Rumor · ' + product.dataset.model + ' · talla ' + select.value;
    const body = 'Hola, quiero consultar el precio y la disponibilidad de la polera ' +
      product.dataset.model + ' en talla ' + select.value + '.';
    contact.href = 'mailto:rumor7197@gmail.com?subject=' + encodeURIComponent(subject) +
      '&body=' + encodeURIComponent(body);
  }
  select.addEventListener('change', updateContact);
  updateContact();
});
