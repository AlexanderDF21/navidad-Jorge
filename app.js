const $ = (s) => document.querySelector(s);
const music = $('#bgMusic');
let db;

function showPage(page) {
  const coverEl = $('#coverPage');
  const memoriesEl = $('#memoriesPage');
  if (!coverEl || !memoriesEl) return;

  const cover = page === 'cover';
  coverEl.classList.toggle('active', cover);
  memoriesEl.classList.toggle('active', !cover);
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

$('#brandHome')?.addEventListener('click', (e) => {
  if ($('#coverPage')) {
    e.preventDefault();
    showPage('cover');
  }
});
$('#enterMemories')?.addEventListener('click', () => showPage('memories'));

// Autoplay de música con reintento en la primera interacción
async function tryAutoplay() {
  const audio = document.getElementById('bgMusic');
  if (!audio) return;
  if (!audio.paused) return; // Ya está sonando: no tocar ni reiniciar
  try {
    await audio.play();
  } catch (e) {
    /* Bloqueo de autoplay hasta la primera interacción. */
  }
}

function showPage(page) {
  const coverEl = $('#coverPage');
  const memoriesEl = $('#memoriesPage');
  if (!coverEl || !memoriesEl) return;

  const cover = page === 'cover';
  coverEl.classList.toggle('active', cover);
  memoriesEl.classList.toggle('active', !cover);
  window.scrollTo({ top: 0, behavior: 'smooth' });
}
function openEditor() {
  const panel = $('#editorPanel');
  if (!panel) return;
  panel.hidden = false;
  panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
}
$('#editToggle')?.addEventListener('click', openEditor);
$('#closeEditor')?.addEventListener('click', () => {
  const panel = $('#editorPanel');
  if (panel) panel.hidden = true;
});


$('#settingsForm')?.addEventListener('submit', (e) => {
  e.preventDefault();
  const data = {
    name: ($('#nameInput')?.value || '').trim() || '[Nombre]',
    subtitle: ($('#subtitleInput')?.value || '').trim() || 'Los buenos momentos no entienden de distancias.'
  };
  localStorage.setItem('christmasSettings', JSON.stringify(data));
  if ($('#heroName')) $('#heroName').textContent = data.name;
  if ($('#heroSubtitle')) $('#heroSubtitle').textContent = data.subtitle;
  alert('Portada actualizada en este navegador.');
});

// IndexedDB para archivos agregados desde el editor (si existe)
function openDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open('ChristmasMemoriesDB', 1);
    req.onupgradeneeded = () => {
      const d = req.result;
      if (!d.objectStoreNames.contains('media')) {
        d.createObjectStore('media', { keyPath: 'id', autoIncrement: true });
      }
    };
    req.onsuccess = () => {
      db = req.result;
      resolve(db);
    };
    req.onerror = () => reject(req.error);
  });
}

function storeMedia(record) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction('media', 'readwrite');
    tx.objectStore('media').add(record);
    tx.oncomplete = resolve;
    tx.onerror = () => reject(tx.error);
  });
}

function getAllMedia() {
  return new Promise((resolve, reject) => {
    const req = db.transaction('media', 'readonly').objectStore('media').getAll();
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function deleteMedia(id) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction('media', 'readwrite');
    tx.objectStore('media').delete(id);
    tx.oncomplete = resolve;
    tx.onerror = () => reject(tx.error);
  });
}

let objectUrls = [];
function clearObjectUrls() {
  objectUrls.forEach(URL.revokeObjectURL);
  objectUrls = [];
}

function addEmpty(container, icon, title, description) {
  if (!container) return;
  container.innerHTML = `<div class="empty-state"><span>${icon}</span><b>${title}</b><p>${description}</p></div>`;
}

