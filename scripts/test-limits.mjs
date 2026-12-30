import assert from "node:assert/strict";
import {
  evaluateUploadPermission,
  posterMatchesVideo,
  MEDIA_MAX,
  LIMITS,
  RESERVATION_TTL_MS,
  isAllowedMime,
  isAllowedSize,
  validateUploadPathname,
  buildMediaStateFromBlobs
} from "../lib/blobMedia.mjs";

const NOW = 1800000000000;

function makeState(photoCount, videoCount) {
  return {
    photos: Array.from({ length: photoCount }, function (_, i) {
      return { pathname: `rr-engenharia/fotos/foto-${i + 1}.jpg` };
    }),
    videos: Array.from({ length: videoCount }, function (_, i) {
      return { pathname: `rr-engenharia/videos/video-${i + 1}.mp4` };
    })
  };
}

function canUpload(state, kind, extra) {
  return evaluateUploadPermission(Object.assign({
    state: state,
    kind: kind,
    reservations: [],
    now: NOW
  }, extra || {}));
}

console.log("== LIMITES DE QUANTIDADE (simulação da lógica de servidor) ==");
assert.equal(MEDIA_MAX.photo, 15);
assert.equal(MEDIA_MAX.video, 3);

// Cenário 1: enviar 15 fotos -> todas aceitas
let state = makeState(0, 0);
for (let i = 0; i < 15; i++) {
  const decision = canUpload(state, "photo");
  assert.equal(decision.ok, true, `foto ${i + 1} deveria ser aceita`);
  assert.equal(decision.available, 15 - i);
  state.photos.push({ pathname: `rr-engenharia/fotos/nova-${i + 1}.jpg` });
}
assert.equal(state.photos.length, 15);
console.log("1. Enviar 15 fotos: aceito (15/15)");

// Cenário 2: 16ª foto -> bloqueada
let decision = canUpload(state, "photo");
assert.equal(decision.ok, false);
assert.equal(decision.code, "PHOTO_LIMIT");
assert.equal(decision.error, "Você atingiu o limite de fotos. Exclua uma foto existente para adicionar outra.");
console.log("2. Tentar enviar a 16ª foto: bloqueado (PHOTO_LIMIT)");

// Cenário 3: excluir uma e enviar outra -> aceita
state.photos.pop();
decision = canUpload(state, "photo");
assert.equal(decision.ok, true);
state.photos.push({ pathname: "rr-engenharia/fotos/reposicao.jpg" });
assert.equal(state.photos.length, 15);
console.log("3. Excluir uma foto e enviar outra: aceito (volta a 15/15)");

// Cenário 4: enviar 3 vídeos -> aceitos
state = makeState(0, 0);
for (let i = 0; i < 3; i++) {
  const d = canUpload(state, "video");
  assert.equal(d.ok, true, `vídeo ${i + 1} deveria ser aceito`);
  state.videos.push({ pathname: `rr-engenharia/videos/novo-${i + 1}.mp4` });
}
console.log("4. Enviar 3 vídeos: aceito (3/3)");

// Cenário 5: 4º vídeo -> bloqueado
decision = canUpload(state, "video");
assert.equal(decision.ok, false);
assert.equal(decision.code, "VIDEO_LIMIT");
assert.equal(decision.error, "Você atingiu o limite de vídeos. Exclua um vídeo existente para adicionar outro.");
console.log("5. Tentar enviar o 4º vídeo: bloqueado (VIDEO_LIMIT)");

// Cenário 6: excluir um vídeo e enviar outro -> aceita
state.videos.pop();
decision = canUpload(state, "video");
assert.equal(decision.ok, true);
state.videos.push({ pathname: "rr-engenharia/videos/reposicao.mp4" });
console.log("6. Excluir um vídeo e enviar outro: aceito");

