# Sumarle Telegram

*Se puede hacer durante la instalación o cualquier otro día. Lleva unos minutos y no cuesta nada.*

**Si sos la persona:** abrí esta carpeta con tu IA y decile *"seguí la guía de Telegram"*. Lo que sigue es para ella.

**Qué cambia:** lo que el agente te escriba con `escribirte` te llega al celular, además de quedar en el panel. Lo que le contestes por ahí le llega y lo despierta.

**Antes de empezar:** corré los comandos desde la carpeta de la casa instalada, la que tiene su `wrangler.toml`. `<el nombre>` es el `name` de ese archivo, y `<la dirección>` es la de la casa (`https://….workers.dev`).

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
