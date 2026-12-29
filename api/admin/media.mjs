import { requireSession, sendJson, readJsonBody, isSameOrigin } from "../../lib/auth.mjs";
import {
  getMediaState,
  signMediaState,
  ensureInitialized,
  deleteMediaBlobs,
  isBlobConfigured,
  LIMITS,
  MEDIA_MAX,
  ALLOWED_CONTENT_TYPES,
  PHOTOS_PREFIX,
  VIDEOS_PREFIX,
  POSTERS_PREFIX
} from "../../lib/blobMedia.mjs";

export default async function handler(request, response) {
  const session = requireSession(request, response);
  if (!session) return;

  if (request.method === "GET") {
    try {
      const state = await getMediaState();
      // Pré-visualizações no painel também usam URLs assinadas (blobs privados)
      const signedState = await signMediaState(state);
      return sendJson(response, 200, {
        ...signedState,
        limits: LIMITS,
        maxPhotos: MEDIA_MAX.photo,
        maxVideos: MEDIA_MAX.video,
        allowedContentTypes: ALLOWED_CONTENT_TYPES,
        prefixes: { photos: PHOTOS_PREFIX, videos: VIDEOS_PREFIX, posters: POSTERS_PREFIX }
      });
    } catch (error) {
      console.error("[admin/media] list error:", error && error.message ? error.message : error);
      return sendJson(response, 502, {
        error: "Não foi possível consultar o armazenamento de mídia agora. Tente novamente."
      });
    }
  }

  if (!isSameOrigin(request)) {
    return sendJson(response, 403, { error: "Origem não permitida." });
  }

  if (!isBlobConfigured()) {
    return sendJson(response, 503, {
      error: "Armazenamento não configurado. Conecte um Vercel Blob Store ao projeto."
    });
  }

  if (request.method === "POST") {
    let body;
    try {
      body = await readJsonBody(request);
    } catch {
      return sendJson(response, 400, { error: "Requisição inválida." });
    }
    if (!body || body.action !== "activate") {
      return sendJson(response, 400, { error: "Ação inválida." });
    }
    try {
      await ensureInitialized();
      return sendJson(response, 200, { ok: true });
    } catch (error) {
      console.error("[admin/media] activate error:", error && error.message ? error.message : error);
      return sendJson(response, 502, { error: "Não foi possível ativar o gerenciamento de mídia." });
    }
  }

  if (request.method === "DELETE") {
    let body;
    try {
      body = await readJsonBody(request);
    } catch {
      return sendJson(response, 400, { error: "Requisição inválida." });
    }
    const pathnames = body && Array.isArray(body.pathnames) ? body.pathnames : [];
    if (!pathnames.length || pathnames.length > 60) {
      return sendJson(response, 400, { error: "Informe os arquivos que devem ser excluídos." });
    }
    try {
      const result = await deleteMediaBlobs(pathnames);
      return sendJson(response, 200, { ok: true, ...result });
    } catch (error) {
      console.error("[admin/media] delete error:", error && error.message ? error.message : error);
      return sendJson(response, 502, { error: "Não foi possível excluir o arquivo agora. Tente novamente." });
    }
  }

  response.setHeader("Allow", "GET, POST, DELETE");
  return sendJson(response, 405, { error: "Método não permitido." });
}