// Cenário 7: limites de tamanho, MIME e extensão (servidor)
assert.equal(LIMITS.photo, 15 * 1024 * 1024);
assert.equal(LIMITS.video, 100 * 1024 * 1024);
assert.equal(isAllowedSize("photo", 15 * 1024 * 1024), true);
assert.equal(isAllowedSize("photo", 15 * 1024 * 1024 + 1), false);
assert.equal(isAllowedSize("video", 100 * 1024 * 1024), true);
assert.equal(isAllowedSize("video", 100 * 1024 * 1024 + 1), false);
assert.equal(isAllowedSize("video", 0), false);
assert.equal(isAllowedSize("photo", NaN), false);
assert.equal(isAllowedMime("photo", "image/jpeg"), true);
assert.equal(isAllowedMime("photo", "image/webp"), true);
assert.equal(isAllowedMime("photo", "image/svg+xml"), false);
assert.equal(isAllowedMime("video", "video/mp4"), true);
assert.equal(isAllowedMime("video", "video/quicktime"), true);
assert.equal(isAllowedMime("video", "application/x-msdownload"), false);
assert.equal(isAllowedMime("poster", "image/png"), true);
assert.equal(validateUploadPathname("photo", "rr-engenharia/fotos/foto.jpg").ok, true);
assert.equal(validateUploadPathname("photo", "rr-engenharia/fotos/foto.exe").ok, false);
assert.equal(validateUploadPathname("video", "rr-engenharia/videos/video.mp4").ok, true);
assert.equal(validateUploadPathname("video", "rr-engenharia/videos/video.avi").ok, false);
assert.equal(validateUploadPathname("video", "rr-engenharia/videos/posters/video.jpg").ok, false);
console.log("7. Tamanho (foto > 15 MB / vídeo > 100 MB), MIME e extensão: bloqueados");

// Cenário 8: tentativa de burlar por API direta + concorrência
const full = makeState(15, 3);
assert.equal(canUpload(full, "photo").ok, false);
assert.equal(canUpload(full, "video").ok, false);

// 14 fotos + 1 reserva pendente (outro upload simultâneo) -> bloqueia o próximo
const almostFull = makeState(14, 0);
const pendingRes = [{ id: "r1", kind: "photo", pathname: "rr-engenharia/fotos/em-andamento.jpg", replacePathname: null, expiresAt: NOW + RESERVATION_TTL_MS }];
decision = evaluateUploadPermission({ state: almostFull, kind: "photo", reservations: pendingRes, now: NOW });
assert.equal(decision.ok, false, "reserva pendente deve ocupar a 15ª vaga");
assert.equal(decision.code, "PHOTO_LIMIT");
// Reserva expirada não ocupa vaga
decision = evaluateUploadPermission({ state: almostFull, kind: "photo", reservations: pendingRes, now: NOW + RESERVATION_TTL_MS + 1 });
assert.equal(decision.ok, true);
// Reserva cujo arquivo já foi cadastrado não conta em dobro
const uploadedRes = [{ id: "r2", kind: "photo", pathname: almostFull.photos[0].pathname, replacePathname: null, expiresAt: NOW + RESERVATION_TTL_MS }];
decision = evaluateUploadPermission({ state: almostFull, kind: "photo", reservations: uploadedRes, now: NOW });
assert.equal(decision.ok, true);
assert.equal(decision.effective, 14);
console.log("8. Bypass por API direta e uploads simultâneos: bloqueados (reserva atômica + contagem real)");

// Cenário 9: substituição não consome vaga (mesmo com limite atingido)
const replaceDecision = evaluateUploadPermission({
  state: full,
  kind: "photo",
  reservations: [],
  now: NOW,
  replacePathname: full.photos[0].pathname
});
assert.equal(replaceDecision.ok, true);
assert.equal(replaceDecision.replacement, true);
assert.equal(replaceDecision.effective, 15);
const replaceVideo = evaluateUploadPermission({
  state: full,
  kind: "video",
  reservations: [],
  now: NOW,
  replacePathname: full.videos[0].pathname
});
assert.equal(replaceVideo.ok, true);
assert.equal(replaceVideo.replacement, true);
// Substituir arquivo inexistente ou de outro tipo -> bloqueia
assert.equal(evaluateUploadPermission({ state: full, kind: "photo", reservations: [], now: NOW, replacePathname: "rr-engenharia/fotos/nao-existe.jpg" }).ok, false);
assert.equal(evaluateUploadPermission({ state: full, kind: "photo", reservations: [], now: NOW, replacePathname: full.videos[0].pathname }).ok, false);
// Duas substituições simultâneas do mesmo arquivo -> segunda bloqueada
const replacing = [{ id: "r3", kind: "photo", pathname: "rr-engenharia/fotos/nova.jpg", replacePathname: full.photos[0].pathname, expiresAt: NOW + RESERVATION_TTL_MS }];
assert.equal(evaluateUploadPermission({ state: full, kind: "photo", reservations: replacing, now: NOW, replacePathname: full.photos[0].pathname }).ok, false);
console.log("9. Substituição: autorizada sem consumir vaga; alvo precisa existir; dupla substituição bloqueada");

