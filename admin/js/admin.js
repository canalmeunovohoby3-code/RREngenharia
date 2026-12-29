import { uploadPresigned } from "./blob-client.js";

/* =========================================================
   RR ENGENHARIA — PAINEL ADMINISTRATIVO (frontend)
   Nenhum segredo aqui: toda autorização é feita no servidor.
   ========================================================= */

const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];
const VIDEO_TYPES = ["video/mp4", "video/webm", "video/quicktime"];
const LOCAL_PHOTOS = Array.from({ length: 15 }, function (_, index) {
  return `projeto-${String(index + 1).padStart(2, "0")}.jpg`;
});
const LOCAL_VIDEOS = [
  { file: "video-01.mp4", poster: "video-01.jpg" },
  { file: "video-02.mp4", poster: "video-02.jpg" },
  { file: "video-03.mp4", poster: "video-03.jpg" }
];

const state = {
  authenticated: false,
  username: "",
  blobConfigured: false,
  managed: false,
  photos: [],
  videos: [],
  maxPhotos: 15,
  maxVideos: 3,
  limits: {
    photo: 15 * 1024 * 1024,
    video: 100 * 1024 * 1024,
    poster: 10 * 1024 * 1024
  },
  prefixes: {
    photos: "rr-engenharia/fotos/",
    videos: "rr-engenharia/videos/",
    posters: "rr-engenharia/videos/posters/"
  },
  busy: false,
  importing: false,
  photoQueue: [],
  videoQueue: [],
  replacingPhoto: null,
  replacingVideo: null
};

/* ---------- Helpers ---------- */
function $(selector, context) { return (context || document).querySelector(selector); }
function $$(selector, context) { return Array.prototype.slice.call((context || document).querySelectorAll(selector)); }

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined && text !== null) node.textContent = text;
  return node;
}

function formatBytes(bytes) {
  const value = Number(bytes) || 0;
  if (value < 1024) return `${value} B`;
  if (value < 1024 * 1024) return `${(value / 1024).toFixed(1).replace(".", ",")} KB`;
  return `${(value / (1024 * 1024)).toFixed(2).replace(".", ",")} MB`;
}

function formatDate(iso) {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric" });
}

function randomId(length) {
  const chars = "abcdefghijklmnopqrstuvwxyz0123456789";
  const bytes = new Uint8Array(length || 6);
  crypto.getRandomValues(bytes);
  let out = "";
  for (let i = 0; i < bytes.length; i++) out += chars[bytes[i] % chars.length];
  return out;
}

function sanitizeBase(name) {
  return String(name || "arquivo")
    .split(/[\\/]/).pop()
    .replace(/\.[^.]+$/, "")
    .replace(/[^A-Za-z0-9_-]/g, "-")
    .replace(/-+/g, "-")
    .replace(/^[.-]+/, "")
    .slice(0, 48) || "arquivo";
}

function extForMime(mime, fileName, kind) {
  if (kind === "photo") {
    if (mime === "image/png") return "png";
    if (mime === "image/webp") return "webp";
    if (mime === "image/jpeg") return "jpg";
    const fromName = String(fileName || "").split(".").pop().toLowerCase();
    return ["jpg", "jpeg", "png", "webp"].includes(fromName) ? fromName : "jpg";
  }
  if (mime === "video/webm") return "webm";
  if (mime === "video/quicktime") return "mov";
  if (mime === "video/mp4") return "mp4";
  const fromName = String(fileName || "").split(".").pop().toLowerCase();
  return ["mp4", "webm", "mov", "m4v"].includes(fromName) ? fromName : "mp4";
}

function photoPathname(file, dims) {
  const base = sanitizeBase(file.name || "foto") || "foto";
  const ext = extForMime(file.type, file.name, "photo");
  const dimsPart = dims && dims.width && dims.height ? `${dims.width}x${dims.height}-` : "";
  return `${state.prefixes.photos}${Date.now()}-${randomId(6)}-${dimsPart}${base}.${ext}`;
}

function videoBaseName(file) {
  const base = sanitizeBase(file.name || "video") || "video";
  return `${Date.now()}-${randomId(6)}-${base}`;
}

function videoPathForBase(base, file) {
  const ext = extForMime(file.type, file.name, "video");
  return `${state.prefixes.videos}${base}.${ext}`;
}

function posterPathForBase(base) {
  return `${state.prefixes.posters}${base}.jpg`;
}

async function uploadToBlob(pathname, body, category, onProgress, extraPayload) {
  let contentType = body && body.type ? body.type : undefined;
  if (!contentType && category === "poster") contentType = "image/jpeg";
  if (!contentType) contentType = category === "video" ? "video/mp4" : "image/jpeg";
  const clientPayload = Object.assign({ category }, extraPayload || {});
  return uploadPresigned(pathname, body, {
    access: "private",
    handleUploadUrl: "/api/admin/upload",
    clientPayload: JSON.stringify(clientPayload),
    contentType,
    multipart: (body && body.size ? body.size : 0) > 100 * 1024 * 1024,
    onUploadProgress: onProgress ? function (event) {
      onProgress(typeof event.percentage === "number" ? event.percentage : 0);
    } : undefined
  });
}

function getImageDimensions(file) {
  return new Promise(function (resolve) {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = function () {
      resolve({ width: img.naturalWidth, height: img.naturalHeight });
      URL.revokeObjectURL(url);
    };
    img.onerror = function () {
      URL.revokeObjectURL(url);
      resolve(null);
    };
    img.src = url;
  });
}

