import { get, put, del } from "@vercel/blob";
import {
  isBlobConfigured,
  getMediaState,
  signMediaState,
  ensureInitialized,
  releaseUploadReservation,
  validateUploadPathname,
  displayName,
  parseDimensions,
  MEDIA_MAX,
  LIMITS,
  ALLOWED_CONTENT_TYPES,
  PHOTOS_PREFIX,
  VIDEOS_PREFIX,
  POSTERS_PREFIX,
  exposedError
} from "./blobMedia.mjs";

export const CATALOG_PATHNAME = "rr-engenharia/site/catalog.json";

const LOCAL_PHOTO_BASE = "/assets/img/projetos/";
const LOCAL_VIDEO_BASE = "/assets/videos/";
const LOCAL_POSTER_BASE = "/assets/img/videos/";

// Acervo local já aprovado na landing page (usado como catálogo inicial virtual)
export const LOCAL_PHOTOS = [
  { file: "projeto-01.jpg", width: 900, height: 1600 },
  { file: "projeto-02.jpg", width: 900, height: 1600 },
  { file: "projeto-03.jpg", width: 900, height: 1600 },
  { file: "projeto-04.jpg", width: 963, height: 1280 },
  { file: "projeto-05.jpg", width: 413, height: 497 },
  { file: "projeto-06.jpg", width: 900, height: 1600 },
  { file: "projeto-07.jpg", width: 900, height: 1600 },
  { file: "projeto-08.jpg", width: 1448, height: 1086 },
  { file: "projeto-09.jpg", width: 1200, height: 1600 },
  { file: "projeto-10.jpg", width: 963, height: 1280 },
  { file: "projeto-11.jpg", width: 900, height: 1600 },
  { file: "projeto-12.jpg", width: 900, height: 1600 },
  { file: "projeto-13.jpg", width: 1600, height: 1200 },
  { file: "projeto-14.jpg", width: 900, height: 1600 },
  { file: "projeto-15.jpg", width: 900, height: 1600 }
];

export const LOCAL_VIDEOS = [
  { file: "video-01.mp4", poster: "video-01.jpg", width: 480, height: 864 },
  { file: "video-02.mp4", poster: "video-02.jpg", width: 464, height: 832 },
  { file: "video-03.mp4", poster: "video-03.jpg", width: 480, height: 860 }
];

function pad2(number) {
  return number < 10 ? "0" + number : String(number);
}

