import { list, put, del, get, issueSignedToken, presignUrl } from "@vercel/blob";

// Entrega privada: URLs assinadas de leitura com validade limitada
export const SIGNED_READ_TTL_MS = 12 * 60 * 60 * 1000;

export const MEDIA_ROOT = "rr-engenharia/";
export const PHOTOS_PREFIX = "rr-engenharia/fotos/";
export const VIDEOS_PREFIX = "rr-engenharia/videos/";
export const POSTERS_PREFIX = "rr-engenharia/videos/posters/";
export const MARKER_PATHNAME = "rr-engenharia/site/initialized";
export const QUOTA_PATHNAME = "rr-engenharia/site/quota.json";

export const PHOTO_EXTENSIONS = ["jpg", "jpeg", "png", "webp"];
export const VIDEO_EXTENSIONS = ["mp4", "webm", "mov", "m4v"];

// Limites rígidos de quantidade cadastrada no site
export const MEDIA_MAX = {
  photo: 15,
  video: 3
};

// Limites de tamanho por arquivo
export const LIMITS = {
  photo: 15 * 1024 * 1024,
  video: 100 * 1024 * 1024,
  poster: 10 * 1024 * 1024
};

// Tempo de vida de uma reserva de vaga (token emitido e ainda não concluído)
export const RESERVATION_TTL_MS = 20 * 60 * 1000;

export const ALLOWED_CONTENT_TYPES = {
  photo: ["image/jpeg", "image/png", "image/webp"],
  video: ["video/mp4", "video/webm", "video/quicktime"],
  poster: ["image/jpeg", "image/png", "image/webp"]
};

export function isAllowedMime(category, mime) {
  const allowed = ALLOWED_CONTENT_TYPES[category];
  if (!allowed) return false;
  return allowed.includes(String(mime || "").toLowerCase());
}

export function isAllowedSize(category, size) {
  const max = LIMITS[category];
  const value = Number(size);
  if (!max || !Number.isFinite(value)) return false;
  return value > 0 && value <= max;
}

function exposedError(message, statusCode) {
  const error = new Error(message);
  error.expose = true;
  error.statusCode = statusCode || 400;
  return error;
}

export { exposedError };

export function isBlobConfigured() {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID);
}

function extOf(pathname) {
  const base = String(pathname || "").split("/").pop() || "";
  const index = base.lastIndexOf(".");
  return index === -1 ? "" : base.slice(index + 1).toLowerCase();
}

function baseKey(pathname) {
  const base = String(pathname || "").split("/").pop() || "";
  const index = base.lastIndexOf(".");
  return index === -1 ? base : base.slice(0, index);
}

export function displayName(pathname) {
  const base = String(pathname || "").split("/").pop() || "";
  const cleaned = base.replace(/^\d{10,}-[a-z0-9]{4,14}-(?:\d+x\d+-)?/i, "");
  return cleaned || base;
}

export function parseDimensions(pathname) {
  const base = String(pathname || "").split("/").pop() || "";
  const match = base.match(/^\d{10,}-[a-z0-9]{4,14}-(\d+)x(\d+)-/i);
  if (!match) return null;
  const width = Number(match[1]);
  const height = Number(match[2]);
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) return null;
  return { width, height };
}

async function listAll(prefix) {
  const blobs = [];
  let cursor;
  for (let page = 0; page < 25; page++) {
    const result = await list({ prefix, limit: 1000, cursor });
    if (result && Array.isArray(result.blobs)) blobs.push(...result.blobs);
    if (!result || !result.hasMore || !result.cursor) break;
    cursor = result.cursor;
  }
  return blobs;
}