// Cenário 10: persistência/contagem refletida a partir dos blobs reais
const blobs = [];
for (let i = 0; i < 15; i++) {
  blobs.push({
    pathname: `rr-engenharia/fotos/17000000000${String(i).padStart(2, "0")}-abc12${i % 10}-900x1600-foto-${i + 1}.jpg`,
    url: `https://blob.example/fotos/f${i + 1}.jpg`, size: 100000,
    uploadedAt: new Date(Date.UTC(2026, 11, 29, 18, 0, i))
  });
}
for (let i = 0; i < 3; i++) {
  blobs.push({
    pathname: `rr-engenharia/videos/17000000001${i}-abc12${i}-video-${i + 1}.mp4`,
    url: `https://blob.example/videos/v${i + 1}.mp4`, size: 5000000,
    uploadedAt: new Date(Date.UTC(2026, 11, 29, 18, 1, i))
  });
  blobs.push({
    pathname: `rr-engenharia/videos/posters/17000000001${i}-abc12${i}-video-${i + 1}.jpg`,
    url: `https://blob.example/videos/posters/v${i + 1}.jpg`, size: 50000,
    uploadedAt: new Date(Date.UTC(2026, 11, 29, 18, 1, i))
  });
}
blobs.push({
  pathname: "rr-engenharia/site/initialized", url: "https://blob.example/site/initialized",
  size: 11, uploadedAt: new Date(Date.UTC(2026, 11, 29, 18, 2, 0))
});
const persisted = buildMediaStateFromBlobs(blobs);
assert.equal(persisted.photos.length, 15);
assert.equal(persisted.videos.length, 3);
assert.equal(persisted.videos[2].posterUrl, "https://blob.example/videos/posters/v3.jpg");
// recarregar a página = reler os blobs; contagem continua 15/3
const reloaded = buildMediaStateFromBlobs(blobs);
assert.equal(reloaded.photos.length, 15);
assert.equal(reloaded.videos.length, 3);
console.log("10. Recarregar a página: contagem relida dos blobs permanece 15/3");

// Extra: poster só é autorizado para vídeo existente (ou reserva de vídeo em andamento)
assert.equal(posterMatchesVideo("rr-engenharia/videos/posters/170000000010-abc120-video-1.jpg", persisted.videos, [], NOW), true);
assert.equal(posterMatchesVideo("rr-engenharia/videos/posters/outro.jpg", persisted.videos, [], NOW), false);
assert.equal(posterMatchesVideo("rr-engenharia/videos/posters/novo.jpg", [], [{ kind: "video", pathname: "rr-engenharia/videos/novo.mp4", expiresAt: NOW + 1000 }], NOW), true);
console.log("Extra: poster validado contra vídeo existente/reserva de vídeo");