function captureVideoPoster(file) {
  return new Promise(function (resolve) {
    let settled = false;
    const url = URL.createObjectURL(file);
    const video = document.createElement("video");
    const finish = function (blob) {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      video.removeAttribute("src");
      try { video.load(); } catch (e) {}
      URL.revokeObjectURL(url);
      resolve(blob || null);
    };
    const timer = window.setTimeout(function () { finish(null); }, 9000);
    video.muted = true;
    video.playsInline = true;
    video.preload = "auto";
    video.onerror = function () { finish(null); };
    video.onloadedmetadata = function () {
      if (!video.videoWidth || !video.videoHeight) { finish(null); return; }
      const duration = Number.isFinite(video.duration) ? video.duration : 0;
      const target = duration > 0 ? Math.min(Math.max(duration * 0.2, 0.3), 2.5) : 0.5;
      try { video.currentTime = target; } catch (e) { finish(null); }
    };
    video.onseeked = function () {
      try {
        const maxSide = 900;
        const scale = Math.min(1, maxSide / video.videoWidth, maxSide / video.videoHeight);
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(video.videoWidth * scale));
        canvas.height = Math.max(1, Math.round(video.videoHeight * scale));
        const ctx = canvas.getContext("2d");
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        canvas.toBlob(function (blob) { finish(blob); }, "image/jpeg", 0.85);
      } catch (e) {
        finish(null);
      }
    };
    video.src = url;
  });
}

async function uploadPhotoFile(file, onProgress, extraPayload) {
  const dims = await getImageDimensions(file);
  const pathname = photoPathname(file, dims);
  await uploadToBlob(pathname, file, "photo", onProgress, extraPayload);
  return pathname;
}

async function uploadVideoFile(file, onProgress, extraPayload) {
  const base = videoBaseName(file);
  const videoPath = videoPathForBase(base, file);
  await uploadToBlob(videoPath, file, "video", function (percent) {
    if (onProgress) onProgress(Math.round(percent * 0.85), "Enviando vídeo");
  }, extraPayload);
  let posterPath = null;
  const posterBlob = await captureVideoPoster(file);
  if (posterBlob) {
    posterPath = posterPathForBase(base);
    try {
      await uploadToBlob(posterPath, posterBlob, "poster", function (percent) {
        if (onProgress) onProgress(85 + Math.round(percent * 0.15), "Enviando capa do vídeo");
      });
    } catch (error) {
      posterPath = null;
    }
  } else if (onProgress) {
    onProgress(100, "Finalizando");
  }
  return { videoPathname: videoPath, posterPathname: posterPath };
}

/* ---------- API ---------- */
async function api(path, options) {
  const opts = options || {};
  const init = {
    method: opts.method || "GET",
    headers: Object.assign({ Accept: "application/json" }, opts.headers || {}),
    credentials: "same-origin",
    cache: "no-store"
  };
  if (opts.body !== undefined) {
    init.headers["Content-Type"] = "application/json";
    init.body = JSON.stringify(opts.body);
  }
  let response;
  try {
    response = await fetch(path, init);
  } catch (error) {
    throw new Error("Não foi possível conectar ao servidor. Verifique sua internet e tente novamente.");
  }
  let data = null;
  try { data = await response.json(); } catch (error) { data = null; }
  if (response.status === 401 && !opts.skipAuthRedirect) {
    showLogin();
    throw new Error((data && data.error) || "Sessão expirada. Faça login novamente.");
  }
  if (!response.ok) {
    throw new Error((data && data.error) || "Não foi possível concluir a operação.");
  }
  return data || {};
}

async function activateMedia() {
  await api("/api/admin/media", { method: "POST", body: { action: "activate" } });
  state.managed = true;
}

/* ---------- Toasts ---------- */
function toast(message, type) {
  const wrap = $("#toast-wrap");
  const node = el("div", `toast toast--${type || "info"}`, message);
  wrap.appendChild(node);
  window.setTimeout(function () {
    node.classList.add("is-leaving");
    window.setTimeout(function () { node.remove(); }, 260);
  }, 4500);
}

/* ---------- Modais ---------- */
let confirmResolver = null;

function openConfirm(options) {
  return new Promise(function (resolve) {
    const modal = $("#confirm-modal");
    $("#confirm-title").textContent = options.title || "Confirmar";
    $("#confirm-text").textContent = options.text || "";
    const okBtn = $("#confirm-ok");
    okBtn.textContent = options.confirmLabel || "Confirmar";
    okBtn.className = `btn-adm ${options.danger === false ? "btn-adm--primary" : "btn-adm--danger"}`;
    modal.hidden = false;
    document.body.classList.add("modal-open");
    confirmResolver = resolve;
    $("#confirm-cancel").focus();
  });
}

function closeConfirm(result) {
  const modal = $("#confirm-modal");
  if (modal.hidden) return;
  modal.hidden = true;
  if ($("#preview-modal").hidden) document.body.classList.remove("modal-open");
  if (confirmResolver) {
    const resolve = confirmResolver;
    confirmResolver = null;
    resolve(result);
  }
}

function openPreview(media) {
  const content = $("#preview-content");
  content.replaceChildren();
  if (media.type === "video") {
    const video = document.createElement("video");
    video.controls = true;
    video.autoplay = true;
    video.muted = true;
    video.playsInline = true;
    if (media.posterUrl) video.poster = media.posterUrl;
    video.src = media.url;
    content.appendChild(video);
  } else {
    const img = document.createElement("img");
    img.src = media.url;
    img.alt = media.caption || "";
    content.appendChild(img);
  }
  $("#preview-caption").textContent = media.caption || "";
  $("#preview-modal").hidden = false;
  document.body.classList.add("modal-open");
}

function closePreview() {
  const content = $("#preview-content");
  $$("video", content).forEach(function (video) {
    video.pause();
    video.removeAttribute("src");
    try { video.load(); } catch (error) {}
  });
  content.replaceChildren();
  $("#preview-modal").hidden = true;
  if ($("#confirm-modal").hidden) document.body.classList.remove("modal-open");
}

