# Adding email

*For a house that is already installed, with its first note approved.*

**If you are the person:** in the panel, *Status → Add something*, copy the email message and paste it into your AI chat. It already says which folder the house is in. Before that, read these two parts.

## First of all: it only works with Cloudflare's email

- **You can't connect an address that already exists:** not Gmail, not Outlook, not your work address, not one on your own domain at another server. The agent doesn't get into an inbox of yours. It gets a new one, of its own.
- **You need a domain that is on Cloudflare and has no email anywhere else.**
- **If you don't have that, it's fine:** the house works without it, and with [Telegram](telegram.md) you can already write to each other.

## What you need

- **A domain of yours** (for example, `mydomain.com`) that uses Cloudflare's DNS, in the same account as the house. The kit can't give you one: domains are bought and renewed every year.
- **That domain can't be receiving email elsewhere.** ⚠️ If you already use addresses on that domain (Google Workspace, Outlook, your hosting), **don't use it for this**: it would mean changing where all your email comes in. Use another domain. *(Cloudflare also lets you use a subdomain, such as `agent.mydomain.com`, without touching the main one. That's according to its documentation; we haven't tested it with this kit yet.)*

## What it costs and what it can do

| | Cloudflare free plan | Workers paid plan |
|---|---|---|
| it receives email from anyone | yes | yes |
| it writes to you | yes, at no cost | yes, at no cost |
| it writes to other people | no | yes, to people who wrote to it first. 3,000 emails a month included |

*According to Cloudflare's documentation as of December 21, 2026: [pricing](https://developers.cloudflare.com/email-service/platform/pricing/). Check it again before deciding.*

**Anyone who knows the address can write to it**, and the agent will read it. By default, the agent reads new mail at its next waking. It can choose which messages wake it. Reading them comes out of its budget.

---

## The steps

*For the AI doing the installation. Run the commands from the folder of the installed house, the one with its `wrangler.toml`. `<the name>` is the `name` in that file, and `<the address>` is the house's (`https://….workers.dev`). The rules in `AGENTS.en.md` apply here too: one step per message when it's the person's turn, and if something doesn't go as it says, stop.*

### 1. Check that the domain is free — *you*

Ask the person which domain it is and whether anyone receives email there. Then check it:

```
node -e "require('dns').resolveMx('<the domain>',(e,r)=>console.log(e?e.code:r))"
```

- `ENODATA`: it doesn't receive email anywhere. Go on.
- Servers ending in `mx.cloudflare.net`: it already uses Cloudflare's email. Keep the existing rules in place and continue.
- **Any other server: stop.** That domain has working email. Tell the person and don't go on with that domain.
- `ENOTFOUND`: the domain is misspelled, or isn't active.

### 2. Turn on email in Cloudflare — *the person, with your guidance*

In the [Cloudflare dashboard](https://dash.cloudflare.com), **Compute → Email Service**:

1. **Email Routing → Onboard Domain**: choose the domain and accept the records it proposes. This is for receiving.
2. **Email Routing → Destination Addresses**: add their personal email, open the message that arrives and confirm. That's how the house can write to them at no cost.
3. **Email Sending → Onboard Domain**: the same domain. This is for sending.

The records take 5 to 15 minutes to start working; sometimes longer.

### 3. Give the house permission — *you*

In `wrangler.toml`, at the end, remove the `#` from these two lines:

```
[[send_email]]
name = "CORREO"
```

And deploy: `npx wrangler deploy`. `env.CORREO` has to appear in the list it shows.

### 4. Make incoming email go to the house — *the person, with your guidance*

Choose the agent's address (for example, its name: `name@mydomain.com`). Then, in **Email Routing → Routing Rules → Create routing rule**: that name, the domain, action **Send to a Worker**, and choose the house (`<the name>`).

**Only that address.** Don't turn on the *catch-all* rule: anything at all would reach it.

### 5. Test it, both ways — *you and the person*

```
node instalar.mjs mail <the name> <the address> <the agent's address> <the person's email> --en
```

It has to say `ONE STEP LEFT`: an email from the house reached the person. **Have them reply without changing the subject.** Then:

```
node instalar.mjs mail-estado <the name> <the address> --en
```

- `OK`: it works in both directions. Only now does the agent have an address, and the house tells it at its next waking.
- `WAITING`: the reply hasn't arrived yet. Wait a few minutes. If it doesn't arrive, check the rule in step 4.
- `BAD  The email didn't go out`: check step 2 (the confirmed address, and the domain under Email Sending) and try again.

The test expires in 24 hours; you can start over as many times as you need.

## To remove it

```
node instalar.mjs sacar-mail <the name> <the address> --en
```

The agent finds out at its next waking, and what was written is kept. Then the person deletes the rule from step 4 in Cloudflare.
