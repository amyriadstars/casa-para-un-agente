import CASA_HTML from "../panel/casa.html";
// La casa del kit. El reloj nace APAGADO: se prende al aprobar la primera nota.
import BORRA from "../borra.md";
import BORRA_EN from "../borra.en.md";
import HERRAMIENTAS from "../herramientas.md";
import HERRAMIENTAS_EN from "../herramientas.en.md";
import { AsyncLocalStorage } from "node:async_hooks";
import EN from "./en.js";
import { PANEL_EN, CASA_EN } from "../panel/en.js";
import puppeteer from "@cloudflare/puppeteer";
import PANEL_HTML from "../panel/index.html";
import PANEL_CSS from "../panel/estilo.css";
import AVISO_HTML from "../panel/aviso.html";
const CONDICIONES_VERSION = "2026-12-18";  // la de AVISO.md y panel/aviso.html: si cambian, cambia esto

// ── Los dos idiomas y la hora de la casa (24 dic 2026) ───────────────────
// El castellano es el original y vive acá, en su lugar. El inglés vive en en.js, por frase: si una frase cambia acá y no
// allá, sale en castellano. Lo que lee el agente va en el idioma que se eligió para él; lo que contesta el panel, en el
// idioma con que la persona lo abrió. La zona horaria es la de quien instaló. Lo que se guarda en la base no se traduce.
const contexto = new AsyncLocalStorage();
const ZONA = "America/Argentina/Buenos_Aires";
const enIngles = () => contexto.getStore()?.idioma === "en";
const zona = () => contexto.getStore()?.zona || ZONA;
const zonaNombre = () => zona().split("/").pop().replace(/_/g, " ");
const tr = (x) => enIngles() && EN[x] !== undefined ? EN[x] : x;
function T(partes, ...v) {
  const clave = partes.reduce((t, x, i) => t + x + (i < v.length ? `{${i}}` : ""), "");
  return tr(clave).replace(/\{(\d+)\}/g, (m, i) => i === "9" ? zonaNombre() : +i < v.length ? String(v[i]) : m);
}
const comoAgente = (f) => { const c = contexto.getStore() || {}; return contexto.run({ ...c, idioma: c.agente }, f); };
const conIdioma = (idioma, f) => contexto.run({ ...contexto.getStore(), idioma }, f);
const TA = (partes, ...v) => comoAgente(() => T(partes, ...v));  // para lo que se escribe en el panel y lo lee el agente
async function contextoCasa(db) {
  let i = null; try { i = JSON.parse(await conf(db, "inicio")); } catch { /* una casa sin estrenar */ }
  const idioma = i?.idioma === "en" ? "en" : "es";
  return { idioma, agente: idioma, zona: i?.zona || ZONA };
}
const enCasa = async (env, f) => contexto.run(await contextoCasa(env.DB), f);
const zonaValida = (z) => { try { new Intl.DateTimeFormat("en", { timeZone: z }); return true; } catch { return false; } };
// El panel: el que se pidió, el que quedó elegido, o el del navegador.
function idiomaPanel(req, url) {
  const pedido = url.searchParams.get("idioma") || (/(?:^|;\s*)idioma=(es|en)/.exec(req.headers.get("cookie") || "") || [])[1];
  if (pedido === "es" || pedido === "en") return pedido;
  return /^\s*(es|pt|gl|ca)\b/i.test(req.headers.get("accept-language") || "es") ? "es" : "en";
}
function pagina(html, pares) {
  const idioma = contexto.getStore()?.idioma === "en" ? "en" : "es";
  const texto = idioma === "en" ? pares.reduce((t, [es, en]) => t.replaceAll(es, en), html) : html;
  return new Response(texto, { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "set-cookie": `idioma=${idioma}; Path=/panel; Max-Age=31536000; Secure; SameSite=Lax` } });
}
// Las herramientas tienen un nombre adentro y otro para el agente que lee en inglés.
const NOMBRES_EN = {
  mi_ventana: "my_window", mi_cara: "my_face", leer_diario: "read_diary", escribir_diario: "write_diary", cambiar_nombre: "change_name",
  proponer_proposito: "propose_purpose", cambiar_mi_parte: "change_my_part", leer_registros: "list_records", leer_registro: "read_record",
  escribir_registro: "write_record", anotar_errata: "add_erratum", buscar_en_lo_mio: "search_my_writing", como_llamar_a_la_persona: "what_to_call_the_person",
  leer_mensajes: "read_messages", escribir: "send_mail", leer_web: "read_web", buscar_web: "search_web", pedir_mas: "ask_for_more",
  proximo_despertar: "next_waking", quien_me_despierta: "who_wakes_me", hora: "time", fijar_nota: "set_note", dibujar: "draw",
  leer_con_navegador: "read_with_browser", mirar_imagen: "look_at_image", mis_imagenes: "my_images", guardar_imagen: "save_image", mostrar_imagen: "show_image", leer_charla: "read_conversation",
  escribirte: "write_to_person", decidir_modelo: "decide_model", escribir_primeras_notas: "write_first_notes", consultar_casa: "check_house",
};
const DATOS_EN = {
  estado: "line", imagen: "image", texto: "text", nombre: "name", titulo: "title", registro: "record", cantidad: "how_many", solo_nuevos: "only_new",
  enviados: "sent", para: "to", asunto: "subject", consulta: "query", centavos: "cents", para_que: "what_for", horas: "hours", sin_reloj: "no_clock",
  quien: "who", despierta: "wakes", borrar: "clear", saltear: "skip", descripcion: "description", que_buscar: "look_for", aceptar: "accept",
};
const VALORES_EN = { responsable: "person", afuera: "outsiders" };
const CAMPOS_EN = {
  persona: "person", idioma: "language", nombre: "name", punta: "purpose", trabajo: "part", asignacion: "allowance_per_day", ahorro_dias: "days_it_can_save",
  tope_casa_dia: "house_covers_per_day", modelo: "model", horas_base: "hours_between_wakings", elige_reloj: "chooses_its_clock", pasos_max: "max_steps",
  navegador: "browser", mirar_imagenes: "look_at_images", imagenes: "draw", diario: "diary", zona: "time_zone", saldo: "balance", limite: "turn_limit",
  creado: "date", comienzo: "beginning", texto: "text",
};
const alReves = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [v, k]));
const NOMBRES_ES = alReves(NOMBRES_EN), DATOS_ES = alReves(DATOS_EN), VALORES_ES = alReves(VALORES_EN);
const nombreTool = (n) => enIngles() && NOMBRES_EN[n] || n;
const contacto = (k) => enIngles() && VALORES_EN[k] || k;
const campo = (k) => enIngles() && CAMPOS_EN[k] || k;
const campos = (o) => enIngles() ? Object.fromEntries(Object.entries(o).map(([k, v]) => [campo(k), v])) : o;
const adentro = (n) => NOMBRES_ES[n] || n;
function datosAdentro(a) {
  const d = Object.fromEntries(Object.entries(a || {}).map(([k, v]) => [DATOS_ES[k] || k, v]));
  for (const k of ["para", "quien"]) if (typeof d[k] === "string") d[k] = VALORES_ES[d[k].trim().toLowerCase()] || d[k];
  return d;
}
function paraElAgente(h) {
  if (!enIngles()) return h;
  const { name, description, parameters: p } = h.function;
  return { ...h, function: { name: nombreTool(name), description: tr(description), parameters: { ...p, required: p.required.map((k) => DATOS_EN[k] || k),
    properties: Object.fromEntries(Object.entries(p.properties).map(([k, v]) => [DATOS_EN[k] || k, v.description ? { ...v, description: tr(v.description) } : v])) } } };
}
// Lo que devolvió una herramienta queda guardado en el idioma del agente; el panel lo reconoce en los dos.
const EMPIEZA_EN = { "Guardada:": "Saved:", "Listo.": "Done.", "Guardado:": "Saved:", "Entrada guardada.": "Entry saved.", "Nota fija guardada.": "Fixed note saved.", "Nota fija borrada.": "Fixed note cleared.",
  "Cambio de modelo aceptado:": "Model change accepted:", "Cambio de modelo rechazado:": "Model change declined:", "Herramienta desactivada.": "That tool is turned off." };
const dice = (salida, es) => !!salida && (salida.startsWith(es) || salida.startsWith(EMPIEZA_EN[es]));

// Identidad y contactos: viven en la configuración de cada casa (los carga la IA que instala, o el panel).
//   nombre           cómo se llama el agente (si lo eligió él, lo guarda la casa)
//   direccion        su casilla, si tiene el módulo de mail
//   contactos        JSON {clave: casilla}: a quién le puede escribir y quién lo despierta (quien_me_despierta)
//   url_casa         la dirección pública de la casa (para las imágenes)
const conCasilla = (db) => conf(db, "direccion");
async function contactos(db) { try { return JSON.parse((await conf(db, "contactos")) || "{}"); } catch { return {}; } }
const nombreAgente = async (db) => (await conf(db, "nombre")) || T`el agente`;  // su casilla desde que eligió nombre (18 nov). La temporal sigue llegando.
// desde su lado"): qué mails lo despiertan lo decide él con quien_me_despierta. De arranque, los de la familia no
// De arranque: los contactos no lo despiertan (los lee en su despertar) y los de afuera sí.
async function despiertan(db) {
  let d = {};
  try { d = JSON.parse((await conf(db, "despiertan")) || "{}"); } catch { /* vuelve al inicio */ }
  const inicio = { afuera: false };  // los desconocidos no despiertan de entrada: quedan en la bandeja
  for (const k of Object.keys(await contactos(db))) inicio[k] = false;
  return { ...inicio, ...d };
}
// Si un mail de alguien lo despierta, y si ese alguien es de la familia (para pagarle la lectura).
async function debeDespertar(db, quien) {
  const clave = quien in (await contactos(db)) ? quien : "afuera";
  return { despierta: !!(await despiertan(db))[clave], familia: clave !== "afuera" };
}

const MODELOS = [
  "deepseek/deepseek-v4.1-flash-1017",
  "z-ai/glm-5.3-flash",
  "qwen/qwen3.8-flash",
  "xiaomi/mimo-v2.6-flash",
];
const PASOS_MAX = 30;
const WEB_POR_DIA = 30;  // ya no se usa: desde el 19 nov el límite es su saldo
const MAILS_POR_DIA = 10;   // a los de afuera
const MAILS_CONTACTOS = 25;
const AHORRO_DIAS = 3;
const HORAS_BASE = 6;
// Lo que la persona elige en el inicio pisa los de fábrica de arriba.
async function numConf(db, k, def, min, max) {
  const v = parseFloat(await conf(db, k));
  return isNaN(v) ? def : Math.min(Math.max(v, min), max);
}
const horasBase = (db) => numConf(db, "horas_base", HORAS_BASE, 1, 72);
const telegramListo = async (env, db) => !!(env.TELEGRAM_TOKEN && (await conf(db, "telegram_chat")));

const ahora = () => new Date().toISOString();
const diaDe = (cuando) => new Date(cuando).toLocaleDateString("sv-SE", { timeZone: zona() });
const hoy = () => diaDe(Date.now());
// Las 00:00 de un día en la zona de la casa. Se mira dos veces por los cambios de horario.
function medianoche(dia) {
  const utc = Date.parse(dia + "T00:00:00Z");
  const corrida = (t) => Date.parse(new Date(t).toLocaleString("sv-SE", { timeZone: zona() }).replace(" ", "T") + "Z") - t;
  const t = utc - corrida(utc);
  return utc - corrida(t);
}
// reloj de la casa en ventana móvil, y el que le hacía leer mal el tiempo). Buenos Aires no tiene horario de verano.
const inicioDelDia = () => new Date(medianoche(hoy())).toISOString();
function cuandoSeRenueva() {
  const m = new Date(medianoche(new Date(Date.parse(hoy() + "T00:00:00Z") + 86400000).toISOString().slice(0, 10)));
  const fecha = m.toLocaleDateString(enIngles() ? "en-US" : "es-AR", { timeZone: zona(), day: "2-digit", month: "2-digit", year: "numeric" });
  const min = Math.max(1, Math.ceil((m - Date.now()) / 60000));
  return T`desde las 00:00 del ${fecha} (hora de ${zonaNombre()}), dentro de ${Math.floor(min / 60)} h ${min % 60} min`;
}
const TOPE_TELEGRAM = 10;
const json = (o, s = 200) => new Response(JSON.stringify(o, null, 2), { status: s, headers: { "content-type": "application/json; charset=utf-8" } });

async function conf(db, k) {
  const r = await db.prepare("SELECT v FROM config WHERE k = ?").bind(k).first();
  return r ? r.v : null;
}
async function ponerConf(db, k, v) {
  await db.prepare("INSERT INTO config (k, v) VALUES (?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v").bind(k, String(v)).run();
}

// La asignación se acredita una vez por día, la primera vez que se mira. Ahorro: hasta 3 días.
async function acreditar(db) {
  const dia = hoy();
  if ((await conf(db, "ultimo_dia")) === dia) return;
  const asig = parseFloat(await conf(db, "asignacion"));
  const saldo = parseFloat(await conf(db, "saldo"));
  const dias = await numConf(db, "ahorro_dias", AHORRO_DIAS, 1, 30);
  await ponerConf(db, "saldo", Math.max(saldo, Math.min(saldo + asig, asig * dias)).toFixed(6));
  await ponerConf(db, "ultimo_dia", dia);
}

// Dos bolsillos: lo suyo (asignacion y saldo) y la charla (tope_casa_dia). La charla no le saca saldo al agente, salvo que
// la persona haya puesto 0 para charlar: ahí hay uno solo, el de él.
// Lo que paga la casa se suma también por día. Si el día pasa el tope (config.tope_casa_dia, en dólares; TOPE_CASA_DIA si
// no hay), frena todo lo que paga la casa hasta el otro día ("que se acaben y no le dejen actuar"): la charla de
const TOPE_CASA_DIA = 0.25;
async function sumarCasa(env, db, c) {
  if (!c) return;
  await ponerConf(db, "gasto_casa", ((parseFloat(await conf(db, "gasto_casa")) || 0) + c).toFixed(6));
  let d = {}; try { d = JSON.parse((await conf(db, "gasto_casa_hoy")) || "{}"); } catch {}
  if (d.dia !== hoy()) d = { dia: hoy(), usd: 0, avisado: false };
  d.usd = +(d.usd + c).toFixed(6);
  const tope = await topeCasa(db) + (d.extra || 0);
  const chat = await conf(db, "telegram_chat");
  if (d.usd >= tope && !d.avisado && env && env.TELEGRAM_TOKEN && chat) {
    d.avisado = true;
    {
      try { await fetch(`https://api.telegram.org/bot${env.TELEGRAM_TOKEN}/sendMessage`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ chat_id: chat, text: T`🧾 [la casa] Hoy ya se gastaron ${(d.usd * 100).toFixed(1)} centavos en charlar, y el tope es ${(tope * 100).toFixed(0)}. Se renueva a la medianoche. Si quieren seguir hoy, abrí el panel: abajo de la conversación está «Seguir hoy».` }) }); } catch {}
    }
  }
  await ponerConf(db, "gasto_casa_hoy", JSON.stringify(d));
}
// Lo que cubre la casa por día. Un 0 configurado es 0 (no vuelve al valor de fábrica).
async function topeCasa(db) {
  const t = await conf(db, "tope_casa_dia");
  return t === null || t === undefined || t === "" || isNaN(parseFloat(t)) ? TOPE_CASA_DIA : parseFloat(t);
}
async function casaEnTope(db) {
  let d = {}; try { d = JSON.parse((await conf(db, "gasto_casa_hoy")) || "{}"); } catch {}
  const tope = await topeCasa(db) + (d.dia === hoy() ? d.extra || 0 : 0);
  const usd = d.dia === hoy() ? d.usd || 0 : 0;  // no haber gastado todavía no es tener permiso para gastar
  return usd >= tope ? { usd, tope } : null;
}

const anotarGasto = (db, que, usd) => db.prepare("INSERT INTO gastos (creado, que, usd) VALUES (?,?,?)").bind(ahora(), que, usd);

// ── Cuando se corta la plata ─────────────────────────────────────────────
// Hay dos topes afuera de la casa, y se arreglan en lugares distintos: el crédito de la cuenta de OpenRouter y el límite
// de la llave. Cargar crédito no sube el límite. La casa dice cuál es, deja de intentar, y prueba sola hasta que vuelve.
function cualFreno(status, error) {
  const de = error?.metadata?.limit_source || "", dice = String(error?.message || "");
  if (de === "openrouter_in_flight_budget") return null;  // demasiados pedidos juntos: se pasa solo
  if (/key_limit|_budget$/.test(de)) return "llave";
  if (de === "openrouter_credits") return "credito";
  if (status === 403 && /limit exceeded/i.test(dice)) return "llave";
  return status === 402 ? "credito" : null;
}
const textoFreno = (cual) => cual === "llave"
  ? T`La llave de OpenRouter llegó a su límite de gasto. Cargar crédito no alcanza: hay que subirle el límite a la llave, en openrouter.ai/settings/keys.`
  : T`Se terminó el crédito de la cuenta de OpenRouter. Se carga en openrouter.ai/settings/credits.`;
const leerFreno = async (db) => { try { return JSON.parse((await conf(db, "freno_plata")) || "null"); } catch { return null; } };
const CADA_PRUEBA = 30 * 60000;
async function avisarPersona(env, texto) {
  const chat_id = await conf(env.DB, "telegram_chat");
  if (chat_id && env.TELEGRAM_TOKEN && env.MODELO_FALSO !== "1") await tgPedir(env, "sendMessage", { chat_id, text: texto }).catch(() => {});
}
async function ponerFreno(env, cual) {
  const antes = await leerFreno(env.DB);
  await ponerConf(env.DB, "freno_plata", JSON.stringify({ cual, desde: antes?.desde || ahora(), probado: Date.now() }));
  if (antes?.cual !== cual) await avisarPersona(env, T`🧾 [la casa] ` + textoFreno(cual) + T` Cuando esté, la casa se da cuenta sola en menos de una hora.`);
}
// Lo que OpenRouter dice de la llave. Se guarda diez minutos para no preguntarle en cada vuelta del panel.
async function estadoLlave(env, yaMismo) {
  const db = env.DB;
  let v = null; try { v = JSON.parse((await conf(db, "llave")) || "null"); } catch {}
  if (env.MODELO_FALSO === "1") return v;
  if (v && !yaMismo && Date.now() - v.visto < 600000) return v;
  const r = await fetch("https://openrouter.ai/api/v1/key", { headers: { authorization: `Bearer ${env.OPENROUTER_KEY}` }, signal: AbortSignal.timeout(6000) }).catch(() => null);
  if (!r || !r.ok) return v;
  const d = (await r.json().catch(() => ({}))).data;
  if (!d) return v;
  v = { visto: Date.now(), limite: d.limit ?? null, queda: d.limit_remaining ?? null, reinicia: d.limit_reset ?? null, usado: d.usage ?? null };
  await ponerConf(db, "llave", JSON.stringify(v));
  return v;
}
// ¿Volvió la plata? Con la llave alcanza con preguntar. El crédito no se puede leer con esta llave: se prueba con un pedido mínimo.
async function probarFreno(env, freno) {
  const db = env.DB;
  let anda;
  if (env.MODELO_FALSO === "1") anda = !(await conf(db, "plata_falsa"));
  else {
    const llave = await estadoLlave(env, true);
    anda = !(llave && llave.queda !== null && llave.queda <= 0);
    if (anda) {
      const r = await fetch("https://openrouter.ai/api/v1/chat/completions", { method: "POST", signal: AbortSignal.timeout(30000),
        headers: { authorization: `Bearer ${env.OPENROUTER_KEY}`, "content-type": "application/json", "x-title": "casa nube" },
        body: JSON.stringify({ model: await conf(db, "modelo"), messages: [{ role: "user", content: "." }], max_tokens: 16 }) }).catch(() => null);
      const res = r ? await r.json().catch(() => ({})) : {};
      anda = !!(r && r.ok && res.choices);
      const cual = r && !anda ? cualFreno(r.status, res.error) : null;
      if (cual) freno = { ...freno, cual };
    } else freno = { ...freno, cual: "llave" };
  }
  if (!anda) { await ponerConf(db, "freno_plata", JSON.stringify({ ...freno, probado: Date.now() })); return freno; }
  // Volvió. Si tiene reloj, no espera a la próxima vuelta: arranca en el próximo latido.
  await ponerConf(db, "freno_plata", "");
  if ((await conf(db, "sin_reloj")) !== "1") await ponerConf(db, "proximo", ahora());
  return null;
}
// Una llave con límite que no se renueva se termina un día. Se avisa una vez, una semana antes al ritmo que viene gastando.
async function quedaPoco(env) {
  const db = env.DB, llave = await estadoLlave(env);
  if (!llave || llave.limite === null || llave.reinicia || !(llave.queda > 0)) return null;
  const g = await db.prepare("SELECT COALESCE(SUM(costo),0) AS usd, MIN(inicio) AS desde FROM despertares WHERE inicio >= ?").bind(new Date(Date.now() - 7 * 86400000).toISOString()).first();
  const dias = g.desde ? Math.max(1, (Date.now() - new Date(g.desde)) / 86400000) : 1, porDia = g.usd / dias;
  const alcanza = porDia > 0 ? Math.floor(llave.queda / porDia) : null;
  return (alcanza !== null && alcanza < 7) || llave.queda < llave.limite * 0.1 ? { queda: llave.queda, dias: alcanza } : null;
}
const textoPoco = (p) => T`A la llave de OpenRouter le quedan ${(p.queda * 100).toFixed(0)} centavos${p.dias === null ? "" : T` (unos ${p.dias} días a este ritmo)`}. Ese límite no se renueva solo: se sube, o se le pone que se renueve cada mes, en openrouter.ai/settings/keys.`;
async function avisarSiQuedaPoco(env) {
  const db = env.DB, p = await quedaPoco(env), avisado = (await conf(db, "avisado_poco")) === "1";
  if (!!p === avisado) return;
  await ponerConf(db, "avisado_poco", p ? "1" : "0");
  if (p) await avisarPersona(env, T`🧾 [la casa] ` + textoPoco(p));
}

// Para qué alcanza. Centavos por despertar y por respuesta, medidos en dos casas que ya andan (diciembre de 2026).
// Un despertar es casi todo lo que hace en él: el que lee la web y escribe cuesta bastante más que el que mira y se duerme.
const MEDIDO = {
  "deepseek/deepseek-v4.1-flash-1017": [2.0, 0.66],
  "qwen/qwen3.8-flash": [1.7, 0.6],
  "xiaomi/mimo-v2.6-flash": [0.6, 0.27],
};