/* ---------- Autenticação / telas ---------- */
function showLogin() {
  state.authenticated = false;
  $("#dashboard-view").hidden = true;
  $("#login-view").hidden = false;
  document.body.classList.remove("modal-open");
  closePreview();
  closeConfirm(false);
  const password = $("#login-pass");
  if (password) password.value = "";
  const errorBox = $("#login-error");
  errorBox.hidden = true;
  const user = $("#login-user");
  if (user && !user.value) user.focus();
}

function showDashboard(session) {
  state.authenticated = true;
  state.username = (session && session.username) || "";
  $("#login-view").hidden = true;
  $("#dashboard-view").hidden = false;
  const userLabel = $("#dash-user");
  userLabel.textContent = state.username ? `Conectado como ${state.username}` : "Sessão ativa";
  userLabel.hidden = false;
  loadMedia();
}

async function checkSession() {
  try {
    const session = await api("/api/admin/session", { skipAuthRedirect: true });
    if (session.authenticated) showDashboard(session);
    else showLogin();
  } catch (error) {
    showLogin();
  }
}

async function handleLogin(event) {
  event.preventDefault();
  const form = $("#login-form");
  const errorBox = $("#login-error");
  const submit = $("#login-submit");
  const username = $("#login-user").value.trim();
  const password = $("#login-pass").value;
  errorBox.hidden = true;
  if (!username || !password) {
    errorBox.textContent = "Informe usuário e senha.";
    errorBox.hidden = false;
    return;
  }
  submit.disabled = true;
  submit.textContent = "Entrando...";
  try {
    const result = await api("/api/admin/login", {
      method: "POST",
      body: { username, password },
      skipAuthRedirect: true
    });
    form.reset();
    showDashboard({ username: result.username || username });
  } catch (error) {
    errorBox.textContent = error.message || "Não foi possível entrar.";
    errorBox.hidden = false;
    $("#login-pass").focus();
  } finally {
    submit.disabled = false;
    submit.textContent = "Entrar";
  }
}

async function handleLogout() {
  try {
    await api("/api/admin/logout", { method: "POST", skipAuthRedirect: true });
  } catch (error) {
    // mesmo que a chamada falhe, volta para o login
  }
  showLogin();
}

/* ---------- Renderização ---------- */
function setGlobalError(message) {
  const box = $("#global-error");
  if (!message) { box.hidden = true; box.textContent = ""; return; }
  box.textContent = message;
  box.hidden = false;
}

function setUploadProgress(kind, label, percent) {
  const prefix = kind === "import" ? "import" : kind;
  const bar = $(`#${prefix}-bar`) || $(`#${prefix}-upload-bar`);
  const step = $(`#${prefix}-step`) || $(`#${prefix}-upload-step`);
  const percentEl = $(`#${prefix}-percent`) || $(`#${prefix}-upload-percent`);
  if (step && label !== undefined) step.textContent = label;
  const clamped = Math.min(100, Math.max(0, Number(percent) || 0));
  if (bar) bar.style.width = clamped.toFixed(1) + "%";
  if (percentEl) percentEl.textContent = Math.round(clamped) + "%";
}

function updateControls() {
  const unavailable = !state.blobConfigured || state.busy;
  const photosLimit = state.photos.length >= state.maxPhotos;
  const videosLimit = state.videos.length >= state.maxVideos;
  const addPhotos = $("#add-photos-btn");
  if (addPhotos) {
    addPhotos.disabled = unavailable || photosLimit;
    addPhotos.title = photosLimit ? "Limite de fotos atingido. Exclua uma foto para adicionar outra." : "";
  }
  const addVideos = $("#add-videos-btn");
  if (addVideos) {
    addVideos.disabled = unavailable || videosLimit;
    addVideos.title = videosLimit ? "Limite de vídeos atingido. Exclua um vídeo para adicionar outro." : "";
  }
  const photoSend = $("#photo-queue-send");
  if (photoSend) photoSend.disabled = state.busy || !state.photoQueue.length;
  const videoSend = $("#video-queue-send");
  if (videoSend) videoSend.disabled = state.busy || !state.videoQueue.length;
  const photoCancel = $("#photo-queue-cancel");
  if (photoCancel) photoCancel.disabled = state.busy;
  const videoCancel = $("#video-queue-cancel");
  if (videoCancel) videoCancel.disabled = state.busy;
}

function setBusy(busy) {
  state.busy = Boolean(busy);
  updateControls();
}

function emptyState(title, text) {
  const wrap = el("div", "empty-state");
  wrap.appendChild(el("strong", "", title));
  wrap.appendChild(document.createTextNode(text || ""));
  return wrap;
}

