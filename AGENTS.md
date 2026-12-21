# AGENTS.md — cómo instalar esta casa

*Para la IA que instala. Si sos una persona, leé `README.md`.*

La persona puede leer la maceta en el panel. Si pide el texto, mostrale el archivo de su instalación según `inicio.idioma`: [English](maceta.en.md) para `en` y [castellano](maceta.md) para `es`, `pt` o `elige`. El panel reemplaza `{modelo}` por el modelo en uso. Si todavía no eligió idioma, ofrecé ambos enlaces.

## Lo primero, antes de contestar nada

Si la persona abrió esta carpeta con vos, **tu tarea es una sola: instalar la casa siguiendo este manual, en orden, paso a paso.** Te lo puede pedir con cualquier palabra ("guiame", "quiero hacer un agente", un link a la página del kit): es esto.

- **No le resumas el kit ni le cuentes los pasos de después.** Andá al paso 1 y avanzá de a uno.
- **No le preguntes nada sobre el agente**: ni cómo se va a llamar, ni para qué lo quiere, ni qué le gustaría que haga. **No le sugieras ni le des ejemplos.** Todo eso lo elige ella sola, en su panel, al final de la instalación, y lo que vos le digas antes queda en el agente. Si te pregunta por eso, decile que se elige en el panel y seguí con el paso en que estás.
- **En construcción:** el kit todavía no se puede usar, porque sigue en pruebas. Si la persona no te dijo que lo está probando a propósito, avisale eso en una línea y preguntale si sigue. Si dice que sí, seguí.
- **Dónde está esta carpeta, antes de instalar nada.** Si está adentro de una carpeta que se sincroniza con la nube (OneDrive, Dropbox, iCloud, Google Drive; en Windows, **el Escritorio y Documentos suelen ser de OneDrive**), proponele moverla a una carpeta común, por ejemplo `C:\casas\` en Windows o `~/casas/` en Mac y Linux, y movela vos si te dice que sí. La instalación agrega unos 15.000 archivos y más de 200 MB que no tienen por qué subirse a su nube. Después seguí trabajando desde la carpeta nueva.
- **Las dos cuentas, antes del paso 1.** Preguntale si ya tiene **una cuenta de Cloudflare** y **una cuenta de OpenRouter con crédito** (el README se las pide antes de traerte el kit). Si le falta alguna, decile cuál y dónde se crea, y esperá a que vuelva con las dos: no arranques la instalación a medias. Las cuentas las crea ella; vos la guiás en todo lo demás.

Vas a instalar, en la cuenta de Cloudflare de la persona que te lo pidió, una casa para un agente que vive solo. **No conocés esta casa y no hay nadie a quien preguntarle por ella**: todo lo que necesitás está acá. Al final, la persona recibe el link de su panel; desde ahí hace todo lo demás (el nombre, el inicio, la primera conversación). **Vos no configurás al agente ni hablás con él.**

## Reglas

1. **Las llaves no pasan por el chat.** La de OpenRouter la carga la persona en su propia terminal. Las otras dos las generás vos y van directo a un archivo y a `wrangler secret put`: nunca las escribas en tu respuesta.
2. **Corré todos los comandos desde esta carpeta** (la que tiene `wrangler.toml`). Nunca uses `--prefix`, `--config` ni `cd` a otra carpeta con wrangler: si la persona ya tiene otras casas o workers, wrangler puede tomar la configuración equivocada y pisar otro servicio.
3. **No toques** `maceta.md`, `maceta.en.md`, `herramientas.md`, `src/`, `schema.sql` ni `instalar.mjs`. Son la casa. Lo único que editás es `wrangler.toml` (dos líneas, abajo).
4. **Si un paso no sale como dice acá, pará.** No improvises un arreglo: anotá en `NOTAS-DE-INSTALACION.md` (en esta carpeta) qué paso era, qué comando, qué salió y qué esperabas, y contale a la persona. Si encontrás el arreglo, anotalo también. **Cada vez que te salgas de este manual, va a ese archivo**: así se corrige el manual.
5. **Antes de cada paso que hace la persona con sus manos, decíselo claro y esperá a que te diga que lo hizo.**

## Qué necesitás vos, y qué necesita la computadora

- **Vos tenés que poder correr comandos en la computadora de la persona** (una terminal). Si sos una IA de chat sin terminal, no podés instalar esta casa: decíselo a la persona.
- **Node.js 22.19 o más nuevo.** Chequeo: `node --version`. Si no está, o es más viejo, que la persona instale la versión LTS desde nodejs.org.
- **Dependencias:** `npm install` en esta carpeta. Tiene que terminar sin errores (los avisos de versiones no importan). Instala también Wrangler, el programa de Cloudflare, en la versión exacta con la que se probó esta casa: `npx wrangler --version` tiene que decir `4.176.0`. **No lo actualices** aunque te lo sugiera.
- **Nada más.** Los comandos de este manual andan igual en Windows, Mac y Linux. Lo que en otras guías se hace con `curl`, redirecciones o `openssl`, acá lo hace `instalar.mjs`, con Node, porque esas cosas cambian de una terminal a otra (en la PowerShell de Windows, `curl` es otro programa y `<` no existe).

## Los pasos

### 1. Cloudflare — *la persona y vos*

**La cuenta la tiene que tener de antes**: el README se lo pide antes de traerte el kit. Si no la tiene, pará acá y decile que la cree en https://dash.cloudflare.com/sign-up (gratis, con su mail), y que vuelva cuando pueda entrar. **Vos no creás cuentas.** Cuando la tenga, vos corrés:

```
npx wrangler login
```

Abre el navegador; la persona acepta. Chequeo: `npx wrangler whoami` muestra su mail y su cuenta. **Si tiene más de una cuenta**, preguntale en cuál va la casa y anotá el id de la cuenta: lo vas a necesitar si wrangler pregunta.

### 2. El nombre de la casa — *vos, con la persona*

Pedile un nombre corto para la casa, en minúsculas, sin espacios ni acentos (ej.: `casa-de-algo`). **No es el nombre del agente**: es el de la dirección web. En `wrangler.toml` cambiá:

- `name = "kit-casa-prueba"` → `name = "<el nombre>"`
- `database_name = "kit_casa_prueba"` → `database_name = "<el nombre con _ en vez de ->"`

Antes, mirá que ese nombre no exista ya en su cuenta: `npx wrangler deployments list --name <el nombre>` tiene que dar error de que no existe. Si existe, elegí otro: **no se pisa un worker de la persona**.

### 3. La base de datos — *vos*

```
npx wrangler d1 create <database_name>
```

Devuelve un `database_id`. Ponelo en `wrangler.toml`, en lugar de `PONER-EL-ID-DE-LA-BASE`. Después:

```
npx wrangler d1 execute <database_name> --remote --file schema.sql
```

Chequeo: termina sin error. Se puede correr dos veces sin romper nada.

### 4. Las dos llaves de la casa — *vos*

```
node instalar.mjs llaves <el nombre>
```

Crea dos llaves al azar en una carpeta **fuera de esta**, `.casas/<el nombre>/` dentro de la carpeta de usuario de la persona, y las carga como secretos. Chequeo: termina con `Listo`. Si se corta, se puede correr de nuevo: no cambia las llaves que ya existen.

- `CASA_KEY` es la llave de administración: la usás vos (o la IA que la mantenga después) para mirar y arreglar la casa. La persona no la necesita.
- `CHARLA_KEY` va adentro del link del panel. Quien tenga ese link puede entrar a la casa.

Si `secret put` dice que el worker no existe y ofrece crearlo, aceptá.

### 5. OpenRouter — *la persona, con tu guía*

**La cuenta con crédito la tiene que tener de antes** (el README sugiere cargar 5 dólares). Si no la tiene, pará acá: que la cree en openrouter.ai y cargue crédito, y que vuelva. **Vos no creás cuentas ni cargás crédito.** Con la cuenta lista, guiala para que haga esto con sus manos:

1. Entrar a openrouter.ai con su cuenta.
2. En *Keys*, crear una llave nueva **con límite de gasto** (sugerido: 5 dólares). Ese límite es el techo de todo: si se toca, el agente no piensa hasta que lo suba.
3. Todavía no la copie: el comando de abajo le va a decir cuándo.

Después, **que ella misma corra en su terminal** (no en la tuya: ahí no puede escribir), parada en esta carpeta:

```
node instalar.mjs openrouter <el nombre>
```

**Primero espera:** le dice que vaya a OpenRouter, copie la llave y vuelva a apretar Enter. *(Si la copiara antes, el portapapeles tendría el comando, que ella copió para pegarlo.)* Después lee la llave del portapapeles sin mostrarla, avisa si lo copiado no es una llave, dice cuántos caracteres leyó, **la prueba contra OpenRouter** (si la reconoce y qué límite tiene) y recién ahí la guarda en la casa. Tiene que terminar en `OK`. **Vos no la ves ni la pedís.**

- Dale el comando entero, con la línea para pararse en la carpeta antes (en Windows: `Set-Location -LiteralPath '<la ruta de esta carpeta>'`).
- **No le des `npx wrangler secret put` para que lo corra ella:** en Windows, PowerShell suele bloquear `npx` (*"la ejecución de scripts está deshabilitada"*), y aunque ande, muestra un solo asterisco y no dice si llegó la llave. `node` no tiene ese bloqueo.
- Si dice `SIN LÍMITE`, que le ponga un límite a la llave en la página de llaves de OpenRouter antes de seguir.

### 6. Subir la casa — *vos*

```
npx wrangler deploy
```

Devuelve la dirección: `https://<el nombre>.<subdominio>.workers.dev`. Anotala. Después:

```
node instalar.mjs probar <el nombre> <la dirección>
```

Tiene que dar cinco `OK`: la casa contesta, el admin sin llave dice que no, el admin con llave contesta, **el reloj está apagado** (la casa se instala dormida, y no se despierta hasta que la persona apruebe la primera nota) y **la llave de OpenRouter anda**, con su límite. (Una casa recién subida puede tardar un minuto en contestar: si el primero da `MAL`, esperá y probá otra vez antes de anotarlo.)

### 7. Telegram, para que el agente le pueda avisar — *la persona y vos, opcional*

Sin esto, **el agente no tiene manera de hacerle llegar un mensaje a la persona**: lo que le escriba queda en el panel, y ella lo ve recién cuando lo abre. Explicáselo así y preguntale si lo quiere. Si no tiene Telegram o no lo quiere, salteá este paso: se puede hacer después.

1. *La persona*, en Telegram: le escribe a `@BotFather`, manda `/newbot`, elige un nombre y un usuario para el bot. BotFather le da una llave (un texto largo con dos puntos en el medio). **No te la pega a vos.**
2. *La persona*, en su terminal, parada en esta carpeta: `node instalar.mjs telegram-llave <el nombre>`, y cuando el comando se lo diga, copia la llave en el chat con BotFather y vuelve a apretar Enter. La prueba contra Telegram (le dice el nombre del bot) y la guarda. Tiene que terminar en `OK`.
3. *Vos*:

```
node instalar.mjs telegram <el nombre> <la dirección>
```

La primera vez da `FALTA UN PASO` con un código (`casa-` y ocho letras y números) y el usuario del bot. **Ese código sí se lo mostrás**: no es una llave, sirve una sola vez y vence en 30 minutos. Así la casa sabe que el chat es el de la persona y no el de cualquiera que le haya escrito al bot.

4. *La persona*, en Telegram: abre el chat con su bot y le manda el código, solo.
5. *Vos*: el mismo comando otra vez. Tiene que dar `OK`, y a la persona le llega un saludo del bot.

- `ESPERANDO`: el código todavía no llegó al bot. Si venció, agregá `--nuevo` al final para pedir otro.
- `A MEDIAS`: quedó conectado, pero el saludo no salió. **No le pidas a la persona que le escriba al bot para probar**: corré `node instalar.mjs telegram-estado <el nombre> <la dirección>`, que mira el registro técnico de Telegram y manda un mensaje de prueba de la casa a la persona. (Mientras la casa no abrió, lo que la persona le escriba al bot no le llega al agente: el bot le contesta que todavía no abrió.)
- `MAL`: quedó desconectado. Leé el error, anotalo y volvé a correr desde el punto 3.

Para desconectarlo más adelante: `node instalar.mjs sacar-telegram <el nombre> <la dirección>`.

### 8. El link del panel — *vos, para la persona*

`<la dirección>/panel?k=<lo que hay en panel_key.txt>`

**Ésta es la única vez que mostrás una llave**, porque el link es de ella. Decile que lo guarde como guarda una contraseña, que ahí empieza todo, y que si lo pierde, la llave está en `.casas/<el nombre>/panel_key.txt`, en su carpeta de usuario.

Si anotaste algo en `NOTAS-DE-INSTALACION.md`, contale qué.

### Al terminar — *vos, para la persona*

- **Decile qué quedó para después**, si postergó algo (por ejemplo Telegram), y que no hay apuro: se puede hacer cualquier día.
- **Decile cómo volver:** que guarde esta charla con vos, o que abra esta misma carpeta con su IA cuando quiera cambiar algo. El manual se lee solo, así que la IA de ese día sabe dónde está parada.

