/*
  GOOGLE SHEETS SETUP:
  1. Link your Google Form to a Google Sheet.
  2. The website recognizes the current Google Form response headers:
       Timestamp
       Codename (parehas didto sa paper ninyo)
       Wishlist (parehas didto sa paper ninyo)
       Instructions (kung naa man kay instructions sa naka bunot saimoha)
     These spreadsheet headers are used internally only. Website labels stay unchanged.
  3. In Google Sheets: File > Share > Publish to web.
  4. Select the form response worksheet, choose CSV, and publish.
  5. Paste the published CSV URL below.
*/
const SHEET_CSV_URL = "https://docs.google.com/spreadsheets/d/e/2PACX-1vR-fp-XKdA3mkBDYVN0Mjgzb8ItlPf5ZkbaHgSuxOoizgZS-PFacAuP2Ey_aMFXt16Ixbmjd_3tqz--/pub?gid=447599551&single=true&output=csv";
const REFRESH_INTERVAL_MS = 60_000;

const grid = document.getElementById("people-grid");
const statusEl = document.getElementById("status");
const countEl = document.getElementById("people-count");
const searchInput = document.getElementById("search");
const emptyState = document.getElementById("empty-state");
const updatedNote = document.getElementById("updated-note");
const modal = document.getElementById("modal");
const modalName = document.getElementById("modal-name");
const modalWishlist = document.getElementById("modal-wishlist");
const modalInstructions = document.getElementById("modal-instructions");
let people = [];
let lastFocusedElement = null;
let isLoading = false;

function normalizeHeader(value) {
  return String(value || "").toLowerCase().replace(/[^a-z0-9]/g, "");
}

function findColumn(headers, possibleNames) {
  const normalized = headers.map(normalizeHeader);
  for (const name of possibleNames) {
    const index = normalized.indexOf(normalizeHeader(name));
    if (index !== -1) return index;
  }
  return -1;
}

// Handles commas, quoted fields, and line breaks inside Google Forms answers.
function parseCSV(text) {
  const rows = [];
  let row = [], field = "", quoted = false;
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (quoted) {
      if (char === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (char === '"') quoted = false;
      else field += char;
    } else {
      if (char === '"') quoted = true;
      else if (char === ",") { row.push(field); field = ""; }
      else if (char === "\n") { row.push(field); rows.push(row); row = []; field = ""; }
      else if (char !== "\r") field += char;
    }
  }
  row.push(field);
  if (row.some(cell => cell.trim() !== "")) rows.push(row);
  return rows;
}

function setStatus(message, type = "") {
  statusEl.className = `status ${type}`.trim();
  statusEl.replaceChildren();
  if (!message) return;
  if (type !== "error") {
    const loader = document.createElement("span");
    loader.className = "loader";
    statusEl.append(loader);
  }
  statusEl.append(document.createTextNode(message));
}

function renderRichText(element, value, fallback) {
  const text = String(value ?? "").trim();
  element.replaceChildren();
  element.classList.toggle("is-empty", !text);
  if (!text) {
    element.textContent = fallback;
    return;
  }

  // Google Forms answers may contain newlines, raw URLs, or Markdown-style links.
  // Render only safe http/https links; never inject spreadsheet content as HTML.
  const normalized = text
    .replace(/<br\s*\/?\s*>/gi, "\n")
    .replace(/\r\n?/g, "\n");
  const tokenPattern = /(\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)|(https?:\/\/[^\s<]+))/g;
  let cursor = 0;
  let match;

  while ((match = tokenPattern.exec(normalized)) !== null) {
    if (match.index > cursor) {
      element.append(document.createTextNode(normalized.slice(cursor, match.index)));
    }

    const label = match[2] || match[4] || match[3];
    const href = match[3] || match[4];
    const link = document.createElement("a");
    link.href = href.replace(/[.,!?;:]+$/, "");
    link.textContent = label.replace(/[.,!?;:]+$/, "");
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    element.append(link);

    const trailing = href.slice(link.href.length);
    if (trailing) element.append(document.createTextNode(trailing));
    cursor = tokenPattern.lastIndex;
  }

  if (cursor < normalized.length) {
    element.append(document.createTextNode(normalized.slice(cursor)));
  }

  // Preserve line breaks from paragraph answers.
  const fragment = document.createDocumentFragment();
  for (const node of [...element.childNodes]) {
    if (node.nodeType === Node.TEXT_NODE && node.textContent.includes("\n")) {
      const parts = node.textContent.split("\n");
      parts.forEach((part, index) => {
        if (index) fragment.append(document.createElement("br"));
        if (part) fragment.append(document.createTextNode(part));
      });
    } else {
      fragment.append(node);
    }
  }
  element.replaceChildren(fragment);
}

function renderPeople() {
  const query = searchInput.value.trim().toLowerCase();
  const filtered = people.filter(person => person.codename.toLowerCase().includes(query));
  grid.replaceChildren();
  countEl.textContent = String(people.length).padStart(2, "0");
  emptyState.hidden = filtered.length !== 0;

  filtered.forEach((person, index) => {
    const card = document.createElement("button");
    card.type = "button";
    card.className = "person-card";
    card.setAttribute("aria-label", `Open wishlist for ${person.codename}`);

    const number = document.createElement("span");
    number.className = "card-number";
    number.textContent = `NO. ${String(index + 1).padStart(2, "0")}`;

    const icon = document.createElement("span");
    icon.className = "card-icon";
    icon.textContent = "✧";
    icon.setAttribute("aria-hidden", "true");

    const name = document.createElement("h3");
    name.textContent = person.codename;

    const action = document.createElement("span");
    action.className = "card-action";
    action.textContent = "VIEW WISHLIST  ↗";

    card.append(number, icon, name, action);
    card.addEventListener("click", () => openWishlist(person, card));
    grid.append(card);
  });
}