function renderStats() {
  const photoBytes = state.photos.reduce(function (sum, item) { return sum + (Number(item.size) || 0); }, 0);
  const videoBytes = state.videos.reduce(function (sum, item) { return sum + (Number(item.size) || 0); }, 0);
  const totalBytes = photoBytes + videoBytes;
  const photoCount = state.photos.length;
  const videoCount = state.videos.length;
  const photoAtLimit = photoCount >= state.maxPhotos;
  const videoAtLimit = videoCount >= state.maxVideos;
  const localPhotos = state.photos.filter(function (item) { return item.source === "local"; }).length;
  const blobPhotos = photoCount - localPhotos;
  const localVideos = state.videos.filter(function (item) { return item.source === "local"; }).length;
  const blobVideos = videoCount - localVideos;

  $("#stat-photos").textContent = `${photoCount}/${state.maxPhotos}`;
  $("#stat-photos-size").textContent = photoCount
    ? `${photoAtLimit ? "Limite atingido" : `${state.maxPhotos - photoCount} vaga(s) livre(s)`}${blobPhotos ? ` · ${blobPhotos} no Blob` : ""}`
    : `${formatBytes(state.limits.photo)} por arquivo`;
  $("#stat-videos").textContent = `${videoCount}/${state.maxVideos}`;
  $("#stat-videos-size").textContent = videoCount
    ? `${videoAtLimit ? "Limite atingido" : `${state.maxVideos - videoCount} vaga(s) livre(s)`}${blobVideos ? ` · ${blobVideos} no Blob` : ""}`
    : `${formatBytes(state.limits.video)} por arquivo`;

  const storageValue = $("#stat-storage");
  const storageHint = $("#stat-storage-hint");
  if (!state.blobConfigured) {
    storageValue.textContent = "Não conectado";
    storageHint.textContent = "Configure o Vercel Blob para enviar arquivos";
  } else {
    storageValue.textContent = "Conectado";
    storageHint.textContent = totalBytes > 0
      ? `${formatBytes(totalBytes)} em mídias no Blob`
      : "Acervo local do site em uso";
  }

  $("#blob-warning").hidden = state.blobConfigured;
  $("#photo-limit-notice").hidden = !photoAtLimit;
  $("#video-limit-notice").hidden = !videoAtLimit;

  $("#photos-count-label").textContent =
    `${photoCount}/${state.maxPhotos} fotografia(s) · ${localPhotos} local(is)${blobPhotos ? ` + ${blobPhotos} no Blob` : ""}`;
  $("#videos-count-label").textContent =
    `${videoCount}/${state.maxVideos} vídeo(s) · ${localVideos} local(is)${blobVideos ? ` + ${blobVideos} no Blob` : ""}`;
}

function buildProgressBlock(label) {
  const wrap = el("div", "media-card__progress");
  wrap.hidden = true;
  const labelEl = el("span", "", label || "");
  const bar = el("div", "progress");
  const fill = el("span");
  bar.appendChild(fill);
  wrap.append(labelEl, bar);
  return { wrap, labelEl, fill };
}

function buildSourceBadge(item) {
  const badge = el(
    "span",
    `media-card__source ${item.source === "local" ? "media-card__source--local" : "media-card__source--blob"}`,
    item.source === "local" ? "Acervo local" : "Vercel Blob"
  );
  return badge;
}

function buildMediaBadges(item, fallbackLabel) {
  const badges = el("div", "media-card__badges");
  badges.appendChild(el("span", "media-card__slot", item.slotLabel || fallbackLabel));
  badges.appendChild(buildSourceBadge(item));
  return badges;
}

function buildMediaActions(item, kind) {
  const actions = el("div", "media-card__actions");
  const unavailable = !state.blobConfigured || state.busy;

  const replaceBtn = el("button", "btn-adm btn-adm--outline btn-adm--xs", "Substituir");
  replaceBtn.type = "button";
  replaceBtn.disabled = unavailable || Boolean(item.missing);
  replaceBtn.addEventListener("click", function () {
    if (state.busy || !state.blobConfigured || item.missing) return;
    if (kind === "photo") {
      state.replacingPhoto = item;
      const input = $("#photo-replace-input");
      input.value = "";
      input.click();
    } else {
      state.replacingVideo = item;
      const input = $("#video-replace-input");
      input.value = "";
      input.click();
    }
  });
  actions.appendChild(replaceBtn);

  if (item.hasUndo) {
    const undoBtn = el("button", "btn-adm btn-adm--undo btn-adm--xs", "Desfazer substituição");
    undoBtn.type = "button";
    undoBtn.disabled = unavailable || Boolean(item.missing);
    undoBtn.title = item.previousSource === "local"
      ? "Restaurar a versão original do acervo local"
      : "Restaurar a versão anterior do Vercel Blob";
    undoBtn.addEventListener("click", function () {
      if (state.busy || !state.blobConfigured || item.missing) return;
      undoReplacement(kind, item);
    });
    actions.appendChild(undoBtn);
  }

  const deleteBtn = el("button", "btn-adm btn-adm--danger-ghost btn-adm--xs", "Excluir");
  deleteBtn.type = "button";
  deleteBtn.disabled = unavailable;
  deleteBtn.addEventListener("click", function () {
    if (state.busy || !state.blobConfigured) return;
    if (kind === "photo") deletePhoto(item);
    else deleteVideo(item);
  });
  actions.appendChild(deleteBtn);
  return actions;
}

function buildPhotoCard(photo, index) {
  const card = el("article", "media-card");
  card.dataset.id = photo.id;
  card.dataset.kind = "photo";

  const thumb = el("button", "media-card__thumb");
  thumb.type = "button";
  thumb.disabled = !photo.url;
  thumb.setAttribute("aria-label", `Ampliar ${photo.slotLabel || photo.name || "fotografia"}`);
  const img = document.createElement("img");
  img.src = photo.url || "";
  img.alt = photo.slotLabel || photo.name || "Fotografia";
  img.loading = "lazy";
  img.decoding = "async";
  thumb.appendChild(img);
  thumb.addEventListener("click", function () {
    if (state.busy || !photo.url) return;
    openPreview({
      type: "image",
      url: photo.url,
      caption: photo.slotLabel ? `${photo.slotLabel} — ${photo.name || ""}` : (photo.name || "Fotografia")
    });
  });

  const body = el("div", "media-card__body");
  body.appendChild(buildMediaBadges(photo, `Fotografia ${String(index + 1).padStart(2, "0")}`));
  body.appendChild(el("span", "media-card__name", photo.name || "Fotografia"));
  const metaParts = [
    photo.source === "local" ? "Arquivo local do projeto" : (photo.size ? formatBytes(photo.size) : "Vercel Blob"),
    formatDate(photo.uploadedAt)
  ].filter(Boolean);
  if (photo.missing) metaParts.push("arquivo ausente no Blob");
  body.appendChild(el("span", "media-card__meta", metaParts.join(" · ")));

  const progress = buildProgressBlock("Enviando...");
  card.append(thumb, body, buildMediaActions(photo, "photo"), progress.wrap);
  card._progress = progress;
  return card;
}