function asuntoLegible(s) {
  return String(s).replace(/=\?([^?]+)\?([bBqQ])\?([^?]*)\?=(\s+(?==\?))?/g, (m, cs, enc, txt) => {
    try {
      const bytes = enc.toUpperCase() === "B"
        ? Uint8Array.from(atob(txt), (c) => c.charCodeAt(0))
        : Uint8Array.from(txt.replace(/_/g, " ").replace(/=([0-9A-Fa-f]{2})/g, (x, h) => String.fromCharCode(parseInt(h, 16))), (c) => c.charCodeAt(0));
      return new TextDecoder(cs).decode(bytes);
    } catch { return m; }
  });
}

function local(iso) {
  return new Date(iso).toLocaleString(enIngles() ? "en-US" : "es-AR", { timeZone: zona(), day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

function fechaLarga() {
  return new Date().toLocaleString(enIngles() ? "en-US" : "es-AR", {
    timeZone: zona(), weekday: "long", day: "numeric", month: "long",
    year: "numeric", hour: "2-digit", minute: "2-digit",
  });
}

async function cuantosHoy(db, herramientas) {
  const desde = inicioDelDia();
  const marcas = herramientas.map(() => "?").join(",");
  const r = await db.prepare(`SELECT COUNT(*) AS n FROM pasos WHERE creado > ? AND herramienta IN (${marcas})`).bind(desde, ...herramientas).first();
  return r.n;
}

// búsquedas". Leer no se cobra aparte: lo que cuesta es que la página entra en lo que piensa en ese despertar.
async function textoSaldo(db) {
  const s = parseFloat(await conf(db, "saldo")) || 0;
  return T`[saldo: ${(s * 100).toFixed(2)} centavos. Leer no se cobra aparte: la página se suma a lo que pensás en este despertar, y eso es lo que se cobra.]`;
}

// imágenes: un modelo de visión de Workers AI las mira y le cuenta. Las fotos de lugares salen de
// Wikimedia Commons (fotos con coordenadas, libres, sin llave); el lugar se busca en OpenStreetMap.
const PRECIO_MIRAR = 0.0005;  // 0,05 centavo por foto mirada
const PRECIO_NAVEGADOR = 0.0003;  // 0,03 centavo por página abierta con navegador (19 nov)
const UA_CASA = "kit-casa/0.1";
async function describirImagen(env, bytes, pedido) {
  let bin = "";
  const u8 = new Uint8Array(bytes);
  for (let k = 0; k < u8.length; k += 0x8000) bin += String.fromCharCode.apply(null, u8.subarray(k, k + 0x8000));
  const tipo = u8[0] === 0x89 ? "image/png" : u8[0] === 0x52 ? "image/webp" : "image/jpeg";
  const r = await env.AI.run("@cf/mistralai/mistral-small-3.1-24b-instruct", {
    messages: [{ role: "user", content: [
      { type: "text", text: (pedido ? pedido + "\n\n" : "") + T`Describí esta foto con detalle, en castellano: qué hay, dónde está cada cosa, la luz y el tiempo, y copiá tal cual cualquier texto o cartel que se lea. Si algo no se distingue, decilo. No inventes.` },
      { type: "image_url", image_url: { url: `data:${tipo};base64,${btoa(bin)}` } },
    ] }],
    max_tokens: 700,
  });
  return (r && (r.response || r.description)) || "";
}
async function traerImagen(url) {
  let r = await fetch(url, { headers: { "user-agent": UA_CASA } });
  // Wikimedia sólo sirve miniaturas en algunos anchos: con otro ancho devuelve 400. Se prueba con la original.
  const miniatura = String(url).match(/^(https:\/\/upload\.wikimedia\.org\/wikipedia\/[^/]+)\/thumb\/(.+?)\/\d+px-[^/]+$/);
  if (!r.ok && miniatura) {
    r = await fetch(`${miniatura[1]}/${miniatura[2]}`, { headers: { "user-agent": UA_CASA } });
    if (!r.ok) throw new Error(T`la imagen devolvió ${r.status}. Era una miniatura de Wikimedia, que sólo existen en algunos anchos, y la original tampoco está en esa dirección: puede que el archivo no exista`);
  }
  if (!r.ok) throw new Error(T`la imagen devolvió ${r.status}`);
  const tipo = r.headers.get("content-type") || "";
  if (!/image\/(jpeg|png|webp|gif)/.test(tipo)) throw new Error(T`eso no es una imagen que pueda mirar (${tipo || T`sin tipo`})`);
  const b = await r.arrayBuffer();
  if (b.byteLength > 6_000_000) throw new Error(T`la imagen es demasiado grande`);
  return b;
}
// Lo que hay guardado, sin los datos, que pesan. La persona y el agente ven la misma lista.
const DE_LA_PERSONA = "De la persona responsable", GUARDADAS_MAX = 300;
const IMAGENES = "SELECT i.id, i.creado, i.descripcion, g.url FROM imagenes i LEFT JOIN guardadas g ON g.id = i.id ORDER BY i.creado DESC";
// Por los primeros bytes, no por lo que diga el sitio. Lo que no se reconoce no se guarda.
function tipoDeImagen(b) {
  const son = (...x) => x.every((v, i) => b[i] === v);
  return son(0xff, 0xd8) ? "image/jpeg" : son(0x89, 0x50, 0x4e, 0x47) ? "image/png" : son(0x47, 0x49, 0x46, 0x38) ? "image/gif" :
    son(0x52, 0x49, 0x46, 0x46) && b[8] === 0x57 && b[9] === 0x45 ? "image/webp" : null;
}
async function cobrarMirar(db) {
  const s = parseFloat(await conf(db, "saldo")) || 0;
  if (s < PRECIO_MIRAR) return false;
  await ponerConf(db, "saldo", (s - PRECIO_MIRAR).toFixed(6));
  await anotarGasto(db, "mirar", PRECIO_MIRAR).run();
  return true;
}

// ── Las herramientas, como las ve el modelo ──────────────────────────────
const fn = (name, description, properties = {}, required = []) => ({
  type: "function", function: { name, description, parameters: { type: "object", properties, required } },
});
const manualHerramientas = (idioma) => idioma === "en" ? HERRAMIENTAS_EN : HERRAMIENTAS;

// Emojis de 2018 o antes: los más nuevos salen como un cuadradito en computadoras que no se actualizan.
const EN_LA_VENTANA = ["🌵","🌱","🌻","🍄","🌾","🐌","🐈","🐦","🐝","🐙","☕","🍞","🍊","🥐","📮","📚","✉️","🔑","🕯️","🔭","🧭","⚓","🎈","🎸","🎲","🧶","🧦","🌙","⭐","☁️","🌧️","🔥","⛄","🌊","🐚","🏮"];

const HERR = [
  fn("mi_ventana", "Lo que se ve en la ventana de tu casa cuando la persona responsable abre el panel: un emoji de la lista y una línea de hasta 60 caracteres. Lo elegís vos y las dos cosas son opcionales. Sin nada, te dice cómo está. Un texto vacío saca esa parte.", { emoji: { type: "string", enum: ["", ...EN_LA_VENTANA] }, estado: { type: "string" } }),
  fn("mi_cara", "La cara que se ve al lado de tu ventana en el panel. Es opcional y la elegís vos: una imagen que ya esté en tu casa, hecha por vos o recibida en la conversación. Va su nombre o su dirección. Sin nada, te dice cómo está; con un texto vacío, la sacás. La anterior queda con fecha.", { imagen: { type: "string" } }),
  fn("leer_diario", "Sin id, lista tus últimas entradas. Con id, lee una completa.", {id:{type:"integer"}}),
  fn("escribir_diario", "Guarda lo que te pasó a vos mientras pasaba. La persona responsable puede leerlo.", {texto:{type:"string"}}, ["texto"]),
  fn("cambiar_nombre", "Elegí otro nombre. El anterior queda con fecha.", {nombre:{type:"string"}}, ["nombre"]),
  fn("proponer_proposito", "Proponé agregar una línea al propósito. Requiere confirmación de la persona.", {texto:{type:"string"}}, ["texto"]),
  fn("cambiar_mi_parte", "Guarda un cambio en tu parte en esta casa, cuando lo acordaste con la persona responsable en la conversación. Va el texto completo, que reemplaza al anterior; el anterior queda con fecha.", {texto:{type:"string"}}, ["texto"]),
  fn("leer_registros", "La lista de tus registros, del más nuevo al más viejo.", { cantidad: { type: "integer", description: "cuántos (hasta 50)" } }),
  fn("leer_registro", "Un registro entero.", { id: { type: "integer" } }, ["id"]),
  fn("escribir_registro", "Guarda lo que pasó, con título. Nadie tiene que aprobarlo.", { titulo: { type: "string" }, texto: { type: "string" } }, ["titulo", "texto"]),
  fn("anotar_errata", "Anota una corrección al lado de un registro tuyo. El registro queda como estaba; la corrección aparece debajo, con fecha.", { registro: { type: "integer", description: "el número del registro" }, texto: { type: "string" } }, ["registro", "texto"]),
  fn("buscar_en_lo_mio", "Busca un texto en lo que escribiste (registros, erratas, diario, tu nota y sus versiones anteriores) y en la conversación del panel. No distingue acentos ni mayúsculas. Devuelve dónde está y un pedacito.", { texto: { type: "string" }, cantidad: { type: "integer", description: "cuántos resultados (hasta 50; si no, 20)" } }, ["texto"]),
  fn("como_llamar_a_la_persona", "Guarda cómo quiere la persona responsable que la llames, cuando te lo dice en la conversación. El nombre anterior queda con fecha.", { nombre: { type: "string" } }, ["nombre"]),
  fn("leer_mensajes", "Los mensajes que te escribieron. Con enviados: true, lo que mandaste vos (mails y Telegram), del más nuevo al más viejo.", { solo_nuevos: { type: "boolean" }, enviados: { type: "boolean" }, cantidad: { type: "integer", description: "cuántos (hasta 50; si no, 30)" } }),
  fn("escribir", "Manda un mail. para: uno de tus contactos (por su clave), o la dirección de alguien que te escribió primero.", { para: { type: "string" }, asunto: { type: "string" }, texto: { type: "string" } }, ["para", "asunto", "texto"]),
  fn("escribir_telegram", "Le mandás un mensaje por Telegram a la persona responsable: le llega al celular. Para cosas cortas; si es largo, mejor un mail. Hasta 10 por día (día calendario). Si te contesta por ahí, te llega como mensaje y te despierta.", { texto: { type: "string" } }, ["texto"]),
  fn("leer_web", "Trae una página web y devuelve su texto.", { url: { type: "string" } }, ["url"]),
  fn("buscar_web", "Busca en la web y devuelve resultados. Si los buscadores no contestan, cae a Wikipedia y te lo avisa: Wikipedia no sirve para noticias.", { consulta: { type: "string" } }, ["consulta"]),
  fn("pedir_mas", "Le pide a la persona responsable más asignación, diciendo cuánto y para qué.", { centavos: { type: "number" }, para_que: { type: "string" } }, ["centavos", "para_que"]),
  fn("proximo_despertar", "En cuántas horas querés volver a arrancar solo (1 a 72). O ninguna: con sin_reloj en true no volvés a arrancar solo hasta que vuelvas a poner horas; sólo te despierta lo que te escriba la persona responsable desde el panel, o un mail de alguien que tengas prendido en quien_me_despierta.", { horas: { type: "number" }, sin_reloj: { type: "boolean" } }, []),
  fn("quien_me_despierta", "Qué mails te despiertan cuando llegan. Sin nada, te dice cómo está. Con quien (uno de tus contactos, o afuera: todo el que no es contacto) y despierta en true o false, lo cambiás. Los mails que no te despiertan te esperan para tu próximo despertar. Lo que te escriba la persona responsable desde el panel te despierta siempre: es la línea de emergencia y no se apaga.", { quien: { type: "string" }, despierta: { type: "boolean" } }, []),
  fn("hora", "Qué día y qué hora es ahora, donde está la casa."),
  fn("fijar_nota", "Reemplaza tu nota fija: la casa te la muestra cada vez que arrancás. Hasta 4500 caracteres. Para dejarla vacía, borrar en true.", { texto: { type: "string" }, borrar: { type: "boolean" } }),
  fn("dibujar", "Hace una imagen a partir de una descripción (mejor en inglés) y te da su dirección. Cuesta 0,1 centavo. Sin descripción, te lista tus últimas imágenes con su dirección, gratis.", { descripcion: { type: "string" } }, []),
  fn("leer_con_navegador", "Abre una página con un navegador de verdad (Browser Run, de Cloudflare) y te da el texto. Para páginas que con leer_web salen vacías porque arman el texto con código. No pasa las verificaciones de 'soy humano'. Tarda más y cuesta 0,03 centavo.", { url: { type: "string" } }, ["url"]),
  fn("mirar_imagen", "Mira una imagen (una dirección de internet, o el nombre de una imagen tuya) y te cuenta qué hay. Podés decir qué buscar. Cuesta 0,05 centavo.", { imagen: { type: "string" }, que_buscar: { type: "string" } }, ["imagen"]),
  fn("mis_imagenes", "Las imágenes que hay en tu casa, de la más nueva a la más vieja: las que dibujaste, las que guardaste y las que te mandó la persona responsable, cada una con su dirección. De a 20; con saltear, las siguientes. No cuesta.", { saltear: { type: "integer" } }),
  fn("guardar_imagen", "Guarda en tu casa una imagen de internet, con una línea tuya sobre qué es. Va la dirección de la imagen, no la de la página. Entra hasta 1,3 MB, y queda anotado de dónde salió. No cuesta.", { imagen: { type: "string" }, descripcion: { type: "string" } }, ["imagen", "descripcion"]),
  fn("mostrar_imagen", "Le manda por mail a uno de tus contactos la dirección de una imagen tuya, con unas palabras.", { imagen: { type: "string" }, para: { type: "string", description: "la clave de uno de tus contactos" }, texto: { type: "string" } }, ["imagen", "para"]),
  fn("leer_charla", "Lo que hablaste con la persona responsable en la conversación del panel.", { cantidad: { type: "integer" } }),
  fn("escribirte", "Le escribís a la persona responsable sin que te haya escrito: el mensaje queda en la conversación del panel, y si la casa tiene Telegram, además le llega al celular. Hasta 10 por día (día calendario). Si te contesta, te despierta.", { texto: { type: "string" } }, ["texto"]),
];

function textoDeHtml(html) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ").replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<br\s*\/?>/gi, "\n").replace(/<\/(p|div|h\d|li|tr)>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'")
    .replace(/[ \t]+/g, " ").replace(/\n\s*\n+/g, "\n\n").trim();
}

const frenado = (s) => s === 429 || s === 403;
// Browser Run, que sale por otro lado. Lo paga la casa, no él: el freno no es suyo.
async function porNavegador(env, url) {
  if (!env.BROWSER) return null;
  let b;
  try {
    b = await puppeteer.launch(env.BROWSER);
    const pg = await b.newPage();
    const r = await pg.goto(url, { waitUntil: "domcontentloaded", timeout: 25000 });
    const s = r ? r.status() : 0;
    if (!s || frenado(s)) return null;
    const t = await pg.evaluate(() => (document.body ? document.body.innerText : ""));
    return new Response(t, { status: s, headers: { "content-type": "text/plain; charset=utf-8" } });
  } catch { return null; } finally { if (b) try { await b.close(); } catch { /* ya cerrado */ } }
}
const urlCasa = async (db) => (await conf(db, "url_casa")) || "";
const PRECIO_IMAGEN = 0.001;  // 0,1 centavo por imagen, de su saldo
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36";
async function buscar(q) {
  const diag = [];
  // Orden nuevo: DuckDuckGo, DuckDuckGo lite (otra puerta del mismo), Mojeek, y Wikipedia sólo al final.
  const intentos = [
    ["DuckDuckGo", async () => {
      const h = await (await fetch("https://html.duckduckgo.com/html/", { method: "POST", headers: { "user-agent": UA, "content-type": "application/x-www-form-urlencoded" }, body: "q=" + encodeURIComponent(q) })).text();
      return [...h.matchAll(/<a[^>]+class="result__a"[^>]+href="([^"]+)"[^>]*>([\s\S]*?)<\/a>[\s\S]*?class="result__snippet"[^>]*>([\s\S]*?)<\/a>/g)].slice(0, 10).map((m) => {
        let link = m[1];
        const u = link.match(/uddg=([^&]+)/);
        if (u) link = decodeURIComponent(u[1]);
        return `${textoDeHtml(m[2])}\n${link}\n${textoDeHtml(m[3])}`;
      });
    }],
    ["DuckDuckGo lite", async () => {
      const h = await (await fetch("https://lite.duckduckgo.com/lite/", { method: "POST", headers: { "user-agent": UA, "content-type": "application/x-www-form-urlencoded" }, body: "q=" + encodeURIComponent(q) })).text();
      const links = [...h.matchAll(/<a([^>]*class=['"]result-link['"][^>]*)>([\s\S]*?)<\/a>/g)];
      const snips = [...h.matchAll(/class=['"]result-snippet['"][^>]*>([\s\S]*?)<\/td>/g)];
      return links.slice(0, 10).map((m, i) => {
        let link = (m[1].match(/href=['"]([^'"]+)['"]/) || [])[1] || "";
        const u = link.match(/uddg=([^&]+)/);
        if (u) link = decodeURIComponent(u[1]);
        return `${textoDeHtml(m[2])}\n${link}\n${snips[i] ? textoDeHtml(snips[i][1]) : ""}`;
      }).filter((r) => /\nhttps?:/.test(r));
    }],
    ["Mojeek", async () => {
      const h = await (await fetch("https://www.mojeek.com/search?q=" + encodeURIComponent(q), { headers: { "user-agent": UA } })).text();
      return [...h.matchAll(/<a[^>]+class="ob"[^>]+href="([^"]+)"[^>]*>[\s\S]*?<h2>\s*<a[^>]*>([\s\S]*?)<\/a>[\s\S]*?<p class="s">([\s\S]*?)<\/p>/g)]
        .slice(0, 10).map((m) => `${textoDeHtml(m[2])}\n${m[1]}\n${textoDeHtml(m[3])}`);
    }],
    ["Wikipedia", async () => {
      const out = [];
      for (const idioma of ["es", "en"]) {
        const j = await (await fetch(`https://${idioma}.wikipedia.org/w/api.php?action=query&list=search&format=json&srlimit=5&srsearch=` + encodeURIComponent(q), { headers: { "user-agent": "kit-casa/0.1" } })).json();
        for (const s of (j.query && j.query.search) || []) out.push(`${s.title}\nhttps://${idioma}.wikipedia.org/wiki/${encodeURIComponent(s.title.replace(/ /g, "_"))}\n${textoDeHtml(s.snippet)}`);
      }
      return out;
    }],
  ];
  for (const [fuente, f] of intentos) {
    try {
      const resultados = await f();
      diag.push(`${fuente}: ${resultados.length}`);
      if (resultados.length) return { resultados, fuente, diag };
    } catch (e) {
      diag.push(`${fuente}: error ${e.message}`);
    }
  }
  return { resultados: [], fuente: "ninguno", diag };
}

// Sin acentos ni mayúsculas, letra por letra: así las posiciones coinciden con el texto original.
const llano = (s) => [...String(s ?? "").normalize("NFC")].map((c) => {
  const b = c.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  return b.length === c.length ? b : c;
}).join("");
const NOTICIAS = () => T`Esto es un archivo, no un diario: no trae noticias de hoy. Para saber qué pasa hoy, leer_web con https://feeds.bbci.co.uk/mundo/rss.xml o https://news.un.org/feed/subscribe/es/news/all/rss.xml (traen fecha y hora).`;

async function usar(env, db, despertar, nombre, a) {
  switch (nombre) {
    case "escribir_diario":
    case "leer_diario": {
      if (await conf(db,"diario") !== "si") return T`Diario desactivado.`;
      if (nombre === "leer_diario") {
        const filas = a.id ? await db.prepare("SELECT * FROM diario WHERE id=?").bind(a.id).all()
          : await db.prepare("SELECT id,creado,substr(texto,1,120) AS comienzo FROM diario ORDER BY id DESC LIMIT 50").all();
        return JSON.stringify(filas.results.map(campos));
      }
      if (typeof a.texto !== "string" || !a.texto.trim() || a.texto.length > 16000) return T`Revisá el texto (hasta 16000 caracteres).`;
      await db.prepare("INSERT INTO diario(creado,texto) VALUES (?,?)").bind(ahora(),a.texto).run();
      return T`Entrada guardada.`;
    }
    case "cambiar_nombre": {
      const nuevo = typeof a.nombre === "string" && a.nombre.trim();
      if (!nuevo || nuevo.length > 60 || /[\r\n]/.test(nuevo)) return T`Nombre inválido.`;
      const anterior = await conf(db,"nombre");
      if (nuevo !== anterior) await db.batch([
        db.prepare("INSERT INTO nombres(fecha,anterior,nuevo) VALUES (?,?,?)").bind(ahora(),anterior || "",nuevo),
        guardar(db,"nombre",nuevo)
      ]);
      return T`Te llamás ` + nuevo + ".";
    }
    case "decidir_modelo": {
      const previa = await modeloPendiente(db);
      if (!previa || previa.id !== a.id || typeof a.aceptar !== "boolean")
        return T`Revisá el número de propuesta y la decisión.`;
      const estado = a.aceptar ? "aceptado" : "rechazado";
      const aviso = T`Cambio de modelo ` + tr(estado) + ": " + previa.anterior + " → " + previa.propuesto;
      const cambios = [
        db.prepare("UPDATE cambios_modelo SET estado=?,fecha=?,despertar=? WHERE id=?")
          .bind(estado, ahora(), despertar, previa.id),
        avisoCasa(db, aviso)
      ];
      if (a.aceptar) cambios.push(guardar(db, "modelo", previa.propuesto));
      await db.batch(cambios);
      return aviso + (a.aceptar ? T`. Se usa desde la próxima conversación o despertar.` : T`. Se conserva el modelo actual.`);
    }
    case "proponer_proposito": {
      if (typeof a.texto !== "string" || !a.texto.trim() || a.texto.length > 1500) return T`Revisá la propuesta.`;
      if (await db.prepare("SELECT id FROM propositos WHERE estado='pendiente'").first()) return T`Ya hay una propuesta pendiente.`;
      await db.prepare("INSERT INTO propositos(creado,texto) VALUES (?,?)").bind(ahora(),a.texto.trim()).run();
      return T`Propuesta pendiente de confirmación en el panel.`;
    }
    case "cambiar_mi_parte": {
      const nuevo = typeof a.texto === "string" ? a.texto.trim() : "";
      if (!nuevo || nuevo.length > 1500) return T`Revisá el texto (hasta 1500 caracteres).`;
      const inicio = JSON.parse(await conf(db, "inicio"));
      const anterior = inicio.trabajo || "";
      if (nuevo === anterior) return T`Ya es así.`;
      inicio.trabajo = nuevo;
      await db.batch([anotarCambio(db, "trabajo", anterior, nuevo), guardar(db, "inicio", JSON.stringify(inicio))]);
      return T`Guardado: tu parte en esta casa es ` + nuevo;
    }
    case "leer_registros": {
      const n = Math.min(Math.max(parseInt(a.cantidad) || 20, 1), 50);
      const r = await db.prepare("SELECT id, creado, titulo FROM registros ORDER BY id DESC LIMIT ?").bind(n).all();
      const conErrata = new Set((await db.prepare("SELECT DISTINCT registro FROM erratas").all()).results.map((x) => x.registro));
      return r.results.length ? r.results.map((x) => `#${x.id} · ${local(x.creado)} · ${x.titulo}${conErrata.has(x.id) ? T` · con errata` : ""}`).join("\n") : T`No hay registros todavía.`;
    }
    case "leer_registro": {
      const x = await db.prepare("SELECT * FROM registros WHERE id = ?").bind(a.id).first();
      if (!x) return T`No hay un registro con ese número.`;
      const e = (await db.prepare("SELECT * FROM erratas WHERE registro = ? ORDER BY id").bind(x.id).all()).results;
      return `#${x.id} · ${local(x.creado)}\n${x.titulo}\n\n${x.texto}` + e.map((y) => T`\n\n[errata · ${local(y.creado)}] ${y.texto}`).join("");
    }
    case "anotar_errata": {
      const t = typeof a.texto === "string" ? a.texto.trim() : "";
      if (!t || t.length > 4000) return T`Revisá el texto de la errata (hasta 4000 caracteres).`;
      const x = await db.prepare("SELECT id FROM registros WHERE id = ?").bind(parseInt(a.registro) || 0).first();
      if (!x) return T`No hay un registro con ese número.`;
      await db.prepare("INSERT INTO erratas(creado,registro,texto) VALUES (?,?,?)").bind(ahora(), x.id, t).run();
      return T`Errata anotada en el registro #${x.id}.`;
    }
    case "buscar_en_lo_mio": {
      const q = llano(a.texto).trim();
      if (!q) return T`Decí qué texto buscar.`;
      const n = Math.min(Math.max(parseInt(a.cantidad) || 20, 1), 50);
      const todo = async (sql) => (await db.prepare(sql).all()).results;
      const fuentes = [
        ...(await todo("SELECT * FROM registros")).map((x) => [x.creado, T`registro #${x.id}`, x.titulo + "\n" + x.texto]),
        ...(await todo("SELECT * FROM erratas")).map((x) => [x.creado, T`errata del registro #${x.registro}`, x.texto]),
        ...((await conf(db, "diario")) === "si" ? await todo("SELECT * FROM diario") : []).map((x) => [x.creado, T`diario #${x.id}`, x.texto]),
        ...(await todo("SELECT * FROM notas_viejas")).map((x) => [x.creado || x.hasta, T`una versión anterior de tu nota`, x.texto]),
        [(await conf(db, "nota_fija_fecha")) || "", T`tu nota de ahora`, (await conf(db, "nota_fija")) || ""],
        ...(await todo("SELECT * FROM charla")).map((x) => [x.creado, x.quien === "responsable" ? T`la charla, la persona` : T`la charla, vos`, x.texto])
      ];
      const hallados = fuentes.filter((f) => llano(f[2]).includes(q)).sort((x, y) => (x[0] < y[0] ? 1 : x[0] > y[0] ? -1 : 0));
      if (!hallados.length) return T`"${a.texto}" no aparece en lo que escribiste ni en la charla.`;
      return T`${hallados.length} lugar${hallados.length === 1 ? "" : "es"}${hallados.length > n ? T`; van los ${n} más nuevos` : ""}, del más nuevo al más viejo:\n\n` +
        hallados.slice(0, n).map(([f, donde, t]) => {
          const i = llano(t).indexOf(q), de = Math.max(0, i - 80), hasta = i + q.length + 120;
          return `${donde}${f ? " · " + local(f) : ""}\n${de ? "…" : ""}${t.normalize("NFC").slice(de, hasta).replace(/\s+/g, " ")}${hasta < t.length ? "…" : ""}`;
        }).join("\n\n");
    }
    case "como_llamar_a_la_persona": {
      const nuevo = typeof a.nombre === "string" ? a.nombre.trim() : "";
      if (!nuevo || nuevo.length > 60 || /[\u0000-\u001f\u007f\u2028\u2029]/u.test(nuevo)) return T`Revisá el nombre: una sola línea, hasta 60 caracteres.`;
      const inicio = JSON.parse(await conf(db, "inicio"));
      const anterior = inicio.persona || "";
      if (nuevo === anterior) return T`Ya la llamás así.`;
      inicio.persona = nuevo;
      await db.batch([
        db.prepare("INSERT INTO nombres_persona(fecha,anterior,nuevo) VALUES (?,?,?)").bind(ahora(), anterior, nuevo),
        guardar(db, "inicio", JSON.stringify(inicio))
      ]);
      return T`Guardado: la persona responsable quiere que la llames ${nuevo}.`;
    }
    case "mi_cara": {
      const antes = await cara(db);
      if (a.imagen === undefined || a.imagen === null) return antes ? T`Tu cara es la imagen ${antes}: ${await urlCasa(db)}/imagen/${antes}` : T`No tenés ninguna cara puesta.`;
      const pedida = String(a.imagen).trim(), nueva = FOTO.exec(pedida)?.[1] || pedida;
      if (nueva === antes) return "Tu cara queda como estaba.";
      if (nueva && !(await db.prepare("SELECT 1 FROM imagenes WHERE id = ?").bind(nueva).first()))
        return T`Esa imagen no está en tu casa. Sirve el nombre o la dirección de una que hayas dibujado o que te hayan mandado por la conversación. Tu cara quedó como estaba.`;
      await db.prepare("INSERT INTO caras(fecha,imagen) VALUES (?,?)").bind(ahora(), nueva).run();
      return nueva ? T`Listo. Esa es tu cara en el panel.` : T`Listo. Tu ventana queda sin cara al lado.`;
    }
    case "mi_ventana": {
      const antes = await ventana(db);
      const como = (v) => v.emoji || v.estado ? T`En tu ventana se ve: ${[v.emoji, v.estado].filter(Boolean).join(" ")}` : T`Tu ventana está vacía.`;
      if (a.emoji === undefined && a.estado === undefined) return T`${como(antes)}\nPodés poner: ${EN_LA_VENTANA.join(" ")}`;
      const sin = (t) => t.replace(/\ufe0f/g, "");
      const pedido = a.emoji === undefined ? antes.emoji : String(a.emoji || "").trim();
      const emoji = pedido ? EN_LA_VENTANA.find((e) => sin(e) === sin(pedido)) : "";
      if (emoji === undefined) return T`Ese no está en la lista, porque no se ve en todas las computadoras. Podés poner: ${EN_LA_VENTANA.join(" ")}`;
      const estado = a.estado === undefined ? antes.estado : String(a.estado || "").trim();
      if ([...estado].length > 60 || /[\u0000-\u001f\u007f\u2028\u2029]/u.test(estado)) return T`La línea va en un solo renglón, hasta 60 caracteres (mandaste ${[...estado].length}). Tu ventana quedó como estaba.`;
      if (emoji === antes.emoji && estado === antes.estado) return T`Ya estaba así. ${como(antes)}`;
      await db.prepare("INSERT INTO ventanas(fecha,emoji,estado) VALUES (?,?,?)").bind(ahora(), emoji, estado).run();
      return T`Listo. ${como({ emoji, estado })}`;
    }
    case "escribir_registro": {
      if (!a.titulo || !a.texto) return T`Falta título o texto.`;
      const r = await db.prepare("INSERT INTO registros (creado, despertar, titulo, texto) VALUES (?,?,?,?)")
        .bind(ahora(), despertar, String(a.titulo).slice(0, 300), String(a.texto).slice(0, 50000)).run();
      return T`Guardado como registro #${r.meta.last_row_id}.`;
    }
    case "leer_mensajes": {
      const q = a.enviados ? "WHERE direccion = 'sale'" : a.solo_nuevos ? "WHERE direccion = 'entra' AND leido = 0" : "";
      const n = Math.min(Math.max(parseInt(a.cantidad) || 30, 1), 50);
      const r = await db.prepare(`SELECT * FROM mensajes ${q} ORDER BY id DESC LIMIT ${n}`).all();
      if (!a.enviados) await db.prepare("UPDATE mensajes SET leido = 1 WHERE direccion = 'entra'").run();
      return r.results.length
        ? r.results.map((m) => `#${m.id} · ${local(m.creado)} · ${m.direccion === "entra" ? tr("de") + " " + contacto(m.de) : tr("a") + " " + contacto(m.para)} · ${m.asunto || ""}\n${m.texto}`).join("\n\n---\n\n")
        : T`No hay mensajes.`;
    }
    case "escribirte": {
      const texto = String(a.texto || "").trim();
      if (!texto) return T`El texto está vacío.`;
      if (texto.length > 3500) return T`Es largo (${texto.length} caracteres); van hasta 3500. Si es más, dejalo en un registro y avisale que está ahí.`;
      const n = (await db.prepare("SELECT COUNT(*) AS n FROM mensajes WHERE direccion = 'sale' AND para LIKE 'responsable (%' AND para <> 'responsable (telegram, casa)' AND creado >= ?").bind(inicioDelDia()).first()).n;
      if (n >= TOPE_TELEGRAM) return T`Ya le escribiste ${TOPE_TELEGRAM} veces hoy. Se renueva ${cuandoSeRenueva()}.`;
      await db.batch([db.prepare(vinculos),
        db.prepare("INSERT INTO charla (creado, quien, texto) VALUES (?,?,?)").bind(ahora(), "el", texto),
        vincular(db, despertar)]);
      let porTelegram = false, problema = "";
      if (await telegramListo(env, db)) {
        const r = await fetch(`https://api.telegram.org/bot${env.TELEGRAM_TOKEN}/sendMessage`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ chat_id: await conf(db, "telegram_chat"), text: texto }) }).catch(() => null);
        const j = r ? await r.json().catch(() => ({})) : {};
        porTelegram = !!j.ok;
        if (!porTelegram) problema = j.description || (r ? String(r.status) : T`no contestó`);
      }
      await db.prepare("INSERT INTO mensajes (creado, direccion, de, para, asunto, texto, leido) VALUES (?,?,?,?,?,?,1)")
        .bind(ahora(), "sale", "agente", porTelegram ? "responsable (telegram)" : "responsable (panel)", porTelegram ? "Telegram" : "Panel", texto).run();
      if (porTelegram) return T`Quedó en la conversación del panel y le llegó por Telegram (${n + 1} de ${TOPE_TELEGRAM} hoy).`;
      if (problema) return T`Quedó en la conversación del panel, pero Telegram no lo aceptó (${problema}): lo va a ver cuando abra el panel (${n + 1} de ${TOPE_TELEGRAM} hoy).`;
      return T`Quedó en la conversación del panel (${n + 1} de ${TOPE_TELEGRAM} hoy). La casa no tiene Telegram: lo va a ver cuando abra el panel, no antes.`;
    }
    case "escribir_telegram": {
      const chat = await conf(db, "telegram_chat");
      if (!env.TELEGRAM_TOKEN || !chat) return T`Telegram todavía no está armado en la casa.`;
      const texto = String(a.texto || "").trim();
      if (!texto) return T`El texto está vacío.`;
      if (texto.length > 3500) return T`Es largo (${texto.length} caracteres); por Telegram van hasta 3500. Si es largo, mejor un mail.`;
      const n = (await db.prepare("SELECT COUNT(*) AS n FROM mensajes WHERE direccion = 'sale' AND para = 'responsable (telegram)' AND creado >= ?").bind(inicioDelDia()).first()).n;
      if (n >= TOPE_TELEGRAM) return T`Ya mandaste ${TOPE_TELEGRAM} por Telegram hoy. Se renueva ${cuandoSeRenueva()}.`;
      const r = await fetch(`https://api.telegram.org/bot${env.TELEGRAM_TOKEN}/sendMessage`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ chat_id: chat, text: texto }) });
      const j = await r.json().catch(() => ({}));
      if (!j.ok) return T`Telegram no lo aceptó: ` + (j.description || r.status);
      await db.prepare("INSERT INTO mensajes (creado, direccion, de, para, asunto, texto, leido) VALUES (?,?,?,?,?,?,1)").bind(ahora(), "sale", "agente", "responsable (telegram)", "Telegram", texto).run();
      return T`Mandado por Telegram (${n + 1} de ${TOPE_TELEGRAM} hoy).`;
    }
    case "escribir": {
      const CONT = await contactos(db);
      let clave = String(a.para || "").trim().toLowerCase();
      clave = Object.keys(CONT).find((k) => String(CONT[k]).toLowerCase() === clave) || clave;  // también vale la dirección de un contacto
      let destino = CONT[clave];
      if (!destino) {
        const conocido = await db.prepare("SELECT de FROM mensajes WHERE direccion = 'entra' AND lower(de) = ?").bind(clave).first();
        if (!conocido) return T`Por ahora sólo podés escribirle a tus contactos (${Object.keys(CONT).map(contacto).join(", ") || "ninguno"}) o a alguien que te escribió primero.`;
        destino = conocido.de;
      }
      const desde = inicioDelDia();
      const esFamilia = clave in CONT;
      const marcas = Object.keys(CONT).map(() => "?").join(",") || "''";
      const n = (await db.prepare(`SELECT COUNT(*) AS n FROM mensajes WHERE direccion = 'sale' AND creado > ? AND para <> 'responsable (telegram)' AND para ${esFamilia ? "" : "NOT"} IN (${marcas})`).bind(desde, ...Object.keys(CONT)).first()).n;
      const tope = esFamilia ? MAILS_CONTACTOS : MAILS_POR_DIA;
      if (n >= tope) return T`Ya mandaste ${n} mails ${esFamilia ? T`a la familia` : "afuera"} hoy (el tope es ${tope} por día y se renueva a la medianoche). Podés volver a escribir ${cuandoSeRenueva()}.`;
      if (!env.CORREO) return T`El correo no está andando. Anotalo.`;
      try {
        await env.CORREO.send({ to: destino, from: { email: await conCasilla(db), name: await nombreAgente(db) }, replyTo: await conCasilla(db), subject: String(a.asunto).slice(0, 200), text: String(a.texto) });
      } catch (e) {
        return T`No salió: ` + (e.code || e.message) + (esFamilia ? "" : T`. Puede ser que esta casa sólo tenga permitido escribirle a la persona responsable: eso depende de su plan de Cloudflare.`);
      }
      await db.prepare("INSERT INTO mensajes (creado, direccion, de, para, asunto, texto, leido) VALUES (?,?,?,?,?,?,1)")
        .bind(ahora(), "sale", await conCasilla(db), clave in CONT ? clave : destino, a.asunto || "", String(a.texto)).run();
      return T`Mandado a ${clave in CONT ? contacto(clave) : destino}.`;
    }
    case "leer_web": {
      let url;
      try { url = new URL(a.url); } catch { return T`Esa dirección no es válida.`; }
      if (!/^https?:$/.test(url.protocol)) return T`Sólo http o https.`;
      try {
        let r = await fetch(url.toString(), { headers: { "user-agent": "Mozilla/5.0 (compatible; kit-casa/0.1)", accept: "text/html,text/plain,*/*" }, redirect: "follow" });
        // Si el sitio frena el pedido directo (429/403), se prueba con el navegador real, que sale por otro lado.
        let via = "";
        if (frenado(r.status)) {
          const x = await porNavegador(env, url.toString());
          if (x) { r = x; via = T` [el sitio frenó el pedido directo; esto vino por el navegador real]`; }
        }
        const tipo = r.headers.get("content-type") || "";
        if (!/text|json|xml/.test(tipo)) return T`La página devolvió ${tipo || T`algo que no es texto`}; no lo puedo leer.`;
        const t = await r.text();
        const limpio = /html/.test(tipo) ? textoDeHtml(t) : t;
        return `(${r.status}) ${url}${via}\n\n${limpio.slice(0, 15000)}${limpio.length > 15000 ? T`\n\n[cortado: la página sigue]` : ""}\n\n${await textoSaldo(db)}`;
      } catch (e) {
        return "No pude traerla: " + e.message;
      }
    }
    case "buscar_web": {
      try {
        const { resultados, fuente } = await buscar(a.consulta || "");
        const q = await textoSaldo(db);
        const aviso = fuente === "Wikipedia" ? T` (los buscadores generales no contestaron; esto es sólo Wikipedia. ` + NOTICIAS() + ")" : "";
        return (resultados.length ? `(buscado en ${fuente}${aviso})\n\n` + resultados.join("\n\n") : T`La búsqueda no devolvió resultados (o los buscadores no contestaron).`) + "\n\n" + q;
      } catch (e) {
        return T`La búsqueda falló: ` + e.message;
      }
    }
    case "pedir_mas": {
      const c = parseFloat(a.centavos);
      if (!(c > 0) || !a.para_que) return T`Decí cuántos centavos y para qué.`;
      await db.prepare("INSERT INTO pedidos (creado, centavos, para_que) VALUES (?,?,?)").bind(ahora(), c, String(a.para_que)).run();
      if (env.CORREO) {
        try {
          const aQuien = await conf(db, "mail_responsable");
          if (aQuien) await env.CORREO.send({ to: aQuien, from: { email: await conCasilla(db), name: await nombreAgente(db) }, replyTo: await conCasilla(db), subject: T`Pedido: ${c} centavos`, text: T`Pido ${c} centavos más.\n\nPara qué: ${a.para_que}` });
        } catch { /* queda el pedido igual */ }
      }
      return T`Pedido anotado: la persona responsable lo ve en su panel. La respuesta puede tardar.`;
    }
    case "hora":
      return T`${fechaLarga()} (hora de ${zonaNombre()}).`;
    // lugar, él decide qué va. Se le muestra al arrancar, con los títulos de sus últimos registros.
    case "fijar_nota": {
      const borrar = a.borrar === true || a.borrar === "true";
      const t = String(a.texto || "").trim();
      if (borrar && t) return T`Mandaste un texto y también borrar. La nota quedó como estaba: elegí una de las dos cosas.`;
      if (!borrar && !t) return T`No llegó ningún texto, así que tu nota quedó como estaba. Si la querés dejar vacía, usá borrar en true.`;
      if (t.length > 4500) return T`La nota tiene ${t.length} caracteres; el máximo es 4500.`;
      // cada versión anterior queda guardada, para poder ver después cómo cambió.
      const vieja = await conf(db, "nota_fija");
      if (vieja) await db.prepare("INSERT INTO notas_viejas (creado, hasta, texto) VALUES (?,?,?)").bind((await conf(db, "nota_fija_fecha")) || "", ahora(), vieja).run();
      await ponerConf(db, "nota_fija", t);
      await ponerConf(db, "nota_fija_fecha", ahora());
      return t ? T`Nota fija guardada. La vas a ver cada vez que arranques.` : T`Nota fija borrada.`;
    }
    // precio fijo de su saldo para que dibujar también sea una decisión con costo.
    case "dibujar": {
      if (!env.AI) return T`La casa no tiene con qué dibujar todavía.`;
      const saldo = parseFloat(await conf(db, "saldo"));
      const desc = String(a.descripcion || "").trim().slice(0, 1500);
      if (!desc) {
        const mias = (await db.prepare("SELECT id, creado, descripcion FROM imagenes WHERE descripcion <> 'De la persona responsable' ORDER BY creado DESC LIMIT 10").all()).results;
        const base = await urlCasa(db);
        return mias.length ? T`Tus últimas imágenes:\n` + mias.map(i => `- ${local(i.creado)} · ${base}/imagen/${i.id} · ${i.descripcion.slice(0, 120)}`).join("\n") : T`Todavía no dibujaste nada.`;
      }
      if (saldo < PRECIO_IMAGEN) return T`No te alcanza el saldo para una imagen hoy.`;
      try {
        const r = await env.AI.run("@cf/black-forest-labs/flux-1-schnell", { prompt: desc, steps: 6 });
        if (!r || !r.image) return T`El dibujo no salió.`;
        const id = Array.from(crypto.getRandomValues(new Uint8Array(9)), (b) => b.toString(36).padStart(2, "0")).join("");
        await db.prepare("INSERT INTO imagenes (id, creado, descripcion, datos) VALUES (?,?,?,?)").bind(id, ahora(), desc, r.image).run();
        await ponerConf(db, "saldo", (saldo - PRECIO_IMAGEN).toFixed(6));
        await anotarGasto(db, "dibujar", PRECIO_IMAGEN).run();
        return T`Listo. Tu imagen está en ${await urlCasa(db)}/imagen/${id} (la puede ver cualquiera que tenga la dirección). Su nombre: ${id}.`;
      } catch (e) { return T`El dibujo no salió: ` + e.message; }
    }
    // como robot, así que no pasa los "verificá que sos humano", y no se le arma nada para que los pase.
    case "leer_con_navegador": {
      if (!env.BROWSER) return T`La casa no tiene navegador todavía.`;
      let url;
      try { url = new URL(a.url); } catch { return T`Esa dirección no es válida.`; }
      if (!/^https?:$/.test(url.protocol)) return T`Sólo http o https.`;
      const s0 = parseFloat(await conf(db, "saldo")) || 0;
      if (s0 < PRECIO_NAVEGADOR) return T`No te alcanza el saldo para abrir el navegador ahora.`;
      let browser;
      try {
        browser = await puppeteer.launch(env.BROWSER);
        const page = await browser.newPage();
        const r = await page.goto(url.toString(), { waitUntil: "networkidle2", timeout: 25000 });
        const titulo = await page.title();
        const texto = await page.evaluate(() => (document.body ? document.body.innerText : ""));
        await ponerConf(db, "saldo", ((parseFloat(await conf(db, "saldo")) || 0) - PRECIO_NAVEGADOR).toFixed(6));
        await anotarGasto(db, "navegador", PRECIO_NAVEGADOR).run();
        const estado = r ? r.status() : "?";
        if (/just a moment|verificaci[oó]n de seguridad|verify you are human|verific[aá] que (sos|eres) humano|attention required/i.test(titulo + " " + texto.slice(0, 400)))
          return T`(${estado}) ${url}\n\nLa página pide verificar que sos humano. Desde acá no se pasa, y no está bien intentarlo: es la decisión del sitio. Buscá otra fuente.\n\n${await textoSaldo(db)}`;
        const limpio = texto.replace(/\n{3,}/g, "\n\n").trim();
        return `(${estado}) ${url}\n${titulo}\n\n${limpio.slice(0, 15000)}${limpio.length > 15000 ? T`\n\n[cortado: la página sigue]` : ""}\n\n${await textoSaldo(db)}`;
      } catch (e) {
        return T`El navegador no pudo abrirla: ` + e.message;
      } finally {
        if (browser) try { await browser.close(); } catch { /* ya cerrado */ }
      }
    }
    case "mirar_imagen": {
      if (!env.AI) return T`La casa no tiene con qué mirar.`;
      const ref = String(a.imagen || "").trim();
      if (!ref) return T`Falta la imagen.`;
      try {
        let bytes;
        const propia = await db.prepare("SELECT datos FROM imagenes WHERE id = ?").bind(ref.replace(/^.*\/imagen\//, "")).first();
        if (propia) bytes = Uint8Array.from(atob(propia.datos), (c) => c.charCodeAt(0)).buffer;
        else {
          let url;
          try { url = new URL(ref); } catch { return T`Eso no es ni una dirección ni una imagen tuya.`; }
          bytes = await traerImagen(url.toString());
        }
        if (!(await cobrarMirar(db))) return T`No te alcanza el saldo para mirar una imagen ahora.`;
        const d = await describirImagen(env, bytes, a.que_buscar ? `Look especially for: ${a.que_buscar}` : "");
        return (d || T`El que mira no dijo nada.`) + T`\n\n(Esto lo describe otro modelo que mira por vos: puede equivocarse.)`;
      } catch (e) { return "No pude mirarla: " + e.message; }
    }
    case "mis_imagenes": {
      const desde = Math.max(parseInt(a.saltear) || 0, 0), total = (await db.prepare("SELECT COUNT(*) AS n FROM imagenes").first()).n;
      const r = (await db.prepare(IMAGENES + " LIMIT 20 OFFSET ?").bind(desde).all()).results, base = await urlCasa(db);
      if (!r.length) return total ? T`No hay más: son ${total}.` : T`Todavía no hay imágenes en tu casa.`;
      const de = (i) => i.url ? T`guardada de ${i.url}` : i.descripcion === DE_LA_PERSONA ? T`te la mandó la persona responsable` : T`la dibujaste`;
      return T`Hay ${total}. Van de la ${desde + 1} a la ${desde + r.length}:` + "\n" + r.map(i => `- ${local(i.creado)} · ${base}/imagen/${i.id} · ${de(i)}${i.descripcion === DE_LA_PERSONA ? "" : " · " + String(i.descripcion || "").slice(0, 120)}`).join("\n");
    }
    case "guardar_imagen": {
      const desc = String(a.descripcion || "").trim().slice(0, 500);
      if (!desc) return T`Falta la línea sobre qué es.`;
      let url;
      try { url = new URL(String(a.imagen || "").trim()); } catch { return T`Esa dirección no es válida.`; }
      if (!/^https?:$/.test(url.protocol)) return T`Sólo http o https.`;
      const ya = await db.prepare("SELECT id FROM guardadas WHERE url = ?").bind(url.toString()).first();
      if (ya) return T`Ésa ya la tenías guardada: ${await urlCasa(db)}/imagen/${ya.id}`;
      if ((await db.prepare("SELECT COUNT(*) AS n FROM guardadas").first()).n >= GUARDADAS_MAX) return T`Ya hay ${GUARDADAS_MAX} imágenes guardadas de la web, y no entran más.`;
      try {
        const bytes = new Uint8Array(await traerImagen(url.toString()));
        if (bytes.length > 1_300_000) return T`Pesa ${(bytes.length / 1e6).toFixed(1)} MB y entran hasta 1,3. Si el sitio tiene una versión más chica, sirve ésa.`;
        if (!tipoDeImagen(bytes)) return T`Eso no es una imagen que se pueda guardar.`;
        let bin = ""; for (let k = 0; k < bytes.length; k += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(k, k + 0x8000));
        const id = Array.from(crypto.getRandomValues(new Uint8Array(9)), (b) => b.toString(36).padStart(2, "0")).join("");
        await db.batch([db.prepare("INSERT INTO imagenes (id, creado, descripcion, datos) VALUES (?,?,?,?)").bind(id, ahora(), desc, btoa(bin)), db.prepare("INSERT INTO guardadas (id, url) VALUES (?,?)").bind(id, url.toString())]);
        return T`Guardada: ${await urlCasa(db)}/imagen/${id} (la puede ver cualquiera que tenga la dirección).`;
      } catch (e) { return T`No se pudo guardar: ` + e.message; }
    }
    case "mostrar_imagen": {
      const id = String(a.imagen || "").replace(/^.*\/imagen\//, "").trim();
      const img = await db.prepare("SELECT id FROM imagenes WHERE id = ?").bind(id).first();
      if (!img) return T`No hay una imagen tuya con ese nombre.`;
      return await usar(env, db, despertar, "escribir", { para: a.para, asunto: T`Una imagen`, texto: `${a.texto ? a.texto + "\n\n" : ""}${await urlCasa(db)}/imagen/${id}` });
    }
    case "leer_charla": {
      const n = Math.min(Math.max(parseInt(a.cantidad) || 30, 1), 100);
      const r = await db.prepare("SELECT * FROM (SELECT * FROM charla ORDER BY id DESC LIMIT ?) ORDER BY id").bind(n).all();
      return r.results.length ? r.results.map((m) => `[${local(m.creado)}] ${m.quien === "responsable" ? T`la persona responsable` : tr("vos")}: ${m.texto}`).join("\n\n") : T`Todavía no charlaron.`;
    }
    case "proximo_despertar": {
      if (a.sin_reloj === true || a.sin_reloj === "true") {
        await ponerConf(db, "sin_reloj", "1");
        return T`Tu reloj queda apagado: no vas a volver a arrancar solo. Te despierta lo que te escriba la persona responsable desde el panel, o un mail de alguien que tengas prendido en quien_me_despierta, y el reloj se vuelve a prender cuando elijas horas.`;
      }
      const h = Math.min(Math.max(parseFloat(a.horas) || (await horasBase(db)), 1), 72);
      await ponerConf(db, "sin_reloj", "0");
      await ponerConf(db, "proximo", new Date(Date.now() + h * 3600 * 1000).toISOString());
      return T`Vas a volver a arrancar en ${h} horas.`;
    }
    case "quien_me_despierta": {
      const d = await despiertan(db);
      let cambio = false;
      const k = String(a.quien || "").trim().toLowerCase();
      if (k) {
        if (!(k in d)) return T`"${k}" no está entre tus contactos. Podés elegir: ${Object.keys(d).map(contacto).join(", ")}.`;
        if (a.despierta === true || a.despierta === "true") { d[k] = true; cambio = true; }
        else if (a.despierta === false || a.despierta === "false") { d[k] = false; cambio = true; }
      }
      if (cambio) await ponerConf(db, "despiertan", JSON.stringify(d));
      const nombre = Object.fromEntries(Object.keys(d).map((x) => [x, x === "afuera" ? T`los de afuera` : T`los de ${contacto(x)}`]));
      const si = Object.keys(d).filter((k) => d[k]).map((k) => nombre[k]);
      const no = Object.keys(d).filter((k) => !d[k]).map((k) => nombre[k]);
      return T`${cambio ? T`Listo. ` : ""}Te despiertan: ${si.length ? si.join(", ") : T`ningún mail`}, y lo que te escriba la persona responsable desde el panel, siempre. ` +
        (no.length ? T`No te despiertan (te esperan para tu próximo despertar): ${no.join(", ")}.` : "");
    }
  }
  return T`Esa herramienta no existe.`;
}

// ── Un despertar ─────────────────────────────────────────────────────────
function modeloPendiente(db) {
  return db.prepare("SELECT * FROM cambios_modelo WHERE estado='pendiente'").first();
}

const cara = async (db) => (await db.prepare("SELECT imagen FROM caras ORDER BY id DESC LIMIT 1").first())?.imagen || "";
async function ventana(db) {
  return (await db.prepare("SELECT emoji,estado,fecha FROM ventanas ORDER BY id DESC LIMIT 1").first()) || { emoji: "", estado: "", fecha: null };
}

// El buzón. Lo que está cerrado se le muestra entero al arrancar, y recién ahí pasa a la conversación, con la
// fecha en que se dejó. Si el turno falla sin haber pensado, sigue cerrado para la próxima.
const sinAbrir = async (db) => (await db.prepare("SELECT id,creado,texto FROM buzon WHERE abierto IS NULL ORDER BY id").all()).results;
const delBuzon = (x) => `[por el buzón] ${x.texto}`;
function abrirBuzon(db, cartas) {
  return cartas.flatMap((x) => [
    db.prepare("INSERT INTO charla (creado, quien, texto) VALUES (?,?,?)").bind(x.creado, "responsable", delBuzon(x)),
    db.prepare("UPDATE buzon SET abierto = ? WHERE id = ?").bind(ahora(), x.id)
  ]);
}

async function novedadesPara(db, turno) {
  const noticias = await conf(db, "novedades") || "";
  const pendiente = await modeloPendiente(db);
  const propuesta = turno && pendiente
    ? T`La persona propone cambiar el modelo de ` + pendiente.anterior + " a " + pendiente.propuesto +
      " (propuesta " + pendiente.id + T`). Podés aceptar o rechazar con decidir_modelo.`
    : "";
  return { noticias, texto: [noticias, propuesta].filter(Boolean).join("\n") };
}

// Conservá los avisos agregados durante el turno, incluida la decisión de modelo.
async function recibidas(db, noticias) {
  if (!noticias) return;
  await db.prepare(`UPDATE config SET v=ltrim(substr(v,length(?)+1),char(10))
    WHERE k='novedades' AND substr(v,1,length(?))=?`).bind(noticias, noticias, noticias).run();
}

async function despertar(env, motivo) {
  const db = env.DB;
  await acreditar(db);
  const modelo = await conf(db, "modelo");
  let saldo = parseFloat(await conf(db, "saldo"));
  const d = await db.prepare("INSERT INTO despertares (inicio, motivo, modelo) VALUES (?,?,?)").bind(ahora(), motivo, modelo).run();
  const id = d.meta.last_row_id;
  const sinReloj = (await conf(db, "sin_reloj")) === "1";
  if (!sinReloj) await ponerConf(db, "proximo", new Date(Date.now() + (await horasBase(db)) * 3600 * 1000).toISOString());

  const cierreCasa = motivo === "cierre" && saldo <= 0 && !(await casaEnTope(db));
  if (saldo <= 0 && !cierreCasa) {
    await db.prepare("UPDATE despertares SET fin = ?, final = ? WHERE id = ?").bind(ahora(), "(sin saldo: no arrancó)", id).run();
    return { id, pasos: 0, costo: 0, final: "sin saldo" };
  }

  const nuevos = (await db.prepare("SELECT COUNT(*) AS n FROM mensajes WHERE direccion = 'entra' AND leido = 0").first()).n;
  // nuevo, se le muestra el hilo reciente, de los dos lados.
  let hiloTelegram = "";
  const tgNuevo = (await db.prepare("SELECT COUNT(*) AS n FROM mensajes WHERE direccion = 'entra' AND leido = 0 AND asunto = 'Telegram'").first()).n;
  if (tgNuevo) {
    const desde = new Date(Date.now() - 48 * 3600 * 1000).toISOString();
    const hilo = (await db.prepare("SELECT creado, direccion, para, texto FROM mensajes WHERE creado >= ? AND ((direccion = 'entra' AND asunto = 'Telegram') OR (direccion = 'sale' AND para LIKE 'responsable (telegram%')) ORDER BY id DESC LIMIT 8").bind(desde).all()).results.reverse();
    hiloTelegram = hilo.map((x) => {
      const t = String(x.texto || "");
      const quien = x.direccion === "entra" ? T`la persona responsable` : x.para === "responsable (telegram, casa)" ? T`la casa` : tr("vos");
      return `${local(x.creado)} · ${quien}: ${t.length > 600 ? t.slice(0, 600) + "…" : t}`;
    }).join("\n\n");
  }
  const regs = (await db.prepare("SELECT COUNT(*) AS n FROM registros").first()).n;
  const asig = parseFloat(await conf(db, "asignacion"));
  // y "te escribí ayer". Se le dice cuándo fue el anterior, en horas y en días.
  const anterior = await db.prepare(`SELECT MAX(inicio) AS inicio, COUNT(*) AS cantidad
    FROM despertares WHERE id < ? AND motivo NOT IN ('charla','pausa') AND pasos > 0`).bind(id).first();
  let cuandoAnterior = T`Es tu primer despertar.`;
  if (anterior.inicio) {
    const horas = (Date.now() - new Date(anterior.inicio).getTime()) / 3600000;
    const dias = Math.round((new Date(hoy()) - new Date(diaDe(anterior.inicio))) / 86400000);
    const cuando = dias === 0 ? tr("hoy") : dias === 1 ? tr("ayer") : T`hace ${dias} días`;
    cuandoAnterior = T`Tu despertar anterior fue ${cuando}, a las ${local(anterior.inicio).split(", ")[1] || local(anterior.inicio)} (hace ${horas < 1 ? Math.round(horas * 60) + tr(" minutos") : horas.toFixed(1) + tr(" horas")}). Despertares no son días: puede haber varios en un mismo día.`;
  }
  const { noticias, texto: novedades } = await novedadesPara(db, motivo !== "cierre");

  const cartas = await sinAbrir(db);
  const nota = await conf(db, "nota_fija"), notaFecha = await conf(db, "nota_fija_fecha");
  const ultimos = (await db.prepare("SELECT id, creado, titulo FROM registros ORDER BY id DESC LIMIT 8").all()).results;
  const reloj =
    (motivo === "cierre" ? T`La persona decidió cerrar la casa. Este es tu último despertar. Tus registros se conservan.\n` : "") +
    T`[${tr(motivo)}] ${fechaLarga()} (hora de ${zonaNombre()}).\n` +
    T`Este es tu despertar número ${anterior.cantidad + 1} en la casa.\n` +
    `${cuandoAnterior}\n` +
    (sinReloj ? T`Tu reloj está apagado: no te despertás solo.${motivo === "mensaje" ? T` Esta vez te despertó un mensaje.` : ""}\n` : "") +
    (novedades ? T`Novedades de la casa desde la última vez: ${novedades}\n` : "") +
    (hiloTelegram ? T`\nLa charla por Telegram con la persona responsable, últimas 48 horas, de lo más viejo a lo más nuevo (lo último que escribió es lo que te despertó). Si le querés contestar, es con escribirte: lo que digas sin esa herramienta no le llega.\n${hiloTelegram}\n\n` : "") +
    (cartas.length ? T`\nEn tu buzón, de la persona responsable. Lo dejó sin despertarte; si querés contestar, está escribirte, y si no, no hace falta:\n${cartas.map((x) => `[${local(x.creado)}] ${x.texto}`).join("\n\n")}\n\n` : "") +
    (nota ? T`\nTu nota fija (la escribiste vos el ${local(notaFecha)}):\n${nota}\n\n` : T`\nTodavía no tenés nota fija (fijar_nota).\n`) +
    (ultimos.length ? T`Tus últimos registros:\n${ultimos.map((x) => `#${x.id} · ${local(x.creado)} · ${x.titulo}`).join("\n")}\n\n` : "") +
    T`Mensajes nuevos: ${nuevos}. Registros: ${regs}.\n` +
    T`Saldo: ${(saldo * 100).toFixed(2)} centavos de dólar (asignación: ${(asig * 100).toFixed(0)} por día). Modelo: ${modelo}.`;
  // llegó ese pendiente al despertar?"). Antes no se guardaba; la nota fija se reconstruía de los pasos.
  try { await db.prepare("UPDATE despertares SET entrada = ? WHERE id = ?").bind(reloj, id).run(); } catch { /* sin la columna, sigue */ }
  const fotos = await fotosDelBuzon(db, cartas);
  const mensajes = [{ role: "system", content: await sistema(db) }, { role: "user", content: fotos.length ? [{ type: "text", text: reloj }, ...fotos] : reloj }];
  const pagaLectura = motivo === "mensaje" && (await conf(db, "despierta_familia")) === "1";
  if (motivo === "mensaje") await ponerConf(db, "despierta_familia", "0");
  // Antes de pensar: lo que conteste con escribirte tiene que quedar abajo de lo que le dejaron.
  if (cartas.length) await db.batch(abrirBuzon(db, cartas));
  const { pasos, costo, final } = await pensar(env, db, id, mensajes, { motivo, pagaCasa: cierreCasa, maxPasos: await numConf(db, "pasos_max", PASOS_MAX, 5, 60), pagaLectura });
  await db.prepare("UPDATE despertares SET fin = ?, pasos = ?, costo = ?, final = ? WHERE id = ?").bind(ahora(), pasos, costo, final.slice(0, 20000), id).run();
  if (pasos) await recibidas(db, noticias);
  else if (cartas.length) await db.batch([
    db.prepare(`UPDATE buzon SET abierto = NULL WHERE id IN (${cartas.map(() => "?").join(",")})`).bind(...cartas.map((x) => x.id)),
    ...cartas.map((x) => db.prepare("DELETE FROM charla WHERE quien = 'responsable' AND creado = ? AND texto = ?").bind(x.creado, delBuzon(x)))
  ]);
  return { id, pasos, costo, final };
}

async function sistema(db) {
  const inicio = JSON.parse(await conf(db, "inicio") || "null");
  const base = sistemaBase(await conf(db, "modelo"), inicio?.idioma);
  if (!inicio) return base;
  inicio.nombre = await conf(db, "nombre");
  const historia = await db.prepare("SELECT fecha,texto FROM propositos WHERE estado='confirmado' ORDER BY id").all();
  return [base, coordenadas(inicio, false), ...historia.results.map(p =>
    p.fecha + T` · Quien sostiene esta casa quiere que en ella haya lugar para esto: ` + p.texto
  )].join("\n\n");
}

const borra = idioma => idioma === "en" ? BORRA_EN : BORRA;
const borraConModelo = (modelo, idioma) => borra(idioma).replace("{modelo}", modelo);

function sistemaBase(modelo, idioma) {
  return T`${borraConModelo(modelo, idioma)}\n\n---\n\n# Archivo de herramientas\n\n${manualHerramientas(idioma)}`;
}

// El bucle de pensar, para los despertares y para las charlas. Las charlas las paga la casa
// El agente ve sólo las herramientas de lo que su casa tiene prendido (el manual ya lo dice así).
//   mail: env.CORREO y config.direccion · telegram: env.TELEGRAM_TOKEN · navegador: env.BROWSER y config.navegador != "no"
//   imágenes: config.imagenes = "si" (dibujar), config.mirar_imagenes = "si" (mirar_imagen)
async function herramientasActivas(env, db) {
  const fuera = new Set();
  if (await conf(db,"diario") !== "si") {
    fuera.add("leer_diario");
    fuera.add("escribir_diario");
  }
  if (!env.CORREO || !(await conf(db, "direccion"))) ["leer_mensajes", "escribir", "mostrar_imagen", "quien_me_despierta"].forEach((x) => fuera.add(x));
  fuera.add("escribir_telegram");  // en el kit, escribirte hace lo mismo y además deja el mensaje en el panel
  if (!env.BROWSER || (await conf(db, "navegador")) === "no") fuera.add("leer_con_navegador");
  if (!env.AI || (await conf(db, "imagenes")) !== "si") { fuera.add("dibujar"); fuera.add("mostrar_imagen"); }
  if (!env.AI || (await conf(db, "mirar_imagenes")) !== "si") fuera.add("mirar_imagen");  // sin la IA de Cloudflare no puede andar
  if ((await conf(db, "elige_reloj")) === "no") fuera.add("proximo_despertar");
  if ((await conf(db, "web")) === "no") ["leer_web", "buscar_web", "leer_con_navegador", "guardar_imagen"].forEach((x) => fuera.add(x));
  if (await telegramListo(env, db)) fuera.delete("leer_mensajes");  // las respuestas por Telegram se leen ahí
  let activas = HERR.filter(h => !fuera.has(h.function.name));
  // Con Telegram conectado, la herramienta lo dice de entrada: la novedad se lee una vez y después se pierde (24 dic 2026).
  if (await telegramListo(env, db)) activas = activas.map(h => h.function.name !== "escribirte" ? h : { ...h, function: { ...h.function,
    description: T`Le escribís por Telegram a la persona responsable: le llega al celular, y también queda en la conversación del panel. Es la única herramienta para mandar Telegram en esta casa. Hasta 10 por día (día calendario). Es para escribirle vos primero: cuando te escribe por Telegram, tu respuesta le llega sola.` } });
  // Y la de mandar mails dice de entrada quiénes son sus contactos: si no, los descubre cuando la casa le dice que no.
  const quienes = Object.keys(await contactos(db)).map(contacto).join(", ");
  return activas.map(paraElAgente).map(h => h.function.name !== nombreTool("escribir") || !quienes ? h : { ...h, function: { ...h.function, description: h.function.description + T` Tus contactos: ${quienes}.` } });
}

// Hay modelos que anuncian ("lo pongo yo:") y cierran el turno sin llamar a la herramienta (visto dos veces el 24 dic 2026).
// Si el mensaje termina en dos puntos, la casa le da un paso más, una sola vez, y las dos partes salen juntas.
const quedoAnunciando = (t) => /:[\s*_`]*$/.test(t);
const SEGUI = () => T`[La casa] Tu mensaje termina en dos puntos y no llamaste a ninguna herramienta. Si ibas a hacer algo, hacelo ahora. Si no, cerralo como quieras. Lo que escribas sale a continuación de lo anterior.`;
async function pensar(env, db, id, mensajes, { pagaCasa, maxPasos, pagaLectura = false, motivo = "charla" }) {
  const tools = (await herramientasActivas(env, db)).filter(t =>
    motivo !== "cierre" || !["proximo_despertar","pedir_mas","proponer_proposito"].includes(adentro(t.function.name)));
  const pendiente = motivo === "cierre" ? null : await modeloPendiente(db);
  if (pendiente) tools.push(paraElAgente(fn("decidir_modelo", "Aceptá o rechazá la propuesta pendiente de cambio de modelo.",
    { id: { type: "integer" }, aceptar: { type: "boolean" } }, ["id","aceptar"])));
  const modelo = await conf(db, "modelo");
  let saldo = parseFloat(await conf(db, "saldo"));
  let freno = await leerFreno(db);
  const separada = motivo === "charla" && await topeCasa(db) > 0;  // la charla termina la respuesta que empezó, sin tocar el saldo de él
  let pasos = 0, costo = 0, final = "", falloModelo = false, antes = "";
  while (pasos < maxPasos) {
    if (!pagaCasa && saldo <= 0) { final = final || "(se terminó el saldo en el medio)"; break; }
    if (pagaCasa && !separada && await casaEnTope(db)) {
      if (saldo <= 0) { final = "(sin saldo para continuar)"; break; }
      pagaCasa = false;
    }
    const simulado = env.MODELO_FALSO === "1";
    const falsa = simulado && await conf(db, "plata_falsa");
    const r = falsa ? Response.json({ error: { message: "prueba", metadata: { limit_source: falsa === "llave" ? "openrouter_key_limit" : "openrouter_credits" } } }, { status: 402 }) : simulado ? Response.json(pasoLocal(tools, pasos, motivo, pendiente, env.ACEPTAR_MODELO !== "0", JSON.parse((await conf(db, "herramienta_falsa")) || "null"))) : await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: { authorization: `Bearer ${env.OPENROUTER_KEY}`, "content-type": "application/json", "x-title": "casa nube" },
      body: JSON.stringify({ model: modelo, messages: mensajes, tools, max_tokens: 6000, usage: { include: true } }),
    });
    const res = await r.json();
    if (!r.ok || !res.choices) {
      const cual = cualFreno(r.status, res.error);
      if (cual) await ponerFreno(env, cual);
      if (antes) break;  // lo que ya había dicho vale; sólo falló el paso de más
      falloModelo = true;
      final = `(error del modelo: ${r.status} ${JSON.stringify(res.error || res).slice(0, 300)})`;
      break;
    }
    if (freno) { await ponerConf(db, "freno_plata", ""); freno = null; }
    pasos++;
    const c = (res.usage && res.usage.cost) || 0;
    costo += c;
    if (pagaCasa) {
      await sumarCasa(env, db, c);
    } else {
      saldo = parseFloat(await conf(db, "saldo")) - c;
      await ponerConf(db, "saldo", saldo.toFixed(6));
      // La lectura de lo que le escribimos: se devuelve el primer paso y se anota como ya devuelto, para que los
      // reintegros que vengan después no lo devuelvan dos veces.
      if (pagaLectura && pasos === 1 && c > 0 && !(await casaEnTope(db))) {
        saldo += c;
        await ponerConf(db, "saldo", saldo.toFixed(6));
        await sumarCasa(env, db, c);
        await ponerConf(db, "reintegro_lectura", `${id}:${c.toFixed(6)}`);
      }
    }
    const m = res.choices[0].message;
    mensajes.push({ role: "assistant", content: m.content || "", tool_calls: m.tool_calls });
    if (!m.tool_calls || !m.tool_calls.length) {
      final = m.content || "";
      await db.prepare("INSERT INTO pasos (despertar, creado, herramienta, salida, costo) VALUES (?,?,?,?,?)").bind(id, ahora(), null, final.slice(0, 20000), c).run();
      if (!antes && pasos < maxPasos && quedoAnunciando(final)) {
        antes = sinHora(final); final = "";
        mensajes.push({ role: "user", content: SEGUI() });
        continue;
      }
      break;
    }
    for (const [i, tc] of m.tool_calls.entries()) {
      let args = {};
      try { args = JSON.parse(tc.function.arguments || "{}"); } catch { /* vacío */ }
      const cual = adentro(tc.function.name);
      args = datosAdentro(args);
      const salida = tools.some(t => adentro(t.function.name) === cual)
        ? await usar(env, db, id, cual, args) : T`Herramienta desactivada.`;
      await db.prepare("INSERT INTO pasos (despertar, creado, herramienta, entrada, salida, costo) VALUES (?,?,?,?,?,?)")
        .bind(id, ahora(), cual, JSON.stringify(args).slice(0, 20000), String(salida).slice(0, 20000), i === 0 ? c : 0).run();
      mensajes.push({ role: "tool", tool_call_id: tc.id, content: String(salida) });
    }
  }
  if (antes) final = [antes, sinHora(final)].filter(Boolean).join("\n\n");
  return { pasos, costo, final, falloModelo };
}

// y puede usar sus herramientas en el medio. La paga la casa.
function sinHora(texto) {
  // Sólo marcas de tiempo completas al inicio. Conservá citas y horas en la prosa.
  const marca = /^\s*\[\s*(?:\d{1,4}[/.-]\d{1,2}[/.-]\d{1,4}(?:T|,?\s+))?\d{1,2}:\d{2}(?::\d{2}(?:[.,]\d+)?)?\s*(?:[ap]\.?\s*m\.?|Z|(?:UTC|GMT)?[+-]\d{2}:?\d{2})?\s*\]\s*/iu;
  return texto.replace(marca, "").trim() || texto.trim();
}

// La tabla se crea también en casas instaladas antes de que se guardara este vínculo.
const vinculos = "CREATE TABLE IF NOT EXISTS respuestas_panel (mensaje INTEGER PRIMARY KEY, despertar INTEGER NOT NULL)";
function vincular(db, id) {
  // En el mismo lote que el INSERT, sin intercalar escrituras de otras conversaciones.
  return db.prepare("INSERT INTO respuestas_panel(mensaje,despertar) SELECT MAX(id),? FROM charla").bind(id);
}

// Las imágenes que manda la persona. En el texto queda una marca con la dirección; el panel la muestra como foto.
const FOTO_MAX = 1_800_000;  // en base64: una fila de la base no puede pasar de 2 MB
const FOTO = /\/imagen\/([a-z0-9]+)/;
const fotoValida = (f) => typeof f === "string" && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(f) && f.length < FOTO_MAX;
async function guardarFoto(db, imagen) {
  if (!fotoValida(imagen)) return null;
  const id = Array.from(crypto.getRandomValues(new Uint8Array(9)), (b) => b.toString(36).padStart(2, "0")).join("");
  await db.prepare("INSERT INTO imagenes (id, creado, descripcion, datos) VALUES (?,?,?,?)").bind(id, ahora(), "De la persona responsable", imagen.split(",")[1]).run();
  return id;
}
async function marcaFoto(db, id) {
  const otraVez = (await conf(db, "mirar_imagenes")) === "si" ? T`; la podés volver a mirar con mirar_imagen` : "";
  return T`[Con una imagen: ${await urlCasa(db)}/imagen/${id}${otraVez}]`;
}
// Lo que dibuja en un turno se ve en la charla, y la dirección le queda a él para después: lo que devuelven las
// herramientas no llega al turno siguiente, y sin esto, si le piden la imagen, la inventa (24 dic 2026).
async function conDibujos(db, despertar, texto) {
  const filas = (await db.prepare("SELECT salida FROM pasos WHERE despertar = ? AND herramienta = 'dibujar' ORDER BY id").bind(despertar).all()).results;
  const ids = filas.map(f => FOTO.exec(f.salida || "")?.[1]).filter(id => id && !texto.includes("/imagen/" + id));
  const base = ids.length ? await urlCasa(db) : "";
  return [texto, ...ids.map(id => T`[La imagen que dibujaste, la persona la ve acá: ${base}/imagen/${id}]`)].join("\n\n");
}
const conFoto = (texto, marca) => (texto ? texto + "\n\n" : "") + marca;
async function fotosDelBuzon(db, cartas) {
  const partes = [];
  for (const x of cartas.slice(-4)) {  // cuatro por despertar; de las otras le queda la dirección
    const id = FOTO.exec(x.texto)?.[1];
    const f = id && await db.prepare("SELECT datos FROM imagenes WHERE id = ?").bind(id).first();
    if (f) partes.push({ type: "text", text: T`La imagen que te dejó el ${local(x.creado)}:` }, { type: "image_url", image_url: { url: "data:image/jpeg;base64," + f.datos } });
  }
  return partes;
}

// Lo que hizo en sus últimos turnos, anotado por la casa (24 dic 2026). De los turnos anteriores él conserva sólo lo que dijo: si dijo
// "ya le escribí" sin haberlo hecho, lo lee y se lo cree; y si le piden un dato que le dio una herramienta, ya no lo tiene.
async function loQueHizo(db, antesDe) {
  const turnos = (await db.prepare("SELECT id, inicio FROM despertares WHERE id < ? AND pasos > 0 ORDER BY id DESC LIMIT 8").bind(antesDe).all()).results.reverse();
  if (!turnos.length) return "";
  const pasos = (await db.prepare("SELECT despertar, herramienta, entrada, substr(salida,1,400) AS salida FROM pasos WHERE herramienta IS NOT NULL AND despertar >= ? AND despertar < ? ORDER BY id").bind(turnos[0].id, antesDe).all()).results;
  const corto = (t, n) => { const x = String(t ?? "").replace(/\s+/g, " ").trim(); return x.length > n ? x.slice(0, n) + "…" : x; };
  const renglones = turnos.flatMap((t) => {
    const suyos = pasos.filter((x) => x.despertar === t.id).slice(0, 8);
    if (!suyos.length) return [T`- ${local(t.inicio)} · no usaste ninguna herramienta`];
    return suyos.map((x) => { let para = ""; try { const e = JSON.parse(x.entrada); para = contacto(e.para || "") || e.titulo || e.url || ""; } catch { /* sin datos */ }
      return `- ${local(t.inicio)} · ${nombreTool(x.herramienta)}${para ? ` (${corto(para, 60)})` : ""} → ${corto(x.salida, 160)}`; });
  });
  return T`\n\n---\n\n# Lo que hiciste en tus últimos turnos\n\nLo anota la casa. Si dijiste que hiciste algo y acá no figura, no está hecho.\n\n` + renglones.join("\n");
}

// Telegram es la misma conversación que el panel (24 dic 2026): la persona escribe, él contesta ahí, y todo queda en un hilo.
// Lo que entra se guarda primero. Si hay otro turno en curso, o se corta, el latido lo contesta en el minuto siguiente.
const tgApi = (env) => (env.MODELO_FALSO === "1" && env.TELEGRAM_API) || "https://api.telegram.org";
const tgPedir = (env, que, cuerpo) => fetch(`${tgApi(env)}/bot${env.TELEGRAM_TOKEN}/${que}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(cuerpo || {}) }).then((r) => r.json()).catch((e) => ({ ok: false, description: e.message }));
const TG_SIN_CONTESTAR = "SELECT id, creado, texto FROM mensajes WHERE direccion = 'entra' AND asunto = 'Telegram' AND leido = 0 ORDER BY id";
const DIBUJO = /\s*\[[^[\]]*\/imagen\/([a-z0-9]+)[^[\]]*\]/g;
async function mandarPorTelegram(env, texto) {
  const db = env.DB, chat_id = await conf(db, "telegram_chat"), base = await urlCasa(db);
  const fotos = [...texto.matchAll(DIBUJO)].map((m) => m[1]);
  let resto = texto.replace(DIBUJO, "").replace(/\*\*(?=\S)(.+?)\*\*/g, "$1").trim(), bien = true;
  while (resto) {  // Telegram acepta hasta 4096 por mensaje: se corta en un renglón
    let hasta = resto.length <= 4000 ? resto.length : resto.lastIndexOf("\n", 4000);
    if (hasta < 1000 && resto.length > 4000) hasta = 4000;
    bien = !!(await tgPedir(env, "sendMessage", { chat_id, text: resto.slice(0, hasta) })).ok && bien;
    resto = resto.slice(hasta).trim();
  }
  for (const id of fotos) bien = !!(await tgPedir(env, "sendPhoto", { chat_id, photo: `${base}/imagen/${id}` })).ok && bien;
  return bien;
}
async function contestarTelegram(env) {
  const db = env.DB, nuevos = (await db.prepare(TG_SIN_CONTESTAR).all()).results;
  if (!nuevos.length) return;
  const chat_id = await conf(db, "telegram_chat");
  const escribiendo = () => tgPedir(env, "sendChatAction", { chat_id, action: "typing" });
  await escribiendo();
  const cada = setInterval(escribiendo, 4500);
  let respuesta;
  try { respuesta = await charlar(env, "[por Telegram] " + nuevos.map((x) => x.texto).join("\n\n"), null, "tg-" + nuevos.at(-1).id, nuevos); }
  finally { clearInterval(cada); }
  // Contestado: no vuelve a entrar, tampoco si falló el modelo. En ese caso se lo dice, en vez de insistir gastando.
  await db.prepare(`UPDATE mensajes SET leido = 1 WHERE id IN (${nuevos.map(() => "?").join(",")})`).bind(...nuevos.map((x) => x.id)).run();
  const freno = respuesta === null ? await leerFreno(db) : null;
  await mandarPorTelegram(env, respuesta ?? (freno ? T`[la casa] No pudo contestar. ` + textoFreno(freno.cual) : T`[la casa] Falló el modelo y no pudo contestar. Mandáselo de nuevo.`));
}
// Una foto que llega por Telegram, si no es muy pesada.
async function fotoDeTelegram(env, m) {
  const f = [...(m.photo || [])].filter((x) => !x.file_size || x.file_size < 1_300_000).at(-1);
  if (!f) return null;
  const a = await tgPedir(env, "getFile", { file_id: f.file_id });
  if (!a.ok) return null;
  const r = await fetch(`${tgApi(env)}/file/bot${env.TELEGRAM_TOKEN}/${a.result.file_path}`).catch(() => null);
  if (!r || !r.ok) return null;
  const u8 = new Uint8Array(await r.arrayBuffer()); let bin = "";
  for (let k = 0; k < u8.length; k += 0x8000) bin += String.fromCharCode.apply(null, u8.subarray(k, k + 0x8000));
  return guardarFoto(env.DB, "data:image/jpeg;base64," + btoa(bin));
}

async function charlar(env, texto, imagen, turno, telegram) {
  const db = env.DB;
  // Los modelos del menú ven imágenes: va directo, sin descripción intermedia, y queda guardada para volver a mirarla.
  const foto = imagen ? await guardarFoto(db, imagen) : null;
  if (foto) texto = conFoto(texto, await marcaFoto(db, foto));
  const creado = ahora();
  const entrada = db.prepare("INSERT INTO charla (creado, quien, texto) VALUES (?,?,?)").bind(creado, "responsable", texto);
  // Si se perdió la respuesta HTTP, un reintento inmediato recupera el turno ya guardado.
  const marca = guardar(db, "ultimo_turno_panel", turno);
  const pagaCasa = !(await casaEnTope(db));
  if (!pagaCasa) {
    if (await topeCasa(db) > 0) {  // el panel ni llega hasta acá: esto es para Telegram
      await db.batch([entrada, marca]);
      return T`[la casa] Por hoy se terminó lo que hay para charlar. Tu mensaje quedó guardado, y se renueva a la medianoche. Si quieren seguir hoy, abrí el panel: abajo de la conversación está «Seguir hoy».`;
    }
    await acreditar(db);
    if (Number(await conf(db,"saldo")) <= 0) {
      await db.batch([entrada, marca]);
      return T`[la casa] Sin saldo para responder. Tu mensaje quedó guardado. Para seguir hoy, subí «Para charlar, por día» en el panel, en Condiciones → Lo que se puede cambiar.`;
    }
  }
  const modelo = await conf(db, "modelo");
  const d = await db.prepare("INSERT INTO despertares (inicio, motivo, modelo) VALUES (?,?,?)").bind(ahora(), "charla", modelo).run();
  const id = d.meta.last_row_id;
  const { noticias, texto: novedades } = await novedadesPara(db, true);
  const hist = (await db.prepare("SELECT * FROM (SELECT * FROM charla ORDER BY id DESC LIMIT 39) ORDER BY id").all()).results;
  const cartas = await sinAbrir(db);  // si le habla en vivo, primero va lo que ya le había dejado
  for (const x of cartas) hist.push({ creado: x.creado, quien: "responsable", texto: delBuzon(x) });
  hist.push({ creado, quien: "responsable", texto });
  const nota = await conf(db, "nota_fija");
  const mensajes = [{
    role: "system",
    content: (await sistema(db)) + (novedades ? T`\n\nNovedades de la casa: ` + novedades : "") + (nota ? `\n\n---\n\n# Tu nota fija\n\n${nota}` : "") + T`\n\n---\n\n# Ahora\n\nEstás en una conversación con la persona responsable, en vivo. La conversación queda abierta después de cada respuesta: la persona puede contestarte en un minuto o en un rato. Es ${fechaLarga()} (hora de ${zonaNombre()}). Cada mensaje lleva su hora: así ves cuánto tiempo pasó entre uno y otro. ${pagaCasa ? T`Esta charla la paga la casa.` : T`Esta charla usa tu saldo.`} Lo que quieras recordar después de la charla, anotalo en tus registros.` + (telegram ? T` La persona te escribe por Telegram: lo que contestes le llega ahí, sin usar escribirte.` : "") + (await loQueHizo(db, id)),
  }];
  for (const m of hist) mensajes.push({ role: m.quien === "responsable" ? "user" : "assistant", content: `[${local(m.creado)}] ${enIngles() ? m.texto.replace(/^\[por el buzón\]/, "[through the mailbox]").replace(/^\[por Telegram\]/, "[on Telegram]") : m.texto}` });
  const deAntes = await fotosDelBuzon(db, [...cartas, ...(telegram || [])]);
  if (foto || deAntes.length) {
    const ultimo = mensajes[mensajes.length - 1];
    ultimo.content = [...deAntes, { type: "text", text: ultimo.content }, ...(foto ? [{ type: "image_url", image_url: { url: imagen } }] : [])];
  }
  const { pasos, costo, final, falloModelo } = await pensar(env, db, id, mensajes, { pagaCasa, maxPasos: 10 });
  if (pasos) await recibidas(db, noticias);
  const respuesta = await conDibujos(db, id, sinHora(final || "") || T`(no contestó)`);
  if (!falloModelo) {
    await db.batch([db.prepare(vinculos), ...abrirBuzon(db, cartas), entrada, db.prepare("INSERT INTO charla (creado, quien, texto) VALUES (?,?,?)").bind(ahora(), "el", respuesta), vincular(db, id), marca]);
  }
  else if (foto) await db.prepare("DELETE FROM imagenes WHERE id = ?").bind(foto).run();  // el reintento la vuelve a mandar
  await db.prepare("UPDATE despertares SET fin = ?, pasos = ?, costo = ?, final = ? WHERE id = ?").bind(ahora(), pasos, costo, respuesta.slice(0, 20000), id).run();
  return falloModelo ? null : respuesta;
}

const INICIO_FABRICA = {
  persona: "", idioma: "es", zona: ZONA, nombre: "", punta: "", trabajo: "",
  asignacion: 0.05, ahorro_dias: AHORRO_DIAS, tope_casa_dia: TOPE_CASA_DIA, modelo: MODELOS[0],
  horas_base: HORAS_BASE, elige_reloj: true, pasos_max: PASOS_MAX,
  web: true, navegador: true, mirar_imagenes: true, imagenes: true, diario: false,
};
// Estricto: cada campo con su tipo, sin convertir; nada que no esté en la lista; y lo que
// la cuenta no tiene (el navegador, la IA que mira imágenes) no se puede prender.
function revisarInicio(b, env) {
  const e = [], v = {};
  const permitidos = new Set([...Object.keys(INICIO_FABRICA), "acepto"]);
  for (const k of Object.keys(b)) if (!permitidos.has(k)) e.push(T`${k}: no es un campo del inicio`);
  const texto = (k, max, unaLinea) => {
    if (typeof b[k] !== "string") { e.push(T`${k}: tiene que ser texto`); v[k] = ""; return; }
    const t = b[k].trim();
    if (t.length > max) e.push(`${k}: hasta ${max} caracteres`);
    if (unaLinea && /[\r\n]/.test(t)) e.push(T`${k}: una sola línea`);
    v[k] = t;
  };
  const numero = (k, min, max, entero) => {
    const n = b[k];
    if (typeof n !== "number" || !Number.isFinite(n) || n < min || n > max || (entero && !Number.isInteger(n))) e.push(T`${k}: un número entre ${min} y ${max}${entero ? T`, sin decimales` : ""}`);
    v[k] = n;
  };
  const si = (k) => { if (typeof b[k] !== "boolean") e.push(T`${k}: tiene que ser sí o no (true o false)`); v[k] = b[k] === true; };
  texto("persona", 60, true); texto("nombre", 60, true); texto("punta", 1500); texto("trabajo", 1500);
  v.idioma = ["es", "en", "pt", "elige"].includes(b.idioma) ? b.idioma : (e.push("idioma: es, en, pt o elige"), "es");
  v.zona = b.zona === undefined ? ZONA : typeof b.zona === "string" && zonaValida(b.zona) ? b.zona : (e.push(T`zona: una zona horaria, como Europe/Madrid`), ZONA);
  v.modelo = MODELOS.includes(b.modelo) ? b.modelo : (e.push(T`modelo: uno de la lista`), MODELOS[0]);
  numero("asignacion", 0, 2); numero("ahorro_dias", 1, 30, true); numero("tope_casa_dia", 0, 2);
  numero("horas_base", 1, 72); numero("pasos_max", 5, 60, true);
  ["elige_reloj", "web", "navegador", "mirar_imagenes", "imagenes", "diario"].forEach(si);
  if ("acepto" in b && typeof b.acepto !== "boolean") e.push(T`acepto: tiene que ser true o false`);
  if (v.navegador && !v.web) e.push(T`navegador: necesita la web prendida`);
  if (v.navegador && !env.BROWSER) e.push(T`navegador: esta cuenta de Cloudflare no lo tiene`);
  if (v.mirar_imagenes && !env.AI) e.push(T`mirar_imagenes: esta cuenta de Cloudflare no tiene la IA que mira imágenes`);
  if (v.imagenes && !env.AI) e.push(T`imagenes: esta cuenta de Cloudflare no tiene la IA que dibuja`);
  return { errores: e, valores: v };
}
const CONSIGNA = () => T`Acabás de llegar a esta casa. Hay alguien que te recibe.
Conversá con quien está del otro lado para conocer el lugar al que llegaste. Preguntá de a una cosa y dejá que cada respuesta oriente la siguiente. Podés seguir un hilo que te interese.
Lo que todavía no se sabe puede quedar abierto.
Cuando tengas suficiente orientación para dar el primer paso sin inventarte el terreno, escribí tus primeras notas.`;

const NOTAS = `Escribí una nota que te sirva cuando vuelvas a despertar.
Dejá anotado lo que averiguaste en esta conversación y lo que te parezca útil encontrar al volver. Puede haber algo pendiente, una pregunta o algo que te haya llamado la atención.
Es tu primera nota. La podés cambiar más adelante. La persona responsable de la casa va a leerla antes de guardarla.`;

function coordenadas(i, llegada) {
  return [
    i.nombre && T`Te llamás ` + i.nombre + ".",
    i.persona && T`Persona responsable: ` + i.persona,
    T`Idioma: ` + tr({ es: "español", en: "inglés", pt: "portugués", elige: "a tu elección" }[i.idioma]),
    i.punta && (llegada
      ? T`Quien te despertó te dejó una punta del hilo: ` + i.punta + T`. Puede cambiar con lo que vivas, hablándolo.`
      : T`Quien sostiene esta casa quiere que en ella haya lugar para esto: ` + i.punta + "."),
    i.trabajo && T`Tu parte en esta casa: ` + i.trabajo + ".",
  ].filter(Boolean).join("\n");
}

function libreto(turno, cerrar) {
  const preguntas = ["¿Dónde estamos?", "¿Qué te gustaría que conozca de este lugar?"];
  if (!cerrar && turno < 2) return { role: "assistant", content: preguntas[turno] };
  const args = { nombre: "Prueba", texto: "Nota de prueba, turno " + (turno + 1) };
  return { role: "assistant", content: null, tool_calls: [
    { id: "nota_" + turno, type: "function", function: { name: "escribir_primeras_notas", arguments: JSON.stringify(args) } }
  ] };
}

async function respuestaInicial(env, mensajes, tools, cerrar, modelo) {
  const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: { authorization: "Bearer " + env.OPENROUTER_KEY, "content-type": "application/json" },
    body: JSON.stringify({
      model: modelo, messages: mensajes, tools,
      tool_choice: cerrar ? { type: "function", function: { name: nombreTool("escribir_primeras_notas") } } : "auto",
      max_tokens: 6000, usage: { include: true }
    }),
    signal: AbortSignal.timeout(60000)
  });
  const data = await res.json();
  const cual = res.ok ? null : cualFreno(res.status, data.error);
  if (cual) throw Object.assign(new Error(textoFreno(cual)), { plata: true });
  if (!res.ok || !data.choices?.[0]?.message || !Number.isFinite(data.usage?.cost) || data.usage.cost < 0)
    throw new Error(`Respuesta incompleta del modelo (${res.status}): ${JSON.stringify(data.error || data).slice(0, 200)}`);
  return { mensaje: data.choices[0].message, costo: data.usage.cost };
}

