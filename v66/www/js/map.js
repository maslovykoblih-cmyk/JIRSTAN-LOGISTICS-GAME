let leafletMap = null;
let vehicleMarkers = new Map();
let vehiclePolylines = new Map();
let vehicleLightCones = new Map();
let vipOfferMarkers = new Map();

// --- Kreslená mapa: obrysy států uložené ve hře, takže funguje i bez internetu ---
// Leží i pod satelitními dlaždicemi. Než se stáhnou, je vidět pevnina místo prázdných čtverců.
const DRAWN_MAP = 'Kreslená mapa', MAP_CHOICE_KEY = 'jirstan_mapa';

function createDrawnMap(map) {
    map.createPane('podklad').style.zIndex = 150; // dlaždice mají 200
    const layer = L.layerGroup([], { attribution: 'Natural Earth' });
    layer.on('add', () => map.getContainer().classList.add('map-drawn'));
    layer.on('remove', () => map.getContainer().classList.remove('map-drawn'));
    const draw = () => {
        const { arcs, land } = window.JIRSTAN_MAPA;
        const points = arcs.map(a => { const p = []; for (let i = 0, x = 0, y = 0; i < a.length; i += 2) p.push([(y += a[i + 1]) / 100, (x += a[i]) / 100]); return p; });
        const ring = ids => ids.flatMap(i => i < 0 ? points[~i].slice().reverse() : points[i]);
        L.polygon(land.map(p => p.map(ring)), { renderer: L.canvas({ pane: 'podklad', padding: 0.5 }), pane: 'podklad', interactive: false, color: '#5b6bb0', weight: 1, fillColor: '#222d63', fillOpacity: 1 }).addTo(map);
    };
    if (window.JIRSTAN_MAPA) draw();
    else {
        const script = document.createElement('script');
        script.src = 'lib/mapa.js';
        script.onload = draw;
        document.head.appendChild(script);
    }
    return layer;
}

// Satelitní podklady jdou z internetu. Když nejsou, hra sama přepne na kreslenou mapu a po připojení se vrátí.
function startBaseMap(baseMaps) {
    let choice = null, current = null, failed = 0, switching = false;
    try { choice = localStorage.getItem(MAP_CHOICE_KEY); } catch(e) {}
    if (!baseMaps[choice]) choice = map3d.why ? DRAWN_MAP : Object.keys(baseMaps)[0]; // zařízení, které nestíhá 3D, dostane nejlehčí mapu
    const show = name => {
        if (name === current) return;
        switching = true;
        if (current) leafletMap.removeLayer(baseMaps[current]);
        baseMaps[name].addTo(leafletMap);
        switching = false;
        current = name;
        failed = 0;
    };
    Object.keys(baseMaps).filter(n => n !== DRAWN_MAP).forEach(n => baseMaps[n]
        .on('tileload', () => { failed = -Infinity; })
        .on('tileerror', () => { if (current === n && ++failed >= 4) show(DRAWN_MAP); }));
    leafletMap.on('baselayerchange', e => {
        if (switching) return;
        current = choice = e.name;
        failed = 0;
        try { localStorage.setItem(MAP_CHOICE_KEY, choice); } catch(x) {}
    });
    window.addEventListener('offline', () => show(DRAWN_MAP));
    window.addEventListener('online', () => show(choice));
    show(navigator.onLine === false ? DRAWN_MAP : choice);
}