function buildVideoCard(video, index) {
  const card = el("article", "media-card media-card--video");
  card.dataset.id = video.id;
  card.dataset.kind = "video";

  const playerWrap = el("div", "media-card__player");
  if (video.url) {
    const player = document.createElement("video");
    player.controls = true;
    player.muted = true;
    player.playsInline = true;
    player.preload = "metadata";
    if (video.posterUrl) player.poster = video.posterUrl;
    player.src = video.url;
    player.setAttribute("aria-label", `${video.slotLabel || "Vídeo"} — ${video.name || ""}`);
    playerWrap.appendChild(player);
  } else {
    playerWrap.appendChild(el("span", "media-card__player-empty", "Prévia indisponível"));
  }

  const body = el("div", "media-card__body");
  body.appendChild(buildMediaBadges(video, `Vídeo ${String(index + 1).padStart(2, "0")}`));
  body.appendChild(el("span", "media-card__name", video.name || "Vídeo"));
  const metaParts = [
    video.source === "local" ? "Arquivo local do projeto" : (video.size ? formatBytes(video.size) : "Vercel Blob"),
    formatDate(video.uploadedAt)
  ].filter(Boolean);
  if (video.missing) metaParts.push("arquivo ausente no Blob");
  body.appendChild(el("span", "media-card__meta", metaParts.join(" · ")));

  const progress = buildProgressBlock("Enviando...");
  card.append(playerWrap, body, buildMediaActions(video, "video"), progress.wrap);
  card._progress = progress;
  return card;
}

function renderPhotos() {
  const grid = $("#photos-grid");
  grid.replaceChildren();
  if (!state.photos.length) {
    if (!state.blobConfigured) {
      grid.appendChild(emptyState("Armazenamento não conectado", "Conecte o Vercel Blob Store privado (OIDC) para adicionar, substituir ou excluir fotografias."));
    } else {
      grid.appendChild(emptyState("Nenhuma fotografia publicada", "Envie fotografias para exibi-las na galeria do site."));
    }
    return;
  }
  state.photos.forEach(function (photo, index) { grid.appendChild(buildPhotoCard(photo, index)); });
}

function renderVideos() {
  const grid = $("#videos-grid");
  grid.replaceChildren();
  if (!state.videos.length) {
    if (!state.blobConfigured) {
      grid.appendChild(emptyState("Armazenamento não conectado", "Conecte o Vercel Blob Store privado (OIDC) para adicionar, substituir ou excluir vídeos."));
    } else {
      grid.appendChild(emptyState("Nenhum vídeo publicado", "Envie vídeos verticais para exibi-los na seção de vídeos do site."));
    }
    return;
  }
  state.videos.forEach(function (video, index) { grid.appendChild(buildVideoCard(video, index)); });
}

function renderAll() {
  renderStats();
  renderPhotos();
  renderVideos();
  renderPhotoQueue();
  renderVideoQueue();
  updateControls();
}

/* ---------- Fila de fotografias ---------- */
function revokeQueueUrls(queue) {
  queue.forEach(function (item) {
    if (item.url) {
      try { URL.revokeObjectURL(item.url); } catch (error) {}
    }
  });
}

function validateFiles(fileList, kind) {
  const valid = [];
  const types = kind === "photo" ? PHOTO_TYPES : VIDEO_TYPES;
  const maxSize = kind === "photo" ? state.limits.photo : state.limits.video;
  Array.prototype.forEach.call(fileList, function (file) {
    if (!types.includes(file.type)) {
      toast(`Formato não suportado: ${file.name}. Use ${kind === "photo" ? "JPG, PNG ou WEBP" : "MP4, WEBM ou MOV"}.`, "error");
      return;
    }
    if (file.size > maxSize) {
      toast(`${file.name} não foi aceito: excede o limite de ${formatBytes(maxSize)} para ${kind === "photo" ? "fotografias" : "vídeos"}.`, "error");
      return;
    }
    valid.push(file);
  });
  return valid;
}

function renderPhotoQueue() {
  const queue = $("#photo-queue");
  const list = $("#photo-queue-list");
  if (!state.photoQueue.length) {
    queue.hidden = true;
    list.replaceChildren();
    updateControls();
    return;
  }
  queue.hidden = false;
  list.replaceChildren();
  state.photoQueue.forEach(function (item) {
    const card = el("div", "queue__item");
    const thumb = el("div", "queue__thumb");
    const img = el("img");
    img.src = item.url;
    img.alt = item.name;
    thumb.appendChild(img);
    const remove = el("button", "queue__remove", "×");
    remove.type = "button";
    remove.setAttribute("aria-label", `Remover ${item.name} da fila`);
    remove.disabled = state.busy;
    remove.addEventListener("click", function () {
      if (state.busy) return;
      const index = state.photoQueue.findIndex(function (entry) { return entry.id === item.id; });
      if (index >= 0) {
        const removed = state.photoQueue.splice(index, 1)[0];
        try { URL.revokeObjectURL(removed.url); } catch (error) {}
        renderPhotoQueue();
      }
    });
    card.append(thumb, el("span", "queue__name", item.name), el("span", "queue__size", formatBytes(item.size)), remove);
    list.appendChild(card);
  });
  $("#photo-queue-title").textContent = `Fotografias selecionadas (${state.photoQueue.length}) — ${Math.max(0, state.maxPhotos - state.photos.length - state.photoQueue.length)} vaga(s) restante(s)`;
  $("#photo-queue-send").textContent = `Enviar ${state.photoQueue.length} foto${state.photoQueue.length > 1 ? "s" : ""}`;
  updateControls();
}

