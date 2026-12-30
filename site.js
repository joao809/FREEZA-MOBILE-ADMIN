import { initializeApp } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js";
import { getDatabase, ref, onValue } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-database.js";
import { firebaseConfig } from "./firebase-config.js";

const grid = document.querySelector("#content-grid");
const courseList = document.querySelector("#course-list");
const filter = document.querySelector("#filter");
const noticeArea = document.querySelector("#notice-area");
document.querySelector("#year").textContent = new Date().getFullYear();
let allItems = [];

function esc(s="") {
  return String(s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
}
function showError(text) {
  grid.innerHTML = `<div class="empty-state">${esc(text)}</div>`;
  courseList.innerHTML = `<div class="course-empty">Não foi possível carregar as aulas.</div>`;
}
const app = initializeApp(firebaseConfig);
const db = getDatabase(app);
onValue(ref(db, "content"), snap => {
  const raw = snap.val() || {};
  allItems = Object.entries(raw).map(([id,data]) => ({id,...data}))
    .filter(x => x.published === true)
    .sort((a,b) => (Number(a.order)||0) - (Number(b.order)||0));
  render(allItems);
}, err => {
  console.error(err);
  showError("Não foi possível carregar os conteúdos. Confira as regras do Realtime Database.");
});

function render(items) {
  const notices = items.filter(x => x.type === "Aviso");
  noticeArea.innerHTML = notices.map(x => `<div class="notice"><b>${esc(x.title)}</b> — ${esc(x.description||"")}</div>`).join("");
  const selected = filter.value;
  const shown = items.filter(x => selected === "all" || x.type === selected).filter(x => x.type !== "Aviso");
  grid.innerHTML = shown.length ? shown.map(x =>
    `<article class="content-card"><div class="card-image">${x.imageUrl?`<img src="${esc(x.imageUrl)}" alt="${esc(x.title)}" loading="lazy">`:`<span class="card-placeholder">F.</span>`}</div><div class="card-body"><div class="card-kicker">${esc(x.type||"Conteúdo")}${x.category?" • "+esc(x.category):""}</div><h3>${esc(x.title)}</h3><p>${esc(x.description||"Confira este conteúdo da FREEZA MOBILE.")}</p>${x.linkUrl?`<a class="card-link" href="${esc(x.linkUrl)}" target="_blank" rel="noopener">ACESSAR CONTEÚDO ↗</a>`:x.mediaUrl?`<a class="card-link" href="${esc(x.mediaUrl)}" target="_blank" rel="noopener">ABRIR ARQUIVO ↗</a>`:""}</div></article>`
  ).join("") : `<div class="empty-state">Ainda não há publicações nesta categoria. Volte em breve.</div>`;
  const lessons = items.filter(x => x.type === "Videoaula");
  document.querySelector("#course-count").textContent = `${lessons.length} AULAS`;
  courseList.innerHTML = lessons.length ? lessons.map((x,i) =>
    `<div class="course-row"><div class="course-thumb">${x.imageUrl?`<img src="${esc(x.imageUrl)}" alt="">`:String(i+1).padStart(2,"0")}</div><div><small>${esc(x.category||"VIDEOAULA "+(i+1))}</small><strong>${esc(x.title)}</strong><p>${esc(x.description||"Detalhes desta aula em breve.")}</p>${x.mediaUrl?`<a class="card-link" href="${esc(x.mediaUrl)}" target="_blank" rel="noopener">VER AULA ↗</a>`:""}</div></div>`
  ).join("") : `<div class="course-empty">As aulas do Curso VIP serão publicadas aqui em breve.</div>`;
}
filter.addEventListener("change", () => render(allItems));
