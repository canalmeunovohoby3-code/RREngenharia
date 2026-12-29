import {
  getAuthConfig,
  isAuthConfigured,
  verifyPassword,
  safeEqualText,
  createSessionToken,
  setSessionCookie,
  sendJson,
  readJsonBody,
  getClientIp,
  isSameOrigin
} from "../../lib/auth.mjs";
import { checkLoginLimit, registerLoginFailure, clearLoginFailures } from "../../lib/rateLimit.mjs";

function delay(ms) {
  return new Promise(function (resolve) { setTimeout(resolve, ms); });
}

export default async function handler(request, response) {
  if (request.method !== "POST") {
    response.setHeader("Allow", "POST");
    return sendJson(response, 405, { error: "Método não permitido." });
  }
  if (!isSameOrigin(request)) {
    return sendJson(response, 403, { error: "Origem não permitida." });
  }
  if (!isAuthConfigured()) {
    return sendJson(response, 503, {
      error: "Acesso administrativo não configurado no servidor. Configure ADMIN_USERNAME, ADMIN_PASSWORD_HASH e SESSION_SECRET."
    });
  }

  const ip = getClientIp(request);
  const limit = checkLoginLimit(ip);
  if (!limit.allowed) {
    const minutes = Math.max(1, Math.ceil(limit.retryAfterSeconds / 60));
    return sendJson(
      response,
      429,
      { error: `Muitas tentativas de login. Tente novamente em ${minutes} minuto(s).` },
      { "Retry-After": String(limit.retryAfterSeconds) }
    );
  }

  let body;
  try {
    body = await readJsonBody(request);
  } catch {
    return sendJson(response, 400, { error: "Requisição inválida." });
  }

  const username = typeof body.username === "string" ? body.username.trim() : "";
  const password = typeof body.password === "string" ? body.password : "";

  if (!username || !password || username.length > 120 || password.length > 512) {
    await delay(350);
    registerLoginFailure(ip);
    return sendJson(response, 401, { error: "Usuário ou senha inválidos." });
  }

  const config = getAuthConfig();
  const userOk = safeEqualText(username, config.username);
  const passwordOk = await verifyPassword(password, config.passwordHash);

  if (!userOk || !passwordOk) {
    await delay(400);
    const state = registerLoginFailure(ip);
    const message = state.blocked
      ? "Muitas tentativas de login. Aguarde 15 minutos para tentar novamente."
      : "Usuário ou senha inválidos.";
    return sendJson(response, state.blocked ? 429 : 401, { error: message });
  }

  clearLoginFailures(ip);
  const session = createSessionToken(config.username, config);
  setSessionCookie(request, response, session.token, session.maxAgeSeconds);

  return sendJson(response, 200, {
    ok: true,
    username: config.username,
    expiresAt: new Date(session.payload.exp * 1000).toISOString()
  });
}