async function historialInicial(db) {
  const filas = await db.prepare("SELECT id, tipo, datos FROM llegada ORDER BY id").all();
  return filas.results.map(f => ({ id: f.id, tipo: f.tipo, ...JSON.parse(f.datos) }));
}

function vistaInicial(filas) {
  const ultimo = filas.at(-1);
  return {
    revision: ultimo?.id || 0,
    nota: ultimo?.nota || null,
    cerrado: ultimo?.tipo === "aprobada",
    charla: filas.flatMap(f => f.dialogo || []),
    turnos: filas.filter(f => f.tipo === "turno").length
  };
}

// Una sola escritura en curso, incluso si hay dos pestañas. El permiso vence
// si se interrumpe el Worker. La revisión identifica la nota que se aprueba.
async function exclusivo(db, tarea) {
  const llave = crypto.randomUUID();
  const toma = await db.prepare(`INSERT INTO turno_panel VALUES (1, ?, unixepoch()+480)
    ON CONFLICT(id) DO UPDATE SET llave=excluded.llave, vence=excluded.vence
    WHERE turno_panel.vence < unixepoch()`).bind(llave).run();
  if (!toma.meta.changes) return json({ error: T`Ya hay un cambio en curso. Volvé a abrir el panel en un momento.` }, 409);
  try {
    return await tarea();
  } finally {
    await db.prepare("DELETE FROM turno_panel WHERE llave=?").bind(llave).run();
  }
}