async function sendPhotoQueue() {
  if (state.busy || !state.photoQueue.length) return;
  setBusy(true);
  const queue = state.photoQueue.slice();
  const total = queue.length;
  const failedIds = new Set();
  let uploaded = 0;
  const progress = $("#photo-upload-progress");
  progress.hidden = false;
  setUploadProgress("photo", `Preparando envio de ${total} fotografia(s)...`, 0);

  for (let i = 0; i < queue.length; i++) {
    const item = queue[i];
    const basePct = (i / total) * 100;
    const span = 100 / total;
    try {
      const pathname = await uploadPhotoFile(item.file, function (percent) {
        setUploadProgress("photo", `Enviando ${i + 1} de ${total}: ${item.name}`, basePct + (percent / 100) * span);
      });
      await api("/api/admin/media", {
        method: "POST",
        body: { action: "commit-add", kind: "photo", pathname: pathname }
      });
      uploaded++;
    } catch (error) {
      failedIds.add(item.id);
      toast(`Falha ao enviar “${item.name}”: ${error.message}`, "error");
      break;
    }
  }

  // mantém na fila apenas os itens que não foram enviados com sucesso
  const uploadedIds = new Set(queue.filter(function (item) { return !failedIds.has(item.id); }).slice(0, uploaded).map(function (item) { return item.id; }));
  state.photoQueue = state.photoQueue.filter(function (item) {
    if (uploadedIds.has(item.id)) {
      try { URL.revokeObjectURL(item.url); } catch (error) {}
      return false;
    }
    return true;
  });
  renderPhotoQueue();
  progress.hidden = true;

  await loadMedia({ silent: true });
  setBusy(false);
  if (uploaded > 0) {
    toast(`${uploaded} fotografia(s) enviada(s) com sucesso. A galeria do site já foi atualizada.`, "success");
  }
}

function startReplacePhoto(photo, file) {
  if (!file) return;
  const valid = validateFiles([file], "photo");
  if (!valid.length) return;
  performReplacePhoto(photo, valid[0]);
}

async function performReplacePhoto(photo, file) {
  if (state.busy || !state.blobConfigured) return;
  setBusy(true);
  const card = $(`#photos-grid .media-card[data-id="${CSS.escape(photo.id)}"]`);
  const progress = card && card._progress;
  if (card) card.classList.add("is-uploading");
  if (progress) {
    progress.wrap.hidden = false;
    progress.labelEl.textContent = "Enviando nova fotografia...";
    progress.fill.style.width = "0%";
  }
  try {
    const pathname = await uploadPhotoFile(file, function (percent) {
      if (progress) {
        progress.labelEl.textContent = `Enviando nova fotografia... ${Math.round(percent)}%`;
        progress.fill.style.width = percent + "%";
      }
    }, { replaceId: photo.id });
    if (progress) {
      progress.labelEl.textContent = "Salvando nova versão...";
      progress.fill.style.width = "100%";
    }
    await api("/api/admin/media", {
      method: "POST",
      body: { action: "commit-replace", kind: "photo", id: photo.id, pathname: pathname }
    });
    toast("Fotografia substituída com sucesso. Use “Desfazer substituição” para voltar à versão anterior.", "success");
  } catch (error) {
    if (card && card._progress) card._progress.wrap.hidden = true;
    toast(`Não foi possível substituir a fotografia: ${error.message}`, "error");
  } finally {
    setBusy(false);
    await loadMedia({ silent: true });
  }
}

async function deletePhoto(photo) {
  if (state.busy) return;
  const ok = await openConfirm({
    title: "Excluir fotografia",
    text: `Tem certeza que deseja excluir “${photo.name || "esta fotografia"}”? Ela também será removida da galeria pública do site.`,
    confirmLabel: "Excluir fotografia"
  });
  if (!ok) return;
  setBusy(true);
  try {
    await api("/api/admin/media", {
      method: "DELETE",
      body: { items: [{ kind: "photo", id: photo.id }] }
    });
    toast("Fotografia excluída com sucesso.", "success");
  } catch (error) {
    toast(error.message, "error");
  } finally {
    setBusy(false);
    await loadMedia({ silent: true });
  }
}

/* ---------- Fila de vídeos ---------- */
function renderVideoQueue() {
  const queue = $("#video-queue");
  const list = $("#video-queue-list");
  if (!state.videoQueue.length) {
    queue.hidden = true;
    list.replaceChildren();
    updateControls();
    return;
  }
  queue.hidden = false;
  list.replaceChildren();
  state.videoQueue.forEach(function (item) {
    const card = el("div", "queue__item");
    const thumb = el("div", "queue__thumb");
    const video = document.createElement("video");
    video.muted = true;
    video.playsInline = true;
    video.preload = "metadata";
    video.src = item.url;
    thumb.appendChild(video);
    const remove = el("button", "queue__remove", "×");
    remove.type = "button";
    remove.setAttribute("aria-label", `Remover ${item.name} da fila`);
    remove.disabled = state.busy;
    remove.addEventListener("click", function () {
      if (state.busy) return;
      const index = state.videoQueue.findIndex(function (entry) { return entry.id === item.id; });
      if (index >= 0) {
        const removed = state.videoQueue.splice(index, 1)[0];
        try { URL.revokeObjectURL(removed.url); } catch (error) {}
        renderVideoQueue();
      }
    });
    card.append(thumb, el("span", "queue__name", item.name), el("span", "queue__size", formatBytes(item.size)), remove);
    list.appendChild(card);
  });
  $("#video-queue-title").textContent = `Vídeos selecionados (${state.videoQueue.length}) — ${Math.max(0, state.maxVideos - state.videos.length - state.videoQueue.length)} vaga(s) restante(s)`;
  $("#video-queue-send").textContent = `Enviar ${state.videoQueue.length} vídeo${state.videoQueue.length > 1 ? "s" : ""}`;
  updateControls();
}

