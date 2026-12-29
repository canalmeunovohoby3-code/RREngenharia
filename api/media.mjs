import { getMediaState, signMediaState, toPublicMediaState } from "../lib/blobMedia.mjs";

export default async function handler(request, response) {
  response.setHeader("Content-Type", "application/json; charset=utf-8");
  response.setHeader("Cache-Control", "no-store, max-age=0");
  response.setHeader("X-Content-Type-Options", "nosniff");

  if (request.method !== "GET") {
    response.setHeader("Allow", "GET");
    response.statusCode = 405;
    return response.end(JSON.stringify({ error: "Método não permitido." }));
  }

  try {
    const state = await getMediaState();
    // Blobs privados: entrega via URLs assinadas de leitura (curta duração)
    const signedState = await signMediaState(state);
    response.statusCode = 200;
    return response.end(JSON.stringify(toPublicMediaState(signedState)));
  } catch (error) {
    console.error("[media] public list error:", error && error.message ? error.message : error);
    response.statusCode = 200;
    return response.end(JSON.stringify({
      configured: false,
      managed: false,
      photos: [],
      videos: [],
      error: "storage_unavailable"
    }));
  }
}