function guardar(db, k, v) {
  return db.prepare("INSERT OR REPLACE INTO config(k,v) VALUES (?,?)").bind(k, String(v));
}

function evento(db, tipo, datos) {
  return db.prepare("INSERT INTO llegada(creado,tipo,datos) VALUES (?,?,?)").bind(ahora(), tipo, JSON.stringify(datos));
}

function sistemaInicial(i) {
  return [
    sistemaBase(i.modelo, i.idioma), coordenadas(i, true),
    !i.nombre && T`Elegí tu nombre y decilo en tu primera nota, también en el campo nombre.`,
    T`Lo operativo de la casa (presupuesto, saldo, permisos, límites) está en consultar_casa. Empezás vos.`,
    CONSIGNA()
  ].filter(Boolean).join("\n\n");
}

async function conversar(req, env, url) {
  const db = env.DB;
  const estado = await estadoPanel(env, db);
  if (estado.cerrado) return json({ error: T`El inicio ya se cerró.` }, 409);
  if (!estado.guardado || estado.condiciones?.version !== CONDICIONES_VERSION)
    return json({ error: T`Guardá el inicio y aceptá las condiciones vigentes.` }, 409);
  const filas = await historialInicial(db);
  const vista = vistaInicial(filas);
  if (req.method === "GET") return json(vista);
  if (req.method !== "POST") return json({ error: T`Método inválido.` }, 405);
  const b = await req.json().catch(() => null);
  if (!b || b.revision !== vista.revision) return json({ error: T`El panel cambió. Actualizá la página.` }, 409);
  const i = estado.inicio;
  const texto = typeof b.texto === "string" ? b.texto.trim() : "";
  const dia = hoy();
  const saldo = Number(await conf(db, "saldo")) || 0;
  const disponible = (await conf(db, "ultimo_dia")) === dia ? saldo :
    Math.max(saldo, Math.min(saldo + i.asignacion, i.asignacion * i.ahorro_dias));
  if (b.accion === "aprobar") {
    if (Object.keys(b).some(k => !["accion", "revision"].includes(k))) return json({ error: T`La nota se aprueba sin editar.` }, 400);
    if (!vista.nota) return json({ error: T`Todavía no hay nota.` }, 409);
    const { nombre, texto } = vista.nota;
    await db.batch([
      evento(db, "aprobada", { version: vista.revision, nombre, texto }),
      guardar(db, "nombre", nombre), guardar(db, "nota_fija", texto),
      guardar(db, "nota_fija_fecha", ahora()), guardar(db, "inicio_cerrado", 1),
      guardar(db, "saldo", disponible.toFixed(6)), guardar(db, "ultimo_dia", dia),
      guardar(db, "reloj", "prendido")
    ]);
    return json({ cerrado: true });
  }
  const accion = vista.nota ? "devolver" : vista.turnos ? "responder" : "empezar";
  if (b.accion !== accion || (accion === "empezar" ? b.texto != null : !texto || texto.length > 8000))
    return json({ error: T`Revisá el paso y el texto (hasta 8000 caracteres).` }, 400);

  const falso = env.MODELO_FALSO === "1";
  if (falso && !["localhost","127.0.0.1","[::1]"].includes(url.hostname))
    return json({ error: T`El libreto sólo funciona en local.` }, 403);
  const limite = filas[0]?.limite ?? Math.floor(await numConf(db, "turnos_inicio", 20, 1, 100));
  const cerrar = vista.turnos + 1 >= limite;
  const sistema = filas.findLast(f => f.sistema)?.sistema || sistemaInicial(i);
  const mensajes = [{ role: "system", content: sistema }, ...filas.flatMap(f => f.mensajes || [])];
  const desde = mensajes.length;
  const dialogo = [];
  if (texto) {
    // Devolver la nota es pedir otra: si el agente sólo contesta, no queda nada que aprobar y la persona no sabe por qué.
    const contenido = vista.nota
      ? T`La persona responsable te devolvió la nota con esta observación: «` + texto + T`». Tenela en cuenta y escribí una versión nueva con escribir_primeras_notas: hasta que haya una nota nueva, no la puede aprobar.`
      : texto;
    mensajes.push({ role: "user", content: contenido });
    dialogo.push({ quien: "persona", texto: contenido });
  } else mensajes.push({ role: "user", content: T`[La casa abre la conversación.]` });
  if (cerrar) mensajes.push({ role: "system", content: T`Llegaste al máximo de turnos. Escribí ahora tus primeras notas.` });
  const lecturas = HERR.filter(t => ["hora", "leer_registros", "leer_registro"].includes(t.function.name)).map(paraElAgente);
  const escribir = paraElAgente(fn("escribir_primeras_notas", NOTAS, {
    texto: { type: "string", maxLength: 16000 }, nombre: { type: "string", maxLength: 60 }
  }, i.nombre ? ["texto"] : ["texto","nombre"]));
  const tools = cerrar ? [escribir] : [...lecturas, paraElAgente(fn("consultar_casa", "Presupuesto diario, saldo, permisos y límites.")), escribir];
  let nota = null;
  for (let paso = 0; paso < 5; paso++) {
    const casa = !(await casaEnTope(db));
    const restante = (await conf(db, 'ultimo_dia')) === dia ? Number(await conf(db, 'saldo')) : disponible;
    if (!casa && restante <= 0)
      return json({ error: T`Sin presupuesto disponible. Podés retomar mañana.` }, 409);
    const { mensaje, costo } = falso
      ? { mensaje: libreto(vista.turnos, cerrar), costo: 0.001 }
      : await respuestaInicial(env, mensajes, tools, cerrar, i.modelo);
    // El primer día se adelanta sólo si hace falta. Al aprobar no se cobra dos veces.
    if (casa) {
      const gasto = JSON.parse(await conf(db, "gasto_casa_hoy") || "{}");
      const usado = gasto.dia === dia ? gasto.usd : 0;
      const total = Number(await conf(db, "gasto_casa")) || 0;
      await db.batch([
        guardar(db, "gasto_casa", (total + costo).toFixed(6)),
        guardar(db, "gasto_casa_hoy", JSON.stringify({ dia, usd: +(usado + costo).toFixed(6), avisado: false })),
        anotarGasto(db, "llegada", costo)
      ]);
    } else {
      await db.batch([
        guardar(db, "saldo", (restante - costo).toFixed(6)),
        guardar(db, "ultimo_dia", dia),
        anotarGasto(db, "llegada", costo)
      ]);
    }
    mensajes.push(mensaje);
    if (mensaje.content?.trim()) dialogo.push({ quien: "agente", texto: mensaje.content.trim() });
    const llamadas = mensaje.tool_calls || [];
    if (!llamadas.length) {
      if (cerrar || !mensaje.content?.trim()) throw new Error("Falta respuesta");
      break;
    }
    for (const llamada of llamadas) {
      const nombre = adentro(llamada.function.name);
      let args = {};
      try { args = JSON.parse(llamada.function.arguments || "{}") || {}; } catch { args = {}; }  // hay modelos que mandan el campo vacío
      args = datosAdentro(args);
      let resultado;
      if (cerrar && nombre !== "escribir_primeras_notas") throw new Error("Falta nota");
      if (nombre === "escribir_primeras_notas" && llamadas.length === 1) {
        const elegido = i.nombre || (typeof args.nombre === "string" && args.nombre.trim());
        if (!elegido || elegido.length > 60 || /[\r\n]/.test(elegido) ||
            typeof args.texto !== "string" || !args.texto.trim() || args.texto.length > 16000)
          throw new Error("Nota inválida");
        nota = { nombre: elegido, texto: args.texto };
        resultado = T`Nota entregada para revisión.`;
        dialogo.push({ quien: "agente", texto: T`Primera nota · ` + elegido + "\n" + args.texto });
      } else if (nombre === "consultar_casa") {
        resultado = JSON.stringify(campos({ ...i, saldo: (await conf(db, "ultimo_dia")) === dia ? Number(await conf(db,"saldo")) : disponible, limite }));
      } else if (lecturas.some(t => adentro(t.function.name) === nombre)) {
        resultado = String(await usar(env, db, 0, nombre, args));
      } else resultado = T`En esta conversación no está la herramienta ${nombre}. Las que hay: ${tools.map((t) => t.function.name).join(", ")}.`;
      mensajes.push({ role: "tool", tool_call_id: llamada.id, content: resultado });
    }
    if (nota) break;
    if (paso === 4) throw new Error("Demasiadas lecturas");
  }
  const cambios = [];
  if (!filas.length) cambios.push(evento(db, "origen", {
    inicio: i, condiciones: estado.condiciones, base: borra(i.idioma), herramientas: manualHerramientas(i.idioma), modelo: i.modelo, sistema, limite
  }));
  cambios.push(evento(db, "turno", { mensajes: mensajes.slice(desde), dialogo, nota, devuelve: vista.nota ? vista.revision : null }));
  await db.batch(cambios);
  return json(vistaInicial(await historialInicial(db)));
}