export function buildMediaStateFromBlobs(blobs) {
  const list_ = Array.isArray(blobs) ? blobs : [];
  const marker = list_.some(function (blob) { return blob.pathname === MARKER_PATHNAME; });

  const postersByKey = new Map();
  list_.forEach(function (blob) {
    if (!blob || !blob.pathname || !blob.pathname.startsWith(POSTERS_PREFIX)) return;
    if (!PHOTO_EXTENSIONS.includes(extOf(blob.pathname))) return;
    postersByKey.set(baseKey(blob.pathname).toLowerCase(), blob);
  });

  const photos = [];
  const videos = [];

  list_.forEach(function (blob) {
    if (!blob || !blob.pathname || blob.pathname === MARKER_PATHNAME || blob.pathname.endsWith("/")) return;
    const ext = extOf(blob.pathname);
    const uploadedAt = blob.uploadedAt ? new Date(blob.uploadedAt).toISOString() : new Date(0).toISOString();

    if (blob.pathname.startsWith(PHOTOS_PREFIX)) {
      if (!PHOTO_EXTENSIONS.includes(ext)) return;
      const dims = parseDimensions(blob.pathname);
      photos.push({
        url: blob.url,
        pathname: blob.pathname,
        name: displayName(blob.pathname),
        size: Number(blob.size) || 0,
        uploadedAt,
        width: dims ? dims.width : null,
        height: dims ? dims.height : null
      });
      return;
    }

    if (blob.pathname.startsWith(VIDEOS_PREFIX) && !blob.pathname.startsWith(POSTERS_PREFIX)) {
      if (!VIDEO_EXTENSIONS.includes(ext)) return;
      const poster = postersByKey.get(baseKey(blob.pathname).toLowerCase());
      videos.push({
        url: blob.url,
        pathname: blob.pathname,
        name: displayName(blob.pathname),
        size: Number(blob.size) || 0,
        uploadedAt,
        posterUrl: poster ? poster.url : null,
        posterPathname: poster ? poster.pathname : null
      });
    }
  });

  const byUploadedAt = function (a, b) {
    const ta = Date.parse(a.uploadedAt) || 0;
    const tb = Date.parse(b.uploadedAt) || 0;
    return ta - tb || a.pathname.localeCompare(b.pathname);
  };
  photos.sort(byUploadedAt);
  videos.sort(byUploadedAt);

  return {
    configured: isBlobConfigured(),
    managed: marker,
    photos,
    videos,
    totals: {
      photos: photos.length,
      videos: videos.length,
      photosBytes: photos.reduce(function (sum, item) { return sum + item.size; }, 0),
      videosBytes: videos.reduce(function (sum, item) { return sum + item.size; }, 0)
    }
  };
}

export async function getMediaState() {
  if (!isBlobConfigured()) {
    return buildMediaStateFromBlobs([]);
  }
  const blobs = await listAll(MEDIA_ROOT);
  return buildMediaStateFromBlobs(blobs);
}

export async function ensureInitialized() {
  if (!isBlobConfigured()) throw new Error("Armazenamento não configurado.");
  await put(MARKER_PATHNAME, "initialized", {
    access: "private",
    addRandomSuffix: false,
    allowOverwrite: true,
    contentType: "text/plain"
  });
}

export function validateUploadPathname(category, pathname) {
  if (!category || !Object.prototype.hasOwnProperty.call(ALLOWED_CONTENT_TYPES, category)) {
    return { ok: false, error: "Categoria de arquivo inválida." };
  }
  if (typeof pathname !== "string" || !pathname || pathname.length > 240) {
    return { ok: false, error: "Nome de arquivo inválido." };
  }
  if (!/^[A-Za-z0-9._/-]+$/.test(pathname) || pathname.includes("..") || pathname.startsWith("/") || pathname.includes("//")) {
    return { ok: false, error: "Caminho de arquivo inválido." };
  }
  const ext = extOf(pathname);

  if (category === "photo") {
    if (!pathname.startsWith(PHOTOS_PREFIX) || pathname.slice(PHOTOS_PREFIX.length).includes("/")) {
      return { ok: false, error: "As fotografias devem ser enviadas para a pasta de fotos." };
    }
    if (!PHOTO_EXTENSIONS.includes(ext)) {
      return { ok: false, error: "Formato de fotografia não permitido. Use JPG, PNG ou WEBP." };
    }
  } else if (category === "video") {
    if (!pathname.startsWith(VIDEOS_PREFIX) || pathname.startsWith(POSTERS_PREFIX)) {
      return { ok: false, error: "Os vídeos devem ser enviados para a pasta de vídeos." };
    }
    if (pathname.slice(VIDEOS_PREFIX.length).includes("/")) {
      return { ok: false, error: "Caminho de vídeo inválido." };
    }
    if (!VIDEO_EXTENSIONS.includes(ext)) {
      return { ok: false, error: "Formato de vídeo não permitido. Use MP4, WEBM ou MOV." };
    }
  } else if (category === "poster") {
    if (!pathname.startsWith(POSTERS_PREFIX) || pathname.slice(POSTERS_PREFIX.length).includes("/")) {
      return { ok: false, error: "Os posters devem ser enviados para a pasta de posters." };
    }
    if (!PHOTO_EXTENSIONS.includes(ext)) {
      return { ok: false, error: "Formato de poster não permitido." };
    }
  }

  return { ok: true, error: "" };
}