function num(value) {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

function baseOf(pathname) {
  const base = String(pathname || "").split("/").pop() || "";
  const index = base.lastIndexOf(".");
  return index === -1 ? base : base.slice(0, index);
}

function generateId(prefix) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

/* ---------------------------------------------------------
   Normalização / catálogo local / legado
   --------------------------------------------------------- */
function cleanDescriptor(raw, kind) {
  if (!raw || typeof raw !== "object") return null;
  const source = raw.source === "blob" ? "blob" : raw.source === "local" ? "local" : null;
  if (!source) return null;

  if (source === "local") {
    const local = typeof raw.local === "string" && raw.local ? raw.local : null;
    if (!local) return null;
    if (kind === "photo") {
      return {
        source: "local",
        local,
        pathname: null,
        width: num(raw.width),
        height: num(raw.height),
        name: typeof raw.name === "string" && raw.name ? raw.name : local
      };
    }
    return {
      source: "local",
      local,
      localPoster: typeof raw.localPoster === "string" && raw.localPoster ? raw.localPoster : null,
      pathname: null,
      posterPathname: null,
      name: typeof raw.name === "string" && raw.name ? raw.name : local
    };
  }

  const pathname = typeof raw.pathname === "string" && raw.pathname ? raw.pathname : null;
  if (!pathname) return null;
  if (kind === "photo") {
    return {
      source: "blob",
      local: null,
      pathname,
      width: num(raw.width),
      height: num(raw.height),
      name: typeof raw.name === "string" && raw.name ? raw.name : displayName(pathname)
    };
  }
  return {
    source: "blob",
    local: null,
    localPoster: null,
    pathname,
    posterPathname: typeof raw.posterPathname === "string" && raw.posterPathname ? raw.posterPathname : null,
    name: typeof raw.name === "string" && raw.name ? raw.name : displayName(pathname)
  };
}

function descriptorOf(item) {
  return cleanDescriptor(item, item && item.localPoster !== undefined ? "video" : "photo");
}

function normalizeCatalog(raw) {
  const photosRaw = raw && Array.isArray(raw.photos) ? raw.photos : [];
  const videosRaw = raw && Array.isArray(raw.videos) ? raw.videos : [];
  const photos = [];
  const videos = [];

  photosRaw.forEach(function (rawItem, index) {
    const current = cleanDescriptor(rawItem, "photo");
    if (!current) return;
    photos.push(Object.assign({}, current, {
      id: typeof rawItem.id === "string" && rawItem.id ? rawItem.id : `foto-${pad2(index + 1)}`,
      updatedAt: typeof rawItem.updatedAt === "string" ? rawItem.updatedAt : null,
      previous: rawItem.previous ? cleanDescriptor(rawItem.previous, "photo") : null
    }));
  });

  videosRaw.forEach(function (rawItem, index) {
    const current = cleanDescriptor(rawItem, "video");
    if (!current) return;
    videos.push(Object.assign({}, current, {
      id: typeof rawItem.id === "string" && rawItem.id ? rawItem.id : `video-${pad2(index + 1)}`,
      updatedAt: typeof rawItem.updatedAt === "string" ? rawItem.updatedAt : null,
      previous: rawItem.previous ? cleanDescriptor(rawItem.previous, "video") : null
    }));
  });

  return { version: 1, photos, videos };
}

function buildLocalVirtualCatalog() {
  const photos = LOCAL_PHOTOS.map(function (photo, index) {
    return {
      id: `foto-local-${pad2(index + 1)}`,
      source: "local",
      local: photo.file,
      pathname: null,
      width: photo.width,
      height: photo.height,
      name: photo.file,
      updatedAt: null,
      previous: null
    };
  });
  const videos = LOCAL_VIDEOS.map(function (video, index) {
    return {
      id: `video-local-${pad2(index + 1)}`,
      source: "local",
      local: video.file,
      localPoster: video.poster,
      pathname: null,
      posterPathname: null,
      name: video.file,
      updatedAt: null,
      previous: null
    };
  });
  return { photos, videos };
}

export function buildInitialCatalogFromRaw(rawState) {
  // Legado = somente quando o marcador de gerenciamento já existia.
  // Blobs recém-enviados e ainda não commitados (sem catálogo/marcador) NÃO
  // podem substituir o catálogo virtual local.
  const hasLegacy = Boolean(rawState && rawState.managed);
  if (!hasLegacy) {
    const local = buildLocalVirtualCatalog();
    return { managed: false, photos: local.photos, videos: local.videos };
  }

  const photos = (rawState.photos || []).map(function (photo, index) {
    const dims = parseDimensions(photo.pathname);
    return {
      id: `blob-foto-${pad2(index + 1)}`,
      source: "blob",
      local: null,
      pathname: photo.pathname,
      width: (dims && dims.width) || photo.width || null,
      height: (dims && dims.height) || photo.height || null,
      name: photo.name || displayName(photo.pathname),
      updatedAt: photo.uploadedAt || null,
      previous: null
    };
  });
  const videos = (rawState.videos || []).map(function (video, index) {
    return {
      id: `blob-video-${pad2(index + 1)}`,
      source: "blob",
      local: null,
      localPoster: null,
      pathname: video.pathname,
      posterPathname: video.posterPathname || null,
      name: video.name || displayName(video.pathname),
      updatedAt: video.uploadedAt || null,
      previous: null
    };
  });
  return { managed: true, photos, videos };
}

/* ---------------------------------------------------------
   Leitura/escrita do catálogo no Vercel Blob privado
   --------------------------------------------------------- */
function isNotFoundError(error) {
  if (!error) return false;
  const name = error.name || (error.constructor && error.constructor.name) || "";
  return name === "BlobNotFoundError" || error.statusCode === 404 || /not found|404/i.test(String(error.message || ""));
}

export function normalizeEtag(etag) {
  if (typeof etag !== "string") return null;
  const trimmed = etag.trim();
  if (!trimmed) return null;
  const strong = trimmed.replace(/^W\//i, "").trim();
  return strong || null;
}

export function buildCatalogWriteOptions(etag, exists) {
  const options = {
    access: "private",
    addRandomSuffix: false,
    contentType: "application/json"
  };
  if (exists) {
    const strongEtag = normalizeEtag(etag);
    if (!strongEtag) {
      throw new Error("Não é possível gravar o catálogo: ETag ausente para gravação condicional.");
    }
    options.allowOverwrite = true;
    options.ifMatch = strongEtag;
  } else {
    options.allowOverwrite = false;
  }
  return options;
}

async function readCatalogDoc() {
  try {
    const result = await get(CATALOG_PATHNAME, { access: "private", useCache: false });
    if (!result) return { exists: false, etag: null, data: null };
    if (result.statusCode === 200 && result.stream) {
      const text = await new Response(result.stream).text();
      let raw;
      try {
        raw = JSON.parse(text);
      } catch {
        throw new Error("Catálogo de mídias inválido no armazenamento.");
      }
      return {
        exists: true,
        etag: normalizeEtag(result.blob && result.blob.etag ? result.blob.etag : null),
        data: normalizeCatalog(raw)
      };
    }
    return { exists: false, etag: null, data: null };
  } catch (error) {
    if (isNotFoundError(error)) return { exists: false, etag: null, data: null };
    throw error;
  }
}

async function writeCatalogDoc(data, etag, exists) {
  const options = buildCatalogWriteOptions(etag, exists);
  return put(CATALOG_PATHNAME, JSON.stringify({ version: 1, photos: data.photos, videos: data.videos }), options);
}

export async function getCatalogState() {
  if (!isBlobConfigured()) {
    const local = buildLocalVirtualCatalog();
    return {
      configured: false,
      exists: false,
      managed: false,
      photos: local.photos,
      videos: local.videos,
      rawState: null
    };
  }
  const rawState = await getMediaState();
  const doc = await readCatalogDoc();
  if (doc.exists && doc.data) {
    return {
      configured: true,
      exists: true,
      managed: true,
      photos: doc.data.photos,
      videos: doc.data.videos,
      rawState,
      etag: doc.etag
    };
  }
  const base = buildInitialCatalogFromRaw(rawState);
  return {
    configured: true,
    exists: false,
    managed: base.managed,
    photos: base.photos,
    videos: base.videos,
    rawState,
    etag: null
  };
}

async function loadMutableCatalog() {
  if (!isBlobConfigured()) {
    throw exposedError("Armazenamento não configurado. Conecte um Vercel Blob Store privado ao projeto (BLOB_STORE_ID) com OIDC.", 503);
  }
  const rawState = await getMediaState();
  const doc = await readCatalogDoc();
  if (doc.exists && doc.data) {
    return { data: doc.data, exists: true, etag: doc.etag, rawState };
  }
  const base = buildInitialCatalogFromRaw(rawState);
  return {
    data: { version: 1, photos: base.photos, videos: base.videos },
    exists: false,
    etag: null,
    rawState
  };
}

function collectReferencedPathnames(data) {
  const set = new Set();
  function add(item) {
    if (!item) return;
    if (item.pathname) set.add(item.pathname);
    if (item.posterPathname) set.add(item.posterPathname);
    if (item.previous) add(item.previous);
  }
  (data.photos || []).forEach(add);
  (data.videos || []).forEach(add);
  return set;
}

function isSafeBlobPath(pathname) {
  return typeof pathname === "string" &&
    (pathname.startsWith(PHOTOS_PREFIX) || pathname.startsWith(VIDEOS_PREFIX));
}

function collectItemBlobs(item, target) {
  if (!item) return;
  if (item.pathname) target.push(item.pathname);
  if (item.posterPathname) target.push(item.posterPathname);
  if (item.previous) {
    if (item.previous.pathname) target.push(item.previous.pathname);
    if (item.previous.posterPathname) target.push(item.previous.posterPathname);
  }
}

async function cleanupUnreferenced(candidates, newData) {
  const referenced = collectReferencedPathnames(newData);
  const toDelete = Array.from(new Set((candidates || []).filter(function (pathname) {
    return isSafeBlobPath(pathname) && !referenced.has(pathname);
  })));
  if (!toDelete.length) return;
  try {
    await del(toDelete);
  } catch (error) {
    console.error("[catalog] Falha ao limpar arquivos antigos:", error && error.message ? error.message : error);
  }
}

async function mutateCatalog(mutator) {
  let lastError = null;
  for (let attempt = 0; attempt < 8; attempt++) {
    const ctx = await loadMutableCatalog();
    const outcome = await mutator(ctx);
    try {
      await writeCatalogDoc(outcome.data, ctx.etag, ctx.exists);
    } catch (error) {
      lastError = error;
      await new Promise(function (resolve) { setTimeout(resolve, 60 + Math.random() * 90); });
      continue;
    }

    try {
      await ensureInitialized();
    } catch (error) {
      console.error("[catalog] Falha ao atualizar marcador:", error && error.message ? error.message : error);
    }
    if (outcome.newPathname) {
      try { await releaseUploadReservation(outcome.newPathname); } catch (error) {}
    }
    await cleanupUnreferenced(outcome.cleanup || [], outcome.data);
    return outcome.result;
  }
  console.error("[catalog] Falha ao salvar catálogo:", lastError && lastError.message ? lastError.message : lastError);
  throw exposedError("Não foi possível salvar a alteração no catálogo de mídias agora. Tente novamente.", 503);
}

/* ---------------------------------------------------------
   Consultas a blobs brutos
   --------------------------------------------------------- */
function findRawBlob(rawState, kind, pathname) {
  if (!rawState) return null;
  const list = kind === "photo" ? rawState.photos : rawState.videos;
  return list.find(function (item) { return item.pathname === pathname; }) || null;
}

function isValidPoster(rawState, posterPathname, videoPathname) {
  if (!posterPathname || !posterPathname.startsWith(POSTERS_PREFIX)) return false;
  if (baseOf(posterPathname).toLowerCase() !== baseOf(videoPathname).toLowerCase()) return false;
  const rawVideo = rawState.videos.find(function (video) { return video.pathname === videoPathname; });
  return Boolean(rawVideo && rawVideo.posterPathname === posterPathname);
}

/* ---------------------------------------------------------
   Operações de catálogo (add / replace / undo / delete)
   --------------------------------------------------------- */
export async function addCatalogMedia(options) {
  const kind = options && options.kind;
  const pathname = options && options.pathname;
  const posterPathname = options && options.posterPathname ? options.posterPathname : null;
  if (kind !== "photo" && kind !== "video") throw exposedError("Categoria de arquivo inválida.", 400);
  const pathValidation = validateUploadPathname(kind, pathname);
  if (!pathValidation.ok) throw exposedError(pathValidation.error, 400);
  if (kind === "video" && posterPathname) {
    const posterValidation = validateUploadPathname("poster", posterPathname);
    if (!posterValidation.ok) throw exposedError(posterValidation.error, 400);
  }

  return mutateCatalog(async function (ctx) {
    const raw = findRawBlob(ctx.rawState, kind, pathname);
    if (!raw) throw exposedError("O arquivo enviado não foi encontrado no armazenamento.", 400);

    const items = kind === "photo" ? ctx.data.photos : ctx.data.videos;
    if (items.length >= MEDIA_MAX[kind]) {
      throw exposedError(
        kind === "photo"
          ? "Você atingiu o limite de fotos. Exclua uma foto existente para adicionar outra."
          : "Você atingiu o limite de vídeos. Exclua um vídeo existente para adicionar outro.",
        409
      );
    }

    const existingIds = new Set(ctx.data.photos.concat(ctx.data.videos).map(function (item) { return item.id; }));
    let id = generateId(kind === "photo" ? "foto" : "video");
    while (existingIds.has(id)) id = generateId(kind === "photo" ? "foto" : "video");

    let newItem;
    if (kind === "photo") {
      const dims = parseDimensions(pathname);
      newItem = {
        id,
        source: "blob",
        local: null,
        pathname,
        width: (dims && dims.width) || raw.width || null,
        height: (dims && dims.height) || raw.height || null,
        name: displayName(pathname),
        updatedAt: new Date().toISOString(),
        previous: null
      };
    } else {
      if (posterPathname && !isValidPoster(ctx.rawState, posterPathname, pathname)) {
        throw exposedError("A capa enviada não corresponde ao vídeo.", 400);
      }
      newItem = {
        id,
        source: "blob",
        local: null,
        localPoster: null,
        pathname,
        posterPathname: posterPathname || null,
        name: displayName(pathname),
        updatedAt: new Date().toISOString(),
        previous: null
      };
    }

    const nextItems = items.concat([newItem]);
    const nextData = kind === "photo"
      ? Object.assign({}, ctx.data, { photos: nextItems })
      : Object.assign({}, ctx.data, { videos: nextItems });

    return { data: nextData, cleanup: [], newPathname: pathname, result: { ok: true, id: newItem.id } };
  });
}

export function buildReplacedCatalog(data, rawState, options) {
  const kind = options.kind;
  const id = options.id;
  const pathname = options.pathname;
  const posterPathname = options.posterPathname || null;
  const items = kind === "photo" ? data.photos : data.videos;
  const index = items.findIndex(function (item) { return item.id === id; });
  if (index === -1) {
    throw exposedError("A mídia que será substituída não existe mais. Atualize a página e tente novamente.", 404);
  }
  const raw = findRawBlob(rawState, kind, pathname);
  if (!raw) throw exposedError("O arquivo enviado não foi encontrado no armazenamento.", 400);

  const oldItem = items[index];
  const previous = descriptorOf(oldItem);
  if (!previous) throw exposedError("A mídia atual está em formato inválido.", 400);

  let newItem;
  if (kind === "photo") {
    const dims = parseDimensions(pathname);
    newItem = {
      id: oldItem.id,
      source: "blob",
      local: null,
      pathname,
      width: (dims && dims.width) || raw.width || null,
      height: (dims && dims.height) || raw.height || null,
      name: displayName(pathname),
      updatedAt: new Date().toISOString(),
      previous
    };
  } else {
    if (posterPathname && !isValidPoster(rawState, posterPathname, pathname)) {
      throw exposedError("A capa enviada não corresponde ao vídeo.", 400);
    }
    newItem = {
      id: oldItem.id,
      source: "blob",
      local: null,
      localPoster: null,
      pathname,
      posterPathname: posterPathname || null,
      name: displayName(pathname),
      updatedAt: new Date().toISOString(),
      previous
    };
  }

  const nextItems = items.slice();
  nextItems[index] = newItem;
  const nextData = kind === "photo"
    ? Object.assign({}, data, { photos: nextItems })
    : Object.assign({}, data, { videos: nextItems });

  const cleanup = [];
  // Backup anterior mais antigo deixa de ser necessário após a nova substituição confirmada
  if (oldItem.previous) {
    if (oldItem.previous.pathname) cleanup.push(oldItem.previous.pathname);
    if (oldItem.previous.posterPathname) cleanup.push(oldItem.previous.posterPathname);
  }

  return { data: nextData, cleanup };
}

export async function replaceCatalogMedia(options) {
  const kind = options && options.kind;
  const id = options && options.id;
  const pathname = options && options.pathname;
  const posterPathname = options && options.posterPathname ? options.posterPathname : null;
  if (kind !== "photo" && kind !== "video") throw exposedError("Categoria de arquivo inválida.", 400);
  if (typeof id !== "string" || !id) throw exposedError("Mídia inválida.", 400);
  const pathValidation = validateUploadPathname(kind, pathname);
  if (!pathValidation.ok) throw exposedError(pathValidation.error, 400);
  if (kind === "video" && posterPathname) {
    const posterValidation = validateUploadPathname("poster", posterPathname);
    if (!posterValidation.ok) throw exposedError(posterValidation.error, 400);
  }

  return mutateCatalog(async function (ctx) {
    const outcome = buildReplacedCatalog(ctx.data, ctx.rawState, {
      kind,
      id,
      pathname,
      posterPathname
    });
    return {
      data: outcome.data,
      cleanup: outcome.cleanup,
      newPathname: pathname,
      result: { ok: true }
    };
  });
}

export async function undoCatalogReplacement(options) {
  const kind = options && options.kind;
  const id = options && options.id;
  if (kind !== "photo" && kind !== "video") throw exposedError("Categoria de arquivo inválida.", 400);
  if (typeof id !== "string" || !id) throw exposedError("Mídia inválida.", 400);

  return mutateCatalog(async function (ctx) {
    const items = kind === "photo" ? ctx.data.photos : ctx.data.videos;
    const index = items.findIndex(function (item) { return item.id === id; });
    if (index === -1) {
      throw exposedError("A mídia não existe mais. Atualize a página e tente novamente.", 404);
    }
    const item = items[index];
    if (!item.previous) {
      throw exposedError("Não há substituição para desfazer nesta mídia.", 400);
    }
    const previous = item.previous;

    if (previous.source === "local") {
      const localAvailable = kind === "photo"
        ? LOCAL_PHOTOS.some(function (photo) { return photo.file === previous.local; })
        : LOCAL_VIDEOS.some(function (video) { return video.file === previous.local && (!previous.localPoster || video.poster === previous.localPoster); });
      if (!localAvailable) {
        throw exposedError("Não foi possível restaurar: a versão anterior do acervo local não está disponível. A versão atual foi mantida.", 409);
      }
    } else {
      const rawPrevious = findRawBlob(ctx.rawState, kind, previous.pathname);
      if (!rawPrevious) {
        throw exposedError("Não foi possível restaurar: a versão anterior não está mais disponível no armazenamento. A versão atual foi mantida.", 409);
      }
      if (kind === "video" && previous.posterPathname) {
        if (!isValidPoster(ctx.rawState, previous.posterPathname, previous.pathname)) {
          throw exposedError("Não foi possível restaurar: a capa da versão anterior não está disponível. A versão atual foi mantida.", 409);
        }
      }
    }

    const restoredDescriptor = descriptorOf(previous);
    if (!restoredDescriptor) {
      throw exposedError("Não foi possível restaurar: os dados da versão anterior são inválidos. A versão atual foi mantida.", 409);
    }
    const restored = Object.assign({}, restoredDescriptor, {
      id: item.id,
      updatedAt: new Date().toISOString(),
      previous: null
    });

    const nextItems = items.slice();
    nextItems[index] = restored;
    const nextData = kind === "photo"
      ? Object.assign({}, ctx.data, { photos: nextItems })
      : Object.assign({}, ctx.data, { videos: nextItems });

    // O blob da versão substituída (que está sendo desfeita) pode ser removido após a restauração
    const cleanup = [];
    if (item.source === "blob") {
      if (item.pathname) cleanup.push(item.pathname);
      if (item.posterPathname) cleanup.push(item.posterPathname);
    }

    return { data: nextData, cleanup, result: { ok: true } };
  });
}

export async function deleteCatalogMedia(options) {
  const inputItems = options && Array.isArray(options.items) ? options.items : [];
  const inputPathnames = options && Array.isArray(options.pathnames) ? options.pathnames : [];

  return mutateCatalog(async function (ctx) {
    const requests = [];
    inputItems.forEach(function (item) {
      if (item && typeof item === "object") {
        requests.push({ kind: item.kind, id: item.id });
      }
    });
    if (!requests.length && inputPathnames.length) {
      inputPathnames.forEach(function (pathname) {
        ctx.data.photos.forEach(function (item) {
          if (item.pathname === pathname) requests.push({ kind: "photo", id: item.id });
        });
        ctx.data.videos.forEach(function (item) {
          if (item.pathname === pathname) requests.push({ kind: "video", id: item.id });
        });
      });
    }
    if (!requests.length) {
      throw exposedError("Informe as mídias que devem ser excluídas.", 400);
    }
    if (requests.length > 60) {
      throw exposedError("Muitas mídias em uma única exclusão.", 400);
    }

    const removePhotoIds = new Set();
    const removeVideoIds = new Set();
    for (const request of requests) {
      if (request.kind === "photo" && typeof request.id === "string") removePhotoIds.add(request.id);
      else if (request.kind === "video" && typeof request.id === "string") removeVideoIds.add(request.id);
      else throw exposedError("Mídia inválida para exclusão.", 400);
    }

    const cleanup = [];
    const deletedIds = [];
    const keepPhotos = [];
    const keepVideos = [];

    ctx.data.photos.forEach(function (item) {
      if (removePhotoIds.has(item.id)) {
        deletedIds.push(item.id);
        collectItemBlobs(item, cleanup);
      } else {
        keepPhotos.push(item);
      }
    });
    ctx.data.videos.forEach(function (item) {
      if (removeVideoIds.has(item.id)) {
        deletedIds.push(item.id);
        collectItemBlobs(item, cleanup);
      } else {
        keepVideos.push(item);
      }
    });

    if (!deletedIds.length) {
      throw exposedError("A mídia selecionada não existe mais. Atualize a página e tente novamente.", 404);
    }

    return {
      data: Object.assign({}, ctx.data, { photos: keepPhotos, videos: keepVideos }),
      cleanup,
      result: { deleted: deletedIds.length, deletedIds }
    };
  });
}

/* ---------------------------------------------------------
   Decoração para o painel e para a landing page
   --------------------------------------------------------- */
async function buildSignedUrlMap(state) {
  const map = new Map();
  if (!isBlobConfigured() || !state) return map;
  const blobPhotos = state.photos.filter(function (item) { return item.source === "blob" && item.pathname; });
  const blobVideos = state.videos.filter(function (item) { return item.source === "blob" && item.pathname; });
  if (!blobPhotos.length && !blobVideos.length) return map;

  const signedState = await signMediaState({
    photos: blobPhotos.map(function (item) {
      return { pathname: item.pathname, name: item.name, width: item.width, height: item.height, size: 0, uploadedAt: null };
    }),
    videos: blobVideos.map(function (item) {
      return { pathname: item.pathname, posterPathname: item.posterPathname || null, name: item.name, size: 0, uploadedAt: null, posterUrl: null };
    })
  });
  signedState.photos.forEach(function (photo) {
    if (photo.pathname && photo.url) map.set(photo.pathname, photo.url);
  });
  signedState.videos.forEach(function (video) {
    if (video.pathname && video.url) map.set(video.pathname, video.url);
    if (video.posterPathname && video.posterUrl) map.set(video.posterPathname, video.posterUrl);
  });
  return map;
}

function rawInfo(rawState, kind, pathname) {
  if (!rawState || !pathname) return { size: null, uploadedAt: null, missing: false };
  const list = kind === "photo" ? rawState.photos : rawState.videos;
  const found = list.find(function (item) { return item.pathname === pathname; });
  if (!found) return { size: null, uploadedAt: null, missing: true };
  return { size: found.size || null, uploadedAt: found.uploadedAt || null, missing: false };
}

function decoratePhotoForAdmin(item, index, signedMap, rawState) {
  const base = {
    id: item.id,
    kind: "photo",
    slot: index + 1,
    slotLabel: `Fotografia ${pad2(index + 1)}`,
    name: item.name,
    source: item.source,
    local: item.local || null,
    pathname: item.pathname || null,
    width: item.width || null,
    height: item.height || null,
    hasUndo: Boolean(item.previous),
    previousSource: item.previous ? item.previous.source : null
  };
  if (item.source === "local") {
    return Object.assign(base, {
      url: item.local ? LOCAL_PHOTO_BASE + item.local : null,
      size: null,
      uploadedAt: null,
      missing: false
    });
  }
  const info = rawInfo(rawState, "photo", item.pathname);
  return Object.assign(base, {
    url: signedMap.get(item.pathname) || null,
    size: info.size,
    uploadedAt: info.uploadedAt,
    missing: Boolean(info.missing) || !signedMap.get(item.pathname)
  });
}

function decorateVideoForAdmin(item, index, signedMap, rawState) {
  const base = {
    id: item.id,
    kind: "video",
    slot: index + 1,
    slotLabel: `Vídeo ${pad2(index + 1)}`,
    name: item.name,
    source: item.source,
    local: item.local || null,
    pathname: item.pathname || null,
    posterPathname: item.posterPathname || null,
    hasUndo: Boolean(item.previous),
    previousSource: item.previous ? item.previous.source : null
  };
  if (item.source === "local") {
    return Object.assign(base, {
      url: item.local ? LOCAL_VIDEO_BASE + item.local : null,
      posterUrl: item.localPoster ? LOCAL_POSTER_BASE + item.localPoster : null,
      size: null,
      uploadedAt: null,
      missing: false
    });
  }
  const info = rawInfo(rawState, "video", item.pathname);
  const videoUrl = signedMap.get(item.pathname) || null;
  return Object.assign(base, {
    url: videoUrl,
    posterUrl: item.posterPathname ? signedMap.get(item.posterPathname) || null : null,
    size: info.size,
    uploadedAt: info.uploadedAt,
    missing: Boolean(info.missing) || !videoUrl
  });
}

export async function getAdminCatalogView() {
  const state = await getCatalogState();
  const signedMap = await buildSignedUrlMap(state);
  const photos = state.photos.map(function (item, index) {
    return decoratePhotoForAdmin(item, index, signedMap, state.rawState);
  });
  const videos = state.videos.map(function (item, index) {
    return decorateVideoForAdmin(item, index, signedMap, state.rawState);
  });
  const photosBytes = photos.reduce(function (sum, item) { return sum + (Number(item.size) || 0); }, 0);
  const videosBytes = videos.reduce(function (sum, item) { return sum + (Number(item.size) || 0); }, 0);

  return {
    configured: state.configured,
    managed: state.exists || state.managed,
    catalogExists: state.exists,
    photos,
    videos,
    totals: { photos: photos.length, videos: videos.length, photosBytes, videosBytes },
    limits: LIMITS,
    maxPhotos: MEDIA_MAX.photo,
    maxVideos: MEDIA_MAX.video,
    allowedContentTypes: ALLOWED_CONTENT_TYPES,
    prefixes: { photos: PHOTOS_PREFIX, videos: VIDEOS_PREFIX, posters: POSTERS_PREFIX }
  };
}

export async function getPublicCatalogView() {
  const state = await getCatalogState();
  if (!state.exists && !state.managed) {
    return { configured: state.configured, managed: false, photos: [], videos: [] };
  }
  const signedMap = await buildSignedUrlMap(state);

  const photos = [];
  state.photos.forEach(function (item) {
    if (item.source === "local") {
      if (item.local) {
        photos.push({
          url: LOCAL_PHOTO_BASE + item.local,
          name: item.name,
          width: item.width || null,
          height: item.height || null
        });
      }
      return;
    }
    const url = signedMap.get(item.pathname);
    if (!url) return;
    photos.push({
      url,
      name: item.name,
      width: item.width || null,
      height: item.height || null
    });
  });

  const videos = [];
  state.videos.forEach(function (item) {
    if (item.source === "local") {
      if (item.local) {
        videos.push({
          url: LOCAL_VIDEO_BASE + item.local,
          posterUrl: item.localPoster ? LOCAL_POSTER_BASE + item.localPoster : null,
          name: item.name
        });
      }
      return;
    }
    const url = signedMap.get(item.pathname);
    if (!url) return;
    videos.push({
      url,
      posterUrl: item.posterPathname ? signedMap.get(item.posterPathname) || null : null,
      name: item.name
    });
  });

  return { configured: state.configured, managed: true, photos, videos };
}
