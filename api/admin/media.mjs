import { requireSession, sendJson, readJsonBody, isSameOrigin } from "../../lib/auth.mjs";
import { ensureInitialized, isBlobConfigured } from "../../lib/blobMedia.mjs";
import {
  getAdminCatalogView,
  addCatalogMedia,
  replaceCatalogMedia,
  undoCatalogReplacement,
  deleteCatalogMedia
} from "../../lib/mediaCatalog.mjs";

export default async function handler(request, response) {
  const session = requireSession(request, response);
  if (!session) return;

  if (request.method === "GET") {
    try {
      const view = await getAdminCatalogView();
      return sendJson(response, 200, view);
    } catch (error) {
      console.error("[admin/media] list error:", error && error.message ? error.message : error);
      return sendJson(response, 502, {
        error: "Não foi possível consultar o acervo de mídia agora. Tente novamente."
      });
    }
  }

  if (!isSameOrigin(request)) {
    return sendJson(response, 403, { error: "Origem não permitida." });
  }

  let body;
  try {
    body = await readJsonBody(request);
  } catch {
    return sendJson(response, 400, { error: "Requisição inválida." });
  }

  const action = body && typeof body.action === "string" ? body.action : "";

  try {
    if (request.method === "POST") {
      if (action === "activate") {
        if (!isBlobConfigured()) {
          return sendJson(response, 503, {
            error: "Armazenamento não configurado. Conecte um Vercel Blob Store ao projeto (BLOB_STORE_ID) com OIDC."
          });
        }
        await ensureInitialized();
        return sendJson(response, 200, { ok: true });
      }

      if (!isBlobConfigured()) {
        return sendJson(response, 503, {
          error: "Armazenamento não configurado. Conecte um Vercel Blob Store ao projeto (BLOB_STORE_ID) com OIDC."
        });
      }

      if (action === "commit-add") {
        const result = await addCatalogMedia({
          kind: body.kind,
          pathname: body.pathname,
          posterPathname: body.posterPathname || null
        });
        return sendJson(response, 200, result);
      }

      if (action === "commit-replace") {
        const result = await replaceCatalogMedia({
          kind: body.kind,
          id: body.id,
          pathname: body.pathname,
          posterPathname: body.posterPathname || null
        });
        return sendJson(response, 200, result);
      }

      if (action === "undo-replace") {
        const result = await undoCatalogReplacement({ kind: body.kind, id: body.id });
        return sendJson(response, 200, result);
      }

      return sendJson(response, 400, { error: "Ação inválida." });
    }

    if (request.method === "DELETE") {
      if (!isBlobConfigured()) {
        return sendJson(response, 503, {
          error: "Armazenamento não configurado. Conecte um Vercel Blob Store ao projeto (BLOB_STORE_ID) com OIDC."
        });
      }
      const result = await deleteCatalogMedia({
        items: Array.isArray(body.items) ? body.items : [],
        pathnames: Array.isArray(body.pathnames) ? body.pathnames : []
      });
      return sendJson(response, 200, result);
    }

    response.setHeader("Allow", "GET, POST, DELETE");
    return sendJson(response, 405, { error: "Método não permitido." });
  } catch (error) {
    const exposed = Boolean(error && error.expose);
    const statusCode = error && Number.isInteger(error.statusCode) ? error.statusCode : 502;
    if (!exposed) {
      console.error("[admin/media] operation error:", error && error.message ? error.message : error);
    }
    return sendJson(response, exposed ? statusCode : 502, {
      error: exposed && error.message ? error.message : "Não foi possível concluir a operação agora. Tente novamente."
    });
  }
}
