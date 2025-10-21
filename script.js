// Multi Timezone Digital Clock
// - Renders clocks for selected IANA time zones
// - Persists the list to localStorage
// - Updates every second

const PRESETS = [
  "Local",
  "UTC",
  "America/New_York",
  "America/Los_Angeles",
  "America/Chicago",
  "America/Denver",
  "Europe/London",
  "Europe/Paris",
  "Europe/Berlin",
  "Asia/Tokyo",
  "Asia/Shanghai",
  "Asia/Hong_Kong",
  "Asia/Kolkata",
  "Australia/Sydney",
  "Pacific/Auckland"
];

const STORAGE_KEY = "multi-tz-clocks:v1";
const clocksEl = document.getElementById("clocks");
const zoneInput = document.getElementById("zone-input");
const addBtn = document.getElementById("add-btn");
const presetSelect = document.getElementById("preset-select");
const datalist = document.getElementById("zone-list");

let zones = loadZones();

// Populate preset select and datalist (for convenience)
function populatePresets() {
  PRESETS.forEach(z => {
    const opt = document.createElement("option");
    opt.value = z;
    opt.textContent = z;
    presetSelect.appendChild(opt);

    const d = document.createElement("option");
    d.value = z;
    datalist.appendChild(d);
  });
}
populatePresets();

presetSelect.addEventListener("change", () => {
  zoneInput.value = presetSelect.value;
});

addBtn.addEventListener("click", () => {
  const raw = zoneInput.value.trim();
  if (!raw) return;
  addZone(raw);
  zoneInput.value = "";
});

zoneInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    e.preventDefault();
    addBtn.click();
  }
});

function loadZones() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      // default set
      return ["Local", "UTC", "America/New_York", "Europe/London", "Asia/Tokyo"];
    }
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length) return parsed;
  } catch (e) {
    console.warn("Could not load saved zones", e);
  }
  return ["Local", "UTC", "America/New_York", "Europe/London", "Asia/Tokyo"];
}

function saveZones() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(zones));
  } catch (e) {
    console.warn("Failed to save zones", e);
  }
}

function addZone(zone) {
  if (zones.includes(zone)) return flash(zone + " is already added");
  zones.push(zone);
  saveZones();
  render();
}

function removeZone(zone) {
  zones = zones.filter(z => z !== zone);
  saveZones();
  render();
}

function flash(msg) {
  // quick ephemeral message in document title
  const prev = document.title;
  document.title = msg;
  setTimeout(() => document.title = prev, 900);
}

// Utilities to format time for a timezone and compute offset
function partsForTime(dt, timeZone) {
  // returns object with numeric parts for the provided Date in given timezone
  const fmt = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false
  });
  const parts = fmt.formatToParts(dt).reduce((acc, p) => {
    if (p.type !== "literal") acc[p.type] = Number(p.value);
    return acc;
  }, {});
  // month/day/hour/minute/second might be undefined if formatting isn't supported; handle
  return {
    year: parts.year,
    month: parts.month,
    day: parts.day,
    hour: parts.hour,
    minute: parts.minute,
    second: parts.second
  };
}

function offsetMinutesForZone(dt, zone) {
  // Calculate offset in minutes between zone local time and UTC for the given Date dt
  try {
    const zoneParts = partsForTime(dt, zone);
    if (!zoneParts.year) return null;
    const zoneUtcMs = Date.UTC(zoneParts.year, zoneParts.month - 1, zoneParts.day, zoneParts.hour, zoneParts.minute, zoneParts.second);
    const utcMs = Date.UTC(dt.getUTCFullYear(), dt.getUTCMonth(), dt.getUTCDate(), dt.getUTCHours(), dt.getUTCMinutes(), dt.getUTCSeconds());
    const diffMin = Math.round((zoneUtcMs - utcMs) / 60000);
    return diffMin;
  } catch (e) {
    return null;
  }
}

function formatOffset(mins) {
  if (mins === null) return "";
  const sign = mins >= 0 ? "+" : "-";
  const abs = Math.abs(mins);
  const hh = String(Math.floor(abs / 60)).padStart(2, "0");
  const mm = String(abs % 60).padStart(2, "0");
  return `UTC${sign}${hh}:${mm}`;
}

function formatTimeForZone(dt, zone) {
  // special-case 'Local'
  if (zone === "Local") {
    return {
      time: dt.toLocaleTimeString([], {hour:'2-digit', minute:'2-digit', second:'2-digit', hour12:false}),
      date: dt.toLocaleDateString()
    };
  }

  try {
    const time = new Intl.DateTimeFormat(undefined, {
      timeZone: zone,
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false
    }).format(dt);

    const date = new Intl.DateTimeFormat(undefined, {
      timeZone: zone,
      year: "numeric",
      month: "short",
      day: "numeric"
    }).format(dt);

    return { time, date };
  } catch (e) {
    return { time: null, date: null };
  }
}

function render() {
  clocksEl.innerHTML = "";
  zones.forEach(zone => {
    const card = document.createElement("article");
    card.className = "clock";
    const header = document.createElement("div");
    header.innerHTML = `<h2>${escapeHtml(zone)}</h2>`;
    const actions = document.createElement("div");
    actions.className = "zone-actions";
    const rem = document.createElement("button");
    rem.className = "icon-btn";
    rem.title = `Remove ${zone}`;
    rem.innerText = "✕";
    rem.addEventListener("click", () => removeZone(zone));
    actions.appendChild(rem);
    header.appendChild(actions);

    const meta = document.createElement("div");
    meta.className = "meta";
    meta.innerText = ""; // filled on update

    const timeEl = document.createElement("div");
    timeEl.className = "time";
    timeEl.innerText = "—";

    const dateEl = document.createElement("div");
    dateEl.className = "meta";

    card.appendChild(header);
    card.appendChild(meta);
    card.appendChild(timeEl);
    card.appendChild(dateEl);

    // attach dataset for updates
    card.dataset.zone = zone;
    card.dataset.timeElId = ""; // not needed, we use card lookup
    clocksEl.appendChild(card);
  });
  // one immediate update
  updateAll();
}

function updateAll() {
  const now = new Date();
  const cards = Array.from(clocksEl.querySelectorAll(".clock"));
  cards.forEach(card => {
    const zone = card.dataset.zone;
    const timeObj = formatTimeForZone(now, zone);
    const offsetMin = zone === "Local" ? -now.getTimezoneOffset() : offsetMinutesForZone(now, zone);
    const offsetStr = offsetMin === null ? "" : formatOffset(offsetMin);

    const timeEl = card.querySelector(".time");
    const meta = card.querySelector(".meta");
    const dateEl = card.querySelectorAll(".meta")[1];

    if (!timeObj.time) {
      timeEl.innerHTML = `<span class="error">Invalid timezone</span>`;
      meta.textContent = zone === "Local" ? "Local system time" : "";
      dateEl.textContent = "";
      return;
    }

    timeEl.textContent = timeObj.time;
    meta.textContent = offsetStr ? `${offsetStr}` : "";
    dateEl.textContent = timeObj.date;
  });
}

// small helper
function escapeHtml(s){
  return String(s)
    .replace(/&/g,"&amp;")
    .replace(/</g,"&lt;")
    .replace(/>/g,"&gt;");
}

// animation / ticking
let timerId = null;
function startTick() {
  if (timerId) clearInterval(timerId);
  // update every 1s on the second for smoothness
  const now = Date.now();
  const delay = 1000 - (now % 1000);
  setTimeout(() => {
    updateAll();
    timerId = setInterval(updateAll, 1000);
  }, delay);
}

// initial render & tick
render();
startTick();