// Extra: catálogo com acervo local (itens com id, sem pathname)
const localCatalogState = {
  photos: Array.from({ length: 15 }, function (_, i) {
    return { id: `foto-local-${String(i + 1).padStart(2, "0")}`, source: "local", local: `projeto-${String(i + 1).padStart(2, "0")}.jpg` };
  }),
  videos: Array.from({ length: 3 }, function (_, i) {
    return { id: `video-local-${String(i + 1).padStart(2, "0")}`, source: "local", local: `video-${String(i + 1).padStart(2, "0")}.mp4` };
  })
};
assert.equal(evaluateUploadPermission({ state: localCatalogState, kind: "photo", reservations: [], now: NOW }).ok, false);
assert.equal(evaluateUploadPermission({ state: localCatalogState, kind: "video", reservations: [], now: NOW }).ok, false);
const replaceLocal = evaluateUploadPermission({ state: localCatalogState, kind: "photo", reservations: [], now: NOW, replaceId: "foto-local-01" });
assert.equal(replaceLocal.ok, true);
assert.equal(replaceLocal.replacement, true);
assert.equal(evaluateUploadPermission({ state: localCatalogState, kind: "photo", reservations: [], now: NOW, replaceId: "foto-nao-existe" }).ok, false);
assert.equal(evaluateUploadPermission({ state: localCatalogState, kind: "video", reservations: [], now: NOW, replaceId: "foto-local-01" }).ok, false);
const replaceRes = [{ id: "r9", kind: "photo", pathname: "rr-engenharia/fotos/nova.jpg", replacePathname: "id:foto-local-01", expiresAt: NOW + RESERVATION_TTL_MS }];
assert.equal(evaluateUploadPermission({ state: localCatalogState, kind: "photo", reservations: replaceRes, now: NOW, replaceId: "foto-local-01" }).ok, false);
const fourteenLocal = { photos: localCatalogState.photos.slice(0, 14), videos: localCatalogState.videos };
const pendingAdd = [{ id: "r10", kind: "photo", pathname: "rr-engenharia/fotos/em-andamento.jpg", replacePathname: null, expiresAt: NOW + RESERVATION_TTL_MS }];
assert.equal(evaluateUploadPermission({ state: fourteenLocal, kind: "photo", reservations: pendingAdd, now: NOW }).ok, false);
assert.equal(evaluateUploadPermission({ state: fourteenLocal, kind: "photo", reservations: pendingAdd, now: NOW + RESERVATION_TTL_MS + 1 }).ok, true);
console.log("Extra: catálogo local (15 fotos/3 vídeos) — adição bloqueada, substituição por id permitida sem vaga, concorrência respeitada");

// Extra: visualização do acervo local sem Vercel Blob configurado
const savedStoreId = process.env.BLOB_STORE_ID;
const savedToken = process.env.BLOB_READ_WRITE_TOKEN;
delete process.env.BLOB_STORE_ID;
delete process.env.BLOB_READ_WRITE_TOKEN;
const catalogModule = await import("../lib/mediaCatalog.mjs");
const adminLocalView = await catalogModule.getAdminCatalogView();
assert.equal(adminLocalView.photos.length, 15);
assert.equal(adminLocalView.videos.length, 3);
assert.equal(adminLocalView.maxPhotos, 15);
assert.equal(adminLocalView.maxVideos, 3);
assert.equal(adminLocalView.photos.every(function (p) { return p.source === "local" && p.url.startsWith("/assets/img/projetos/"); }), true);
assert.equal(adminLocalView.videos.every(function (v) { return v.source === "local" && v.url.startsWith("/assets/videos/") && v.posterUrl.startsWith("/assets/img/videos/"); }), true);
assert.equal(adminLocalView.photos[0].slotLabel, "Fotografia 01");
assert.equal(adminLocalView.videos[2].slotLabel, "Vídeo 03");
const publicLocalView = await catalogModule.getPublicCatalogView();
assert.equal(publicLocalView.managed, false);
assert.equal(publicLocalView.photos.length, 0);
console.log("Extra: painel exibe 15 fotos e 3 vídeos locais mesmo sem Blob configurado (landing mantém acervo estático)");

// Regressão do incidente: primeiro replace com o blob novo já enviado, mas ainda
// sem catálogo.json e sem marcador (managed=false), não pode descartar o acervo local.
const rawAfterUpload = {
  managed: false,
  photos: [{
    pathname: "rr-engenharia/fotos/1700000000999-abc123-900x1600-nova-foto.jpg",
    name: "nova-foto.jpg",
    width: 900,
    height: 1600,
    uploadedAt: new Date().toISOString()
  }],
  videos: []
};
const baseAfterUpload = catalogModule.buildInitialCatalogFromRaw(rawAfterUpload);
assert.equal(baseAfterUpload.managed, false);
assert.equal(baseAfterUpload.photos.length, 15);
assert.equal(baseAfterUpload.videos.length, 3);
assert.equal(baseAfterUpload.photos.every(function (p) { return p.source === "local"; }), true);
assert.equal(baseAfterUpload.videos.every(function (v) { return v.source === "local"; }), true);