async function sendVideoQueue() {
  if (state.busy || !state.videoQueue.length) return;
  setBusy(true);
  const queue = state.videoQueue.slice();
  const total = queue.length;
  const failedIds = new Set();
  let uploaded = 0;
  const progress = $("#video-upload-progress");
  progress.hidden = false;
  setUploadProgress("video", `Preparando envio de ${total} vídeo(s)...`, 0);

  for (let i = 0; i < queue.length; i++) {
    const item = queue[i];
    const basePct = (i / total) * 100;
    const span = 100 / total;
    try {
      const result = await uploadVideoFile(item.file, function (percent, phaseLabel) {
        setUploadProgress("video", `${i + 1} de ${total}: ${item.name} — ${phaseLabel}`, basePct + (percent / 100) * span);
      });
      await api("/api/admin/media", {
        method: "POST",
        body: {
          action: "commit-add",
          kind: "video",
          pathname: result.videoPathname,
          posterPathname: result.posterPathname || null
        }
      });
      uploaded++;
    } catch (error) {
      failedIds.add(item.id);
      toast(`Falha ao enviar “${item.name}”: ${error.message}`, "error");
      break;
    }
  }

  const uploadedIds = new Set(queue.filter(function (item) { return !failedIds.has(item.id); }).slice(0, uploaded).map(function (item) { return item.id; }));
  state.videoQueue = state.videoQueue.filter(function (item) {
    if (uploadedIds.has(item.id)) {
      try { URL.revokeObjectURL(item.url); } catch (error) {}
      return false;
    }
    return true;
  });
  renderVideoQueue();
  progress.hidden = true;

  await loadMedia({ silent: true });
  setBusy(false);
  if (uploaded > 0) {
    toast(`${uploaded} vídeo(s) enviado(s) com sucesso. A seção de vídeos do site já foi atualizada.`, "success");
  }
}

function startReplaceVideo(video, file) {
  if (!file) return;
  const valid = validateFiles([file], "video");
  if (!valid.length) return;
  performReplaceVideo(video, valid[0]);
}

async function performReplaceVideo(video, file) {
  if (state.busy || !state.blobConfigured) return;
  setBusy(true);
  const card = $(`#videos-grid .media-card[data-id="${CSS.escape(video.id)}"]`);
  const progress = card && card._progress;
  if (card) card.classList.add("is-uploading");
  if (progress) {
    progress.wrap.hidden = false;
    progress.labelEl.textContent = "Enviando novo vídeo...";
    progress.fill.style.width = "0%";
  }
  try {
    const uploaded = await uploadVideoFile(file, function (percent, phaseLabel) {
      if (progress) {
        progress.labelEl.textContent = `${phaseLabel}... ${Math.round(percent)}%`;
        progress.fill.style.width = percent + "%";
      }
    }, { replaceId: video.id });
    if (progress) {
      progress.labelEl.textContent = "Salvando nova versão...";
      progress.fill.style.width = "100%";
    }
    await api("/api/admin/media", {
      method: "POST",
      body: {
        action: "commit-replace",
        kind: "video",
        id: video.id,
        pathname: uploaded.videoPathname,
        posterPathname: uploaded.posterPathname || null
      }
    });
    toast("Vídeo substituído com sucesso. Use “Desfazer substituição” para voltar à versão anterior.", "success");
  } catch (error) {
    if (card && card._progress) card._progress.wrap.hidden = true;
    toast(`Não foi possível substituir o vídeo: ${error.message}`, "error");
  } finally {
    setBusy(false);
    await loadMedia({ silent: true });
  }
}

async function deleteVideo(video) {
  if (state.busy) return;
  const ok = await openConfirm({
    title: "Excluir vídeo",
    text: `Tem certeza que deseja excluir “${video.name || "este vídeo"}”? Ele também será removido da seção de vídeos do site.`,
    confirmLabel: "Excluir vídeo"
  });
  if (!ok) return;
  setBusy(true);
  try {
    await api("/api/admin/media", {
      method: "DELETE",
      body: { items: [{ kind: "video", id: video.id }] }
    });
    toast("Vídeo excluído com sucesso.", "success");
  } catch (error) {
    toast(error.message, "error");
  } finally {
    setBusy(false);
    await loadMedia({ silent: true });
  }
}

async function undoReplacement(kind, item) {
  if (state.busy || !state.blobConfigured) return;
  setBusy(true);
  const progress = item && item.id
    ? $((kind === "photo" ? "#photos-grid" : "#videos-grid") + ` .media-card[data-id="${CSS.escape(item.id)}"]`)
    : null;
  const block = progress && progress._progress;
  if (progress) progress.classList.add("is-uploading");
  if (block) {
    block.wrap.hidden = false;
    block.labelEl.textContent = "Restaurando versão anterior...";
    block.fill.style.width = "35%";
  }
  try {
    await api("/api/admin/media", {
      method: "POST",
      body: { action: "undo-replace", kind: kind, id: item.id }
    });
    toast(
      kind === "photo"
        ? "Fotografia original restaurada com sucesso. A galeria do site já foi atualizada."
        : "Vídeo anterior restaurado com sucesso. A seção de vídeos do site já foi atualizada.",
      "success"
    );
  } catch (error) {
    if (block) block.wrap.hidden = true;
    toast(`Não foi possível desfazer a substituição: ${error.message}`, "error");
  } finally {
    setBusy(false);
    await loadMedia({ silent: true });
  }
}

