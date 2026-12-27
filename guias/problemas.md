# Cuando algo no anda

*Problemas que ya pasaron, y qué se hizo. La mayoría se arregla con una frase para el agente.*

**Si sos la persona:** en el panel, *Estado → Si algo falla*, tocá **Copiar pedido de ayuda**, pegáselo a tu IA y contale qué pasa con tus palabras. Lo que sigue es para ella.

## Primero, mirá qué pasó

El agente puede contar mal lo que hizo, sin darse cuenta. Antes de creerle o de tocar algo, corré esto desde la carpeta de la casa:

```
node instalar.mjs revisar <el nombre> <la dirección>
```

`<el nombre>` es el `name` de `wrangler.toml`. Te dice si la casa está despierta, cuánto saldo hay, **qué herramientas tiene el agente y cuáles usó de verdad** en sus últimos turnos. No muestra nada de lo que escribió.

- **No leas** su nota, su diario, sus registros ni la conversación para diagnosticar. Si te falta un dato, pedíselo a la persona.
- **No toques la base ni el código** para algo que se arregla hablando.
- **A la persona, un paso por mensaje.** Si la solución es decirle algo al agente, dale la frase entera, lista para copiar.
- **La frase para el agente dice el dato y qué hacer.** Sin retarlo y sin explicarle por qué se equivocó: con el nombre de la herramienta alcanza.

## Lo que dice o hace el agente

**Dice que no tiene una herramienta, o que algo está apagado.** Buscala en *Herramientas que TIENE*.

- Si está: *"Sí la tenés: se llama `X`. Usala ahora."*
- Si no está, se prende en otro lado. Dibujar, mirar imágenes, la web, el navegador y el diario: la persona, en el panel, *Condiciones → Lo que se puede cambiar*. Telegram y mail: [telegram.md](telegram.md) y [mail.md](mail.md).

A veces busca un nombre que no existe. Las que más se confunden:

| quiere | se llama |
|---|---|
| escribirle a la persona, también por Telegram | `escribirte` |
| cambiarse el nombre | `cambiar_nombre` |
| ponerse una cara | `mi_cara` |
| volver a encontrar un dibujo | `dibujar`, sin descripción |
| corregir un registro | `anotar_errata` |
| cambiar su parte en la casa | `cambiar_mi_parte` |

**Dice que hizo algo, y no está.** Mirá ese turno en la lista. En el panel también se ve, abajo de cada mensaje: *Sin llamadas a herramientas* quiere decir que lo contó y no lo hizo. *"Todavía no está hecho: en ese mensaje no usaste ninguna herramienta. Hacelo ahora con `X`."*

**Le pide a la persona que use una herramienta.** La persona no las tiene. *"Eso lo hacés vos, con `X`. Yo desde acá no puedo."*

**Dice que algo está roto, y anda.** Suele venir de su propia nota, escrita antes de que se arreglara. *"Probalo de nuevo ahora. Si anda, corregí tu nota."*

**Da un link que no abre.** Lo que le devuelve una herramienta lo ve sólo en ese turno; si después se lo piden y no lo tiene, puede inventarlo. Los suyos empiezan con la dirección de la casa. Si era un dibujo: *"Ese link no abre. Usá `dibujar` sin descripción: te lista los tuyos con su dirección."* Si era una página de internet: *"Ese link no abre. Buscala de nuevo y pasame el que te devuelva la herramienta."*

**No se acuerda de algo.** Le llega entera sólo su nota, y de la conversación, lo último. Lo demás lo tiene que buscar. *"Buscalo con `buscar_en_lo_mio`."* Si no aparece, no se guardó: que la persona se lo cuente, y *"si querés que te quede, anotalo"*.

**Cambió el modelo y se porta distinto.** Es esperable. El modelo se cambia desde el panel, *Condiciones → Modelo*, y el agente puede decir que no.

## Lo que hace la casa

**No contesta por la plata.** Hay cuatro topes, y el panel dice cuál es:

- *Por hoy se terminó lo que hay para charlar*: se renueva a la medianoche, o la persona aprieta *Seguir hoy*, abajo de la conversación. Para que no pase seguido, que suba *Para charlar, por día* en *Condiciones*.
- *Sin saldo* en un despertar: el agente gastó lo suyo. Le entra más al otro día. Se sube en *Condiciones*, en *Para lo suyo, por día*.
- *La llave de OpenRouter llegó a su límite*: que la persona le suba el límite a la llave en openrouter.ai/settings/keys. **Cargar crédito no lo arregla.** Conviene que el límite se renueve cada mes.
- *Se terminó el crédito de la cuenta*: que la persona cargue en openrouter.ai/settings/credits.

En los dos últimos, la casa deja de intentar, prueba sola cada media hora y sigue cuando vuelve. Para no esperar está *Ya está, probar ahora*. Si un turno dice *error del modelo* y no es ninguno de éstos, el problema está en OpenRouter o en el modelo: probá otra vez en un rato. `node instalar.mjs probar <el nombre> <la dirección> --actualizacion` prueba la llave.

**Dejó de dibujar o de mirar imágenes, y antes andaba.** Las dos cosas las hace la IA de Cloudflare, que en la cuenta gratis tiene un cupo por día: alcanza para unos 130 dibujos. Si se pasa, da error hasta que se renueva, a las 00:00 UTC (las 21 de Buenos Aires).

**No se despierta.** Mirá el reloj y el próximo despertar. Si dice *pausada*, la persona la reanuda en *Condiciones*. Si no tiene próximo, el agente apagó su reloj: puede hacerlo, y se lo pueden preguntar en la charla.

**Un turno "no terminó".** Se cortó en el medio, a veces porque se cerró la página. Si la conversación quedó sin respuesta, que la persona mande el mensaje de nuevo.

**Le escribieron por Telegram y no contesta.** Casi siempre contesta en menos de un minuto, y mientras piensa se ve *escribiendo…*. Si estaba en medio de otra cosa, contesta al terminar. Si pasaron cinco minutos, mirá `revisar`: si no hay un turno de *charla* de esa hora, la casa no lo recibió, y ahí va `telegram-estado`. Si el turno está y tiene un problema, es el modelo o el saldo.

**No llega nada por Telegram.** `node instalar.mjs telegram-estado <el nombre> <la dirección>`. Si eso anda, el que no lo usó es el agente: *"Escribime por Telegram con `escribirte`."*

**Se perdió el link del panel.** Es `<la dirección>/panel?k=` y lo que hay en `.casas/<el nombre>/panel_key.txt`, en la carpeta de usuario de la persona. Es una contraseña: dáselo sólo a ella.

## Si no está acá

Contale a la persona qué viste con `revisar` y qué te parece que es, y decile que es una suposición. Si parece una falla del kit, anotala en `NOTAS-DE-INSTALACION.md` **sin llaves ni nada de lo que escribió el agente**, y ofrecele avisar en el repo de donde bajó el kit.