function initMap() {
    if (leafletMap) return;
    const container = document.getElementById('gameMap');
    if (!container) return;
    
    const baseMaps = {
        "Satelitní mapa": L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
            maxZoom: 18, keepBuffer: 4,
            attribution: 'Tiles &copy; Esri'
        }),
        "Standardní mapa": L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
            maxZoom: 18, keepBuffer: 4,
            attribution: '&copy; CartoDB'
        })
    };
    
    leafletMap = L.map('gameMap', { zoomControl: false, minZoom: 3, maxZoom: 18 }).setView([50, 10], 4);
    baseMaps[DRAWN_MAP] = createDrawnMap(leafletMap);
    startBaseMap(baseMaps);
    L.control.zoom({ zoomInTitle: 'Přiblížit', zoomOutTitle: 'Oddálit' }).addTo(leafletMap);
    const layers = L.control.layers(baseMaps).addTo(leafletMap), key = layers.getContainer && layers.getContainer().querySelector('a'); if (key) key.title = 'Druh mapy';
    
    // Center to Europe Control
    L.Control.Europe = L.Control.extend({
        onAdd: function(map) {
            const btn = L.DomUtil.create('button', 'map-reset-btn');
            btn.innerHTML = '🌍 EVROPA';
            btn.style.marginRight = '5px';
            btn.onclick = () => map.setView([50, 10], 4);
            return btn;
        }
    });
    leafletMap.addControl(new L.Control.Europe({ position: 'topleft' }));
    
    // Center to America Control
    L.Control.America = L.Control.extend({
        onAdd: function(map) {
            const btn = L.DomUtil.create('button', 'map-reset-btn');
            btn.innerHTML = '🇺🇸 AMERIKA';
            btn.onclick = () => map.setView([38, -97], 4);
            return btn;
        }
    });
    leafletMap.addControl(new L.Control.America({ position: 'topleft' }));
    
    // Draw city markers once
    if (typeof CITIES !== 'undefined') {
        for (let cityName in CITIES) {
            const city = CITIES[cityName];
            if (!city || typeof city.lat !== 'number' || typeof city.lng !== 'number' || isNaN(city.lat) || isNaN(city.lng)) continue;
            const badgeClass = city.isPort ? 'port' : (city.isAirport ? 'air' : '');
            const iconHtml = `<div class="city-node-badge ${badgeClass}">
                                <span class="city-dot"></span>
                                <span class="city-label">${cityName}</span>
                              </div>`;
            const icon = L.divIcon({ html: iconHtml, className: 'city-marker-icon', iconSize: [120, 30], iconAnchor: [60, 15] });
            L.marker([city.lat, city.lng], { icon }).addTo(leafletMap);
        }
    }
    
    // Draw Autodílna Jirstanov checkpoint on the map
    const zajezdIconHtml = `<div class="city-node-badge" style="border: 2px solid var(--purple); background:rgba(128,0,128,0.2)">
                              <span class="city-dot" style="background:var(--purple)"></span>
                              <span class="city-label" style="color:var(--purple); font-weight:bold">Dílna Jirstanov</span>
                            </div>`;
    const zajezdIcon = L.divIcon({ html: zajezdIconHtml, className: 'city-marker-icon', iconSize: [140, 30], iconAnchor: [70, 15] });
    L.marker([50.155, 14.162], { icon: zajezdIcon }).addTo(leafletMap).bindPopup("<b>Autodílna Jirstanov</b><br>Zde se odtahují a servisují porouchané stroje.");
    
    // Initialize Weather Overlay Canvas
    setTimeout(initWeatherOverlay, 100);
}

let weatherParticles = [];
function initWeatherOverlay() {
    const canvas = document.getElementById('weatherCanvas');
    if (!canvas || weatherParticles.length) return;
    const ctx = canvas.getContext('2d');
    
    function resizeCanvas() {
        const rect = canvas.getBoundingClientRect();
        canvas.width = rect.width;
        canvas.height = rect.height;
    }
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);
    
    class Particle {
        constructor() {
            this.reset();
        }
        reset() {
            this.x = Math.random() * canvas.width;
            this.y = Math.random() * -canvas.height;
            this.speed = 4 + Math.random() * 5;
            this.len = 5 + Math.random() * 10;
            this.size = 1 + Math.random() * 2;
            this.wind = -1 + Math.random() * 2;
        }
        update() {
            const w = state.weather || 'sun';
            if (w === 'rain') {
                this.y += this.speed * 1.5;
                this.x += this.wind + 1.2;
            } else if (w === 'snow') {
                this.y += this.speed * 0.45;
                this.x += Math.sin(this.y * 0.05) * 0.4 + this.wind;
            }
            if (this.y > canvas.height || this.x < 0 || this.x > canvas.width) {
                this.reset();
            }
        }
        draw() {
            const w = state.weather || 'sun';
            if (w === 'rain') {
                ctx.strokeStyle = 'rgba(174, 194, 224, 0.35)';
                ctx.lineWidth = this.size;
                ctx.beginPath();
                ctx.moveTo(this.x, this.y);
                ctx.lineTo(this.x + 1.2, this.y + this.len);
                ctx.stroke();
            } else if (w === 'snow') {
                ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
                ctx.beginPath();
                ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
                ctx.fill();
            }
        }
    }
    
    // Generate particles
    weatherParticles = [];
    for (let i = 0; i < 150; i++) {
        weatherParticles.push(new Particle());
    }
    
    let clean = true;
    function animate() {
        const w = state.weather || 'sun', dry = w === 'sun' || w === 'storm';
        if (!canvas.offsetParent || dry) { if (!clean) { ctx.clearRect(0, 0, canvas.width, canvas.height); clean = true; } return setTimeout(animate, 400); } // schovaná mapa ani slunečno nic nekreslí, stačí se občas podívat
        setTimeout(() => requestAnimationFrame(animate), 20); // 30 snímků za vteřinu stačí
        clean = false; ctx.clearRect(0, 0, canvas.width, canvas.height);
        
        if (canvas.width !== Math.floor(canvas.clientWidth) || canvas.height !== Math.floor(canvas.clientHeight)) resizeCanvas();
        
        weatherParticles.forEach(p => {
            p.update(); p.update(); // snímků je polovina, kapky padají stejně rychle
            p.draw();
        });
    }
    animate();
}

