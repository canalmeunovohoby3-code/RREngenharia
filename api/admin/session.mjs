import { getSession, isAuthConfigured, sendJson } from "../../lib/auth.mjs";
import { isBlobConfigured } from "../../lib/blobMedia.mjs";

export default async function handler(request, response) {
  if (request.method !== "GET") {
    response.setHeader("Allow", "GET");
    return sendJson(response, 405, { error: "Método não permitido." });
  }
  const session = getSession(request);
  return sendJson(response, 200, {
    authenticated: Boolean(session),
    username: session ? session.sub : null,
    authConfigured: isAuthConfigured(),
    blobConfigured: isBlobConfigured()
  });
}
