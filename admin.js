import { initializeApp } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js";
import { getAuth, signInWithEmailAndPassword, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";
import { getDatabase, ref, onValue, push, set, update, remove } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-database.js";
import { firebaseConfig, imagekitPublicKey, imagekitAuthEndpoint } from "./firebase-config.js";

const $ = s => document.querySelector(s);
const loginPanel = $("#login-panel"), dashboard = $("#dashboard"), form = $("#content-form");
const app = initializeApp(firebaseConfig), auth = getAuth(app), db = getDatabase(app);
let items = [], unsubscribe = null;

function message(el, text, error=false) {
  el.textContent = text;
  el.classList.toggle("error", error);
}
function esc(s="") {
  return String(s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
}
onAuthStateChanged(auth, user => {
  if (!user) {
    loginPanel.classList.remove("hidden"); dashboard.classList.add("hidden");
    if (unsubscribe) { unsubscribe(); unsubscribe = null; }
    return;
  }
  // A autorização real também é aplicada pelas regras do Realtime Database.
  loginPanel.classList.add("hidden"); dashboard.classList.remove("hidden");
  listen();
});
$("#login-form").addEventListener("submit", async e => {
  e.preventDefault(); message($("#login-error"), "Entrando…");
  try {
    await signInWithEmailAndPassword(auth, $("#email").value.trim(), $("#password").value);
  } catch (err) {
    message($("#login-error"), "Não foi possível entrar. Confira e-mail, senha e se o login por e-mail/senha está ativado.", true);
  }
});
$("#logout").addEventListener("click", () => signOut(auth));

function listen() {
  if (unsubscribe) unsubscribe();
  unsubscribe = onValue(ref(db, "content"), snap => {
    const raw = snap.val() || {};
    items = Object.entries(raw).map(([id, data]) => ({id, ...data}))
      .sort((a,b) => (Number(a.order)||0) - (Number(b.order)||0));
    drawList();
  }, err => message($("#save-message"), "Erro ao ler o banco. Confira as regras do Realtime Database e o UID administrativo.", true));
}
function drawList() {
  $("#stat-total").textContent = items.length;
  $("#stat-live").textContent = items.filter(x => x.published).length;
  $("#stat-course").textContent = items.filter(x => x.type === "Videoaula").length;
  $("#admin-list").innerHTML = items.length ? items.map(x =>
    `<tr><td><strong>${esc(x.title)}</strong><small>${esc(x.category||"Sem categoria")}</small></td><td>${esc(x.type||"")}</td><td class="${x.published?"status-live":"status-draft"}">${x.published?"Publicado":"Rascunho"}</td><td><button class="table-action" data-edit="${esc(x.id)}">Editar</button><button class="table-action delete" data-delete="${esc(x.id)}">Excluir</button></td></tr>`
  ).join("") : `<tr><td colspan="4">Nenhuma publicação cadastrada.</td></tr>`;
  $("#admin-list").querySelectorAll("[data-edit]").forEach(b => b.onclick = () => editItem(b.dataset.edit));
  $("#admin-list").querySelectorAll("[data-delete]").forEach(b => b.onclick = () => removeItem(b.dataset.delete));
}
function editItem(id) {
  const x = items.find(i => i.id === id); if (!x) return;
  $("#item-id").value = x.id; $("#type").value = x.type || "Postagem";
  $("#title").value = x.title || ""; $("#description").value = x.description || "";
  $("#category").value = x.category || ""; $("#order").value = x.order ?? 1;
  $("#link-url").value = x.linkUrl || ""; $("#published").checked = !!x.published;
  $("#form-heading").textContent = "Editar publicação";
  $("#save-button").textContent = "Atualizar publicação ↗";
  window.scrollTo({top:0, behavior:"smooth"});
}
async function removeItem(id) {
  if (!confirm("Excluir esta publicação permanentemente?")) return;
  try { await remove(ref(db, `content/${id}`)); }
  catch (e) { message($("#save-message"), "Falha ao excluir. Confira as regras do banco.", true); }
}
function resetForm() {
  form.reset(); $("#item-id").value = ""; $("#order").value = 1; $("#published").checked = true;
  $("#form-heading").textContent = "Nova publicação";
  $("#save-button").textContent = "Salvar publicação ↗";
  message($("#save-message"), "");
}
$("#reset-form").onclick = resetForm;

async function uploadToImageKit(file, folder) {
  if (!file) return null;
  if (imagekitAuthEndpoint.includes("SUBSTITUA-PELO-SEU-WORKER")) {
    throw new Error("Configure e publique o Worker de autenticação do ImageKit e atualize imagekitAuthEndpoint.");
  }
  $("#upload-box").classList.remove("hidden");
  $("#upload-name").textContent = file.name;
  const authResponse = await fetch(imagekitAuthEndpoint, {
    headers: { "Authorization": `Bearer ${await auth.currentUser.getIdToken()}` }
  });
  if (!authResponse.ok) throw new Error("O endpoint de autenticação do ImageKit recusou o upload.");
  const authParams = await authResponse.json();
  const data = new FormData();
  data.append("file", file);
  data.append("fileName", `${Date.now()}_${file.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`);
  data.append("folder", `/freeza-mobile/${folder}`);
  data.append("publicKey", imagekitPublicKey);
  data.append("token", authParams.token);
  data.append("expire", String(authParams.expire));
  data.append("signature", authParams.signature);
  return await new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", "https://upload.imagekit.io/api/v1/files/upload");
    xhr.upload.onprogress = e => {
      if (e.lengthComputable) {
        const pct = Math.round(e.loaded/e.total*100);
        $("#upload-percent").textContent = pct + "%";
        $("#upload-progress").style.width = pct + "%";
      }
    };
    xhr.onload = () => {
      try {
        const result = JSON.parse(xhr.responseText);
        if (xhr.status >= 200 && xhr.status < 300 && result.url) resolve(result.url);
        else reject(new Error(result.message || "Falha no upload ImageKit."));
      } catch (err) { reject(err); }
    };
    xhr.onerror = () => reject(new Error("Falha de conexão com ImageKit."));
    xhr.send(data);
  });
}
form.addEventListener("submit", async e => {
  e.preventDefault();
  if (!auth.currentUser) return;
  const btn = $("#save-button"); btn.disabled = true;
  message($("#save-message"), "Salvando conteúdo…");
  try {
    const id = $("#item-id").value, old = items.find(x => x.id === id) || {};
    const imageUrl = await uploadToImageKit($("#image-file").files[0], "imagens") || old.imageUrl || "";
    const mediaUrl = await uploadToImageKit($("#media-file").files[0], "arquivos") || old.mediaUrl || "";
    const data = {
      type: $("#type").value, title: $("#title").value.trim(),
      description: $("#description").value.trim(), category: $("#category").value.trim(),
      order: Number($("#order").value)||0, linkUrl: $("#link-url").value.trim(),
      imageUrl, mediaUrl, published: $("#published").checked,
      updatedAt: new Date().toISOString(), updatedBy: auth.currentUser.uid
    };
    if (id) await update(ref(db, `content/${id}`), data);
    else {
      const newRef = push(ref(db, "content"));
      await set(newRef, {...data, createdAt: new Date().toISOString(), createdBy: auth.currentUser.uid});
    }
    resetForm(); message($("#save-message"), "Publicação salva e sincronizada com o site em tempo real.");
  } catch (err) {
    console.error(err);
    message($("#save-message"), err.message || "Falha ao salvar. Confira a conexão e as regras.", true);
  } finally {
    btn.disabled = false; $("#upload-box").classList.add("hidden");
    $("#upload-progress").style.width = "0%";
  }
});
