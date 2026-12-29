import fs from "node:fs";
import readline from "node:readline";
import { hashPassword } from "../lib/auth.mjs";

const isTTY = Boolean(process.stdin.isTTY);
let pipedLines = [];

if (!isTTY) {
  const raw = fs.readFileSync(0, "utf8");
  pipedLines = raw.split(/\r?\n/);
}

function nextPipedLine() {
  return pipedLines.length ? pipedLines.shift() : "";
}

function askLine(promptText) {
  return new Promise(function (resolve) {
    if (!isTTY) {
      process.stderr.write(promptText);
      const line = nextPipedLine();
      process.stderr.write(line + "\n");
      resolve(line);
      return;
    }
    const rl = readline.createInterface({ input: process.stdin, output: process.stderr });
    rl.question(promptText, function (answer) {
      rl.close();
      resolve(answer);
    });
  });
}

function askHidden(promptText) {
  return new Promise(function (resolve) {
    if (!isTTY) {
      process.stderr.write(promptText + "\n");
      resolve(nextPipedLine());
      return;
    }

    const stdin = process.stdin;
    process.stderr.write(promptText);
    stdin.setRawMode(true);
    stdin.resume();
    stdin.setEncoding("utf8");

    let value = "";
    let done = false;

    function cleanup() {
      stdin.removeListener("data", onData);
      try { stdin.setRawMode(false); } catch (error) {}
      stdin.pause();
    }

    function onData(chunk) {
      if (done) return;
      for (const ch of chunk) {
        if (ch === "\u0003") {
          done = true;
          cleanup();
          process.stderr.write("\n");
          process.exit(130);
          return;
        }
        if (ch === "\r" || ch === "\n") {
          done = true;
          cleanup();
          process.stderr.write("\n");
          resolve(value);
          return;
        }
        if (ch === "\u007f" || ch === "\b") {
          if (value.length > 0) {
            value = value.slice(0, -1);
            process.stderr.write("\b \b");
          }
          continue;
        }
        if (ch >= " ") {
          value += ch;
          process.stderr.write("*");
        }
      }
    }

    stdin.on("data", onData);
  });
}

async function main() {
  const usernameAnswer = await askLine("Usuário [admin]: ");
  const username = (usernameAnswer || "").trim() || "admin";
  if (username.length > 120) {
    process.stderr.write("Erro: o usuário deve ter no máximo 120 caracteres.\n");
    process.exitCode = 1;
    return;
  }

  let password = "";
  let confirm = "";

  for (let attempt = 0; attempt < 5; attempt++) {
    password = await askHidden("Senha: ");
    if (!password) {
      process.stderr.write("Erro: a senha não pode ser vazia.\n");
      continue;
    }
    if (password.length < 8) {
      process.stderr.write("Erro: a senha deve ter pelo menos 8 caracteres.\n");
      continue;
    }
    confirm = await askHidden("Confirme a senha: ");
    if (password !== confirm) {
      process.stderr.write("Erro: as senhas não coincidem. Tente novamente.\n");
      continue;
    }
    break;
  }

  if (!password || password.length < 8 || password !== confirm) {
    process.stderr.write("Não foi possível gerar o hash: senha inválida ou não confirmada.\n");
    process.exitCode = 1;
    return;
  }

  const hash = await hashPassword(password);

  // Saída final: somente as duas variáveis necessárias
  process.stdout.write(`ADMIN_USERNAME=${username}\nADMIN_PASSWORD_HASH=${hash}\n`);
}

main().catch(function (error) {
  process.stderr.write("Erro: " + (error && error.message ? error.message : String(error)) + "\n");
  process.exitCode = 1;
});