async function renderMedia() {
  const photoGrid = $('#photoGrid');
  const videoGrid = $('#videoGrid');
  if (!photoGrid && !videoGrid) return;

  clearObjectUrls();
  const records = await getAllMedia();
  const photos = records.filter((x) => x.type === 'photo');
  const videos = records.filter((x) => x.type === 'video');

  // Respeta el collage estático del HTML si no hay fotos nuevas en IndexedDB
  const hasStaticCollage = photoGrid && photoGrid.querySelector('.collage-item');
  if (photoGrid && (!hasStaticCollage || photos.length > 0)) {
    if (photos.length > 0) {
      photos.forEach((item, index) => {
        const url = URL.createObjectURL(item.blob);
        objectUrls.push(url);
        const card = document.createElement('article');
        card.className = 'collage-item';
        card.style.setProperty('--tilt', `${(index % 2 ? 1 : -1) * 1.1}deg`);

        const img = document.createElement('img');
        img.src = url;
        img.alt = item.caption || 'Fotografía de recuerdo';

        const caption = document.createElement('div');
        caption.className = 'card-caption';
        caption.textContent = item.caption || item.name;

        const remove = document.createElement('button');
        remove.className = 'text-button';
        remove.textContent = 'Eliminar';
        remove.addEventListener('click', async () => {
          if (confirm('¿Eliminar este archivo?')) {
            await deleteMedia(item.id);
            renderMedia();
          }
        });

        card.append(img, caption, remove);
        photoGrid.append(card);
      });
    } else if (!hasStaticCollage) {
      addEmpty(photoGrid, '📸', '¡Aquí empiezan los recuerdos!', 'Abre “Editar recuerdos” para agregar fotografías.');
    }
  }

  // Respeta el video estático del HTML si no hay videos guardados en IndexedDB
  if (videoGrid) {
    const hasStaticVideos = videoGrid.querySelector('.video-card, video');
    if (videos.length > 0) {
      videoGrid.innerHTML = '';
      videos.forEach((item) => {
        const url = URL.createObjectURL(item.blob);
        objectUrls.push(url);
        const card = document.createElement('article');
        card.className = 'video-card';

        const video = document.createElement('video');
        video.src = url;
        video.controls = true;
        video.preload = 'metadata';

        const caption = document.createElement('div');
        caption.className = 'video-caption';
        caption.textContent = item.caption || item.name;

        const remove = document.createElement('button');
        remove.className = 'text-button';
        remove.textContent = 'Eliminar';
        remove.addEventListener('click', async () => {
          if (confirm('¿Eliminar este video?')) {
            await deleteMedia(item.id);
            renderMedia();
          }
        });

        card.append(video, caption, remove);
        videoGrid.append(card);
      });
    } else if (!hasStaticVideos) {
      videoGrid.innerHTML = '';
      addEmpty(videoGrid, '🎥', 'Los saludos están por llegar', 'Agrega videos de amigos, compañeros y familiares.');
    }
  }
}

$('#mediaForm')?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const files = [...($('#mediaFiles')?.files || [])];
  if (!files.length) {
    alert('Selecciona al menos un archivo.');
    return;
  }
  const type = $('#mediaType')?.value || 'photo';
  for (const file of files) {
    if (type === 'photo' && !file.type.startsWith('image/')) continue;
    if (type === 'video' && !file.type.startsWith('video/')) continue;
    await storeMedia({
      type,
      name: file.name,
      caption: ($('#mediaCaption')?.value || '').trim(),
      blob: file,
      createdAt: Date.now()
    });
  }
  if ($('#mediaFiles')) $('#mediaFiles').value = '';
  if ($('#mediaCaption')) $('#mediaCaption').value = '';
  await renderMedia();
  alert('Archivos agregados. Se conservarán en este navegador.');
});

$('#mediaType')?.addEventListener('change', () => {
  if ($('#mediaFiles')) {
    $('#mediaFiles').accept = $('#mediaType').value === 'photo' ? 'image/*' : 'video/*';
  }
});

function loadGreetings() {
  const grid = $('#greetingGrid');
  if (!grid) return;
  const items = JSON.parse(localStorage.getItem('christmasGreetings') || '[]');
  const hasStaticGreetings = grid.querySelector('.greeting-card');

  if (items.length > 0) {
    grid.innerHTML = '';
    items.forEach((item, index) => {
      const card = document.createElement('article');
      card.className = 'greeting-card';
      const p = document.createElement('p');
      p.textContent = item.message;
      const b = document.createElement('b');
      b.textContent = '— ' + item.sender;
      const del = document.createElement('button');
      del.className = 'text-button';
      del.textContent = 'Eliminar';
      del.addEventListener('click', () => {
        if (confirm('¿Eliminar este saludo?')) {
          items.splice(index, 1);
          localStorage.setItem('christmasGreetings', JSON.stringify(items));
          loadGreetings();
        }
      });
      card.append(p, b, del);
      grid.append(card);
    });
  } else if (!hasStaticGreetings) {
    grid.innerHTML = '';
    addEmpty(grid, '💌', 'Un espacio para tus palabras', 'Agrega mensajes especiales desde “Editar recuerdos”.');
  }
}

$('#greetingForm')?.addEventListener('submit', (e) => {
  e.preventDefault();
  const items = JSON.parse(localStorage.getItem('christmasGreetings') || '[]');
  items.unshift({
    sender: ($('#senderInput')?.value || '').trim(),
    message: ($('#greetingInput')?.value || '').trim()
  });
  localStorage.setItem('christmasGreetings', JSON.stringify(items));
  $('#greetingForm').reset();
  loadGreetings();
  alert('Saludo publicado en este navegador.');
});

if ($('#photoGrid') || $('#videoGrid')) {
  openDB()
    .then(() => {
      renderMedia();
      loadGreetings();
    })
    .catch((err) => console.error('No se pudo abrir el almacenamiento local:', err));
} else {
  loadGreetings();
}

