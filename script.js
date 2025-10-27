// Sample campus data
const locations = [
  { id: "n1", name: "Main Gate", lat: 13.010087389267838, lng: 76.12177398596305, info: "Main administrative building" }, 
  { id: "n2", name: "Girls Hostel 1", lat: 13.010280987332001, lng: 76.1193725036395, info: "Girls hostel block 1" },
  { id: "n3", name: "Library", lat: 13.009533994253063, lng: 76.11977910702186, info: "Central library for all departments" },
  { id: "n4", name: "Boys Hostel", lat: 13.009167642851619, lng: 76.12019592581997, info: "Boys Hostel" },
  { id: "n5", name: "Girls Hostel 2", lat: 13.010482993835582, lng: 76.11806188955946, info: "Girls hostel block 2" }
];

// Simple connections between locations
const edges = [
  ["n1", "n2"],
  ["n2", "n3"],
  ["n1", "n4"],
  ["n1", "n3"],
  ["n3", "n5"],
  ["n2", "n5"]
];

// Initialize map (Google Satellite layer)
let map = L.map("map").setView([13.010233667613793, 76.12177398596305], 17);

L.tileLayer('https://mt1.google.com/vt/lyrs=s&x={x}&y={y}&z={z}', {
  maxZoom: 20,
  attribution: '© Google Maps'
}).addTo(map);

let markers = {};
let routeLine = null;

// Initialize map with markers and dropdowns
function init() {
  const startSel = document.getElementById("start");
  const endSel = document.getElementById("end");
  startSel.innerHTML = `<option value="">Start</option>`;
  endSel.innerHTML = `<option value="">End</option>`;

  locations.forEach(loc => {
    const marker = L.marker([loc.lat, loc.lng]).addTo(map).bindPopup(`<b>${loc.name}</b><br>${loc.info || ""}`);
    markers[loc.id] = marker;
    startSel.innerHTML += `<option value="${loc.id}">${loc.name}</option>`;
    endSel.innerHTML += `<option value="${loc.id}">${loc.name}</option>`;
  });
}

// Haversine formula to compute distance between two coordinates
function distance(lat1, lng1, lat2, lng2) {
  const R = 6371e3; // meters
  const φ1 = lat1 * Math.PI / 180;
  const φ2 = lat2 * Math.PI / 180;
  const Δφ = (lat2 - lat1) * Math.PI / 180;
  const Δλ = (lng2 - lng1) * Math.PI / 180;
  const a = Math.sin(Δφ / 2) ** 2 +
            Math.cos(φ1) * Math.cos(φ2) *
            Math.sin(Δλ / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

// Build adjacency list for graph
function buildGraph() {
  const adj = {};
  for (const [a, b] of edges) {
    const A = locations.find(l => l.id === a);
    const B = locations.find(l => l.id === b);
    const d = distance(A.lat, A.lng, B.lat, B.lng);
    if (!adj[a]) adj[a] = [];
    if (!adj[b]) adj[b] = [];
    adj[a].push({ id: b, dist: d });
    adj[b].push({ id: a, dist: d });
  }
  return adj;
}

// Dijkstra’s shortest path algorithm
function shortestPath(start, end) {
  const adj = buildGraph();
  const dist = {}, prev = {};
  const q = new Set(locations.map(l => l.id));

  locations.forEach(l => dist[l.id] = Infinity);
  dist[start] = 0;

  while (q.size > 0) {
    let u = null;
    for (const n of q) {
      if (u === null || dist[n] < dist[u]) u = n;
    }
    if (u === null) break;
    q.delete(u);

    if (u === end) break;

    for (const neighbor of (adj[u] || [])) {
      const alt = dist[u] + neighbor.dist;
      if (alt < dist[neighbor.id]) {
        dist[neighbor.id] = alt;
        prev[neighbor.id] = u;
      }
    }
  }

  const path = [];
  let u = end;
  while (u) {
    path.unshift(u);
    u = prev[u];
  }
  return path.length > 1 ? path : null;
}

// Draw the route line
function drawRoute(path) {
  if (routeLine) map.removeLayer(routeLine);
  const coords = path.map(id => {
    const n = locations.find(l => l.id === id);
    return [n.lat, n.lng];
  });
  routeLine = L.polyline(coords, { color: "blue", weight: 5 }).addTo(map);
  map.fitBounds(routeLine.getBounds());
}

// “Find Route” button click
document.getElementById("routeBtn").addEventListener("click", () => {
  const start = document.getElementById("start").value;
  const end = document.getElementById("end").value;
  if (!start || !end) return alert("Please select both start and end locations.");
  const path = shortestPath(start, end);
  if (!path) return alert("No route found!");
  drawRoute(path);
});

// Show user’s real location
document.getElementById("locateBtn").addEventListener("click", () => {
  if (!navigator.geolocation) {
    alert("Geolocation not supported!");
    return;
  }
  navigator.geolocation.getCurrentPosition(pos => {
    const { latitude, longitude } = pos.coords;
    L.circleMarker([latitude, longitude], { radius: 8, color: "red" })
      .addTo(map)
      .bindPopup("📍 You are here")
      .openPopup();
    map.setView([latitude, longitude], 18);
  }, err => alert("Unable to fetch location!"));
});

init();
