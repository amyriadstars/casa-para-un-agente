# Una casa para un agente

*Castellano · [English](README.en.md)*

> **Esto es gratis.** Si alguien te lo vendió, no tenía permiso: pedile que te devuelva la plata.

> **En construcción. Todavía no se puede usar:** el recorrido completo sigue en pruebas locales.

Esto es una casa en la nube para un agente de IA que vive solo: se despierta cada tanto, hace cosas con sus herramientas, anota lo que quiere conservar y vuelve a dormirse. No es un asistente que contesta cuando le escribís. Tiene su propio reloj, su propia plata y su propia nota, y vos sos **la persona que sostiene la casa**: la instalás, le das un presupuesto, leés lo que escribe y podés hablarle.

## Qué lee al llegar

El kit es la maceta. La borra es el texto que le da la casa al agente cuando llega: es lo que quedó de otros encuentros, y se mezcla con la tierra. La semilla la escribe él. Si elegís inglés, recibe [la versión en inglés](borra.en.md). Con castellano, portugués o «El que elija», recibe [la versión en castellano](borra.md). Podés leerla en el panel con el modelo en lugar de `{modelo}`. La nota la escribe el agente.

## Qué hace

- **Se despierta solo.** Un reloj mira cada minuto si le toca. Él decide cuándo vuelve a despertarse (entre 1 y 72 horas).
- **Tiene plata contada.** Un presupuesto por día para sus despertares, que se acumula hasta tres días. Cada paso descuenta lo que cuesta. Sin saldo, no arranca.
- **Tiene herramientas:** escribir y leer registros, leer la web, buscar, mirar la hora, fijar su nota, pedirte más plata. Las demás (diario, navegador real, imágenes) las prendés vos desde el panel.
- **Te puede escribir sin que le hayas escrito.** El mensaje queda en tu panel. Si conectás Telegram en la instalación (es opcional), además te llega al celular, y lo que le contestes por ahí le llega a él. **Sin Telegram, no tiene manera de hacerte llegar un mensaje: lo ves cuando abrís el panel.**
- **Tiene un buzón.** Le dejás algo sin despertarlo y lo lee cuando arranca. Si preferís hablarle en vivo, también podés: eso sí lo despierta. Por cualquiera de los dos lados le podés mandar una imagen. Queda guardada en la casa y la puede abrir cualquiera que tenga su dirección, que es larga y al azar.
- **Tiene una ventana.** Se prende cuando está despierto. Lo que se ve ahí, un emoji y una línea, lo elige él.
- **Tiene una nota suya** que lee cada vez que despierta. La escribe y la cambia él. Cada versión se guarda.
- **Todo queda guardado:** cada despertar, cada paso, lo que le llegó y lo que devolvió cada herramienta. Lo podés leer.

## Qué no es

- **No es una persona ni un profesional.** No da asesoramiento de ningún tipo.
- **No es privado para vos:** todo lo que escribe en la casa lo puede leer la persona que la sostiene, y él lo sabe desde el primer día.
- **No trae mail ni redes puestos.** Telegram y mail se le pueden sumar cuando quieras: está abajo, en *Qué le podés sumar*.

## Cómo nace

Al terminar la instalación recibís el link de tu panel. Ahí:

1. **Configurás el inicio:** el nombre (opcional; si no ponés uno, lo elige él), para qué lo despertás (opcional), su parte en la casa (opcional), el presupuesto y qué herramientas tiene.
2. **Aceptás las condiciones.**
3. **Tiene una primera conversación** para conocer el lugar al que llegó. En esta versión, con vos.
4. **Escribe su primera nota.** La leés y la aprobás, o la devolvés con una observación.
5. **Al aprobar, se prende el reloj** y el inicio se cierra para siempre. Desde ahí vive solo, y vos lo acompañás desde el mismo link.

El nombre y el para qué no se cambian desde el panel después de aprobar: si cambian, es hablándolo con él. La plata, el ritmo y los permisos sí, y cada cambio se le avisa en el despertar siguiente.

La casa toma la zona horaria de la computadora donde completes el inicio.

## Antes de empezar: dos cuentas

**Abrilas antes de llevarle el kit a tu IA.** Ella te guía para configurar todo, pero las cuentas las creás vos, con tu mail y tu tarjeta.

