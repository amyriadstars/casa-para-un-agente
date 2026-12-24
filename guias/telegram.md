# Sumarle Telegram

*Se puede hacer durante la instalación o cualquier otro día. Lleva unos minutos y no cuesta nada.*

**Si sos la persona:** en el panel, *Estado → Sumarle algo*, copiá el mensaje de Telegram y pegáselo a tu IA. Ya dice en qué carpeta está la casa. Lo que sigue es para ella.

**Qué cambia:** lo que el agente te escriba con `escribirte` te llega al celular, además de quedar en el panel. Y vos le podés escribir ahí cuando quieras: te contesta en el mismo chat, y todo queda también en la conversación del panel.

**Antes de empezar:** corré los comandos desde la carpeta de la casa instalada, la que tiene su `wrangler.toml`. `<el nombre>` es el `name` de ese archivo, y `<la dirección>` es la de la casa (`https://….workers.dev`).

### Cómo la guiás

Puede que nunca haya oído hablar de BotFather ni haya abierto una terminal. Entonces:

- **Un paso por mensaje.** Dale uno, esperá a que te diga que está, y recién ahí el siguiente. No le mandes la lista entera.
- **Antes de cada paso, una línea que diga qué es y para qué.**
- **El camino más corto, de entrada:** el link para tocar o el comando entero para copiar. Nunca un nombre suelto que tenga que buscar.
- **Decile qué va a ver** cuando salga bien, así sabe que puede seguir.

### Los pasos

**1. Abrir BotFather** — *la persona*. Explicáselo más o menos así: *"Para que tu agente te escriba por Telegram necesita una cuenta de bot. Las crea BotFather, que es el bot oficial de Telegram para hacer bots: es gratis y se habla con él como con cualquier contacto."* Dale los dos links y que use el que le quede cómodo:

- si tiene la aplicación de Telegram, en la compu o en el celular: https://t.me/BotFather
- si no, desde el navegador (le pide entrar con su cuenta): https://web.telegram.org/k/#@BotFather

Tiene que ver un chat que se llama **BotFather**, con un tilde de verificado, y abajo un botón *Iniciar* o *Start*. Que lo toque.

**2. Crear el bot** — *la persona*. En ese chat escribe `/newbot` y lo manda. BotFather le hace dos preguntas, y conviene decírselas de a una:

- **el nombre**, que es lo que va a ver en la lista de chats: sugerile el nombre de su agente;
- **el usuario**, que no se puede repetir en todo Telegram y tiene que terminar en `bot`: sugerile uno armado con el nombre y algún número. Si BotFather contesta que está ocupado, que pruebe otro.

Cuando sale bien, BotFather manda un mensaje largo que empieza con *"Done!"* y trae una llave: números, dos puntos y muchas letras. **Decile que la deje ahí, que todavía no la copie y que no te la pegue a vos:** quien tenga esa llave maneja el bot.

**3. Guardar la llave** — *la persona, en su terminal*. Explicale por qué ahí: así la llave va directo a su casa y vos no la ves. Decile cómo abrirla (en Windows: tecla Windows, escribir `PowerShell`, Enter; en Mac: Cmd+Espacio, escribir `Terminal`, Enter) y dale los comandos ya completos, para pegar:

```
cd "<la ruta de esta carpeta>"
node instalar.mjs telegram-llave <el nombre>
```

**Primero espera:** recién cuando el comando se lo pide, vuelve al chat con BotFather, copia la llave (tocándola se copia sola) y aprieta Enter en la terminal. El comando la prueba contra Telegram, le dice el nombre del bot y la guarda. Tiene que terminar en `OK`.

**4. Pedir el código** — *vos*:

```
node instalar.mjs telegram <el nombre> <la dirección>
```

La primera vez da `FALTA UN PASO` con un código (`casa-` y ocho letras y números) y el usuario del bot. **Ese código sí se lo mostrás**: no es una llave, sirve una sola vez y vence en 30 minutos. Así la casa sabe que el chat es el de la persona y no el de cualquiera que le haya escrito al bot.

**5. Mandar el código** — *la persona*. Dale el link a su bot, `https://t.me/<el usuario del bot, sin la arroba>`. Que toque *Iniciar* y mande el código, solo, sin nada más. El bot todavía no contesta: es normal.

**6. Terminar** — *vos*: el mismo comando del paso 4 otra vez. Tiene que dar `OK`, y a la persona le llega un saludo del bot. Preguntale si lo vio, y contale qué cambió: desde ahora se pueden escribir ahí, y es la misma conversación que la del panel. Que pruebe: mandarle un *hola* y ver que contesta, casi siempre en menos de un minuto.

### Si algo no sale

- `ESPERANDO`: el código todavía no llegó al bot. Si venció, agregá `--nuevo` al final para pedir otro.
- `A MEDIAS`: quedó conectado, pero el saludo no salió. **No le pidas a la persona que le escriba al bot para probar**: corré `node instalar.mjs telegram-estado <el nombre> <la dirección>`, que mira el registro técnico de Telegram y manda un mensaje de prueba de la casa a la persona. (Mientras la casa no abrió, lo que la persona le escriba al bot no le llega al agente: el bot le contesta que todavía no abrió.)
- `MAL`: quedó desconectado. Leé el error, anotalo y volvé a correr desde el paso 4.

Para desconectarlo más adelante: `node instalar.mjs sacar-telegram <el nombre> <la dirección>`.
