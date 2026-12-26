// Ayuda para AGENTS.md. Anda igual en Windows, Mac y Linux (sólo necesita Node).
//   node instalar.mjs llaves <nombre-de-la-casa>          → crea las dos llaves y las carga como secretos
//   node instalar.mjs openrouter <nombre>      → lo corre la PERSONA: pide la llave sin mostrarla, la prueba y la carga
//   node instalar.mjs telegram-llave <nombre>  → lo mismo con la llave del bot de Telegram
//   node instalar.mjs probar <nombre-de-la-casa> <dirección> → los chequeos del paso 6
//   node instalar.mjs revisar <nombre> <dirección>  → qué tiene y qué usó el agente, sin lo que escribió (guias/problemas.md)
//   node instalar.mjs mail <nombre> <dirección> <casilla del agente> <mail de la persona>  → guias/mail.md
import { randomBytes } from "node:crypto";
import { mkdirSync, writeFileSync, readFileSync, existsSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

import readline from "node:readline";

// Pide algo sin mostrarlo en pantalla (para las llaves).
function pedirOculto(pregunta) {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
  let mostrarPregunta = true;
  rl._writeToOutput = (s) => { if (mostrarPregunta) { rl.output.write(s); mostrarPregunta = false; } };
  return new Promise((res) => rl.question(decir(pregunta), (r) => { rl.close(); process.stdout.write("\n"); res(String(r).trim()); }));
}

// Espera un Enter sin mostrar nada de lo que se escriba. Dice "volvé acá", así que hay quien pega la llave
// en vez de apretar sólo Enter (26 dic 2026): antes quedaba a la vista en la terminal. Ahora no se ve,
// y si lo pegado es la llave, sirve igual.
function esperarEnter(texto) {
  process.stdout.write(decir(texto) + "\n");
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
  rl._writeToOutput = () => {};
  rl.on("SIGINT", () => { rl.close(); process.exit(130); });
  return new Promise((res) => rl.question("", (r) => { rl.close(); res(String(r).trim()); }));
}

// Lee la llave del portapapeles: la persona la copia y no tiene que pegar nada en ningún lado.
// (Pegar en un campo oculto de PowerShell es frágil: a veces llega vacío y nadie lo ve.)
function delPortapapeles() {
  const prueba = process.platform === "win32" ? [["powershell", ["-NoProfile", "-Command", "Get-Clipboard -Raw"]]]
    : process.platform === "darwin" ? [["pbpaste", []]]
    : [["wl-paste", ["--no-newline"]], ["xclip", ["-o", "-selection", "clipboard"]], ["xsel", ["--clipboard", "--output"]]];
  for (const [prog, args] of prueba) {
    const r = spawnSync(prog, args, { encoding: "utf8" });
    if (r.status === 0 && r.stdout && r.stdout.trim()) return r.stdout.trim();
  }
  return "";
}

// Con --en habla en inglés: cada renglón que sale por pantalla pasa por la lista de instalar.en.mjs.
const INGLES = process.argv.includes("--en");
if (INGLES) process.argv = process.argv.filter((x) => x !== "--en");
const decir = INGLES ? (await import("./instalar.en.mjs")).default : (t) => t;
const alPantalla = console.log.bind(console);
console.log = (...t) => alPantalla(...t.map((x) => typeof x === "string" ? decir(x) : x));
const pedido = globalThis.fetch;
globalThis.fetch = (u, o = {}) => pedido(u, /^https:\/\/(api\.telegram\.org|openrouter\.ai)/.test(u) ? o : { ...o, headers: { ...o.headers, "x-idioma": INGLES ? "en" : "es" } });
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
} else if (cmd === "openrouter" || cmd === "telegram-llave") {
  // Lo corre LA PERSONA en su terminal (la IA no ve la llave). Sin npx a mano: en Windows, PowerShell suele
  // bloquear npx.ps1, y el prompt de wrangler muestra un solo asterisco y no dice si llegó algo.
  const esOR = cmd === "openrouter";
  const que = esOR ? "la llave de OpenRouter" : "la llave del bot de Telegram";
  // El orden no puede depender de la persona: para correr este comando lo copió y lo pegó, así que el
  // portapapeles tiene EL COMANDO. Se espera a que copie la llave, y recién ahí se lee.
  let llave = "";
  if (process.stdin.isTTY) {
    const donde = esOR ? "la página de llaves de OpenRouter" : "el chat con BotFather";
    for (let intento = 1; intento <= 3 && !llave; intento++) {
      const pegado = await esperarEnter(`\nAhora andá a ${donde}, copiá ${que} (${esOR ? "con el botón de copiar" : "tocándola se copia sola"}), y volvé acá a apretar Enter. `);
      const leido = (esOR ? /^sk-or-\S+$/ : /^\d+:\S+$/).test(pegado) ? pegado : delPortapapeles();
      if (!leido) { console.log("No encontré nada copiado."); continue; }
      if (/instalar\.mjs|\s/.test(leido)) { console.log(`Lo que tenés copiado no es ${que}${/instalar\.mjs/.test(leido) ? " (todavía es el comando)" : " (tiene espacios o varias líneas)"}. Copiá sólo la llave.`); continue; }
      llave = leido;
    }
  }
  if (llave) console.log(`Recibí ${que} (${llave.length} caracteres). No la muestro.`);
  else {
    llave = await pedirOculto(`No encontré nada copiado. Pegá ${que} y apretá Enter (no se va a ver): `);
    if (!llave) { console.log(`MAL  No llegó nada. Copiá ${que} (que quede en el portapapeles) y volvé a correr el comando.`); process.exit(1); }
    console.log(`Recibí ${llave.length} caracteres.`);
  }
  if (/\s/.test(llave)) { console.log(`MAL  Lo copiado tiene espacios o varias líneas: no parece ${que}. Copiá sólo la llave y volvé a correr el comando.`); process.exit(1); }
  console.log("La pruebo…");
  if (esOR) {
    const r = await fetch("https://openrouter.ai/api/v1/key", { headers: { authorization: "Bearer " + llave } }).catch(() => null);
    const j = r && r.ok ? await r.json().catch(() => ({})) : null;
    if (!j) { console.log(`MAL  OpenRouter no la reconoce (${r ? r.status : "sin conexión"}). Fijate de haberla copiado entera y volvé a correr el comando.`); process.exit(1); }
    const d = j.data || {};
    console.log(`     OpenRouter la reconoce${d.label && !/^sk-/.test(d.label) ? ` ("${d.label}")` : ""}. Límite: ${d.limit == null ? "SIN LÍMITE (conviene ponerle uno en la página de llaves)" : d.limit + " dólares"}.`);
  } else {
    const r = await fetch(`https://api.telegram.org/bot${llave}/getMe`).then((x) => x.json()).catch(() => ({}));
    if (!r.ok) { console.log("MAL  Telegram no la reconoce. Fijate de haberla copiado entera (tiene dos puntos en el medio) y volvé a correr el comando."); process.exit(1); }
    console.log(`     Telegram la reconoce: es el bot @${r.result.username}.`);
  }
  const s = spawnSync("npx", ["wrangler", "secret", "put", esOR ? "OPENROUTER_KEY" : "TELEGRAM_TOKEN"], { input: llave, stdio: ["pipe", "ignore", "pipe"], shell: true });
  if (s.status !== 0) { console.log("MAL  No se pudo guardar en la casa: " + String(s.stderr || "").slice(-300)); process.exit(1); }
  console.log("OK   Guardada en la casa. Ya le podés decir a tu IA que seguís.");
} else if (cmd === "probar") {
  if (!direccion) { console.log("Falta la dirección (https://...workers.dev)."); process.exit(1); }
  const base = direccion.replace(/\/$/, "");
  const llave = readFileSync(join(carpeta, "casa_key.txt"), "utf8").trim();
  let bien = true;
  const chequeo = (ok, texto) => { console.log(`${ok ? "OK " : "MAL"}  ${texto}`); if (!ok) bien = false; };
  const r1 = await fetch(base + "/").then((r) => r.text()).catch((e) => "error: " + e.message);
  chequeo(r1.startsWith("Acá vive alguien"), "la casa contesta");
  // Si del otro lado no hay una casa, la llave no sale de acá.
  if (!bien) { console.log("\nEn esa dirección no contesta una casa: no se mandó la llave. Revisá que sea la que mostró el deploy (https://...workers.dev)."); process.exit(1); }
  const r2 = await fetch(base + "/admin/todo");
  chequeo(r2.status === 403, "el admin sin llave dice que no");
  const r3 = await fetch(base + "/admin/todo", { headers: { authorization: "Bearer " + llave } });
  const t = r3.ok ? await r3.json() : null;
  const reloj = t && (t.config.find((c) => c.k === "reloj") || {}).v;
  chequeo(r3.ok, "el admin con llave contesta");
  const actualizacion = process.argv.includes("--actualizacion");
  const iniciado = t?.config.some(c => c.k === "inicio_cerrado" && c.v === "1");
  const cerrada = t?.config.some(c => c.k === "estado_casa" && c.v === "cerrada");
  const esperado = actualizacion && iniciado && !cerrada ? "prendido" : "apagado";
  chequeo(reloj === esperado, `reloj esperado: ${esperado} (dice: ${reloj})`);
  if (actualizacion) chequeo(["diario","nombres","propositos","llegada","cambios","caras"].every(k => Array.isArray(t?.[k])), "esquema actualizado");
  const r4 = await fetch(base + "/admin/openrouter", { headers: { authorization: "Bearer " + llave } }).then((x) => x.json()).catch(() => ({}));
  chequeo(!!r4.ok, r4.ok ? `la llave de OpenRouter anda${r4.etiqueta && !/^sk-/.test(r4.etiqueta) ? ` ("${r4.etiqueta}")` : ""}, límite: ${r4.limite == null ? "SIN LÍMITE (que la persona le ponga uno)" : r4.limite + " dólares"}` : `la llave de OpenRouter: ${r4.error || "no se pudo mirar"}`);
  // La casa se acuerda de esta carpeta: el panel la pone en el mensaje para sumarle algo otro día (Estado → Sumarle algo).
  if (bien) {
    const donde = dirname(fileURLToPath(import.meta.url));
    const r5 = await fetch(base + "/admin/config", { method: "POST", headers: { authorization: "Bearer " + llave, "content-type": "application/json" }, body: JSON.stringify({ instalada_en: donde }) }).catch(() => ({}));
    console.log(r5.ok ? `\nLa casa anotó su carpeta: ${donde}` : "\nAVISO: la casa no pudo anotar su carpeta. Decísela a la persona, para cuando quiera sumarle algo: " + donde);
  }
  console.log(bien ? "\nTodo bien." : "\nAlgo salió mal. Pará y anotalo en NOTAS-DE-INSTALACION.md.");
  process.exit(bien ? 0 : 1);
} else if (cmd === "revisar") {
  if (!direccion) { console.log("Falta la dirección (https://...workers.dev)."); process.exit(1); }
  const base = direccion.replace(/\/$/, "");
  const hola = await fetch(base + "/").then((r) => r.text()).catch(() => "");
  if (!hola.startsWith("Acá vive alguien")) { console.log("MAL  En esa dirección no contesta una casa: no se mandó la llave."); process.exit(1); }
  const llave = readFileSync(join(carpeta, "casa_key.txt"), "utf8").trim();
  const r = await fetch(base + "/admin/revisar", { headers: { authorization: "Bearer " + llave } });
  const j = await r.json().catch(() => null);
  if (!r.ok || !j?.activas) { console.log("MAL  La casa no contestó la revisión" + (r.status === 404 || r.ok ? ": puede ser una versión de antes. Ver \"Cómo actualizar la casa\" en AGENTS.md." : ` (${r.status}).`)); process.exit(1); }
  console.log(`Casa ${j.estado} · reloj ${j.reloj} · próximo despertar: ${j.proximo ? new Date(j.proximo).toLocaleString(INGLES ? "en-US" : "es") : j.proximo === null ? "ninguno" : "sin definir"}`);
  console.log(`Saldo del agente: ${(j.saldo * 100).toFixed(2)} centavos · la casa ${j.casa_en_tope ? "YA LLEGÓ a su tope de hoy" : "no llegó a su tope de hoy"} · modelo: ${j.modelo}`);
  console.log(`Telegram: ${j.telegram ? "conectado" : "sin conectar"} · mail: ${j.mail ? "conectado" : "sin conectar"}`);
  console.log(`\nHerramientas que TIENE: ${j.activas.join(", ")}\n\nQue NO tiene ahora: ${j.apagadas.join(", ") || "ninguna"}`);
  console.log("\nÚltimos turnos, del más nuevo al más viejo (qué herramientas usó de verdad):");
  for (const t of j.turnos) console.log(`  ${t.cuando} · ${t.motivo} · ${t.herramientas.join(", ") || decir("ninguna herramienta")}${t.problema ? ` · PROBLEMA: ${t.problema}` : ""}`);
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
} else if (["mail", "mail-estado", "sacar-mail"].includes(cmd)) {
  const [casilla, persona] = process.argv.slice(5);
  if (!direccion || (cmd === "mail" && (!casilla || !persona))) {
    console.log("Uso: node instalar.mjs mail <nombre> <dirección de la casa> <casilla del agente> <mail de la persona>");
    process.exit(1);
  }
  const llave = readFileSync(join(carpeta, "casa_key.txt"), "utf8").trim();
  const ruta = { mail: "/admin/mail", "mail-estado": "/admin/mail_estado", "sacar-mail": "/admin/mail_sacar" }[cmd];
  const r = await fetch(direccion.replace(/\/$/, "") + ruta, { method: cmd === "mail-estado" ? "GET" : "POST",
    headers: { authorization: "Bearer " + llave, "content-type": "application/json" },
    ...(cmd === "mail" ? { body: JSON.stringify({ direccion: casilla, persona }) } : {}) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) { console.log("MAL  " + (j.error || r.status)); process.exit(1); }
  if (cmd === "sacar-mail") console.log("OK   " + j.aviso);
  else if (cmd === "mail") {
    console.log("FALTA UN PASO  Salió un mail para la persona. Pedile que lo conteste sin cambiarle el asunto (si no lo ve, que mire en spam). Después corré mail-estado.");
    process.exit(3);
  } else if (j.esperando) { console.log(`ESPERANDO  Todavía no llegó la respuesta a ${j.esperando.direccion}.`); process.exit(3); }
  else if (j.andando) console.log(`OK   El mail anda, ida y vuelta: ${j.direccion}. El agente se entera en su próximo despertar.`);
  else { console.log("MAL  No hay mail andando ni una prueba en curso. Corré el comando mail."); process.exit(1); }
} else {
  console.log("No conozco ese comando. Usá llaves, probar, revisar, telegram, sacar-telegram, mail, mail-estado o sacar-mail.");
  process.exit(1);
}
