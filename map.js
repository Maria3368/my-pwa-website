if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
  navigator.serviceWorker.register('/sw.js').catch(()=>{});
}

if ('serviceWorker' in navigator) {
  try { navigator.serviceWorker.register('sw.js').catch(()=>{}); } catch(e) {}
}

function addVisitedPlaceToStorage(id) {
  if (!id) return;
  try {
    const raw = localStorage.getItem('visited_places');
    let arr = [];
    if (raw) {
      arr = JSON.parse(raw);
      if (!Array.isArray(arr)) arr = [];
    }
    if (!arr.includes(id)) {
      arr.push(id);
      localStorage.setItem('visited_places', JSON.stringify(arr));
    }
    localStorage.setItem('visited_' + id, 'true');
    try { localStorage.setItem('visited_updated_at', Date.now()); } catch(e) {}
  } catch (e) {
    console.error('Failed to update visited_places', e);
  }
}

document.addEventListener('DOMContentLoaded', () => {
  const mapEl = document.getElementById('map');
  if (!mapEl) { console.error('#map element not found'); return; }


  // ensure map resizes correctly on window resize / orientation change
  function refreshMapSize() {
    try {
      if (map && map.invalidateSize) {
        map.invalidateSize({ debounce: true });
      }
    } catch (e) { /* ignore */ }
  }
  let resizeTimeout = null;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimeout);
    resizeTimeout = setTimeout(refreshMapSize, 150);
  });
  
  window.addEventListener('orientationchange', () => {
    setTimeout(refreshMapSize, 300);
  });

  const map = L.map('map').setView([51.4416, 5.4697], 14);
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '&copy; OpenStreetMap contributors'
  }).addTo(map);

  map.locate({ setView: false, maxZoom: 16 });
  map.on('locationfound', e => L.marker(e.latlng).addTo(map).bindPopup('You are here!'));

   const installations = [
    { name: 'The First GLOW',  
      displayName: 'The First Glow',
        artist: 'Maincourse (Michel Suk)', 
        description: ' A huge projection-mapping show on the City Hall façade. It takes the visitor on a journey from the Big Bang, through the birth of life, the rise of humans, and the discovery of fire, representing the very first light sources before electricity.The show is accompanied by a 360° soundscape that completely surrounds the audience.', 
        lat: 51.4355, lng: 5.4809, 
        image: 'first glow.jpg' },

    { name: 'Lempke', 
      displayName: 'Lempke – Dance of the Light Bulbs',
        artist: 'Captain Energy(Jan Fabel, Pim Rongen, Erwin Steijlen)',
        description: 'A dynamic projection mapping piece that brings Eindhoven’s historic light-bulb heritage back to life. Light bulbs (“lempkes”) appear, flicker, pulse and dance across the old Philips Lichttoren building.Celebrates 20 years of GLOW and Eindhoven’s history as the “City of Light.”', 
        lat: 51.44, lng: 5.479, 
        image: 'Lempke.jpg' },
    
    { name: 'Sunflowers for Van Gogh', 
      displayName: 'Sunflowers for Van Gogh',
        artist: 'Hugo Vrijdag', 
        description: 'A glowing field of sunflower-shaped lanterns, inspired by Van Gogh. All flowers appear to be the same size from far away thanks to a perspective illusion. Up close, the flowers vary in size, just like real sunflowers do. Each flower is illuminated from within by a warm LED light, creating a magical atmosphere that invites visitors to walk among them and experience the beauty of Van Gogh’s art in a new way.', 
        lat: 51.43, lng: 5.479, 
        image: 'sunflower.jpg' },
    
    { name: 'FACES – Connecting People', 
      displayName: 'FACES – Connecting People',
        artist: 'Onda Studio, ASML & community partners', 
        description: 'An interactive installation where visitors can take selfies and see their faces projected onto giant illuminated spheres and the church façade.Symbolizes diversity, community, and how technology connects people.', 
        lat: 51.44 , lng: 5.49 , 
        image: 'faces.jpg' },
    
    { name: 'Renaissance Tunnel', 
      displayName: 'Renaissance Tunnel',
        artist: 'Luminarie De Cagna', 
        description: 'A cathedral-like light tunnel made of thousands of LED arcs, inspired by Renaissance church architecture.One of the most photogenic and atmospheric installations of the year.', 
        lat: 51.44, lng: 5.478, 
        image: 'Renaissance tunnel.jpg' },

    { name: 'Perception (IGNITE)', 
      displayName: 'Perception (IGNITE)',
        artist: 'Student team IGNITE (TU/e)', 
        description: 'A multi-sensory artwork designed especially for visually impaired visitors.Instead of focusing only on light, it uses warmth, sound, and vibrations to let people “feel” the artwork.', 
        lat: 51.43, lng: 5.48, 
        image: 'Perception.jpg' },

    { name: 'Dream Town', 
      displayName: 'Dream Town',
        artist: 'Hugo Vrijdag + GLOW Kids', 
        description: 'Children design their own “ideal city,” which is transformed into bright, playful light sculptures.Represents imagination, innocence, and the future of urban life.', 
        lat: 51.448, lng: 5.48, 
        image: 'dream town.jpg' },

    { name: 'Circular Chandelier (Chandelier of Connection)', 
      displayName: 'Circular Chandelier (Chandelier of Connection)',
        artist: 'Van Pet naar Pret & Signify', 
        description: 'A massive circular chandelier built from recycled PET bottles.Symbolizes sustainability, circular economy, and collaboration.Expected to break a world record for size.', 
        lat: 51.444, lng: 5.483, 
        image: 'Circular Chandelier.jpg' }
  ];

  const sidebar = document.getElementById('sidebar');
  const placeName = document.getElementById('place-name');
  const artist = document.getElementById('artist');
  const placeImg = document.getElementById('place-img');
  const description = document.getElementById('description');
  const navigateBtn = document.getElementById('navigate-btn');
  const beenBtn = document.getElementById('been-here-btn');
  const audioEl = document.getElementById('audio-guide');

  let currentPlaceId = null;

  function updateVisitedButton() {
    if (!currentPlaceId || !beenBtn) return;
    const key = 'visited_' + currentPlaceId;
    if (localStorage.getItem(key) === 'true') {
      beenBtn.textContent = '✓ Visited'; beenBtn.disabled = true;
    } else {
      beenBtn.textContent = "✓ I've been here!"; beenBtn.disabled = false;
    }
  }

  function stopAndResetAudio() {
    if (!audioEl) return;
    audioEl.pause();
    audioEl.currentTime = 0;
    audioEl.removeAttribute('src');
    audioEl.load();
  }

  function openInstallation(item) {
    if (sidebar) sidebar.style.display = 'block';
    if (placeName) placeName.textContent = item.displayName || item.id || item.name;
    if (artist) artist.textContent = 'By: ' + (item.artist || '');
    if (placeImg) placeImg.src = item.image || '';
    if (description) description.textContent = item.description || '';
    if (navigateBtn) navigateBtn.href = `https://www.google.com/maps/dir/?api=1&destination=${item.lat},${item.lng}`;

    currentPlaceId = item.id || item.name;
    updateVisitedButton();
    map.setView([item.lat, item.lng], 16);
    location.hash = encodeURIComponent(currentPlaceId);

    // audio: prefer explicit path, else audio/<id>.webm
    if (audioEl) {
      const src = (item.audio && (item.audio.en || item.audio)) || `audio/${encodeURIComponent(currentPlaceId)}.webm`;
      audioEl.src = src;
      audioEl.load();
      audioEl.play().catch(()=>{ /* autoplay blocked */ });
    }

    setTimeout(() => { if (map && map.invalidateSize) map.invalidateSize(); }, 150);
  }

  // add markers
  installations.forEach(item => {
    const m = L.marker([item.lat, item.lng]).addTo(map);
    m.bindTooltip(item.displayName || item.id);
    m.on('click', () => openInstallation(item));
  });

  function loadFromHash() {
    const raw = decodeURIComponent((location.hash || '').replace('#',''));
    if (!raw) return;
    const norm = s => (s||'').toString().toLowerCase().replace(/[\s_–—-]+/g,'').replace(/[^\w]/g,'');
    let item = installations.find(x => x.id === raw);
    if (!item) item = installations.find(x => norm(x.displayName) === norm(raw) || norm(x.id) === norm(raw) || norm(x.name) === norm(raw));
    if (item) openInstallation(item);
  }

  window.addEventListener('load', loadFromHash);
  window.addEventListener('hashchange', loadFromHash);

  if (beenBtn) {
    beenBtn.addEventListener('click', () => {
      if (!currentPlaceId) return;
      addVisitedPlaceToStorage(currentPlaceId);
      updateVisitedButton();
      beenBtn.textContent = '✓ Visited';
      beenBtn.disabled = true;
    });
  }

  window.addEventListener('beforeunload', () => { stopAndResetAudio(); });

  loadFromHash();
});

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('/sw.js')
    .then(() => console.log("Service Worker registered"))
    .catch(err => console.log("SW error:", err));
}
