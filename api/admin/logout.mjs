import { clearSessionCookie, sendJson, isSameOrigin } from "../../lib/auth.mjs";

export default async function handler(request, response) {
  if (request.method !== "POST") {
    response.setHeader("Allow", "POST");
    return sendJson(response, 405, { error: "Método não permitido." });
  }
  if (!isSameOrigin(request)) {
    return sendJson(response, 403, { error: "Origem não permitida." });
  }
  clearSessionCookie(request, response);
  return sendJson(response, 200, { ok: true });
}