function isAllowedMediaPathname(pathname) {
  if (typeof pathname !== "string" || !pathname) return false;
  if (pathname === MARKER_PATHNAME) return false;
  if (!pathname.startsWith(PHOTOS_PREFIX) && !pathname.startsWith(VIDEOS_PREFIX)) return false;
  if (pathname.includes("..")) return false;
  return true;
}

export async function deleteMediaBlobs(pathnames) {
  if (!isBlobConfigured()) throw new Error("Armazenamento não configurado.");
  const requested = Array.isArray(pathnames) ? pathnames : [pathnames];
  const unique = Array.from(new Set(requested.filter(isAllowedMediaPathname)));
  if (!unique.length) return { deleted: 0, deletedPathnames: [] };
  if (unique.length > 60) throw new Error("Muitos arquivos em uma única exclusão.");

  const blobs = await listAll(MEDIA_ROOT);
  const byPathname = new Map(blobs.map(function (blob) { return [blob.pathname, blob]; }));
  const deletedPathnames = [];
  unique.forEach(function (pathname) {
    if (byPathname.has(pathname)) deletedPathnames.push(pathname);
  });

  if (deletedPathnames.length) {
    await del(deletedPathnames);
  }
  await ensureInitialized();
  return { deleted: deletedPathnames.length, deletedPathnames };
}

/* ---------------------------------------------------------
   Controle de vagas (limites de 15 fotos e 3 vídeos)
   - A contagem efetiva vem sempre dos blobs reais no armazenamento.
   - Reservas temporárias evitam corrida entre uploads simultâneos.
   --------------------------------------------------------- */
function normalizeQuotaData(raw) {
  const source = raw && typeof raw === "object" && Array.isArray(raw.reservations) ? raw.reservations : [];
  const reservations = [];
  source.forEach(function (item) {
    if (!item || typeof item !== "object") return;
    if (item.kind !== "photo" && item.kind !== "video") return;
    if (typeof item.pathname !== "string" || !item.pathname) return;
    const expiresAt = Number(item.expiresAt);
    if (!Number.isFinite(expiresAt)) return;
    reservations.push({
      id: typeof item.id === "string" ? item.id : `${expiresAt}-${Math.random().toString(36).slice(2, 8)}`,
      kind: item.kind,
      pathname: item.pathname,
      replacePathname: typeof item.replacePathname === "string" && item.replacePathname ? item.replacePathname : null,
      expiresAt
    });
  });
  return { version: 1, reservations: reservations.slice(-200) };
}

export function evaluateUploadPermission(options) {
  const state = (options && options.state) || { photos: [], videos: [] };
  const kind = options && options.kind;
  const now = Number(options && options.now) || Date.now();
  if (!Object.prototype.hasOwnProperty.call(MEDIA_MAX, kind)) {
    return { ok: false, code: "INVALID_KIND", error: "Categoria de arquivo inválida." };
  }

  const photos = Array.isArray(state.photos) ? state.photos : [];
  const videos = Array.isArray(state.videos) ? state.videos : [];
  const items = kind === "photo" ? photos : videos;
  const max = MEDIA_MAX[kind];

  const allPathnames = new Set(
    photos.concat(videos)
      .map(function (item) { return item && item.pathname; })
      .filter(Boolean)
  );
  const active = (Array.isArray(options && options.reservations) ? options.reservations : [])
    .filter(function (r) { return r && Number(r.expiresAt) > now; });
  // Reservas cujo arquivo já apareceu no armazenamento não contam em dobro
  const pending = active.filter(function (r) { return !allPathnames.has(r.pathname); });
  const pendingNormal = pending.filter(function (r) { return r.kind === kind && !r.replacePathname; }).length;
  const effective = items.length + pendingNormal;

  const replaceId = options && options.replaceId;
  const replacePathname = options && options.replacePathname;
  const replaceKey = replaceId ? "id:" + replaceId : replacePathname;
  if (replaceKey) {
    if (typeof replaceKey !== "string" || !replaceKey) {
      return { ok: false, code: "INVALID_REPLACE", error: "Arquivo de substituição inválido." };
    }
    const target = replaceId
      ? items.some(function (item) { return item && item.id === replaceId; })
      : items.some(function (item) { return item && item.pathname === replacePathname; });
    if (!target) {
      return { ok: false, code: "REPLACE_NOT_FOUND", error: "A mídia que será substituída não existe mais. Atualize a página e tente novamente." };
    }
    if (active.some(function (r) { return r.replacePathname === replaceKey; })) {
      return { ok: false, code: "REPLACE_IN_PROGRESS", error: "Já existe uma substituição em andamento para essa mídia." };
    }
    return { ok: true, replacement: true, current: items.length, pending: pendingNormal, effective, max, available: Math.max(0, max - effective) };
  }

  if (effective >= max) {
    const error = kind === "photo"
      ? "Você atingiu o limite de fotos. Exclua uma foto existente para adicionar outra."
      : "Você atingiu o limite de vídeos. Exclua um vídeo existente para adicionar outro.";
    return { ok: false, code: kind === "photo" ? "PHOTO_LIMIT" : "VIDEO_LIMIT", error, current: items.length, pending: pendingNormal, effective, max, available: 0 };
  }

  return { ok: true, replacement: false, current: items.length, pending: pendingNormal, effective, max, available: Math.max(0, max - effective) };
}