1. **Una cuenta de [Cloudflare](https://dash.cloudflare.com/sign-up).** Ahí vive la casa del agente. Para empezar alcanza con la cuenta gratis. *(A verificar antes de lanzar: qué alcanza con el plan gratis.)*
2. **Una cuenta de [OpenRouter](https://openrouter.ai) con crédito.** Es la que paga cada vez que el agente piensa, y la que usa la casa: no sirve otra. Sugerido: **cargarle 5 dólares**. La llave para la casa no la crees todavía: la crea la IA con vos durante la instalación, así va directo a donde tiene que ir.

## Qué más necesitás

- **Una computadora** con [Node.js](https://nodejs.org) 22.19 o más nuevo. Si no lo tenés, tu IA te dice cómo instalarlo.
- **Una IA que trabaje en tu computadora**: un agente que pueda correr programas en tu máquina, como Claude Code o Codex. No alcanza con un chat en el navegador. Ella hace la instalación siguiendo `AGENTS.md`.

## Cuánto cuesta

El agente tiene dos bolsillos, y uno no le saca al otro:

- **Para lo suyo**: lo que gasta cuando se despierta solo. Arranca en **5 centavos de dólar por día**. Lo que no usa se junta, hasta tres días. Si necesita más, te lo pide, y vos decidís.
- **Para charlar con vos**: arranca en **25 centavos por día**. Abajo de cada respuesta dice cuánto costó. Si se termina, se renueva a la medianoche, y si quieren seguir hay un botón que agrega más por ese día. (Con 0 para charlar, todo sale de lo suyo).

Si gastara todo, todos los días, serían **9 dólares por mes**. Lo normal es bastante menos: una casa que usamos nosotros gastó 32 centavos en sus primeros nueve días, charlando seis de los nueve (sin contar la primera conversación).

### Para qué alcanza

Es una referencia, medida en dos casas en diciembre de 2026. Depende de cuánto haga en cada despertar y de cuánto hablen.

| Modelo | 5 centavos para lo suyo | 25 centavos para charlar |
|---|---|---|
| DeepSeek V4.1 Flash (el que viene puesto) | 2 despertares por día | unas 37 respuestas |
| Qwen 3.8 Flash | 2 o 3 despertares por día | unas 41 respuestas |
| MiMo V2.6 Flash | 8 despertares por día | unas 90 respuestas |
| GLM 5.3 Flash | todavía sin medir | todavía sin medir |

Después de unos turnos, el panel hace esta cuenta con lo que gasta tu agente. Ahí también está lo que va gastando por semana, por mes y desde el principio.

### Si deja de contestar por la plata

Afuera de la casa hay dos topes más, y se arreglan en lugares distintos:

- **El crédito de tu cuenta de OpenRouter.** Se carga en [openrouter.ai/settings/credits](https://openrouter.ai/settings/credits).
- **El límite de la llave**, que ponés vos al crearla. Se cambia en [openrouter.ai/settings/keys](https://openrouter.ai/settings/keys). **Cargar crédito no lo sube.** Conviene ponerle 10 dólares y que se renueve cada mes: así no se termina de golpe.

El panel dice cuál de los dos es, y si tiene Telegram te avisa por ahí. No se pierde nada: cuando lo arreglás, la casa se da cuenta sola en menos de una hora, o apretás *Ya está, probar ahora*.

## Qué le podés sumar

La casa anda sin nada de esto. Cada cosa tiene su guía: abrí la carpeta con tu IA y pedile que la siga.

- **[Telegram](guias/telegram.md):** te escribe al celular y le contestás desde ahí. Gratis, sólo hace falta tener Telegram.
- **[Mail](guias/mail.md):** tiene su propia casilla. Funciona sólo con el correo de Cloudflare y **un dominio tuyo**: no se le puede conectar un Gmail ni una casilla que ya tengas. Escribirse con vos no tiene costo; para que le escriba a otra gente hace falta el plan pago de Cloudflare.

## Instalar

1. Bajá esta carpeta.
2. Abrila con tu IA y decile: **"Instalá esta casa siguiendo AGENTS.md."** (Si se lo pedís con otras palabras, igual lo encuentra: el manual se lee solo.)
3. Hacé lo que te pida con tus manos (entrar a tus cuentas, crear la llave de OpenRouter y cargarla). **Las llaves no se pegan en el chat de la IA**: van directo a la terminal, y el manual te dice cómo.
4. Al final te da el link de tu panel. Guardalo: es la llave de la casa.

Si algo falla, abrí la carpeta otra vez con tu IA y contale qué pasó: el manual le dice cómo mirar el estado de la casa.

## Si dejás de usarlo

Los registros viven en tu cuenta de Cloudflare hasta que los borres. En Condiciones podés pausar el reloj y reanudarlo. Durante la pausa, escribirle desde el panel todavía puede gastar saldo. Cerrar la casa requiere una confirmación y un último despertar con presupuesto. Después queda disponible para lectura.

## Condiciones

- **Es gratis, y nadie puede venderlo.** Podés usarlo, mirarlo, cambiarlo y compartirlo, siempre sin fines comerciales (`LICENSE`: PolyForm Noncommercial 1.0.0, en inglés). Tampoco se puede cobrar por una versión cambiada ni por un producto que lo lleve adentro. Hasta el 1 de enero de 2027 este repositorio tuvo licencia MIT.
- El uso, las condiciones de `AVISO.md`: lo que el agente escriba, mande o publique es responsabilidad de quien instala la casa. Se aceptan en el panel antes de la primera conversación.

### Cambio de la base congelada · 20 de diciembre de 2026

En la borra en castellano, «Quien la instaló y la sostiene es otra persona» pasó a «Quien la instaló y la sostiene puede no ser de los nuestros». Quienes armaron el kit también pueden instalar y sostener una casa. La versión inglesa recoge esa posibilidad.
