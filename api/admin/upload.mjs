import { issueSignedToken } from "@vercel/blob";
import { handleUploadPresigned } from "@vercel/blob/client";
import { getSession, sendJson, isSameOrigin } from "../../lib/auth.mjs";
import {
  isBlobConfigured,
  validateUploadPathname,
  reserveUploadSlot,
  authorizePosterUpload,
  ALLOWED_CONTENT_TYPES,
  LIMITS
} from "../../lib/blobMedia.mjs";
import { getCatalogState } from "../../lib/mediaCatalog.mjs";

function publicError(message, statusCode) {
  const error = new Error(message);
  error.expose = true;
  error.statusCode = statusCode || 400;
  return error;
}

export default async function handler(request, response) {
  if (request.method !== "POST") {
    response.setHeader("Allow", "POST");
    return sendJson(response, 405, { error: "Método não permitido." });
  }
  if (!isBlobConfigured()) {
    return sendJson(response, 503, {
      error: "Armazenamento não configurado. Conecte um Vercel Blob Store ao projeto (BLOB_STORE_ID) com OIDC."
    });
  }
  if (!process.env.BLOB_WEBHOOK_PUBLIC_KEY) {
    return sendJson(response, 503, {
      error: "Webhook do Vercel Blob não configurado (BLOB_WEBHOOK_PUBLIC_KEY)."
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

  const isTokenRequest = body.type === "blob.generate-presigned-url";
  if (isTokenRequest && !isSameOrigin(request)) {
    return sendJson(response, 403, { error: "Origem não permitida." });
  }

  try {
    const result = await handleUploadPresigned({
      body,
      request,
      webhookPublicKey: process.env.BLOB_WEBHOOK_PUBLIC_KEY,
      getSignedToken: async function (pathname, clientPayload) {
        const session = getSession(request);
        if (!session) {
          throw publicError("Não autorizado. Faça login novamente.", 401);
        }

        let payload = {};
        try {
          payload = JSON.parse(clientPayload || "{}");
        } catch {
          throw publicError("Dados do upload inválidos.", 400);
        }
        const category = payload && payload.category;
        const validation = validateUploadPathname(category, pathname);
        if (!validation.ok) throw publicError(validation.error, 400);

        if (category === "poster") {
          const posterCheck = await authorizePosterUpload(pathname);
          if (!posterCheck.ok) throw publicError(posterCheck.error, 400);
        } else {
          const replaceId = typeof payload.replaceId === "string" && payload.replaceId
            ? payload.replaceId
            : null;
          const replacePathname = typeof payload.replacePathname === "string" && payload.replacePathname
            ? payload.replacePathname
            : null;
          if (replacePathname) {
            const replaceValidation = validateUploadPathname(category, replacePathname);
            if (!replaceValidation.ok) {
              throw publicError("Arquivo de substituição inválido.", 400);
            }
          }
          // Estado ativo do catálogo (inclui acervo local + Blob, sem backups)
          const catalog = await getCatalogState();
          // Confere a contagem real e reserva a vaga de forma atômica
          // (otimistic locking por ETag + reservas para uploads simultâneos).
          await reserveUploadSlot({
            kind: category,
            pathname: pathname,
            replaceId: replaceId,
            replacePathname: replacePathname,
            state: { photos: catalog.photos, videos: catalog.videos }
          });
        }

        const allowedContentTypes = ALLOWED_CONTENT_TYPES[category];
        const maximumSizeInBytes = LIMITS[category];
        const validUntil = Date.now() + 15 * 60 * 1000;

        // Autenticação OIDC da Vercel (VERCEL_OIDC_TOKEN + BLOB_STORE_ID) feita pelo SDK.
        const token = await issueSignedToken({
          pathname: pathname,
          operations: ["put"],
          allowedContentTypes: allowedContentTypes,
          maximumSizeInBytes: maximumSizeInBytes,
          validUntil: validUntil
        });

        return {
          token: token,
          urlOptions: {
            allowedContentTypes: allowedContentTypes,
            maximumSizeInBytes: maximumSizeInBytes,
            validUntil: validUntil,
            addRandomSuffix: false,
            allowOverwrite: false
          }
        };
      }
    });
    return sendJson(response, 200, result);
  } catch (error) {
    const message = error && typeof error.message === "string" ? error.message : "";
    const exposed = Boolean(error && error.expose);
    const statusCode = error && Number.isInteger(error.statusCode) ? error.statusCode : 400;
    if (!exposed) {
      console.error("[admin/upload] error:", message || error);
    }
    return sendJson(response, exposed ? statusCode : 400, {
      error: exposed && message ? message : "Não foi possível autorizar o upload."
    });
  }
}
