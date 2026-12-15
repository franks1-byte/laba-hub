// LabaHub — order tracker for a neighborhood laundry shop.
// Pricing follows the common "per load" setup: one load = up to 8 kg.

const SHOP = { name: "LabaHub Laundry", address: "Gusa, Cagayan de Oro (sample)", phone: "0917-000-0000" };
const KG_PER_LOAD = 8;

const SERVICES = [
  { id: "wdf",   name: "Wash-Dry-Fold",        perLoad: 180, hours: 24 },
  { id: "rush",  name: "Wash-Dry-Fold (Rush)", perLoad: 260, hours: 6 },
  { id: "dry",   name: "Dry only",             perLoad: 90,  hours: 4 },
  { id: "press", name: "Wash + Press",         perLoad: 320, hours: 48 },
];
const ADDONS = [
  { id: "soap",     name: "Detergent + fabcon",  perLoad: 30 },
  { id: "bleach",   name: "Color-safe bleach",   perLoad: 15 },
  { id: "comforter",name: "Comforter / blanket", flat: 150 },
  { id: "hang",     name: "Hanger fold (polos)", flat: 60 },
];
const FLOW = ["Received", "Washing", "Ready", "Claimed"];

const $ = id => document.getElementById(id);
const peso = n => "₱" + Math.round(n).toLocaleString("en-PH");
const fmtTime = d => new Date(d).toLocaleString("en-PH", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });

let counter = 100;
try { counter = Number(localStorage.getItem("labahub_counter")) || 100; } catch {}
let orders = load();
let query = "";

function load() {
  try { return JSON.parse(localStorage.getItem("labahub_orders")) || seed(); } catch { return seed(); }
}
function save() {
  try { localStorage.setItem("labahub_orders", JSON.stringify(orders)); } catch { /* memory only */ }
}

// A few sample orders so the board isn't empty on first open.
function seed() {
  const now = Date.now(), h = 36e5;
  return [
    mk("Ana Reyes", "09171234567", "wdf", 7.2, ["soap"], 0, 0, now - 20 * h, "Ready"),
    mk("Jun Dela Cruz", "09281112222", "rush", 5, ["soap", "bleach"], 40, 305, now - 3 * h, "Washing"),
    mk("Liza Mae Tan", "09991234321", "press", 9.5, ["hang"], 0, 300, now - 1 * h, "Received"),
  ];
}

function quote(serviceId, kg, addonIds, delivery) {
  const s = SERVICES.find(x => x.id === serviceId);
  const loads = Math.max(1, Math.ceil(kg / KG_PER_LOAD));
  let total = s.perLoad * loads + Number(delivery);
  addonIds.forEach(id => {
    const a = ADDONS.find(x => x.id === id);
    total += a.flat ?? a.perLoad * loads;
  });
  return { loads, total, hours: s.hours, service: s };
}

function mk(name, phone, serviceId, kg, addonIds, delivery, paid, createdAt = Date.now(), status = "Received") {
  const q = quote(serviceId, kg, addonIds, delivery);
  counter++;
  try { localStorage.setItem("labahub_counter", counter); } catch {}
  return {
    no: "LB-" + counter, name, phone, serviceId, kg, addonIds, delivery: Number(delivery),
    total: q.total, loads: q.loads, paid: Math.min(Number(paid), q.total),
    createdAt, readyBy: createdAt + q.hours * 36e5, status,
  };
}

// ---------- Form ----------
function buildForm() {
  $("fService").innerHTML = SERVICES.map(s => `<option value="${s.id}">${s.name} — ₱${s.perLoad}/load</option>`).join("");
  $("addonList").innerHTML = ADDONS.map(a => `
    <label class="addon"><input type="checkbox" value="${a.id}"> ${a.name}
      <small>${a.flat ? "₱" + a.flat : "₱" + a.perLoad + "/load"}</small></label>`).join("");
  document.querySelectorAll("#orderForm input, #orderForm select").forEach(el => el.addEventListener("input", updateQuote));
  updateQuote();
}
const selectedAddons = () => [...document.querySelectorAll("#addonList input:checked")].map(i => i.value);

function updateQuote() {
  const kg = parseFloat($("fKg").value) || 0;
  if (kg <= 0) return;
  const q = quote($("fService").value, kg, selectedAddons(), $("fDelivery").value);
  $("qLoads").textContent = q.loads;
  $("qTotal").textContent = peso(q.total);
  $("qReady").textContent = fmtTime(Date.now() + q.hours * 36e5);
}

$("orderForm").addEventListener("submit", e => {
  e.preventDefault();
  const o = mk($("fName").value.trim(), $("fPhone").value.trim(), $("fService").value,
    parseFloat($("fKg").value), selectedAddons(), $("fDelivery").value, $("fPaid").value || 0);
  orders.unshift(o);
  save(); render();
  e.target.reset(); $("fKg").value = 6; updateQuote();
  showSlip(o);
});

// ---------- Board ----------
function render() {
  const q = query.toLowerCase();
  FLOW.forEach(status => {
    const col = document.querySelector(`.col[data-status="${status}"]`);
    const list = col.querySelector(".list");
    const items = orders.filter(o => o.status === status &&
      (o.name.toLowerCase().includes(q) || o.phone.includes(q) || o.no.toLowerCase().includes(q)));
    col.querySelector("h3").innerHTML = `${col.querySelector("h3").textContent.replace(/\d+$/, "").trim()} <span class="count">${items.length}</span>`;
    list.innerHTML = items.length ? "" : '<p class="empty">None</p>';
    items.forEach(o => list.appendChild(card(o)));
  });
  kpis();
}