function fixMapSize() { 
    if (showMap3d()) return; // 3D stůl (map3d.js) se o velikost stará sám
    if (!leafletMap) {
        initMap();
    }
    if (leafletMap) {
        leafletMap.invalidateSize(); 
    }
}

// Ukáže vůz na obyčejné mapě (tlačítko Na mapě v seznamu jízd)
function showOnFlatMap(kind, id) {
    if (!leafletMap) return;
    renderMap();
    const list = kind === 'ship' ? state.ships : kind === 'plane' ? state.planes : state.vehicles, v = (list || []).find(x => String(x.id) === String(id)), marker = v && vehicleMarkers.get(v.id);
    if (!marker) return;
    document.getElementById('map-box').scrollIntoView({ block: 'center' });
    leafletMap.setView(marker.getLatLng(), Math.max(5, leafletMap.getZoom()));
    marker.openPopup();
}

function renderMap() { 
    if (!leafletMap) return;
    
    // Day/Night Map Toggle
    let isNight = state.hour >= 20 || state.hour < 6;
    let mapContainer = leafletMap.getContainer();
    if (mapContainer) {
        if (isNight) mapContainer.classList.add('map-night');
        else mapContainer.classList.remove('map-night');
    }
    
    let activeIds = new Set();
    let allActive = [];
    
    (state.vehicles || []).forEach(v => { if(v && v.job) allActive.push({...v, vCat: 'truck'}); });
    if (state.ships) state.ships.forEach(s => { if(s && s.job) allActive.push({...s, vCat: 'ship'}); });
    if (state.planes) state.planes.forEach(p => { if(p && p.job) allActive.push({...p, vCat: 'plane'}); });

    allActive.forEach(v => {
        if (!v || !v.job) return;
        activeIds.add(v.id);
        let startLoc = getTripStart(v, v.vCat);
        let endLoc = v.job.dest || 'Praha';
        let start = (typeof CITIES !== 'undefined' && CITIES[startLoc]) ? CITIES[startLoc] : ((typeof CITIES !== 'undefined' && CITIES['Praha']) ? CITIES['Praha'] : { lat: 50.0755, lng: 14.4378 });
        let end = (typeof CITIES !== 'undefined' && CITIES[endLoc]) ? CITIES[endLoc] : ((typeof CITIES !== 'undefined' && CITIES['Praha']) ? CITIES['Praha'] : { lat: 50.0755, lng: 14.4378 });
        
        if (start && end && typeof start.lat === 'number' && typeof start.lng === 'number' && typeof end.lat === 'number' && typeof end.lng === 'number' && !isNaN(start.lat) && !isNaN(start.lng) && !isNaN(end.lat) && !isNaN(end.lng)) {
            let rawProgress = (typeof v.progress === 'number' && !isNaN(v.progress)) ? v.progress : 0;
            let p = Math.max(0, Math.min(1, rawProgress / 100));
            let lat = start.lat + (end.lat - start.lat) * p;
            let lng = start.lng + (end.lng - start.lng) * p;

            if (isNaN(lat) || isNaN(lng)) return;

            let emoji = v.vCat === 'plane' ? '✈️' : (v.vCat === 'ship' ? '🚢' : '🚛');
            let color = v.vCat === 'plane' ? '#00e5ff' : (v.vCat === 'ship' ? '#0072ff' : (v.job.isBlackMarket ? '#ff2a55' : (v.job.isVIP ? '#ffc300' : '#ff9d00')));

            if (vehicleMarkers.has(v.id)) {
                let marker = vehicleMarkers.get(v.id);
                marker.setLatLng([lat, lng]);
                let popup = marker.getPopup();
                if (popup) {
                    popup.setContent(`<b>${v.model}</b><br>Trasa: ${startLoc} → ${endLoc}<br>Pokrok: ${Math.floor(rawProgress)}%`);
                }
            } else {
                let iconHtml = `<div class="vehicle-marker">${emoji}</div>`;
                let icon = L.divIcon({ html: iconHtml, className: 'vehicle-icon-wrapper', iconSize: [24, 24], iconAnchor: [12, 12] });
                let marker = L.marker([lat, lng], { icon }).addTo(leafletMap);
                marker.bindPopup(`<b>${v.model}</b><br>Trasa: ${startLoc} → ${endLoc}<br>Pokrok: ${Math.floor(rawProgress)}%`);
                vehicleMarkers.set(v.id, marker);

                let polyline = L.polyline([[start.lat, start.lng], [end.lat, end.lng]], {
                    color: color,
                    dashArray: v.vCat === 'plane' ? '2, 8' : '5, 5',
                    weight: v.job.isVIP ? 4 : (v.vCat === 'plane' ? 1.5 : 2)
                }).addTo(leafletMap);
                vehiclePolylines.set(v.id, polyline);
            }

            // NIGHT LIGHT CONES (HEADLIGHTS)
            if (isNight) {
                let dy = end.lat - start.lat;
                let dx = end.lng - start.lng;
                let angle = Math.atan2(dy, dx);
                let dist = v.vCat === 'plane' ? 0.9 : (v.vCat === 'ship' ? 0.6 : 0.3);
                let p1_lat = lat + dist * Math.sin(angle - 0.25);
                let p1_lng = lng + dist * Math.cos(angle - 0.25);
                let p2_lat = lat + dist * Math.sin(angle + 0.25);
                let p2_lng = lng + dist * Math.cos(angle + 0.25);

                if (!isNaN(p1_lat) && !isNaN(p1_lng) && !isNaN(p2_lat) && !isNaN(p2_lng)) {
                    if (vehicleLightCones.has(v.id)) {
                        let cone = vehicleLightCones.get(v.id);
                        cone.setLatLngs([[lat, lng], [p1_lat, p1_lng], [p2_lat, p2_lng]]);
                    } else {
                        let cone = L.polygon([[lat, lng], [p1_lat, p1_lng], [p2_lat, p2_lng]], {
                            color: 'rgba(255, 235, 59, 0.3)',
                            fillColor: 'rgba(255, 235, 59, 0.25)',
                            fillOpacity: 0.25,
                            stroke: false
                        }).addTo(leafletMap);
                        vehicleLightCones.set(v.id, cone);
                    }
                }
            } else {
                if (vehicleLightCones.has(v.id)) {
                    leafletMap.removeLayer(vehicleLightCones.get(v.id));
                    vehicleLightCones.delete(v.id);
                }
            }
        }
    });

    // Remove inactive layers
    for (let id of vehicleMarkers.keys()) {
        if (!activeIds.has(id)) {
            leafletMap.removeLayer(vehicleMarkers.get(id));
            vehicleMarkers.delete(id);
            if (vehiclePolylines.has(id)) {
                leafletMap.removeLayer(vehiclePolylines.get(id));
                vehiclePolylines.delete(id);
            }
            if (vehicleLightCones.has(id)) {
                leafletMap.removeLayer(vehicleLightCones.get(id));
                vehicleLightCones.delete(id);
            }
        }
    }

    // DRAW AVAILABLE VIP OFFERS ON MAP (GOLD STAR ICON)
    let activeVipIds = new Set();
    (state.offers || []).filter(o => o && o.isVIP).forEach(o => {
        let city = (o.dest && typeof CITIES !== 'undefined') ? CITIES[o.dest] : null;
        if (city && typeof city.lat === 'number' && typeof city.lng === 'number' && !isNaN(city.lat) && !isNaN(city.lng)) {
            let mLat = city.lat + 0.05;
            let mLng = city.lng - 0.05;
            if (isNaN(mLat) || isNaN(mLng)) return;
            activeVipIds.add(o.id);
            if (vipOfferMarkers.has(o.id)) {
                vipOfferMarkers.get(o.id).setLatLng([mLat, mLng]);
            } else {
                let iconHtml = `<div class="vip-map-marker" style="font-size:22px; filter:drop-shadow(0 0 5px gold); cursor:pointer; animation: pulse-glow-red 2s infinite;">⭐</div>`;
                let icon = L.divIcon({ html: iconHtml, className: 'vip-offer-wrapper', iconSize: [24, 24], iconAnchor: [12, 12] });
                let marker = L.marker([mLat, mLng], { icon }).addTo(leafletMap);
                marker.bindPopup(`
                    <div style="background:#0c0f1d; color:white; border:1px solid var(--gold); padding:8px; border-radius:6px; font-family:'Rajdhani';">
                        <b style="color:var(--gold); font-size:14px;">VIP nabídka</b><br>
                        Kam: <b>${o.dest}</b><br>
                        Náklad: <b>${o.cargo}</b><br>
                        Odměna: <b style="color:var(--gold)">${(o.pay||0).toLocaleString('cs-CZ')} Kč</b><br>
                        Typ: ${(o.type||'TRUCK').toUpperCase()}<br>
                        <button class="btn btn-teal btn-sm" style="margin-top:8px; font-size:11px;" onclick="takeJobModal(${o.id})">Přijmout</button>
                    </div>
                `);
                vipOfferMarkers.set(o.id, marker);
            }
        }
    });

    // Remove inactive VIP markers
    for (let id of vipOfferMarkers.keys()) {
        if (!activeVipIds.has(id)) {
            leafletMap.removeLayer(vipOfferMarkers.get(id));
            vipOfferMarkers.delete(id);
        }
    }
}