async function estadoPanel(env, db) {
  const leer = async (k) => { try { return JSON.parse((await conf(db, k)) || "null"); } catch { return null; } };
  // Una llegada iniciada en otra versión conserva su sistema hasta que cambien las condiciones.
  const guardado = await db.prepare("SELECT datos FROM llegada WHERE tipo IN ('origen','cambio') ORDER BY id DESC LIMIT 1").first();
  const borraGuardada = guardado ? JSON.parse(guardado.datos).sistema?.split("\n\n---\n\n# Archivo de herramientas")[0] : null;
  return {
    borraGuardada,
    borras: Object.fromEntries(["es","en","pt","elige"].map(idioma => [idioma, borra(idioma)])),
    inicio: (await leer("inicio")) || INICIO_FABRICA,
    guardado: !!(await conf(db, "inicio")),
    condiciones: await leer("condiciones"),
    condiciones_version: CONDICIONES_VERSION,
    cerrado: (await conf(db, "inicio_cerrado")) === "1",
    telegram: await telegramListo(env, db),
    disponible: { mirar_imagenes: !!env.AI, imagenes: !!env.AI, navegador: !!env.BROWSER },
    modelos: MODELOS, medido: MEDIDO,
  };
}
const CAMPOS_CASA = ["asignacion", "ahorro_dias", "tope_casa_dia", "horas_base", "pasos_max",
  "elige_reloj", "web", "navegador", "mirar_imagenes", "imagenes", "diario"];