export function posterMatchesVideo(pathname, videos, reservations, now) {
  const base = baseKey(pathname).toLowerCase();
  const videoList = Array.isArray(videos) ? videos : [];
  if (videoList.some(function (video) { return baseKey(video.pathname).toLowerCase() === base; })) return true;
  const current = Number(now) || Date.now();
  return (Array.isArray(reservations) ? reservations : []).some(function (r) {
    return r && r.kind === "video" && Number(r.expiresAt) > current && baseKey(r.pathname).toLowerCase() === base;
  });
}

function isNotFoundError(error) {
  if (!error) return false;
  const name = error.name || (error.constructor && error.constructor.name) || "";
  const message = String(error.message || "");
  return name === "BlobNotFoundError" || error.statusCode === 404 || /not found|404/i.test(message);
}

async function readQuotaDoc() {
  try {
    const result = await get(QUOTA_PATHNAME, { access: "private", useCache: false });
    if (result && result.statusCode === 200 && result.stream) {
      const text = await new Response(result.stream).text();
      let raw = null;
      try { raw = text ? JSON.parse(text) : null; } catch { raw = null; }
      return {
        etag: result.blob && result.blob.etag ? result.blob.etag : null,
        data: normalizeQuotaData(raw)
      };
    }
    return { etag: null, data: normalizeQuotaData(null) };
  } catch (error) {
    if (isNotFoundError(error)) return { etag: null, data: normalizeQuotaData(null) };
    throw error;
  }
}

async function writeQuotaDoc(data, etag) {
  const options = {
    access: "private",
    addRandomSuffix: false,
    contentType: "application/json"
  };
  if (etag) {
    options.allowOverwrite = true;
    options.ifMatch = etag;
  } else {
    options.allowOverwrite = false;
  }
  return put(QUOTA_PATHNAME, JSON.stringify({ version: 1, reservations: data.reservations }), options);
}

export async function reserveUploadSlot(options) {
  if (!isBlobConfigured()) throw exposedError("Armazenamento não configurado.", 503);
  const kind = options && options.kind;
  const pathname = options && options.pathname;
  const replaceId = options && options.replaceId ? String(options.replaceId) : null;
  const replacePathname = options && options.replacePathname ? options.replacePathname : null;
  const replaceKey = replaceId ? "id:" + replaceId : replacePathname;
  const maxAttempts = 8;

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const now = Date.now();
    let mediaState;
    let quota;
    try {
      mediaState = options && options.state ? options.state : await getMediaState();
      quota = await readQuotaDoc();
    } catch (error) {
      await new Promise(function (resolve) { setTimeout(resolve, 50 + Math.random() * 80); });
      continue;
    }

    const decision = evaluateUploadPermission({
      state: mediaState,
      reservations: quota.data.reservations,
      kind: kind,
      pathname: pathname,
      replaceId: replaceId,
      replacePathname: replacePathname,
      now: now
    });
    if (!decision.ok) {
      const limitCodes = ["PHOTO_LIMIT", "VIDEO_LIMIT", "REPLACE_IN_PROGRESS", "REPLACE_NOT_FOUND"];
      throw exposedError(decision.error, limitCodes.includes(decision.code) ? 409 : 400);
    }

    const existingSet = new Set(
      mediaState.photos.concat(mediaState.videos)
        .map(function (item) { return item && item.pathname; })
        .filter(Boolean)
    );
    const kept = quota.data.reservations.filter(function (r) {
      return r.expiresAt > now && !existingSet.has(r.pathname);
    });
    const reservation = {
      id: `${now}-${Math.random().toString(36).slice(2, 10)}`,
      kind: kind,
      pathname: pathname,
      replacePathname: replaceKey,
      expiresAt: now + RESERVATION_TTL_MS
    };

    try {
      await writeQuotaDoc({ reservations: kept.concat([reservation]) }, quota.etag);
      return { reservation: reservation, decision: decision };
    } catch (error) {
      // Outra requisição simultânea alterou o documento (ETag) — tenta novamente
      await new Promise(function (resolve) { setTimeout(resolve, 60 + Math.random() * 90); });
    }
  }

  throw exposedError("Não foi possível reservar uma vaga agora. Tente novamente em instantes.", 503);
}