// --- CARRUSEL AUTOMÁTICO + VISTA PREVIA DE FOTOS + SINCRONÍA CON VIDEO ---
document.addEventListener('DOMContentLoaded', () => {
  const track = document.getElementById('carouselTrack');
  const dotsContainer = document.getElementById('carouselDots');
  const wrapper = document.getElementById('carouselWrapper');
  const prevBtn = document.getElementById('prevSlide');
  const nextBtn = document.getElementById('nextSlide');

  const lightbox = document.getElementById('photoLightbox');
  const lightboxImg = document.getElementById('lightboxImg');
  const lightboxCaption = document.getElementById('lightboxCaption');
  const lightboxClose = document.getElementById('lightboxClose');

  const bgMusic = document.getElementById('bgMusic');
  let pausedByVideo = false;
  let activeVideo = null;

  let autoPlayTimer = null;
  const AUTO_DELAY = 4000;

  async function resumeMusicIfNeeded() {
    if (!bgMusic || !pausedByVideo || activeVideo) return;
    pausedByVideo = false;
    if (bgMusic.paused) {
      try {
        await bgMusic.play();
      } catch (e) {
        /* Si el navegador bloquea la reanudación automática, espera interacción. */
      }
    }
  }

  document.addEventListener('play', (e) => {
    const videoEl = e.target;
    if (!(videoEl instanceof HTMLVideoElement) || !bgMusic) return;
    activeVideo = videoEl;
    if (!bgMusic.paused) {
      bgMusic.pause();
      pausedByVideo = true;
    }
  }, true);

  document.addEventListener('pause', (e) => {
    const videoEl = e.target;
    if (!(videoEl instanceof HTMLVideoElement)) return;
    if (activeVideo === videoEl) {
      activeVideo = null;
      if (videoEl.currentTime > 0 && !videoEl.ended) {
        resumeMusicIfNeeded();
      }
    }
  }, true);

  document.addEventListener('ended', (e) => {
    const videoEl = e.target;
    if (!(videoEl instanceof HTMLVideoElement)) return;
    if (activeVideo === videoEl) {
      activeVideo = null;
      resumeMusicIfNeeded();
    }
  }, true);

  function openLightbox(imgEl) {
    if (!lightbox || !lightboxImg || !imgEl) return;
    stopAutoPlay();
    lightboxImg.src = imgEl.currentSrc || imgEl.src;
    lightboxImg.alt = imgEl.alt || 'Vista previa';

    const slideCaption = imgEl.closest('.carousel-slide')?.querySelector('.carousel-caption')?.textContent?.trim();
    const cardCaption = imgEl.closest('.collage-item, .photo-card')?.querySelector('.card-caption')?.textContent?.trim();
    const text = slideCaption || cardCaption || imgEl.alt || '';

    if (lightboxCaption) {
      lightboxCaption.textContent = text;
      lightboxCaption.style.display = text ? 'block' : 'none';
    }
    lightbox.hidden = false;
  }

  function closeLightbox() {
    if (!lightbox || !lightboxImg) return;
    lightbox.hidden = true;
    lightboxImg.src = '';
    startAutoPlay();
  }

  lightboxClose?.addEventListener('click', closeLightbox);
  lightbox?.addEventListener('click', (e) => {
    if (e.target === lightbox) closeLightbox();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && lightbox && !lightbox.hidden) closeLightbox();
  });

  document.addEventListener('click', (e) => {
    const img = e.target.closest('.carousel-slide img, .collage-item img, .photo-card img');
    if (img) {
      openLightbox(img);
    }
  });

  if (!track || !wrapper) return;

  const slides = Array.from(track.querySelectorAll('.carousel-slide'));
  if (slides.length === 0) {
    wrapper.style.display = 'none';
    return;
  }

  let currentIndex = 0;

  slides.forEach((slide) => {
    slide.style.flex = '0 0 100%';
    slide.style.minWidth = '100%';
  });

  if (dotsContainer) {
    dotsContainer.innerHTML = '';
    slides.forEach((_, idx) => {
      const dot = document.createElement('span');
      if (idx === 0) dot.classList.add('active');
      dot.addEventListener('click', () => {
        goToSlide(idx);
        restartAutoPlay();
      });
      dotsContainer.appendChild(dot);
    });
  }

  function goToSlide(index) {
    currentIndex = (index + slides.length) % slides.length;
    track.style.transform = `translateX(-${currentIndex * 100}%)`;
    if (dotsContainer) {
      dotsContainer.querySelectorAll('span').forEach((dot, i) => {
        dot.classList.toggle('active', i === currentIndex);
      });
    }
  }

  function startAutoPlay() {
    stopAutoPlay();
    if (slides.length > 1) {
      autoPlayTimer = setInterval(() => {
        goToSlide(currentIndex + 1);
      }, AUTO_DELAY);
    }
  }

  function stopAutoPlay() {
    if (autoPlayTimer) {
      clearInterval(autoPlayTimer);
      autoPlayTimer = null;
    }
  }

  function restartAutoPlay() {
    startAutoPlay();
  }

  prevBtn?.addEventListener('click', (e) => {
    e.preventDefault();
    goToSlide(currentIndex - 1);
    restartAutoPlay();
  });

  nextBtn?.addEventListener('click', (e) => {
    e.preventDefault();
    goToSlide(currentIndex + 1);
    restartAutoPlay();
  });

  wrapper.addEventListener('mouseenter', stopAutoPlay);
  wrapper.addEventListener('mouseleave', () => {
    if (!lightbox || lightbox.hidden) startAutoPlay();
  });

  goToSlide(0);
  startAutoPlay();
});