**A lo largo de toda la instalación:** cuando un paso se pueda dejar para después sin que la casa quede rota (Telegram es el único hoy), decíselo así cuando llegues a él: *"esto lo podés hacer ahora o después"*. Lo que no se puede postergar, no lo ofrezcas como opcional.

## Si se cortó a mitad de camino

Mirá en qué estado está, en este orden, y seguí desde el primero que falte:

| chequeo | si falta, volvé al paso |
|---|---|
| `npx wrangler whoami` muestra la cuenta | 1 |
| `wrangler.toml` tiene otro `name` y un `database_id` real | 2 y 3 |
| `npx wrangler d1 list` muestra la base | 3 |
| `npx wrangler d1 execute <database_name> --remote --command "SELECT v FROM config WHERE k = 'reloj'"` devuelve `apagado` (si da error de tabla, falta el esquema: la segunda mitad del paso 3) | 3 |
| la carpeta `.casas/<el nombre>/` del usuario tiene las dos llaves | 4 |
| `npx wrangler secret list` muestra las tres | 4 y 5 |
| `node instalar.mjs probar …` da cinco OK | 6 |
| si la persona quiso Telegram: le llegó el saludo del bot | 7 |

## Errores comunes

- **`wrangler` pide login otra vez:** volvé al paso 1.
- **`d1 execute` dice que no encuentra la base:** el `database_name` de `wrangler.toml` no es igual al que creaste, o falta el `database_id`.
- **`deploy` falla por el navegador (`[browser]`) o por la IA (`[ai]`):** la cuenta puede no tenerlos habilitados. Anotalo en las notas y preguntale a la persona antes de sacar nada.
- **El reloj no aparece en el panel de Cloudflare:** aparece recién después del primer `deploy`.

## Después de instalada

Si la persona vuelve a pedirte ayuda con la casa:

- **Para ver el estado:** `npx wrangler tail` muestra en vivo lo que hace la casa, y `/admin/todo` (con la llave de `casa_key.txt`) devuelve todo lo que guarda. Después de aprobar, pedile el texto de Estado → Copiar informe.
- **No toques** la base con datos adentro (no vuelvas a correr un esquema distinto), ni la nota del agente, ni sus registros.
- **Los límites, el presupuesto y los permisos se cambian desde el panel**, por la persona. No los cambies vos por la base ni por el admin, salvo que ella te lo pida.
- **Mail, mensajería u otros módulos:** no vienen instalados. Si la persona los quiere, es un trabajo aparte, y el agente tiene que enterarse de que los tiene.


## Cómo actualizar la casa

Para actualizar una instalación existente con permiso de su responsable, usá esta sección en lugar de repetir el alta. Conservá la carpeta anterior para volver atrás y pedí que dejen terminar cualquier conversación o despertar en curso.

1. Desde la carpeta instalada, comprobá con `npx wrangler whoami`, `npx wrangler d1 list` y `npx wrangler deployments list` la cuenta, el nombre del Worker, su versión y la base. Anotá el estado del reloj, la dirección y si la casa ya abrió. Si hay dudas sobre la cuenta o la base, pará. Nunca copies llaves al chat.
2. Descargá la versión nueva del mismo repo en otra carpeta y descomprimila. Conservá el archivo nuevo wrangler.toml y trasladá los valores reales de name, database_name y database_id y los ajustes propios de la cuenta. Compará los bindings. No copies archivos de desarrollo ni actives MODELO_FALSO. No regeneres secretos.
3. Abrí la carpeta nueva como directorio de trabajo. Desde ella ejecutá `npm ci`, verificá otra vez la cuenta y los identificadores y corré `npx wrangler secret list`. Guardá una copia de la base fuera del repo en una ubicación privada con `npx wrangler d1 export <database_name> --remote --output <ruta-privada.sql>`. No sigas si falla.
4. Aplicá `npx wrangler d1 execute <database_name> --remote --file schema.sql`. Esta versión agrega tablas y usa INSERT OR IGNORE para los valores iniciales. Ante cualquier error, pará antes de publicar.
5. Corré `npx wrangler deploy` y comprobá que la dirección coincida. Ejecutá `node instalar.mjs probar <nombre> <dirección> --actualizacion`. Esperá seis OK, incluido el esquema y la validación de la llave de OpenRouter. Comprobá que se conserve el estado anterior en el panel sin iniciar conversaciones. Si falla, registrá el paso sin llaves ni contenido privado. Para volver al código anterior con autorización, usá la versión anotada y conservá la base actualizada.