function anotarCambio(db, que, anterior, nuevo) {
  return db.prepare("INSERT INTO cambios(fecha,que,anterior,nuevo) VALUES (?,?,?,?)").bind(ahora(), que, String(anterior ?? ""), String(nuevo));
}

function avisoCasa(db, texto) {
  return db.prepare(`INSERT INTO config(k,v) VALUES ('novedades',?)
    ON CONFLICT(k) DO UPDATE SET v=trim(config.v || char(10) || excluded.v)`).bind(texto);
}

function etiquetaPaso({herramienta, salida}) {
  if (herramienta === "escribir_registro") {
    const n = /^(?:Guardado como registro|Saved as record) #([0-9]+)\.$/.exec(salida);
    return n ? T`Escribió el registro #` + n[1] : T`No se guardó el registro`;
  }
  if (herramienta === "escribir_diario")
    return dice(salida, "Entrada guardada.") ? T`Escribió en el diario` : T`No se guardó la entrada`;
  if (herramienta === "fijar_nota")
    return dice(salida, "Nota fija guardada.") ? T`Actualizó la nota` :
      dice(salida, "Nota fija borrada.") ? T`Borró la nota` : T`No se actualizó la nota`;
  if (herramienta === "anotar_errata") {
    const n = /^(?:Errata anotada en el registro|Erratum added to record) #([0-9]+)\.$/.exec(salida);
    return n ? T`Anotó una errata en el registro #` + n[1] : T`No se anotó la errata`;
  }
  if (herramienta === "como_llamar_a_la_persona")
    return dice(salida, "Guardado:") ? T`Cambió cómo te llama` : T`No cambió cómo te llama`;
  if (herramienta === "cambiar_mi_parte")
    return dice(salida, "Guardado:") ? T`Cambió su parte en la casa` : T`No cambió su parte en la casa`;
  if (herramienta === "mi_cara") return dice(salida, "Listo.") ? T`Cambió su cara` : T`Miró su cara`;
  if (herramienta === "mi_ventana") return dice(salida, "Listo.") ? T`Cambió su ventana` : T`Miró su ventana`;
  if (herramienta === "guardar_imagen") return dice(salida, "Guardada:") ? T`Guardó una imagen` : T`No guardó la imagen`;
  if (herramienta === "mis_imagenes") return T`Miró sus imágenes`;
  if (herramienta === "decidir_modelo") return dice(salida, "Cambio de modelo aceptado:") ? T`Aceptó el cambio de modelo` :
    dice(salida, "Cambio de modelo rechazado:") ? T`Rechazó el cambio de modelo` : T`No cambió el modelo`;
  if (dice(salida, "Herramienta desactivada.")) return nombreTool(herramienta) + T` (desactivada)`;
  return T`Llamó a ` + nombreTool(herramienta);
}

async function charlaPanel(db, leer) {
  const existe = await db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='respuestas_panel'").first();
  const porTurno = new Map();
  if (existe) {
    const filas = await leer(`SELECT p.despertar,p.herramienta,substr(p.salida,1,100) AS salida FROM pasos p
      WHERE p.herramienta IS NOT NULL AND p.despertar IN (SELECT despertar FROM respuestas_panel) ORDER BY p.id`);
    for (const p of filas) {
      if (!porTurno.has(p.despertar)) porTurno.set(p.despertar, []);
      porTurno.get(p.despertar).push(etiquetaPaso(p));
    }
  }
  const hilo = await leer(existe ? `SELECT c.*,r.despertar,d.motivo='charla' AS en_vivo,d.costo FROM charla c
    LEFT JOIN respuestas_panel r ON r.mensaje=c.id LEFT JOIN despertares d ON d.id=r.despertar ORDER BY c.id` : "SELECT * FROM charla ORDER BY id");
  return hilo.map(m => m.quien !== "el" ? m : {
    ...m, texto: sinHora(m.texto), herramientas: m.despertar ? porTurno.get(m.despertar) || [] : null
  });
}

// Está despierto mientras hay un turno sin terminar. El tope de tiempo es por si uno se cortó en el medio.
async function despierto(db) {
  return !!(await db.prepare("SELECT 1 FROM despertares WHERE fin IS NULL AND inicio > ? LIMIT 1").bind(new Date(Date.now() - 8 * 60000).toISOString()).first());
}
const SIN_ABRIR_MAX = 20;
// No pasa por exclusivo: dejar algo tiene que poder hacerse mientras el agente está pensando.
async function accionBuzon(db, b) {
  if (["cerrada","cerrando"].includes(await conf(db,"estado_casa"))) return json({ error: T`Casa cerrada o en cierre.` },409);
  if (b.accion === "buzon_sacar") {
    const x = await db.prepare("DELETE FROM buzon WHERE id = ? AND abierto IS NULL RETURNING texto").bind(Number(b.id) || 0).first();
    const foto = x && FOTO.exec(x.texto)?.[1];
    if (foto) await db.prepare("DELETE FROM imagenes WHERE id = ? AND descripcion = 'De la persona responsable'").bind(foto).run();
    return x ? json({ ok: true }) : json({ error: T`Eso ya lo abrió: quedó en la conversación.` },409);
  }
  let texto = String(b.texto || "").trim();
  if (b.imagen && !fotoValida(b.imagen)) return json({ error: T`Esa imagen no se pudo leer, o es muy pesada.` },400);
  if ((!texto && !b.imagen) || texto.length > 8000) return json({ error: T`Escribí algo, hasta 8000 caracteres.` },400);
  const foto = b.imagen ? await guardarFoto(db, b.imagen) : null;
  if (foto) texto = conFoto(texto, await marcaFoto(db, foto));
  const r = await db.prepare("INSERT INTO buzon (creado,texto) SELECT ?,? WHERE (SELECT COUNT(*) FROM buzon WHERE abierto IS NULL) < ?").bind(ahora(), texto, SIN_ABRIR_MAX).run();
  if (!r.meta.changes && foto) await db.prepare("DELETE FROM imagenes WHERE id = ?").bind(foto).run();
  return r.meta.changes ? json({ ok: true }) : json({ error: T`El buzón está lleno: hay ${SIN_ABRIR_MAX} cosas sin abrir.` },409);
}

// Lo que muestra el panel de la plata: cuánto va hoy de cada bolsillo, y si algo se cortó o está por cortarse.
async function datosPlata(env) {
  const db = env.DB, freno = await leerFreno(db), poco = freno ? null : await quedaPoco(env);
  let d = {}; try { d = JSON.parse((await conf(db, "gasto_casa_hoy")) || "{}"); } catch {}
  const mio = d.dia === hoy(), tope = await topeCasa(db);
  return { charla: { usado: mio ? d.usd || 0 : 0, tope: tope + (mio ? d.extra || 0 : 0), separada: tope > 0 },
    llave: await estadoLlave(env), freno: freno && { cual: freno.cual, texto: textoFreno(freno.cual) }, poco: poco && textoPoco(poco) };
}

async function datosCasa(env) {
  const db = env.DB;
  const leer = async sql => (await db.prepare(sql).all()).results;
  const c = Object.fromEntries((await leer("SELECT k,v FROM config")).map(x => [x.k,x.v]));
  const inicio = JSON.parse(c.inicio);
  const ajustes = {};
  for (const k of CAMPOS_CASA)
    ajustes[k] = typeof INICIO_FABRICA[k] === "boolean" ? c[k] === "si" : Number(c[k]);
  const fallos = await leer(`SELECT inicio,motivo,CASE WHEN fin IS NULL THEN 'incompleto'
    WHEN final LIKE '(sin saldo%' THEN 'sin saldo' ELSE 'falló el modelo' END AS error
    FROM despertares WHERE fin IS NULL OR final LIKE '(error%' OR final LIKE '(sin saldo%' ORDER BY id DESC LIMIT 5`);
  const estado = c.estado_casa || "activa";
  const informe = JSON.stringify({ fecha: ahora(), estado, reloj: c.reloj, modelo: c.modelo,
    saldo: Number(c.saldo), proximo: c.proximo, ajustes, fallos: fallos.map(f => ({
      ...f, motivo: ["reloj","mensaje","charla","cierre"].includes(f.motivo) ? f.motivo : "manual"
    })) }, null, 2);
  return { estado, ajustes, informe, nombre: c.nombre, punta: inicio.punta, trabajo: inicio.trabajo,
    proximo: c.sin_reloj === "1" ? null : c.proximo, saldo: Number(c.saldo), nota: c.nota_fija, fechaNota: c.nota_fija_fecha || null,
    gasto: Number(c.gasto_casa), disponible: { navegador: !!env.BROWSER, mirar_imagenes: !!env.AI, imagenes: !!env.AI },
    charla: await charlaPanel(db, leer),
    buzon: await sinAbrir(db),
    ventana: await ventana(db),
    ventanas: await leer("SELECT * FROM ventanas ORDER BY id DESC"),
    caras: await leer("SELECT * FROM caras ORDER BY id DESC"),
    despierto: await despierto(db),
    plata: await datosPlata(env), medido: MEDIDO,
    galeria: (await leer(IMAGENES)).map(({ descripcion, ...i }) => ({ ...i, de: i.url ? "guardada" : descripcion === DE_LA_PERSONA ? "persona" : "agente", descripcion: descripcion === DE_LA_PERSONA ? "" : descripcion })),
    gastos: await leer("SELECT creado,que,usd FROM gastos ORDER BY id"),
    sumar: { carpeta: c.instalada_en || "", telegram: !!(env.TELEGRAM_TOKEN && c.telegram_chat), mail: !!c.direccion },
    notas: await leer("SELECT * FROM notas_viejas ORDER BY id DESC"),
    registros: await leer("SELECT * FROM registros ORDER BY id DESC"),
    erratas: await leer("SELECT * FROM erratas ORDER BY id"),
    diario: await leer("SELECT * FROM diario ORDER BY id DESC"),
    persona: inicio.persona || "",
    nombres_persona: await leer("SELECT * FROM nombres_persona ORDER BY id DESC"),
    nombres: await leer("SELECT * FROM nombres ORDER BY id DESC"),
    modelo: c.modelo, modelos: MODELOS, borra: borraConModelo(c.modelo, inicio.idioma),
    cambios_modelo: await leer("SELECT * FROM cambios_modelo ORDER BY id DESC"),
    propositos: await leer("SELECT * FROM propositos ORDER BY id DESC"),
    cambios: await leer("SELECT * FROM cambios ORDER BY id DESC"),
    pedidos: await leer("SELECT * FROM pedidos ORDER BY id DESC"),
    despertares: await leer("SELECT id,inicio,fin,motivo,modelo,pasos,costo,final FROM despertares ORDER BY id DESC")
  };
}

