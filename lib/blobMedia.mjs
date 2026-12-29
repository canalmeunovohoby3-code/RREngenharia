import { list, put, del } from "@vercel/blob";

export const MEDIA_ROOT = "rr-engenharia/";
export const PHOTOS_PREFIX = "rr-engenharia/fotos/";
export const VIDEOS_PREFIX = "rr-engenharia/videos/";
export const POSTERS_PREFIX = "rr-engenharia/videos/posters/";
export const MARKER_PATHNAME = "rr-engenharia/site/initialized";

export const PHOTO_EXTENSIONS = ["jpg", "jpeg", "png", "webp"];
export const VIDEO_EXTENSIONS = ["mp4", "webm", "mov", "m4v"];

export const LIMITS = {
  photo: 25 * 1024 * 1024,
  video: 300 * 1024 * 1024,
  poster: 10 * 1024 * 1024
};

export const ALLOWED_CONTENT_TYPES = {
  photo: ["image/jpeg", "image/png", "image/webp"],
  video: ["video/mp4", "video/webm", "video/quicktime"],
  poster: ["image/jpeg", "image/png", "image/webp"]
};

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

function displayName(pathname) {
  const base = String(pathname || "").split("/").pop() || "";
  const cleaned = base.replace(/^\d{10,}-[a-z0-9]{4,14}-(?:\d+x\d+-)?/i, "");
  return cleaned || base;
}

function parseDimensions(pathname) {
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
    access: "public",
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
  const urls = [];
  const deletedPathnames = [];
  unique.forEach(function (pathname) {
    const blob = byPathname.get(pathname);
    if (blob) {
      urls.push(blob.url);
      deletedPathnames.push(pathname);
    }
  });

  if (urls.length) {
    await del(urls);
  }
  await ensureInitialized();
  return { deleted: urls.length, deletedPathnames };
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
