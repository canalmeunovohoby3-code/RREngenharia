import { handleUpload } from "@vercel/blob/client";
import { getSession, sendJson, isSameOrigin } from "../../lib/auth.mjs";
import {
  isBlobConfigured,
  validateUploadPathname,
  ALLOWED_CONTENT_TYPES,
  LIMITS
} from "../../lib/blobMedia.mjs";

export default async function handler(request, response) {
  if (request.method !== "POST") {
    response.setHeader("Allow", "POST");
    return sendJson(response, 405, { error: "Método não permitido." });
  }
  if (!isBlobConfigured()) {
    return sendJson(response, 503, {
      error: "Armazenamento não configurado. Conecte um Vercel Blob Store ao projeto."
    });
  }

  let body = request.body;
  if (Buffer.isBuffer(body)) body = body.toString("utf8");
  if (typeof body === "string") {
    try { body = JSON.parse(body); } catch { return sendJson(response, 400, { error: "Requisição inválida." }); }
  }
  if (!body || typeof body !== "object") {
    return sendJson(response, 400, { error: "Requisição inválida." });
  }

  const isTokenRequest = body.type === "blob.generate-client-token";
  if (isTokenRequest && !isSameOrigin(request)) {
    return sendJson(response, 403, { error: "Origem não permitida." });
  }

  try {
    const result = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async function (pathname, clientPayload) {
        const session = getSession(request);
        if (!session) {
          throw new Error("Não autorizado. Faça login novamente.");
        }

        let payload = {};
        try {
          payload = JSON.parse(clientPayload || "{}");
        } catch {
          throw new Error("Dados do upload inválidos.");
        }
        const category = payload && payload.category;
        const validation = validateUploadPathname(category, pathname);
        if (!validation.ok) throw new Error(validation.error);

        return {
          allowedContentTypes: ALLOWED_CONTENT_TYPES[category],
          maximumSizeInBytes: LIMITS[category],
          addRandomSuffix: false,
          allowOverwrite: false
        };
      }
    });
    return sendJson(response, 200, result);
  } catch (error) {
    const message = error && typeof error.message === "string" ? error.message : "";
    const safeMessages = [
      "Não autorizado. Faça login novamente.",
      "Dados do upload inválidos.",
      "Categoria de arquivo inválida.",
      "Nome de arquivo inválido.",
      "Caminho de arquivo inválido.",
      "As fotografias devem ser enviadas para a pasta de fotos.",
      "Formato de fotografia não permitido. Use JPG, PNG ou WEBP.",
      "Os vídeos devem ser enviados para a pasta de vídeos.",
      "Caminho de vídeo inválido.",
      "Formato de vídeo não permitido. Use MP4, WEBM ou MOV.",
      "Os posters devem ser enviados para a pasta de posters.",
      "Formato de poster não permitido."
    ];
    if (!safeMessages.includes(message)) {
      console.error("[admin/upload] error:", message || error);
    }
    return sendJson(response, /Não autorizado/.test(message) ? 401 : 400, {
      error: message && safeMessages.includes(message) ? message : "Não foi possível autorizar o upload."
    });
  }
}