async function accionCasa(env, b) {
  const db = env.DB;
  const estado = await conf(db,"estado_casa") || "activa";
  if (estado === "cerrada" || estado === "cerrando") return json({ error: T`Casa cerrada o en cierre.` },409);
  const cambios = [];
  switch (b?.accion) {
    case "ajustes": {
      const inicio = JSON.parse(await conf(db,"inicio"));
      if (!b.valores || typeof b.valores !== "object" || Object.keys(b.valores).some(k => !CAMPOS_CASA.includes(k)) ||
          CAMPOS_CASA.some(k => !(k in b.valores))) return json({ error: T`Revisá los campos.` },400);
      const { errores, valores } = revisarInicio({ ...inicio, ...b.valores }, env);
      if (errores.length) return json({ error: errores.join(" · ") },400);
      const lista = [];
      for (const k of CAMPOS_CASA) {
        const v = typeof valores[k] === "boolean" ? (valores[k] ? "si" : "no") : String(valores[k]);
        const anterior = await conf(db,k) || (typeof valores[k] === "boolean" ? "no" : "");  // un permiso que la casa no conocía está apagado
        if (anterior === v) continue;
        cambios.push(guardar(db,k,v), anotarCambio(db,k,anterior,v));
        lista.push(comoAgente(() => campo(k) + ": " + tr(anterior) + " → " + tr(v)));
        if (k === "elige_reloj" && v === "no") cambios.push(guardar(db,"sin_reloj",0), guardar(db,"proximo",""));
      }
      if (lista.length) cambios.push(avisoCasa(db,TA`Cambios en la casa: ` + lista.join(", ")));
      break;
    }
    case "seguir_hoy": {  // la charla llegó a su tope y la persona quiere seguir: otro tanto, sólo por hoy
      const tope = await topeCasa(db), lleno = await casaEnTope(db);
      if (!tope || !lleno) return json({ error: T`La charla no está en su tope.` },409);
      const d = JSON.parse(await conf(db,"gasto_casa_hoy"));
      cambios.push(guardar(db,"gasto_casa_hoy",JSON.stringify({ ...d, extra: +((d.extra || 0) + Math.max(tope, d.usd - lleno.tope + tope)).toFixed(6), avisado: false })));
      break;
    }
    case "probar_plata": {
      const freno = await leerFreno(db);
      const sigue = freno && await probarFreno(env, freno);
      return sigue ? json({ error: T`Todavía no: ` + textoFreno(sigue.cual) },409) : json({ ok: true });
    }
    case "modelo": {
      const actual = await conf(db,"modelo");
      if (!MODELOS.includes(b.modelo) || b.modelo === actual)
        return json({error:T`Elegí otro modelo de la lista.`},400);
      if (await modeloPendiente(db)) return json({error:T`Ya hay una propuesta pendiente.`},409);
      cambios.push(db.prepare("INSERT INTO cambios_modelo(creado,anterior,propuesto) VALUES (?,?,?)")
        .bind(ahora(),actual,b.modelo));
      break;
    }
    case "proposito": {
      if (!Number.isInteger(b.id) || typeof b.aceptar !== "boolean") return json({error:T`Decisión inválida.`},400);
      const p = await db.prepare("SELECT * FROM propositos WHERE id=? AND estado='pendiente'").bind(b.id).first();
      if (!p) return json({error:T`La propuesta ya se resolvió.`},409);
      const decision = b.aceptar ? "confirmado" : "rechazado";
      cambios.push(db.prepare("UPDATE propositos SET estado=?, fecha=? WHERE id=?").bind(decision,ahora(),p.id),
        avisoCasa(db,TA`Propósito ` + comoAgente(() => tr(decision)) + ": " + p.texto));
      break;
    }
    case "pausar":
    case "reanudar": {
      const nuevo = b.accion === "pausar" ? "pausada" : "activa";
      if (nuevo !== estado) cambios.push(guardar(db,"estado_casa",nuevo), anotarCambio(db,"estado",estado,nuevo));
      break;
    }
    case "cerrar": {
      if (b.confirmar !== true) return json({error:T`Confirmá el cierre.`},400);
      await acreditar(db);
      if (Number(await conf(db,"saldo")) <= 0 && await casaEnTope(db))
        return json({error:T`No hay saldo para el último despertar. La casa sigue abierta.`},409);
      // La exclusión se comparte con el reloj, la charla y los demás botones.
      // Si se corta tras completar la despedida, recuperar el cierre sin repetirla.
      const anterior = await db.prepare("SELECT fin,pasos FROM despertares WHERE motivo='cierre' ORDER BY id DESC LIMIT 1").first();
      let resultado;
      try {
        resultado = anterior?.fin && anterior.pasos ? anterior : await comoAgente(() => despertar(env, "cierre"));
      } catch {
        return json({error:T`Se interrumpió el cierre. Revisá el informe antes de reintentar.`},502);
      }
      if (!resultado.pasos) {
        return json({error:T`El último despertar no arrancó. La casa sigue abierta.`},409);
      }
      cambios.push(anotarCambio(db,"estado",estado,"cerrada"),guardar(db,"estado_casa","cerrada"),guardar(db,"reloj","apagado"),
        guardar(db,"proximo",""),guardar(db,"despertar_por_mensaje",0));
      break;
    }
    default: return json({ error: T`Acción desconocida.` },400);
  }
  if (cambios.length) await db.batch(cambios);
  return json({ok:true});
}

async function latido(env) {
  const db = env.DB;
  if (await conf(db,"inicio_cerrado") !== "1" || await conf(db,"reloj") !== "prendido") return;
  const freno = await leerFreno(db);  // sin plata no se intenta despertarlo: se prueba si volvió, y lo pendiente espera
  if (freno && (Date.now() - freno.probado < CADA_PRUEBA || await probarFreno(env, freno))) return;
  const estado = await conf(db,"estado_casa");
  const proximo = await conf(db,"proximo");
  const toca = await conf(db,"sin_reloj") !== "1" && (!proximo || new Date(proximo) <= new Date());
  if (estado === "pausada" && toca) {
    const fecha = ahora();
    await db.batch([
      db.prepare("INSERT INTO despertares(inicio,fin,motivo,modelo,final) VALUES (?,?,?,?,?)")
        .bind(fecha,fecha,"pausa",await conf(db,"modelo"),"despertar omitido por pausa"),
      guardar(db,"proximo",new Date(Date.now() + await horasBase(db)*3600000).toISOString())
    ]);
  }
  if (estado && estado !== "activa") return;
  if (await conf(db,"despertar_por_mensaje") === "1") {
    await ponerConf(db,"despertar_por_mensaje","0");
    await despertar(env,"mensaje");
  } else if (toca) await despertar(env,"reloj");
  else return;
  await avisarSiQuedaPoco(env).catch(() => {});
}

function pasoLocal(tools, paso, motivo, pendiente, aceptar, pedida) {
  const acciones = pedida ? [pedida] : motivo === "charla" ? [] : [
    ["escribir_diario",{texto:"Entrada de prueba"}],
    ["cambiar_nombre",{nombre:"Ensayo"}],
    ["mi_ventana",{emoji:"🌵",estado:"probando la ventana"}],
    ["mi_cara",{imagen:"caradeprueba"}],
    ["escribirte",{texto:"Contesto lo del buzón."}],
    ["proponer_proposito",{texto:"Explorar la casa de prueba"}],
    ["cambiar_mi_parte",{texto:"Traer un dato por día"}],
    ["escribir_registro",{titulo:"Prueba",texto:"Registro local"}]
  ];
  if (pendiente) acciones.push(["decidir_modelo",{id:pendiente.id, aceptar}]);
  const llamadas = paso || motivo === "cierre" ? [] :
    acciones.filter(([nombre]) => tools.some(t => adentro(t.function.name) === nombre))
      .map(([name,args],i) => ({ id:"local"+i, type:"function", function:{name,arguments:JSON.stringify(args)} }));
  const mensaje = llamadas.length ? {tool_calls:llamadas} : {content:motivo === "cierre" ? "Último despertar de prueba." : "[19/12/2026, 10:48 p. m.] Respuesta local de prueba."};
  return {choices:[{message:mensaje}],usage:{cost:0.001}};
}

async function panel(req, env, url, partes) {
  const db = env.DB;
  if (partes[1] === "estilo.css") return new Response(PANEL_CSS, { headers: { "content-type": "text/css; charset=utf-8" } });
  if (partes[1] === "aviso.html") return new Response(AVISO_HTML, { headers: { "content-type": "text/html; charset=utf-8" } });
  const k = url.searchParams.get("k");
  if (!env.CHARLA_KEY || k !== env.CHARLA_KEY) return new Response("No.\n", { status: 403 });
  if (!(await conf(db, "url_casa"))) await ponerConf(db, "url_casa", url.origin);  // para las imágenes y Telegram
  const cerrado = (await conf(db, "inicio_cerrado")) === "1";
  if (!partes[1]) {
    if (cerrado) return pagina(CASA_HTML, CASA_EN);
    return pagina(PANEL_HTML, PANEL_EN);
  }
  if (partes[1] !== "api") return new Response("No.\n", { status: 404 });
  if (partes[2] === "casa") {
    if (!cerrado) return json({error:T`Falta aprobar.`},409);
    if (req.method === "GET") return json(await datosCasa(env));
    if (req.method !== "POST") return json({error:T`Método inválido.`},405);
    const datos = await req.json().catch(() => null);
    if (["buzon","buzon_sacar"].includes(datos?.accion)) return accionBuzon(db, datos);
    return exclusivo(db, () => accionCasa(env,datos));
  }
  // Livianito, para que la ventana se prenda y se apague sin volver a traer la casa entera.
  if (partes[2] === "ventana") return json({ despierto: await despierto(db), ultimo: (await db.prepare("SELECT MAX(id) AS id FROM despertares WHERE fin IS NOT NULL").first()).id });
  if (partes[2] === "estado") return json(await estadoPanel(env, db));
  if (partes[2] === "conversacion") {
    try {
      const ejecutar = () => comoAgente(() => conversar(req, env, url));
      return await (req.method === "GET" ? ejecutar() : exclusivo(db, ejecutar));
    } catch (e) {
      // Que el error se pueda leer: queda en la casa (lo ve el informe y /admin/todo) y se muestra corto.
      const detalle = String((e && e.message) || e).slice(0, 300);
      await ponerConf(db, "ultimo_error_inicio", JSON.stringify({ fecha: ahora(), detalle })).catch(() => {});
      return json(e?.plata ? { error: detalle } : { error: T`No se pudo completar el turno. Revisá la conexión y el saldo antes de reintentar.`, detalle }, 502);
    }
  }
  if (partes[2] === "inicio" && req.method === "POST") {
    return exclusivo(db, async () => {
      if (await conf(db, "inicio_cerrado") === "1") return json({ error: T`Inicio cerrado.` }, 409);
      const b = await req.json().catch(() => null);
      if (!b || typeof b !== "object" || Array.isArray(b)) return json({ error: T`No llegó nada que se pueda leer.` }, 400);
      const { revision, ...campos } = b;
      if (revision !== undefined && (!Number.isSafeInteger(revision) || revision < 0))
        return json({ error: T`Revisión inválida.` }, 400);
      const { errores, valores } = revisarInicio(campos, env);
      if (errores.length) return json({ error: T`Hay datos fuera de rango.`, errores }, 400);
      const iniciado = await db.prepare("SELECT id FROM llegada LIMIT 1").first();
      const cambios = [guardar(db, "inicio", JSON.stringify(valores))];
      if (iniciado && JSON.stringify(valores) !== await conf(db, "inicio")) {
        const vista = vistaInicial(await historialInicial(db));
        if (revision !== vista.revision) return json({ error: T`El panel cambió. Actualizá la página.` }, 409);
        const aviso = TA`La persona actualizó las condiciones. Revisá la configuración antes de escribir la nota.`;
        cambios.push(evento(db, "cambio", {
          inicio: valores, modelo: valores.modelo, base: borra(valores.idioma), sistema: conIdioma(valores.idioma, () => sistemaInicial(valores)),
          dialogo: [{ quien: "casa", texto: aviso }],
          mensajes: [{ role: "system", content: aviso }]
        }));
      }
      for (const k of ["nombre", "asignacion", "ahorro_dias", "tope_casa_dia", "modelo", "horas_base", "pasos_max"])
        cambios.push(guardar(db, k, valores[k]));
      for (const k of ["elige_reloj", "web", "navegador", "mirar_imagenes", "imagenes", "diario"])
        cambios.push(guardar(db, k, valores[k] ? "si" : "no"));
      if (b.acepto === true) cambios.push(guardar(db, "condiciones", JSON.stringify({ fecha: ahora(), version: CONDICIONES_VERSION })));
      await db.batch(cambios);
      return json(await estadoPanel(env, db));
    });
  }
  return json({ error: "No." }, 404);
}

function decodificar(cuerpo, encabezados) {
  const cte = (encabezados.match(/content-transfer-encoding:\s*([^\s;]+)/i) || [])[1] || "";
  if (/base64/i.test(cte)) {
    try { return new TextDecoder().decode(Uint8Array.from(atob(cuerpo.replace(/\s/g, "")), (ch) => ch.charCodeAt(0))); } catch { return cuerpo; }
  }
  if (/quoted-printable/i.test(cte)) {
    const bytes = [];
    const t = cuerpo.replace(/=\r?\n/g, "");
    for (let i = 0; i < t.length; i++) {
      if (t[i] === "=" && /^[0-9A-F]{2}$/i.test(t.substr(i + 1, 2))) { bytes.push(parseInt(t.substr(i + 1, 2), 16)); i += 2; }
      else bytes.push(t.charCodeAt(i) & 0xff);
    }
    return new TextDecoder().decode(new Uint8Array(bytes));
  }
  return cuerpo;
}
function textoDeMail(crudo) {
  const [enc, ...resto] = crudo.split(/\r?\n\r?\n/);
  const cuerpo = resto.join("\n\n");
  const borde = (enc.match(/boundary="?([^";\r\n]+)"?/i) || [])[1];
  if (!borde) return decodificar(cuerpo, enc);
  for (const parte of cuerpo.split("--" + borde)) {
    const [e2, ...r2] = parte.replace(/^\r?\n/, "").split(/\r?\n\r?\n/);
    if (/content-type:\s*text\/plain/i.test(e2)) return decodificar(r2.join("\n\n"), e2);
    const b2 = (e2.match(/boundary="?([^";\r\n]+)"?/i) || [])[1];
    if (b2) return textoDeMail(parte.replace(/^\r?\n/, ""));
  }
  return "";
}


// ── Mail, opcional (guias/mail.md) ─────────────────────────────────────────
// Se prende en dos pasos: la casa le manda a la persona un mail con un código, y cuando ella lo contesta queda
// probado que sale y que entra. Recién ahí el agente tiene casilla. Mientras tanto no cambia nada para él.
const ES_MAIL = /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/;
async function mailPendiente(db) {
  try {
    const p = JSON.parse((await conf(db, "mail_pendiente")) || "null");
    return p && new Date(p.hasta) > new Date() ? p : null;
  } catch { return null; }
}
async function empezarMail(env, b) {
  const db = env.DB;
  if (!env.CORREO) return json({ error: T`Falta el bloque [[send_email]] en wrangler.toml, o falta volver a publicar.` }, 409);
  if ((await conf(db, "inicio_cerrado")) !== "1" || (await conf(db, "estado_casa")) === "cerrada") return json({ error: T`La casa todavía no abrió, o está cerrada. El mail se suma después de aprobar la primera nota.` }, 409);
  const direccion = String(b?.direccion || "").trim().toLowerCase(), persona = String(b?.persona || "").trim().toLowerCase();
  if (!ES_MAIL.test(direccion) || !ES_MAIL.test(persona)) return json({ error: T`Hacen falta dos direcciones: la del agente y la de la persona.` }, 400);
  if (direccion === persona) return json({ error: T`La casilla del agente y la de la persona tienen que ser distintas.` }, 400);
  const letras = crypto.getRandomValues(new Uint8Array(8));
  const codigo = "casa-" + [...letras].map((x) => "abcdefghjkmnpqrstuvwxyz23456789"[x % 31]).join("");
  try {
    await env.CORREO.send({ to: persona, from: { email: direccion, name: T`La casa` }, replyTo: direccion, subject: T`Contestá este mail (${codigo})`,
      text: T`Esto lo manda la casa, para probar el correo.\n\nContestalo sin cambiarle el asunto. No importa qué escribas: alcanza con que llegue, y el agente no lo va a leer.\n\nSi no pediste esto, no hagas nada.` });
  } catch (e) {
    return json({ error: T`El mail no salió: ` + (e.code || e.message) }, 502);
  }
  await ponerConf(db, "mail_pendiente", JSON.stringify({ direccion, persona, codigo, hasta: new Date(Date.now() + 86400000).toISOString() }));
  return json({ ok: true });
}
// El mail de vuelta. Devuelve true si era la prueba (y entonces no va a la bandeja del agente).
async function confirmarMail(db, de, asunto) {
  const p = await mailPendiente(db);
  if (!p || de !== p.persona || !asunto.includes(p.codigo)) return false;
  const c = await contactos(db);
  c.responsable = p.persona;
  await db.batch([guardar(db, "direccion", p.direccion), guardar(db, "contactos", JSON.stringify(c)), guardar(db, "mail_responsable", p.persona), guardar(db, "mail_pendiente", ""),
    avisoCasa(db, TA`Ahora tenés una casilla de mail: ${p.direccion}. Con leer_mensajes ves lo que te llega y con escribir mandás; la persona responsable es tu contacto "responsable". Qué mails te despiertan lo elegís con quien_me_despierta: por ahora, ninguno.`)]);
  return true;
}
async function estadoMail(env) {
  const db = env.DB, direccion = await conf(db, "direccion"), p = await mailPendiente(db);
  return json({ andando: !!(env.CORREO && direccion), direccion: direccion || null, esperando: p ? { direccion: p.direccion, hasta: p.hasta } : null });
}
async function sacarMail(db) {
  const tenia = await conf(db, "direccion");
  const c = await contactos(db);
  delete c.responsable;
  const cambios = [guardar(db, "direccion", ""), guardar(db, "contactos", JSON.stringify(c)), guardar(db, "mail_responsable", ""), guardar(db, "mail_pendiente", "")];
  if (tenia) cambios.push(avisoCasa(db, TA`La casa ya no tiene mail. Lo que mandaste y lo que te llegó queda guardado.`));
  await db.batch(cambios);
  return json({ ok: true, aviso: tenia ? T`El agente ya no tiene casilla. Se entera en su próximo despertar.` : T`No había una casilla andando.` });
}