const replaced = catalogModule.buildReplacedCatalog(
  { version: 1, photos: baseAfterUpload.photos, videos: baseAfterUpload.videos },
  rawAfterUpload,
  { kind: "photo", id: "foto-local-05", pathname: rawAfterUpload.photos[0].pathname, posterPathname: null }
);
assert.equal(replaced.data.photos.length, 15);
assert.equal(replaced.data.videos.length, 3);
assert.equal(replaced.data.photos[4].id, "foto-local-05");
assert.equal(replaced.data.photos[4].source, "blob");
assert.equal(replaced.data.photos[4].pathname, rawAfterUpload.photos[0].pathname);
assert.equal(replaced.data.photos[4].previous.source, "local");
assert.equal(replaced.data.photos[4].previous.local, "projeto-05.jpg");
assert.equal(replaced.data.photos.filter(function (p) { return p.source === "local"; }).length, 14);
assert.equal(replaced.data.videos.every(function (v) { return v.source === "local"; }), true);
assert.equal(replaced.cleanup.length, 0);
console.log("Regressão: primeiro replace sem catálogo/marcador mantém 15 fotos e 3 vídeos locais e aplica a troca apenas na posição alvo");

// Legado real (marcador managed=true) continua sendo convertido em catálogo Blob
const legacyBase = catalogModule.buildInitialCatalogFromRaw({ ...rawAfterUpload, managed: true });
assert.equal(legacyBase.managed, true);
assert.equal(legacyBase.photos.length, 1);
assert.equal(legacyBase.photos[0].source, "blob");
console.log("Regressão: estado legado com marcador (managed=true) continua reconhecido como catálogo Blob");

// ETag: normalização de ETag fraco (W/) para forte antes do ifMatch, preservando a gravação condicional
assert.equal(catalogModule.normalizeEtag('W/"7cfac2608e278455a63c75744d4c0863"'), '"7cfac2608e278455a63c75744d4c0863"');
assert.equal(catalogModule.normalizeEtag('"7cfac2608e278455a63c75744d4c0863"'), '"7cfac2608e278455a63c75744d4c0863"');
assert.equal(catalogModule.normalizeEtag('  W/"abc"  '), '"abc"');
assert.equal(catalogModule.normalizeEtag(""), null);
assert.equal(catalogModule.normalizeEtag(null), null);
assert.equal(catalogModule.normalizeEtag(undefined), null);

const weakOpts = catalogModule.buildCatalogWriteOptions('W/"abc123"', true);
assert.equal(weakOpts.allowOverwrite, true);
assert.equal(weakOpts.ifMatch, '"abc123"');
assert.equal(weakOpts.access, "private");
assert.equal(weakOpts.addRandomSuffix, false);
const strongOpts = catalogModule.buildCatalogWriteOptions('"abc123"', true);
assert.equal(strongOpts.allowOverwrite, true);
assert.equal(strongOpts.ifMatch, '"abc123"');
const createOpts = catalogModule.buildCatalogWriteOptions('W/"abc123"', false);
assert.equal(createOpts.allowOverwrite, false);
assert.equal("ifMatch" in createOpts, false);
assert.throws(function () { catalogModule.buildCatalogWriteOptions(null, true); }, /ETag ausente/);
assert.throws(function () { catalogModule.buildCatalogWriteOptions("W/", true); }, /ETag ausente/);
console.log("Regressão ETag: W/ removido antes do ifMatch; ETag forte preservado; gravação condicional mantida (e criação condicional sem overwrite)");

if (savedStoreId !== undefined) process.env.BLOB_STORE_ID = savedStoreId;
if (savedToken !== undefined) process.env.BLOB_READ_WRITE_TOKEN = savedToken;

console.log("\nTodos os cenários de limite passaram (testes unitários/simulados da lógica do servidor).");