/* ---------- Dados ---------- */
async function loadMedia(options) {
  const opts = options || {};
  try {
    const data = await api("/api/admin/media");
    state.blobConfigured = Boolean(data.configured);
    state.managed = Boolean(data.managed);
    state.photos = Array.isArray(data.photos) ? data.photos : [];
    state.videos = Array.isArray(data.videos) ? data.videos : [];
    if (data.limits) state.limits = data.limits;
    if (Number.isFinite(Number(data.maxPhotos)) && Number(data.maxPhotos) > 0) state.maxPhotos = Number(data.maxPhotos);
    if (Number.isFinite(Number(data.maxVideos)) && Number(data.maxVideos) > 0) state.maxVideos = Number(data.maxVideos);
    if (data.prefixes) state.prefixes = data.prefixes;
    setGlobalError("");
    renderAll();
  } catch (error) {
    if (error && /Sessão expirada|Não autorizado/.test(error.message || "")) return;
    setGlobalError(error.message || "Não foi possível carregar as mídias.");
    renderAll();
    if (!opts.silent) toast(error.message || "Não foi possível carregar as mídias.", "error");
  }
}

/* ---------- Eventos ---------- */
function bindEvents() {
  $("#login-form").addEventListener("submit", handleLogin);

  $("#toggle-pass").addEventListener("click", function () {
    const input = $("#login-pass");
    const show = input.type === "password";
    input.type = show ? "text" : "password";
    this.textContent = show ? "Ocultar" : "Mostrar";
    this.setAttribute("aria-label", show ? "Ocultar senha" : "Mostrar senha");
  });

  $("#logout-btn").addEventListener("click", handleLogout);

  // Filtros de fotos
  $("#add-photos-btn").addEventListener("click", function () {
    if (state.busy || !state.blobConfigured) return;
    const input = $("#photo-input");
    input.value = "";
    input.click();
  });
  $("#photo-input").addEventListener("change", function () {
    const selected = this.files;
    this.value = "";
    if (state.busy) return;
    const remaining = state.maxPhotos - state.photos.length - state.photoQueue.length;
    if (remaining <= 0) {
      toast("Você atingiu o limite de fotos. Exclua uma foto existente para adicionar outra.", "error");
      return;
    }
    let files = validateFiles(selected, "photo");
    if (files.length > remaining) {
      toast(`Você ainda pode adicionar ${remaining} fotografia(s). ${files.length - remaining} arquivo(s) excedente(s) não foram adicionados.`, "error");
      files = files.slice(0, remaining);
    }
    if (!files.length) return;
    files.forEach(function (file) {
      state.photoQueue.push({
        id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
        file,
        name: file.name,
        size: file.size,
        url: URL.createObjectURL(file)
      });
    });
    renderPhotoQueue();
  });
  $("#photo-queue-cancel").addEventListener("click", function () {
    if (state.busy) return;
    revokeQueueUrls(state.photoQueue);
    state.photoQueue = [];
    $("#photo-upload-progress").hidden = true;
    renderPhotoQueue();
  });
  $("#photo-queue-send").addEventListener("click", sendPhotoQueue);
  $("#photo-replace-input").addEventListener("change", function () {
    const photo = state.replacingPhoto;
    const file = this.files && this.files[0];
    this.value = "";
    state.replacingPhoto = null;
    if (photo && file) startReplacePhoto(photo, file);
  });

  // Filtros de vídeos
  $("#add-videos-btn").addEventListener("click", function () {
    if (state.busy || !state.blobConfigured) return;
    const input = $("#video-input");
    input.value = "";
    input.click();
  });
  $("#video-input").addEventListener("change", function () {
    const selected = this.files;
    this.value = "";
    if (state.busy) return;
    const remaining = state.maxVideos - state.videos.length - state.videoQueue.length;
    if (remaining <= 0) {
      toast("Você atingiu o limite de vídeos. Exclua um vídeo existente para adicionar outro.", "error");
      return;
    }
    let files = validateFiles(selected, "video");
    if (files.length > remaining) {
      toast(`Você ainda pode adicionar ${remaining} vídeo(s). ${files.length - remaining} arquivo(s) excedente(s) não foram adicionados.`, "error");
      files = files.slice(0, remaining);
    }
    if (!files.length) return;
    files.forEach(function (file) {
      state.videoQueue.push({
        id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
        file,
        name: file.name,
        size: file.size,
        url: URL.createObjectURL(file)
      });
    });
    renderVideoQueue();
  });
  $("#video-queue-cancel").addEventListener("click", function () {
    if (state.busy) return;
    revokeQueueUrls(state.videoQueue);
    state.videoQueue = [];
    $("#video-upload-progress").hidden = true;
    renderVideoQueue();
  });
  $("#video-queue-send").addEventListener("click", sendVideoQueue);
  $("#video-replace-input").addEventListener("change", function () {
    const video = state.replacingVideo;
    const file = this.files && this.files[0];
    this.value = "";
    state.replacingVideo = null;
    if (video && file) startReplaceVideo(video, file);
  });

  // Importação

  // Confirm modal
  $("#confirm-ok").addEventListener("click", function () { closeConfirm(true); });
  $("#confirm-cancel").addEventListener("click", function () { closeConfirm(false); });
  $$("#confirm-modal [data-modal-close]").forEach(function (node) {
    node.addEventListener("click", function () { closeConfirm(false); });
  });

  // Preview modal
  $("#preview-close").addEventListener("click", closePreview);
  $$("#preview-modal [data-modal-close]").forEach(function (node) {
    node.addEventListener("click", closePreview);
  });

  document.addEventListener("keydown", function (event) {
    if (event.key !== "Escape") return;
    if (!$("#preview-modal").hidden) closePreview();
    else if (!$("#confirm-modal").hidden) closeConfirm(false);
  });
}

/* ---------- Inicialização ---------- */
bindEvents();
checkSession();
