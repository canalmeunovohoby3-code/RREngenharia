import crypto from "node:crypto";
import { hashPassword } from "../lib/auth.mjs";

async function main() {
  const args = process.argv.slice(2);
  const generate = args.includes("--generate");
  const passwordArg = args.find(function (arg) { return !arg.startsWith("--"); });

  if (generate) {
    const password = crypto.randomBytes(15).toString("base64url");
    const hash = await hashPassword(password);
    const secret = crypto.randomBytes(48).toString("hex");
    console.log("# Guarde estes valores. Configure na Vercel (Production e Preview):");
    console.log("ADMIN_USERNAME=admin");
    console.log("ADMIN_PASSWORD=" + password);
    console.log("ADMIN_PASSWORD_HASH=" + hash);
    console.log("SESSION_SECRET=" + secret);
    console.log("# Obs.: ADMIN_PASSWORD é apenas para você guardar; no servidor use somente ADMIN_PASSWORD_HASH.");
    return;
  }

  let password = passwordArg;
  if (!password && !process.stdin.isTTY) {
    const chunks = [];
    for await (const chunk of process.stdin) chunks.push(chunk);
    password = Buffer.concat(chunks).toString("utf8").split(/\r?\n/)[0];
  }
  if (!password) {
    console.error('Uso: node scripts/hash-password.mjs "suaSenhaForte"');
    console.error("     node scripts/hash-password.mjs --generate");
    console.error("     echo suaSenhaForte | node scripts/hash-password.mjs");
    process.exit(1);
  }
  if (password.length < 8) {
    console.error("A senha deve ter pelo menos 8 caracteres.");
    process.exit(1);
  }
  const hash = await hashPassword(password);
  console.log("ADMIN_PASSWORD_HASH=" + hash);
  if (args.includes("--with-secret")) {
    console.log("SESSION_SECRET=" + crypto.randomBytes(48).toString("hex"));
  }
}

main().catch(function (error) {
  console.error("Erro:", error && error.message ? error.message : error);
  process.exit(1);
});