export async function releaseUploadReservation(pathname) {
  if (!isBlobConfigured() || !pathname) return;
  for (let attempt = 0; attempt < 6; attempt++) {
    let quota;
    try {
      quota = await readQuotaDoc();
    } catch (error) {
      return;
    }
    const now = Date.now();
    const before = quota.data.reservations;
    const after = before.filter(function (r) { return r.expiresAt > now && r.pathname !== pathname; });
    if (after.length === before.length) return;
    try {
      await writeQuotaDoc({ reservations: after }, quota.etag);
      return;
    } catch (error) {
      await new Promise(function (resolve) { setTimeout(resolve, 60 + Math.random() * 80); });
    }
  }
}

export async function authorizePosterUpload(pathname) {
  if (!isBlobConfigured()) throw exposedError("Armazenamento não configurado.", 503);
  const mediaState = await getMediaState();
  const quota = await readQuotaDoc();
  if (!posterMatchesVideo(pathname, mediaState.videos, quota.data.reservations, Date.now())) {
    return { ok: false, error: "A capa precisa corresponder a um vídeo cadastrado." };
  }
  return { ok: true };
}

/* ---------------------------------------------------------
   Entrega segura (blobs privados)
   Gera URLs assinadas de leitura (GET) de curta duração para
   que o navegador carregue fotos/vídeos diretamente do Blob
   sem expor token nem tornar o armazenamento público.
   --------------------------------------------------------- */
export async function signMediaState(state, options) {
  const source = state || { photos: [], videos: [] };
  const photos = Array.isArray(source.photos) ? source.photos : [];
  const videos = Array.isArray(source.videos) ? source.videos : [];
  if (!isBlobConfigured()) {
    return Object.assign({}, source, { photos: photos, videos: videos });
  }

  const pathnames = [];
  photos.forEach(function (photo) { if (photo && photo.pathname) pathnames.push(photo.pathname); });
  videos.forEach(function (video) {
    if (video && video.pathname) pathnames.push(video.pathname);
    if (video && video.posterPathname) pathnames.push(video.posterPathname);
  });
  if (!pathnames.length) {
    return Object.assign({}, source, { photos: photos, videos: videos });
  }

  const ttl = options && Number.isFinite(Number(options.ttlMs)) ? Number(options.ttlMs) : SIGNED_READ_TTL_MS;
  const validUntil = Date.now() + ttl;
  const signedToken = await issueSignedToken({
    pathname: "*",
    operations: ["get"],
    validUntil: validUntil
  });

  const cache = new Map();
  async function presignRead(pathname) {
    if (!pathname) return null;
    if (cache.has(pathname)) return cache.get(pathname);
    const result = await presignUrl(signedToken, {
      operation: "get",
      pathname: pathname,
      access: "private",
      validUntil: validUntil
    });
    const url = result && result.presignedUrl ? result.presignedUrl : null;
    cache.set(pathname, url);
    return url;
  }

  const signedPhotos = [];
  for (const photo of photos) {
    signedPhotos.push(Object.assign({}, photo, { url: await presignRead(photo.pathname) }));
  }
  const signedVideos = [];
  for (const video of videos) {
    const videoUrl = await presignRead(video.pathname);
    const posterUrl = video.posterPathname ? await presignRead(video.posterPathname) : null;
    signedVideos.push(Object.assign({}, video, { url: videoUrl, posterUrl: posterUrl || null }));
  }

  return Object.assign({}, source, { photos: signedPhotos, videos: signedVideos });
}

export function toPublicMediaState(state) {
  return {
    configured: Boolean(state && state.configured),
    managed: Boolean(state && state.managed),
    photos: (state && state.photos ? state.photos : []).map(function (photo) {
      return {
        url: photo.url,
        name: photo.name,
        width: photo.width,
        height: photo.height
      };
    }),
    videos: (state && state.videos ? state.videos : []).map(function (video) {
      return {
        url: video.url,
        posterUrl: video.posterUrl,
        name: video.name
      };
    })
  };
}
