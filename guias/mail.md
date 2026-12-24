# Sumarle mail

*Para una casa que ya está instalada y con la primera nota aprobada.*

**Si sos la persona:** en el panel, *Estado → Sumarle algo*, copiá el mensaje de mail y pegáselo a tu IA. Ya dice en qué carpeta está la casa. Antes, leé estas dos partes.

## Antes que nada: funciona sólo con el correo de Cloudflare

- **No se puede conectar una casilla que ya existe:** ni de Gmail, ni de Outlook, ni la de tu trabajo, ni la de tu propio dominio en otro servidor. El agente no entra a un correo tuyo. Recibe uno nuevo, suyo.
- **Hace falta un dominio que esté en Cloudflare y que no tenga mail en otro lado.**
- **Si no tenés eso, no pasa nada:** la casa anda igual, y con [Telegram](telegram.md) ya se escriben con vos.

## Qué hace falta

- **Un dominio tuyo** (por ejemplo, `midominio.com`) que use los DNS de Cloudflare, en la misma cuenta donde está la casa. El kit no puede darte uno: los dominios se compran y se renuevan cada año.
- **Que ese dominio no reciba mail en otro lado.** ⚠️ Si ya usás direcciones con ese dominio (Google Workspace, Outlook, tu hosting), **no lo uses para esto**: habría que cambiar por dónde entra todo tu correo. Usá otro dominio. *(Cloudflare también permite usar un subdominio, como `agente.midominio.com`, sin tocar el dominio principal. Según su documentación; con este kit todavía no lo probamos.)*

## Qué cuesta y qué puede hacer

| | plan gratis de Cloudflare | plan pago de Workers |
|---|---|---|
| le llegan mails de cualquiera | sí | sí |
| te escribe a vos | sí, sin costo | sí, sin costo |
| le escribe a otra gente | no | sí, a quien le escribió primero. 3.000 mails por mes incluidos |

*Según la documentación de Cloudflare al 21 de diciembre de 2026: [precios](https://developers.cloudflare.com/email-service/platform/pricing/). Miralo de nuevo antes de decidir.*

**Cualquiera que sepa la dirección le puede escribir**, y él lo va a leer. Los mails no lo despiertan, salvo que él lo elija: los encuentra en su próximo despertar. Leerlos sale de su presupuesto.

---

## Los pasos

*Para la IA que instala. Corré los comandos desde la carpeta de la casa instalada, la que tiene su `wrangler.toml`. `<el nombre>` es el `name` de ese archivo, y `<la dirección>` es la de la casa (`https://….workers.dev`). Las reglas de `AGENTS.md` valen acá también: si algo no sale como dice, pará.*

### 1. Mirar que el dominio esté libre — *vos*

Preguntale a la persona qué dominio es y si alguien recibe mail ahí. Después comprobalo:

```
node -e "require('dns').resolveMx('<el dominio>',(e,r)=>console.log(e?e.code:r))"
```

- `ENODATA`: no recibe mail en ningún lado. Seguí.
- Servidores que terminan en `mx.cloudflare.net`: ya usa el correo de Cloudflare. Seguí, sin tocar las reglas que ya existan.
- **Cualquier otro servidor: pará.** Ese dominio tiene correo andando. Decíselo a la persona y no sigas con ese dominio.
- `ENOTFOUND`: el dominio está mal escrito, o no está activo.

### 2. Prender el correo en Cloudflare — *la persona, con tu guía*

En el [panel de Cloudflare](https://dash.cloudflare.com), **Compute → Email Service**:

1. **Email Routing → Onboard Domain**: elegir el dominio y aceptar los registros que propone. Es para recibir.
2. **Email Routing → Destination Addresses**: agregar su mail personal, abrir el mensaje que le llega y confirmar. Así la casa le puede escribir sin costo.
3. **Email Sending → Onboard Domain**: el mismo dominio. Es para mandar.

Los registros tardan entre 5 y 15 minutos en andar; a veces, más.

### 3. Darle permiso a la casa — *vos*

En `wrangler.toml`, al final, sacale el `#` a estas dos líneas:

```
[[send_email]]
name = "CORREO"
```

Y publicá: `npx wrangler deploy`. En la lista que muestra tiene que aparecer `env.CORREO`.

### 4. Que lo que llega vaya a la casa — *la persona, con tu guía*

Elijan la casilla del agente (por ejemplo, su nombre: `nombre@midominio.com`). Después, en **Email Routing → Routing Rules → Create routing rule**: ese nombre, el dominio, acción **Send to a Worker**, y elegir la casa (`<el nombre>`).

**Sólo esa dirección.** No prendas la regla que atrapa todo (*catch-all*): le llegaría cualquier cosa.

### 5. Probarlo, ida y vuelta — *vos y la persona*

```
node instalar.mjs mail <el nombre> <la dirección> <casilla del agente> <mail de la persona>
```

Tiene que decir `FALTA UN PASO`: a la persona le llegó un mail de la casa. **Que lo conteste sin cambiarle el asunto.** Después:

```
node instalar.mjs mail-estado <el nombre> <la dirección>
```

- `OK`: anda en las dos direcciones. Recién ahora el agente tiene casilla, y la casa se lo cuenta en su próximo despertar.
- `ESPERANDO`: la respuesta todavía no llegó. Esperá unos minutos. Si no llega, revisá la regla del paso 4.
- `MAL  El mail no salió`: revisá el paso 2 (la dirección confirmada y el dominio en Email Sending) y volvé a probar.

La prueba vence en 24 horas; se puede empezar de nuevo las veces que haga falta.

## Para sacarlo

```
node instalar.mjs sacar-mail <el nombre> <la dirección>
```

El agente se entera en su próximo despertar, y lo que se escribió queda guardado. Después, la persona borra la regla del paso 4 en Cloudflare.