function openWishlist(person, trigger) {
  lastFocusedElement = trigger || document.activeElement;
  modalName.textContent = person.codename;
  renderRichText(modalWishlist, person.wishlist, "No wishlist details were provided.");
  renderRichText(modalInstructions, person.instructions, "No special instructions were provided.");
  modal.classList.add("open");
  modal.setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";
  document.getElementById("modal-close").focus();
}

function closeWishlist() {
  modal.classList.remove("open");
  modal.setAttribute("aria-hidden", "true");
  document.body.style.overflow = "";
  if (lastFocusedElement && typeof lastFocusedElement.focus === "function") lastFocusedElement.focus();
}

async function loadSheet({ quiet = false } = {}) {
  if (isLoading) return;
  if (!SHEET_CSV_URL.startsWith("https://")) {
    setStatus("Connect your Google Sheet by adding its published CSV link in script.js.", "error");
    return;
  }

  isLoading = true;
  if (!quiet) setStatus("Gathering the Christmas list...");
  try {
    const url = new URL(SHEET_CSV_URL);
    url.searchParams.set("_refresh", Date.now().toString());
    const response = await fetch(url.toString(), { cache: "no-store" });
    if (!response.ok) throw new Error(`Google Sheets returned ${response.status}.`);
    const csv = await response.text();
    const rows = parseCSV(csv);
    if (rows.length < 2) throw new Error("The sheet is empty or has no response rows yet.");

    const headers = rows[0];
    const codenameCol = findColumn(headers, [
      "Codename",
      "Code Name",
      "Name",
      "Alias",
      "Codename (parehas didto sa paper ninyo)"
    ]);
    const wishlistCol = findColumn(headers, [
      "Wishlist",
      "Wish List",
      "Gift Wishlist",
      "What would you like",
      "Wishlist (parehas didto sa paper ninyo)"
    ]);
    const instructionsCol = findColumn(headers, [
      "Instructions",
      "Gift Instructions",
      "Notes",
      "Additional Instructions",
      "Details",
      "Instructions (kung naa man kay instructions sa naka bunot saimoha)"
    ]);

    if (codenameCol === -1) throw new Error('Could not find a "Codename" column. Check your sheet header.');
    if (wishlistCol === -1) throw new Error('Could not find a "Wishlist" column. Check your sheet header.');

    const loaded = rows.slice(1).map(row => ({
      codename: (row[codenameCol] || "").trim(),
      wishlist: row[wishlistCol] || "",
      instructions: instructionsCol === -1 ? "" : (row[instructionsCol] || "")
    })).filter(person => person.codename);

    if (!loaded.length) throw new Error("No codenames were found in the response sheet.");
    people = loaded;
    renderPeople();
    setStatus("");
    updatedNote.textContent = `LAST UPDATED ${new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })} · AUTOMATIC REFRESH EVERY MINUTE`;
  } catch (error) {
    console.error("Wishlist update failed:", error);
    if (people.length) {
      setStatus("Couldn't refresh just now. Showing the last successfully loaded list.", "error");
    } else {
      setStatus(`${error.message} Make sure the sheet is published as CSV and the link is correct.`, "error");
    }
  } finally {
    isLoading = false;
  }
}

document.getElementById("modal-close").addEventListener("click", closeWishlist);
modal.addEventListener("click", event => { if (event.target === modal) closeWishlist(); });
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && modal.classList.contains("open")) closeWishlist();
});
searchInput.addEventListener("input", renderPeople);
document.getElementById("refresh").addEventListener("click", () => loadSheet());
loadSheet();
setInterval(() => loadSheet({ quiet: true }), REFRESH_INTERVAL_MS);

// Subtle snowfall, kept lightweight and disabled for reduced-motion preferences.
(function startSnow() {
  const canvas = document.getElementById("snow");
  const context = canvas.getContext("2d");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduceMotion) return;
  let width, height, flakes = [];
  function resize() {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth; height = window.innerHeight;
    canvas.width = width * ratio; canvas.height = height * ratio;
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    flakes = Array.from({ length: Math.min(75, Math.floor(width / 17)) }, () => ({
      x: Math.random() * width, y: Math.random() * height,
      radius: Math.random() * 1.7 + .5, speed: Math.random() * .55 + .2,
      drift: (Math.random() - .5) * .35, opacity: Math.random() * .45 + .15
    }));
  }
  function draw() {
    context.clearRect(0, 0, width, height);
    for (const flake of flakes) {
      context.beginPath();
      context.fillStyle = `rgba(245,240,229,${flake.opacity})`;
      context.arc(flake.x, flake.y, flake.radius, 0, Math.PI * 2);
      context.fill();
      flake.y += flake.speed; flake.x += flake.drift;
      if (flake.y > height + 5) { flake.y = -5; flake.x = Math.random() * width; }
      if (flake.x < -5) flake.x = width + 5;
      if (flake.x > width + 5) flake.x = -5;
    }
    requestAnimationFrame(draw);
  }
  resize();
  window.addEventListener("resize", resize);
  draw();
})();