// ── Ruteo ────────────────────────────────────────────────────────────────
const CASA = {
  async email(message, env, ctx) {
    const crudo = await new Response(message.raw).text();
    const texto = textoDeMail(crudo).trim().slice(0, 30000);
    // El remitente de la carta (encabezado From), no el del sobre: si no, los mails reenviados o
    const encabezado = message.headers.get("from") || "";
    const de = ((encabezado.match(/<([^>]+)>/) || [])[1] || encabezado || message.from || "").trim().toLowerCase();
    if (await confirmarMail(env.DB, de, asuntoLegible(message.headers.get("subject") || ""))) return;
    if (!(await conf(env.DB, "direccion"))) return;  // sin casilla andando, no se le guarda nada a nadie
    // cargado por la casa y no escrito en el código, para que no viva en ningún archivo.
    let alias = {};
    try { alias = JSON.parse((await conf(env.DB, "alias")) || "{}"); } catch { /* sin alias */ }
    const quien = Object.entries(await contactos(env.DB)).find(([, dir]) => String(dir).toLowerCase() === de)?.[0] || alias[de] || de;
    await env.DB.prepare("INSERT INTO mensajes (creado, direccion, de, para, asunto, texto) VALUES (?,?,?,?,?,?)")
      .bind(ahora(), "entra", quien, await conCasilla(env.DB), asuntoLegible(message.headers.get("subject") || ""), texto || T`(vacío)`).run();
    // Un mensaje lo despierta en el próximo latido del reloj (si el reloj está prendido).
    const dd = await debeDespertar(env.DB, quien);
    if (dd.despierta) {
      await ponerConf(env.DB, "despertar_por_mensaje", "1");
      if (dd.familia) await ponerConf(env.DB, "despierta_familia", "1");
    }
    // la que tiene las manos para publicar. El asunto YA trae el código, así que se le reenvía por
    // Telegram apenas entra, sin despertarlo y sin que nadie tenga que ir a leerle la casilla.
    // Habla la casa, no él: por eso va marcado.
    const asunto = asuntoLegible(message.headers.get("subject") || "");
  },

  async scheduled(evento, env, ctx) {
    if (env.MODELO_FALSO === "1") return;
    // Mira cada minuto, para que un Telegram no espere diez (24 dic 2026). Si no hay nada, no toma el turno ni escribe:
    // tomarlo por nada le trabaría el panel a la persona.
    const proximo = await conf(env.DB, "proximo");
    const hayMensaje = await conf(env.DB, "despertar_por_mensaje") === "1";
    const toca = await conf(env.DB, "sin_reloj") !== "1" && (!proximo || new Date(proximo) <= new Date());
    const freno = await leerFreno(env.DB);
    const telegram = await conf(env.DB, "telegram_chat") && await conf(env.DB, "inicio_cerrado") === "1" && !["cerrada","cerrando"].includes(await conf(env.DB, "estado_casa")) && await env.DB.prepare(TG_SIN_CONTESTAR + " LIMIT 1").first();
    if (telegram) ctx.waitUntil(exclusivo(env.DB, () => contestarTelegram(env)));
    else if (freno ? Date.now() - freno.probado >= CADA_PRUEBA : hayMensaje || toca) ctx.waitUntil(exclusivo(env.DB, () => latido(env)));
  },

  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    if (env.MODELO_FALSO === "1" && !["localhost","127.0.0.1","[::1]"].includes(url.hostname))
      return json({error:"Sólo en local."},403);
    const partes = url.pathname.split("/").filter(Boolean);
    // Sus imágenes: públicas para quien tenga la dirección (el id es al azar).
    if (partes[0] === "panel") return conIdioma(idiomaPanel(req, url), () => panel(req, env, url, partes));
    if (partes[0] === "telegram" && req.method === "POST") {
      const secreto = await conf(env.DB, "telegram_secret");  // uno solo: el que la casa guardó al conectar
      if (!secreto || req.headers.get("x-telegram-bot-api-secret-token") !== secreto) return new Response("No.\n", { status: 403 });
      const u = await req.json().catch(() => ({}));
      const m = u.message;  // lo que se corrige después de mandado no se contesta otra vez
      const chat = await conf(env.DB, "telegram_chat");
      if (!m || !chat || String(m.chat && m.chat.id) !== String(chat)) return json({ ok: true });
      // Antes de aprobar la primera nota, nada de lo que entra por acá le llega al agente: su primera
      // conversación es la del panel. Se le dice a la persona, y no se guarda.
      if (["cerrada","cerrando"].includes(await conf(env.DB,"estado_casa"))) return json({ok:true});
      if ((await conf(env.DB, "inicio_cerrado")) !== "1") {
        if (env.TELEGRAM_TOKEN) await fetch(`https://api.telegram.org/bot${env.TELEGRAM_TOKEN}/sendMessage`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ chat_id: chat, text: T`La casa todavía no abrió: esto no le llega al agente. Su primera conversación es la del panel.` }) }).catch(() => {});
        return json({ ok: true });
      }
      let texto = String(m.text || m.caption || T`(un mensaje sin texto: una foto, un sticker o un audio)`).slice(0, 8000);
      const cita = m.reply_to_message && (m.reply_to_message.text || m.reply_to_message.caption);
      if (cita) texto = `(contestando a: «${String(cita).slice(0, 400)}${String(cita).length > 400 ? "…" : ""}»)\n${texto}`;
      // Si tarda, Telegram manda lo mismo otra vez: cada aviso entra una sola vez.
      const numero = Number(u.update_id) || 0;
      if (numero && numero <= (Number(await conf(env.DB, "telegram_ultimo")) || 0)) return json({ ok: true });
      if (numero) await ponerConf(env.DB, "telegram_ultimo", numero);
      const foto = m.photo ? await fotoDeTelegram(env, m) : null;
      if (foto) texto = conFoto(m.caption ? texto : "", await marcaFoto(env.DB, foto));
      await env.DB.prepare("INSERT INTO mensajes (creado, direccion, de, para, asunto, texto) VALUES (?,?,?,?,?,?)").bind(ahora(), "entra", "responsable", "agente", "Telegram", texto).run();
      const turno = exclusivo(env.DB, () => contestarTelegram(env)).catch(() => {});
      ctx.waitUntil(turno);  // si Telegram deja de esperar, que siga un rato más
      await turno;
      return json({ ok: true });
    }
    if (partes[0] === "imagen" && partes[1]) {
      const img = await env.DB.prepare("SELECT datos FROM imagenes WHERE id = ?").bind(partes[1]).first();
      if (!img) return new Response("No.\n", { status: 404 });
      const bytes = Uint8Array.from(atob(img.datos), (c) => c.charCodeAt(0));
      return new Response(bytes, { headers: { "content-type": tipoDeImagen(bytes) || "image/jpeg", "cache-control": "public, max-age=86400", "x-content-type-options": "nosniff" } });
    }
    // bien… monitorear para entender"): qué hizo, cuándo, con qué. Mismo link que la charla.
    if (partes[0] === "ventana" && partes[1] === "pedido" && req.method === "POST") {
      const f = await req.formData().catch(() => null);
      const k = f && f.get("k");
      if (!f || !env.CHARLA_KEY || k !== env.CHARLA_KEY) return new Response("No.\n", { status: 403 });
      const db = env.DB;
      return exclusivo(db, async () => {
        const id = parseInt(f.get("id"));
        const p = await db.prepare("SELECT * FROM pedidos WHERE id = ?").bind(id).first();
        const volver = () => new Response(null, { status: 303, headers: { location: `/panel?k=${encodeURIComponent(k)}` } });
        if (!p || p.estado !== "pendiente" || ["cerrada","cerrando"].includes(await conf(db,"estado_casa"))) return volver();
        const nota = String(f.get("nota") || "").trim().slice(0, 300);
        const cuando = local(p.creado);
        let linea;
        if (f.get("accion") === "dar") {
          const cent = Math.min(Math.max(parseFloat(f.get("centavos")) || 0, 0), 100);
          if (!(cent > 0)) return volver();
          await ponerConf(db, "saldo", ((parseFloat(await conf(db, "saldo")) || 0) + cent / 100).toFixed(6));
          await db.prepare("UPDATE pedidos SET estado = ? WHERE id = ?").bind(`dado: ${cent}¢, ${local(ahora())}`, id).run();
          linea = T`La persona responsable te dio ${cent}¢ por tu pedido (el del ${cuando}${cent !== p.centavos ? T`, de ${p.centavos}¢` : ""}). Ya están en tu saldo.`;
        } else {
          await db.prepare("UPDATE pedidos SET estado = ? WHERE id = ?").bind(T`no, ${local(ahora())}`, id).run();
          linea = T`La persona responsable contestó que no a tu pedido de ${p.centavos}¢ (el del ${cuando}).`;
        }
        if (nota) linea += T` Te dejó una línea: "${nota}"`;
        const prev = await conf(db, "novedades");
        await ponerConf(db, "novedades", (prev ? prev + "\n\n---\n\n" : "") + linea);
        return volver();
      });
    }
    // La ventana y la charla de antes tenían página propia: ahora todo está en el panel.
    if (partes[0] === "ventana" || (partes[0] === "charla" && req.method !== "POST"))
      return Response.redirect(`${url.origin}/panel?k=${encodeURIComponent(url.searchParams.get("k") || "")}`, 302);
    if (partes[0] === "charla") {
      if (!env.CHARLA_KEY || url.searchParams.get("k") !== env.CHARLA_KEY) return new Response("No.\n", { status: 403 });
      const abierta = (await conf(env.DB, "reloj")) === "prendido";
      if (req.method === "POST") {
        if (!abierta || await conf(env.DB, "inicio_cerrado") !== "1") return json({ error: T`Todavía no abrimos la puerta.` }, 409);
        const b = await req.json().catch(() => ({}));
        const t = String(b.texto || "").trim().slice(0, 8000);
        if (!t && !b.imagen) return json({ error: T`vacío` }, 400);
        if (b.imagen && !fotoValida(b.imagen)) return json({ error: T`Esa imagen no se pudo leer, o es muy pesada.` }, 400);
        return exclusivo(env.DB, async () => {
          if (["cerrada","cerrando"].includes(await conf(env.DB,"estado_casa"))) return json({error:T`Casa cerrada.`},409);
          const turno = typeof b.turno === "string" && /^[a-f0-9-]{36}$/.test(b.turno) ? b.turno : "";
          if (turno && turno === await conf(env.DB, "ultimo_turno_panel")) {
            const ultima = await env.DB.prepare("SELECT quien,texto FROM charla ORDER BY id DESC LIMIT 1").first();
            return json({ respuesta: ultima?.quien === "el" ? ultima.texto : T`[la casa] Tu mensaje quedó guardado.` });
          }
          // En el tope no se guarda nada: el texto le queda en el cuadro, al lado del botón para seguir.
          if (await topeCasa(env.DB) > 0 && await casaEnTope(env.DB)) return json({ error: T`Por hoy se terminó lo que hay para charlar.` }, 409);
          const respuesta = await charlar(env, t, b.imagen, turno);
          if (respuesta !== null) return json({ respuesta });
          const freno = await leerFreno(env.DB);
          return freno ? json({ error: textoFreno(freno.cual) }, 402) : json({error:T`Falló el modelo. Podés reintentar.`},502);
        });
      }
    }
    if (partes[0] !== "admin") return new Response("Acá vive alguien. No hay nada para ver.\nSomeone lives here. There is nothing to see.\n", { headers: { "content-type": "text/plain; charset=utf-8" } });
    const llave = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
    if (!env.CASA_KEY || llave !== env.CASA_KEY) return json({ error: "No." }, 403);
    const db = env.DB;
    if (env.MODELO_FALSO === "1" && partes[1] === "latido" && req.method === "POST")
      return exclusivo(db, async () => { await latido(env); return json({ok:true}); });
    if (partes[1] === "probar_dibujo") {
      const r = await env.AI.run("@cf/black-forest-labs/flux-1-schnell", { prompt: url.searchParams.get("d") || "a small house in the clouds", steps: 6 });
      return new Response(Uint8Array.from(atob(r.image), (c) => c.charCodeAt(0)), { headers: { "content-type": "image/jpeg" } });
    }
    if (partes[1] === "probar_despiertan") {
      const r = {};
      for (const q of [...Object.keys(await contactos(db)), "alguien@afuera.com"]) r[q] = await debeDespertar(db, q);
            return json({ decision: r, herramienta: await usar(env, db, 0, "quien_me_despierta", {}) });
    }
    if (partes[1] === "buscar") {
      const { resultados, fuente, diag } = await buscar(url.searchParams.get("q") || "");
      return json({ fuente, diag, primeros: resultados.slice(0, 3) });
    }
    if (partes[1] === "despertar" && req.method === "POST") {
      if (await conf(db, "inicio_cerrado") !== "1" || ["cerrada","cerrando","pausada"].includes(await conf(db,"estado_casa"))) return json({ error: "Despertar bloqueado." }, 409);
      return exclusivo(db, async () => {
        if (await conf(db,"estado_casa") === "cerrada") return json({error:T`Casa cerrada.`},409);
        return json(await despertar(env, "a mano"));
      });
    }
    if (partes[1] === "config" && req.method === "POST") {
      const b = await req.json();
      const protegidos = ["modelo","estado_casa","nombre","inicio", "inicio_cerrado", "condiciones", "nota_fija", "nota_fija_fecha"];
      if (Object.keys(b).some(k => protegidos.includes(k)) ||
          (String(b.reloj) === "prendido" && (await conf(db, "inicio_cerrado") !== "1" || await conf(db,"estado_casa") === "cerrada")))
        return json({ error: T`Primero hay que aprobar la nota desde el panel.` }, 409);
      for (const [k, v] of Object.entries(b)) await ponerConf(db, k, v);
      return json({ ok: true });
    }
    if (partes[1] === "mail" && req.method === "POST") return await empezarMail(env, await req.json().catch(() => null));
    if (partes[1] === "mail_estado") return await estadoMail(env);
    if (partes[1] === "mail_sacar" && req.method === "POST") return await sacarMail(db);
    if (partes[1] === "mensaje" && req.method === "POST") {
      const b = await req.json();
      await db.prepare("INSERT INTO mensajes (creado, direccion, de, para, asunto, texto) VALUES (?,?,?,?,?,?)")
        .bind(ahora(), "entra", b.de || "responsable", await conCasilla(db), b.asunto || "", b.texto || "").run();
      return json({ ok: true });
    }
    if (partes[1] === "todo") {
      const t = {};
      for (const tabla of ["config", "registros", "mensajes", "despertares", "pasos", "pedidos", "charla", "llegada", "diario", "erratas", "nombres", "nombres_persona", "propositos", "cambios_modelo", "cambios", "buzon", "ventanas", "caras", "gastos", "guardadas"]) t[tabla] = (await db.prepare(`SELECT * FROM ${tabla}`).all()).results;
      t.config = t.config.filter((c) => !["alias", "telegram_secret"].includes(c.k));  // ni las casillas reales ni el secreto de Telegram salen de la casa
      return json(t);
    }
    // Telegram: la casa tiene la llave del bot (secreto TELEGRAM_TOKEN, lo carga la persona) y hace sola el resto,
    // así nadie la ve. En dos vueltas: la primera da un código de un solo uso; la persona se lo
    // manda al bot; la segunda busca ESE mensaje (no "el último que escribió", que puede ser cualquiera), arma
    // el webhook con un secreto propio y recién si todo salió guarda el chat. Si algo falla, queda desconectado
    // y lo dice: nunca un "conectado" falso.
    // Para guias/problemas.md (24 dic 2026): qué herramientas tiene y qué usó en los últimos turnos. Sólo nombres y horas:
    // nada de lo que escribió, ni de la conversación. Quien ayuda a arreglar no tiene por qué leer al agente.
    if (partes[1] === "revisar") {
      const activas = (await herramientasActivas(env, db)).map(h => adentro(h.function.name));
      const turnos = (await db.prepare("SELECT id, inicio, fin, motivo, pasos, substr(final,1,60) AS final FROM despertares ORDER BY id DESC LIMIT 10").all()).results;
      const usadas = turnos.length ? (await db.prepare("SELECT despertar, herramienta FROM pasos WHERE herramienta IS NOT NULL AND despertar >= ? ORDER BY id").bind(turnos[turnos.length - 1].id).all()).results : [];
      return json({
        estado: (await conf(db, "estado_casa")) || "activa", reloj: await conf(db, "reloj"),
        proximo: (await conf(db, "sin_reloj")) === "1" ? null : await conf(db, "proximo"), saldo: Number(await conf(db, "saldo")),
        casa_en_tope: !!(await casaEnTope(db)), modelo: await conf(db, "modelo"), telegram: await telegramListo(env, db), mail: !!(env.CORREO && (await conf(db, "direccion"))),
        activas: activas.map(nombreTool), apagadas: HERR.map(h => h.function.name).filter(n => !activas.includes(n) && n !== "escribir_telegram").map(nombreTool),
        turnos: turnos.map(t => ({ cuando: local(t.inicio), motivo: t.motivo, herramientas: usadas.filter(p => p.despertar === t.id).map(p => nombreTool(p.herramienta)),
          problema: !t.fin ? T`no terminó` : /^\((error|sin saldo|se terminó)/.test(t.final || "") ? t.final : null })),
      });
    }
    if (partes[1] === "telegram" && req.method === "POST") {
      if (!env.TELEGRAM_TOKEN) return json({ error: T`Falta el secreto TELEGRAM_TOKEN.` }, 409);
      const tg = (m, cuerpo) => fetch(`https://api.telegram.org/bot${env.TELEGRAM_TOKEN}/${m}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(cuerpo || {}) }).then((r) => r.json()).catch((e) => ({ ok: false, description: e.message }));
      let pendiente = null; try { pendiente = JSON.parse((await conf(db, "telegram_codigo")) || "null"); } catch {}
      if (!pendiente || new Date(pendiente.hasta) < new Date() || url.searchParams.get("nuevo") === "1") {
        const yo = await tg("getMe");
        if (!yo.ok) return json({ error: T`Telegram no aceptó la llave del bot: ` + (yo.description || T`sin detalle`) }, 400);
        const codigo = "casa-" + Array.from(crypto.getRandomValues(new Uint8Array(4)), (b) => b.toString(16).padStart(2, "0")).join("");
        await ponerConf(db, "telegram_codigo", JSON.stringify({ codigo, hasta: new Date(Date.now() + 30 * 60000).toISOString() }));
        return json({ paso: "codigo", codigo, bot: yo.result && yo.result.username, aviso: T`Que la persona le mande al bot @${yo.result && yo.result.username} este texto, solo: ${codigo} (vale 30 minutos). Después se corre esto otra vez.` });
      }
      const borrado = await tg("deleteWebhook");
      if (!borrado.ok) return json({ error: T`Telegram no dejó desarmar el webhook anterior: ` + (borrado.description || T`sin detalle`) }, 400);
      await ponerConf(db, "telegram_chat", "");  // desde acá, desconectado hasta que todo salga bien
      const upd = await tg("getUpdates");
      if (!upd.ok) return json({ error: T`Telegram no devolvió los mensajes del bot: ` + (upd.description || T`sin detalle`) + T`. Quedó desconectado: volvé a correrlo.` }, 400);
      const conCodigo = [...(upd.result || [])].reverse().find((u) => u.message && u.message.chat && u.message.chat.type === "private" && String(u.message.text || "").replace(/^\/start\s+/, "").trim() === pendiente.codigo);
      if (!conCodigo) return json({ paso: "esperando", codigo: pendiente.codigo, error: T`Todavía no le llegó al bot el código ${pendiente.codigo}. Que la persona se lo mande, solo, y se vuelve a correr esto.` }, 409);
      const chat = String(conCodigo.message.chat.id);
      let secreto = await conf(db, "telegram_secret");
      if (!secreto) { secreto = Array.from(crypto.getRandomValues(new Uint8Array(24)), (b) => b.toString(16).padStart(2, "0")).join(""); await ponerConf(db, "telegram_secret", secreto); }
      if (!(await conf(db, "url_casa"))) await ponerConf(db, "url_casa", url.origin);
      // drop_pending_updates: el código (y lo que haya escrito antes) no le llega al agente como mensaje.
      const wh = await tg("setWebhook", { url: `${url.origin}/telegram`, secret_token: secreto, allowed_updates: ["message", "edited_message"], drop_pending_updates: true });
      if (!wh.ok) return json({ error: T`No se pudo armar el webhook: ` + (wh.description || T`sin detalle`) + T`. Quedó desconectado: volvé a correrlo.` }, 400);
      await ponerConf(db, "telegram_chat", chat);
      if ((await conf(db, "inicio_cerrado")) === "1") await avisoCasa(db, TA`La casa ahora tiene Telegram. Lo que escribas con escribirte le llega al celular a la persona responsable. Lo que te escriba por ahí es parte de la conversación, y tu respuesta le llega sola.`).run();
      await ponerConf(db, "telegram_codigo", "");
      const hola = await tg("sendMessage", { chat_id: chat, text: T`Listo: por acá te va a avisar la casa cuando el agente te escriba, y lo que contestes acá le llega a él.` });
      return json({ ok: true, paso: "conectado", saludo: !!hola.ok, aviso_saludo: hola.ok ? "" : hola.description || "" });
    }
    // ¿La llave de OpenRouter que tiene la casa anda? Pregunta por ella sin usarla para pensar y sin mostrarla.
    if (partes[1] === "openrouter") {
      if (!env.OPENROUTER_KEY) return json({ ok: false, error: T`La casa no tiene el secreto OPENROUTER_KEY.` });
      const r = await fetch("https://openrouter.ai/api/v1/key", { headers: { authorization: `Bearer ${env.OPENROUTER_KEY}` } }).catch(() => null);
      if (!r || !r.ok) return json({ ok: false, error: T`OpenRouter no reconoce la llave de la casa (${r ? r.status : T`sin conexión`}).` });
      const d = ((await r.json().catch(() => ({}))).data) || {};
      return json({ ok: true, etiqueta: d.label || "", limite: d.limit ?? null, reinicia: d.limit_reset ?? null, queda: d.limit_remaining ?? null, usado: d.usage ?? null });
    }
    // Para verificar sin escribirle al bot (lo que se le escribe le llega al agente): el registro técnico de
    // Telegram (getWebhookInfo) y un saludo de la casa, que va de la casa a la persona y no toca al agente.
    if (partes[1] === "telegram_estado" && req.method === "POST") {
      if (!env.TELEGRAM_TOKEN) return json({ error: T`Falta el secreto TELEGRAM_TOKEN.` }, 409);
      const tg = (m, cuerpo) => fetch(`https://api.telegram.org/bot${env.TELEGRAM_TOKEN}/${m}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(cuerpo || {}) }).then((r) => r.json()).catch((e) => ({ ok: false, description: e.message }));
      const chat = await conf(db, "telegram_chat");
      const info = await tg("getWebhookInfo");
      const w = (info && info.result) || {};
      const webhookBien = info.ok && w.url === `${url.origin}/telegram`;
      const hola = chat ? await tg("sendMessage", { chat_id: chat, text: T`La casa probando: si leés esto, Telegram anda.` }) : { ok: false, description: T`no hay chat guardado` };
      return json({
        ok: !!(chat && webhookBien && hola.ok),
        chat_guardado: !!chat, webhook: webhookBien ? "bien" : (w.url ? "apunta a otro lado" : T`sin armar`),
        ultimo_error: w.last_error_message || "", pendientes: w.pending_update_count || 0,
        saludo: !!hola.ok, aviso_saludo: hola.ok ? "" : hola.description || "",
      });
    }
    if (partes[1] === "telegram_sacar" && req.method === "POST") {
      if (env.TELEGRAM_TOKEN) await fetch(`https://api.telegram.org/bot${env.TELEGRAM_TOKEN}/deleteWebhook`, { method: "POST" }).catch(() => {});
      if (await conf(db, "telegram_chat")) await avisoCasa(db, TA`La casa ya no tiene Telegram. Lo que escribas con escribirte queda en la conversación del panel.`).run();
      await ponerConf(db, "telegram_chat", "");
      await ponerConf(db, "telegram_codigo", "");
      return json({ ok: true, aviso: "Telegram desconectado. Para sacarlo del todo: npx wrangler secret delete TELEGRAM_TOKEN" });
    }
    return json({ error: "No." }, 404);
  },
};

export default {
  // El instalador dice en qué idioma le habla a la persona (x-idioma); lo que se le escribe al agente va siempre en el suyo.
  fetch: (req, env, ctx) => enCasa(env, () => { const x = req.headers.get("x-idioma"), f = () => CASA.fetch(req, env, ctx); return x === "en" || x === "es" ? conIdioma(x, f) : f(); }),
  scheduled: (evento, env, ctx) => enCasa(env, () => CASA.scheduled(evento, env, ctx)),
  email: (mensaje, env, ctx) => enCasa(env, () => CASA.email(mensaje, env, ctx)),
};