function card(o) {
  const s = SERVICES.find(x => x.id === o.serviceId);
  const bal = o.total - o.paid;
  const late = o.status !== "Claimed" && o.status !== "Ready" && Date.now() > o.readyBy;
  const el = document.createElement("div");
  el.className = "order" + (late ? " late" : "");
  el.innerHTML = `
    <div class="head"><span>${o.no}</span><span>${peso(o.total)}</span></div>
    <div>${escapeHtml(o.name)}</div>
    <div class="meta">${s.name} · ${o.kg} kg · ${o.loads} load${o.loads > 1 ? "s" : ""}<br>Ready by ${fmtTime(o.readyBy)}${late ? " · ⚠ LATE" : ""}</div>
    ${bal > 0 ? `<span class="bal">Balance ${peso(bal)}</span>` : `<span class="paid">Fully paid</span>`}
    <div class="acts"></div>`;
  const acts = el.querySelector(".acts");
  const i = FLOW.indexOf(o.status);
  if (i < FLOW.length - 1) {
    const next = FLOW[i + 1];
    acts.appendChild(btn(next === "Claimed" ? "Mark claimed" : "→ " + next, "next", () => advance(o, next)));
  }
  if (bal > 0) acts.appendChild(btn("Pay balance", "", () => { o.paid = o.total; save(); render(); toast(`${o.no} fully paid`); }));
  acts.appendChild(btn("Slip", "", () => showSlip(o)));
  return el;
}

function advance(o, next) {
  if (next === "Claimed" && o.total - o.paid > 0) {
    toast(`Collect ${peso(o.total - o.paid)} balance first`);
    return;
  }
  o.status = next;
  if (next === "Claimed") o.claimedAt = Date.now();
  save(); render();
  toast(next === "Ready" ? `${o.no} ready — text ${o.phone}` : `${o.no} → ${next}`);
}

function btn(label, cls, fn) {
  const b = document.createElement("button");
  b.textContent = label; if (cls) b.className = cls; b.onclick = fn;
  return b;
}

function kpis() {
  const start = new Date(); start.setHours(0, 0, 0, 0);
  const today = orders.filter(o => o.createdAt >= start.getTime());
  $("kOrders").textContent = today.length;
  $("kKilos").textContent = today.reduce((s, o) => s + o.kg, 0).toFixed(1);
  $("kSales").textContent = peso(today.reduce((s, o) => s + o.total, 0));
  $("kUnpaid").textContent = peso(orders.filter(o => o.status !== "Claimed").reduce((s, o) => s + (o.total - o.paid), 0));
  $("kReady").textContent = orders.filter(o => o.status === "Ready").length;
}

// ---------- Claim slip ----------
function slipText(o) {
  const s = SERVICES.find(x => x.id === o.serviceId);
  const addons = o.addonIds.map(id => ADDONS.find(a => a.id === id).name).join(", ") || "none";
  return [
    SHOP.name.toUpperCase(), SHOP.address, SHOP.phone, "-".repeat(32),
    `Order:    ${o.no}`, `Customer: ${o.name}`, `Mobile:   ${o.phone}`, `Dropped:  ${fmtTime(o.createdAt)}`, "-".repeat(32),
    `${s.name}`, `${o.kg} kg = ${o.loads} load(s)`, `Add-ons:  ${addons}`,
    o.delivery ? `Delivery: ${peso(o.delivery)}` : "Pickup at shop", "-".repeat(32),
    `TOTAL     ${peso(o.total)}`, `PAID      ${peso(o.paid)}`, `BALANCE   ${peso(o.total - o.paid)}`, "-".repeat(32),
    `READY BY  ${fmtTime(o.readyBy)}`, "", "Ipakita kini nga slip inig kuha.", "Salamat sa pagsalig!",
  ].join("\n");
}
function smsText(o) {
  return `Hi ${o.name.split(" ")[0]}! Your laundry ${o.no} at ${SHOP.name} will be ready by ${fmtTime(o.readyBy)}. ` +
    `Total ${peso(o.total)}, balance ${peso(o.total - o.paid)}. Salamat!`;
}
let slipOrder = null;
function showSlip(o) {
  slipOrder = o;
  $("slipBody").textContent = slipText(o);
  $("slip").showModal();
}
$("closeSlip").onclick = () => $("slip").close();
$("printSlip").onclick = () => window.print();
$("copySms").onclick = async () => {
  try { await navigator.clipboard.writeText(smsText(slipOrder)); toast("SMS text copied"); }
  catch { toast("Copy not allowed here"); }
};

// ---------- misc ----------
function toast(msg) {
  const t = $("toast"); t.textContent = msg; t.classList.add("show");
  clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove("show"), 1900);
}
function escapeHtml(s) { return s.replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); }

$("search").addEventListener("input", e => { query = e.target.value.trim(); render(); });
$("today").textContent = new Date().toLocaleDateString("en-PH", { weekday: "long", month: "long", day: "numeric" });

buildForm();
render();
