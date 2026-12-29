import assert from "node:assert/strict";
import {
  hashPassword,
  verifyPassword,
  createSessionToken,
  verifySessionToken,
  getAuthConfig,
  safeEqualText
} from "../lib/auth.mjs";
import {
  checkLoginLimit,
  registerLoginFailure,
  clearLoginFailures,
  resetLoginLimits
} from "../lib/rateLimit.mjs";
import {
  validateUploadPathname,
  buildMediaStateFromBlobs,
  toPublicMediaState,
  MARKER_PATHNAME
} from "../lib/blobMedia.mjs";

process.env.ADMIN_USERNAME = "admin";
process.env.SESSION_SECRET = "a".repeat(64);
process.env.ADMIN_SESSION_HOURS = "2";

/* ---- Senha ---- */
const hash = await hashPassword("SenhaMuitaForte#2026");
assert.ok(hash.startsWith("scrypt$16384$8$1$"));
assert.equal(await verifyPassword("SenhaMuitaForte#2026", hash), true);
assert.equal(await verifyPassword("senha-errada", hash), false);
assert.equal(await verifyPassword("SenhaMuitaForte#2026", "scrypt$16384$8$1$aaa$bbb"), false);
assert.equal(await verifyPassword("", ""), false);
console.log("OK senha (hash scrypt + verificação)");

/* ---- Sessão ---- */
process.env.ADMIN_PASSWORD_HASH = hash;
const config = getAuthConfig();
const session = createSessionToken("admin", config);
const verified = verifySessionToken(session.token, config);
assert.equal(verified.sub, "admin");
assert.equal(verifySessionToken(session.token + "x", config), null);
assert.equal(verifySessionToken(session.token.replace(/.$/, "A"), config), null);
assert.equal(verifySessionToken("", config), null);
const otherConfig = { ...config, username: "outro" };
assert.equal(verifySessionToken(session.token, otherConfig), null);
const expired = createSessionToken("admin", { ...config, sessionHours: -1 });
assert.equal(verifySessionToken(expired.token, config), null);
assert.equal(safeEqualText("abc", "abc"), true);
assert.equal(safeEqualText("abc", "abd"), false);
console.log("OK sessão (HMAC, expiração, adulteração)");

/* ---- Rate limit ---- */
resetLoginLimits();
for (let i = 0; i < 5; i++) {
  assert.equal(checkLoginLimit("1.2.3.4").allowed, true);
  registerLoginFailure("1.2.3.4");
}
const blocked = checkLoginLimit("1.2.3.4");
assert.equal(blocked.allowed, false);
assert.ok(blocked.retryAfterSeconds > 0);
assert.equal(checkLoginLimit("5.6.7.8").allowed, true);
clearLoginFailures("1.2.3.4");
assert.equal(checkLoginLimit("1.2.3.4").allowed, true);
console.log("OK rate limit (5 tentativas / bloqueio por IP)");

/* ---- Validação de upload ---- */
assert.equal(validateUploadPathname("photo", "rr-engenharia/fotos/1700000000000-abc123-900x1600-projeto-01.jpg").ok, true);
assert.equal(validateUploadPathname("photo", "rr-engenharia/fotos/foto.png").ok, true);
assert.equal(validateUploadPathname("photo", "rr-engenharia/fotos/foto.exe").ok, false);
assert.equal(validateUploadPathname("photo", "rr-engenharia/videos/foto.jpg").ok, false);
assert.equal(validateUploadPathname("photo", "rr-engenharia/fotos/../secreto.jpg").ok, false);
assert.equal(validateUploadPathname("video", "rr-engenharia/videos/1700000000000-abc123-video-01.mp4").ok, true);
assert.equal(validateUploadPathname("video", "rr-engenharia/videos/posters/1700000000000-abc123-video-01.jpg").ok, false);
assert.equal(validateUploadPathname("video", "rr-engenharia/videos/video.html").ok, false);
assert.equal(validateUploadPathname("poster", "rr-engenharia/videos/posters/1700000000000-abc123-video-01.jpg").ok, true);
assert.equal(validateUploadPathname("poster", "rr-engenharia/fotos/poster.jpg").ok, false);
assert.equal(validateUploadPathname("other", "rr-engenharia/fotos/a.jpg").ok, false);
console.log("OK validação de caminho/tipo de upload");

/* ---- Mapeamento de mídias ---- */
const blobs = [
  {
    pathname: MARKER_PATHNAME, url: "https://blob.example/site/initialized", size: 11,
    uploadedAt: new Date("2026-12-01T10:00:00Z")
  },
  {
    pathname: "rr-engenharia/fotos/1700000000001-abc123-900x1600-projeto-01.jpg",
    url: "https://blob.example/fotos/p1.jpg", size: 1000, uploadedAt: new Date("2026-12-01T10:00:01Z")
  },
  {
    pathname: "rr-engenharia/fotos/1700000000002-def456-900x1600-projeto-02.jpg",
    url: "https://blob.example/fotos/p2.jpg", size: 2000, uploadedAt: new Date("2026-12-01T10:00:02Z")
  },
  {
    pathname: "rr-engenharia/videos/1700000000003-ghi789-video-01.mp4",
    url: "https://blob.example/videos/v1.mp4", size: 5000, uploadedAt: new Date("2026-12-01T10:00:03Z")
  },
  {
    pathname: "rr-engenharia/videos/posters/1700000000003-ghi789-video-01.jpg",
    url: "https://blob.example/videos/posters/v1.jpg", size: 500, uploadedAt: new Date("2026-12-01T10:00:03Z")
  },
  {
    pathname: "rr-engenharia/fotos/nota.txt",
    url: "https://blob.example/fotos/nota.txt", size: 10, uploadedAt: new Date("2026-12-01T10:00:04Z")
  }
];
const state = buildMediaStateFromBlobs(blobs);
assert.equal(state.managed, true);
assert.equal(state.photos.length, 2);
assert.equal(state.videos.length, 1);
assert.equal(state.photos[0].name, "projeto-01.jpg");
assert.equal(state.photos[0].width, 900);
assert.equal(state.photos[0].height, 1600);
assert.equal(state.photos[1].name, "projeto-02.jpg");
assert.equal(state.videos[0].posterUrl, "https://blob.example/videos/posters/v1.jpg");
assert.equal(state.videos[0].posterPathname, "rr-engenharia/videos/posters/1700000000003-ghi789-video-01.jpg");
assert.equal(state.videos[0].name, "video-01.mp4");
const publicState = toPublicMediaState(state);
assert.equal(publicState.photos.length, 2);
assert.equal(publicState.photos[0].url, "https://blob.example/fotos/p1.jpg");
assert.equal(publicState.videos[0].posterUrl, "https://blob.example/videos/posters/v1.jpg");
assert.equal("pathname" in publicState.photos[0], false);
const withoutMarker = buildMediaStateFromBlobs(blobs.filter(function (b) { return b.pathname !== MARKER_PATHNAME; }));
assert.equal(withoutMarker.managed, false);
console.log("OK mapeamento de mídias, posters, dimensões e estado público");

console.log("\nTodos os testes passaram.");
