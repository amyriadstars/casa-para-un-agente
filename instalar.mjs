// Ayuda para AGENTS.md. Anda igual en Windows, Mac y Linux (sólo necesita Node).
//   node instalar.mjs llaves <nombre-de-la-casa>          → crea las dos llaves y las carga como secretos
//   node instalar.mjs probar <nombre-de-la-casa> <dirección> → los tres chequeos del paso 6
import { randomBytes } from "node:crypto";
import { mkdirSync, writeFileSync, readFileSync, existsSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";

const [cmd, nombre, direccion] = process.argv.slice(2);
if (!nombre) { console.log("Uso: node instalar.mjs llaves <nombre>  |  node instalar.mjs probar <nombre> <dirección>"); process.exit(1); }
const carpeta = join(homedir(), ".casas", nombre);

if (cmd === "llaves") {
  mkdirSync(carpeta, { recursive: true });
  for (const [archivo, secreto] of [["casa_key.txt", "CASA_KEY"], ["panel_key.txt", "CHARLA_KEY"]]) {
    const ruta = join(carpeta, archivo);
    if (!existsSync(ruta)) writeFileSync(ruta, randomBytes(24).toString("hex"));
    const r = spawnSync("npx", ["wrangler", "secret", "put", secreto], { input: readFileSync(ruta, "utf8"), stdio: ["pipe", "inherit", "inherit"], shell: true });
    if (r.status !== 0) { console.log(`\nFALLÓ: ${secreto}. Pará y anotalo en NOTAS-DE-INSTALACION.md.`); process.exit(1); }
  }
  console.log(`\nListo: las dos llaves están en ${carpeta} y cargadas como secretos. No las muestres.`);
} else if (cmd === "probar") {
  if (!direccion) { console.log("Falta la dirección (https://...workers.dev)."); process.exit(1); }
  const base = direccion.replace(/\/$/, "");
  const llave = readFileSync(join(carpeta, "casa_key.txt"), "utf8").trim();
  let bien = true;
  const chequeo = (ok, texto) => { console.log(`${ok ? "OK " : "MAL"}  ${texto}`); if (!ok) bien = false; };
  const r1 = await fetch(base + "/").then((r) => r.text()).catch((e) => "error: " + e.message);
  chequeo(r1.startsWith("Acá vive alguien"), "la casa contesta");
  const r2 = await fetch(base + "/admin/todo");
  chequeo(r2.status === 403, "el admin sin llave dice que no");
  const r3 = await fetch(base + "/admin/todo", { headers: { authorization: "Bearer " + llave } });
  const t = r3.ok ? await r3.json() : null;
  const reloj = t && (t.config.find((c) => c.k === "reloj") || {}).v;
  chequeo(r3.ok, "el admin con llave contesta");
  chequeo(reloj === "apagado", `el reloj está apagado (dice: ${reloj})`);
  console.log(bien ? "\nTodo bien." : "\nAlgo salió mal. Pará y anotalo en NOTAS-DE-INSTALACION.md.");
  process.exit(bien ? 0 : 1);
} else if (cmd === "telegram-estado") {
  if (!direccion) { console.log("Falta la dirección (https://...workers.dev)."); process.exit(1); }
  const llave = readFileSync(join(carpeta, "casa_key.txt"), "utf8").trim();
  const r = await fetch(direccion.replace(/\/$/, "") + "/admin/telegram_estado", { method: "POST", headers: { authorization: "Bearer " + llave } });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) { console.log("MAL  " + (j.error || r.status)); process.exit(1); }
  console.log(`chat guardado: ${j.chat_guardado ? "sí" : "no"} · webhook: ${j.webhook} · último error de Telegram: ${j.ultimo_error || "ninguno"} · saludo: ${j.saludo ? "salió" : "no salió (" + j.aviso_saludo + ")"}`);
  console.log(j.ok ? "OK   Telegram anda: a la persona le llegó un mensaje de prueba de la casa." : "MAL  Telegram no anda del todo. Anotalo en NOTAS-DE-INSTALACION.md, corré sacar-telegram y empezá el paso 7 de nuevo.");
  process.exit(j.ok ? 0 : 1);
} else if (cmd === "telegram" || cmd === "sacar-telegram") {
  // La casa usa la llave del bot (el secreto TELEGRAM_TOKEN) y hace el resto sola: nadie la ve.
  if (!direccion) { console.log("Falta la dirección (https://...workers.dev)."); process.exit(1); }
  const llave = readFileSync(join(carpeta, "casa_key.txt"), "utf8").trim();
  const ruta = cmd === "telegram" ? "/admin/telegram" : "/admin/telegram_sacar";
  const nuevo = process.argv.includes("--nuevo") ? "?nuevo=1" : "";
  const r = await fetch(direccion.replace(/\/$/, "") + ruta + nuevo, { method: "POST", headers: { authorization: "Bearer " + llave } });
  const j = await r.json().catch(() => ({}));
  if (cmd === "sacar-telegram") { console.log(r.ok ? "OK   " + j.aviso : "MAL  " + (j.error || r.status)); process.exit(r.ok ? 0 : 1); }
  if (j.paso === "codigo") {
    console.log(`FALTA UN PASO  ${j.aviso}`);
    console.log("               Mostrale a la persona ese código (no es una llave: sirve una sola vez) y, cuando te diga que lo mandó, corré este mismo comando otra vez.");
    process.exit(3);
  }
  if (j.paso === "esperando") { console.log(`ESPERANDO  ${j.error}  (Para pedir un código nuevo: agregá --nuevo.)`); process.exit(3); }
  if (!r.ok) { console.log("MAL  " + (j.error || r.status)); process.exit(1); }
  if (!j.saludo) { console.log(`A MEDIAS  Telegram quedó conectado, pero el saludo del bot no salió (${j.aviso_saludo || "sin detalle"}). No le pidas a la persona que le escriba al bot para probar: corré  node instalar.mjs telegram-estado <nombre> <dirección>  y seguí lo que diga.`); process.exit(2); }
  console.log("OK   Telegram conectado: a la persona le llegó un saludo del bot.");
} else {
  console.log("No conozco ese comando. Usá llaves, probar, telegram o sacar-telegram.");
  process.exit(1);
}
