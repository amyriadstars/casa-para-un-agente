# AGENTS.en.md — how to install this house

*For the AI doing the installation. If you are a person, read `README.en.md`. This is the English version of `AGENTS.md`: follow one or the other, not both. Add `--en` to every `instalar.mjs` command so that it speaks English.*

The person can read the coffee grounds (the text the agent receives on arrival) in the panel. If they ask for the text, show them the file for their installation according to `inicio.idioma`: [English](borra.en.md) for `en`, and [Spanish](borra.md) for `es`, `pt` or `elige`. The panel replaces `{modelo}` with the model in use. If they haven't chosen a language yet, offer both links.

## First things first, before answering anything

If the person opened this folder with you, **you have one task: installing the house by following this manual, in order, step by step.** They may ask in any words ("guide me", "I want to make an agent", a link to the kit's page): this is what they mean.

- **Don't summarise the kit or tell them about later steps.** Go to step 1 and move forward one at a time.
- **Don't ask them anything about the agent**: not what it will be called, not what they want it for, not what they'd like it to do. **Don't suggest anything or give examples.** They choose all of that by themselves, in their panel, at the end of the installation, and your suggestions can shape the agent’s starting conditions. If they ask you about it, tell them it's chosen in the panel and go on with the step you're on.
- **Under construction:** the kit can't be used yet, because it's still being tested. If the person hasn't told you that they're testing it on purpose, tell them so in one line and ask whether to go on. If they say yes, go on.
- **Where this folder is, before installing anything.** If it's inside a folder that syncs with the cloud (OneDrive, Dropbox, iCloud, Google Drive; on Windows, **Desktop and Documents often belong to OneDrive**), suggest moving it to an ordinary folder, for example `C:\houses\` on Windows or `~/houses/` on Mac and Linux, and move it yourself if they say yes. The installation adds about 15,000 files and more than 200 MB that have no reason to go up to their cloud. Then keep working from the new folder.
- **The two accounts, before step 1.** Ask whether they already have **a Cloudflare account** and **an OpenRouter account with credit** (the README asks for them before they bring you the kit). If one is missing, tell them which and where to create it, and wait until they come back with both: don't start the installation halfway. They create the accounts; you guide them through everything else.

You’ll install a house for an autonomous agent in the person’s Cloudflare account. **You don't know this house and there's nobody to ask about it**: everything you need is here. At the end, the person receives the link to their panel, and does everything else from there (the name, the setup, the first conversation). **You don't configure the agent or talk to it.**

## Rules

1. **Keys don't go through the chat.** The person loads the OpenRouter key in their own terminal. You generate the other two, and they go straight to a file and to `wrangler secret put`: never write them in your reply.
2. **Run every command from this folder** (the one with `wrangler.toml`). Never use `--prefix`, `--config` or `cd` to another folder with wrangler: if the person already has other houses or workers, wrangler can pick up the wrong configuration and overwrite another service.
3. **Don't touch** `borra.md`, `borra.en.md`, `herramientas.md`, `herramientas.en.md`, `src/`, `panel/`, `schema.sql` or `instalar.mjs`. They are the house. The only thing you edit is `wrangler.toml` (two lines, below).
4. **If a step doesn't go as it says here, stop.** Don't improvise a fix: write down in `NOTAS-DE-INSTALACION.md` (in this folder) the step, the command, the actual output and the expected result, and tell the person. If you find the fix, write that down too. **Every time you step outside this manual, it goes in that file**: that's how the manual gets corrected.
5. **When it's the person's turn to do something, one step per message.** They may not know any of these names: before each step, one line saying what it is and what it's for; the direct link or the whole command, never a bare name for them to look up; and what they'll see when it works. Wait for them to tell you it's done before giving them the next one.

## What you need, and what the computer needs

- **You have to be able to run commands on the person's computer** (a terminal). If you are a chat AI without a terminal, you can't install this house: tell the person so.
- **Node.js 22.19 or newer.** Check: `node --version`. If it isn't there, or it's older, have the person install the LTS version from nodejs.org.
- **Dependencies:** `npm install` in this folder. It has to finish without errors (version warnings don't matter). It also installs Wrangler, Cloudflare's program, in the exact version this house was tested with: `npx wrangler --version` has to say `4.176.0`. **Don't update it** even if it suggests that.
- **Nothing else.** The commands in this manual work the same on Windows, Mac and Linux. What other guides do with `curl`, redirections or `openssl`, here `instalar.mjs` does with Node, because those things change from one terminal to another.

## The steps

### 1. Cloudflare — *the person and you*

**They need to have the account already**: the README asks for it before they bring you the kit. If they don't, stop here and tell them to create it at https://dash.cloudflare.com/sign-up (free, with their email), and to come back when they can sign in. **You don't create accounts.** Once they have it, you run:

```
npx wrangler login
```

It opens the browser; the person accepts. Check: `npx wrangler whoami` shows their email and account. **If they have more than one account**, ask which one the house goes in and note the account id: you'll need it if wrangler asks.

### 2. The name of the house — *you, with the person*

Ask them for a short name for the house, in lowercase, with no spaces or accents (e.g. `house-of-something`). **It isn't the agent's name**: it's the one in the web address. In `wrangler.toml` change:

- `name = "kit-casa-prueba"` → `name = "<the name>"`
- `database_name = "kit_casa_prueba"` → `database_name = "<the name with _ instead of ->"`

First check that the name doesn't already exist in their account: `npx wrangler deployments list --name <the name>` has to give an error saying it doesn't exist. If it exists, choose another: **never overwrite an existing Worker**.

### 3. The database — *you*

```
npx wrangler d1 create <database_name>
```

It returns a `database_id`. Put it in `wrangler.toml`, in place of `PONER-EL-ID-DE-LA-BASE`. Then:

```
npx wrangler d1 execute <database_name> --remote --file schema.sql
```

Check: it finishes without errors. It can be run twice without breaking anything.

### 4. The house's two keys — *you*

```
node instalar.mjs llaves <the name> --en
```

It creates two random keys in a folder **outside this one**, `.casas/<the name>/` inside the person's user folder, and loads them as secrets. Check: it ends with `Done`. If it's interrupted, it can be run again: it doesn't change keys that already exist.

- `CASA_KEY` is the administration key: you use it (or the AI that maintains the house later) to look at the house and fix it. The person doesn't need it.
- `CHARLA_KEY` goes inside the panel's link. Whoever has that link can enter the house.

If `secret put` says the worker doesn't exist and offers to create it, accept.

### 5. OpenRouter — *the person, with your guidance*

**They need to have the account with credit already** (the README suggests putting in 5 dollars). If they don't, stop here: have them create it at openrouter.ai, add credit, and come back. **You don't create accounts or add credit.** With the account ready, guide them to do this with their own hands:

1. Go to https://openrouter.ai/settings/keys with their account.
2. Create a new key **with a spending limit** (suggested: 10 dollars, **renewing every month**: *monthly*). That limit is the ceiling for everything: if it's reached, the agent doesn't think until it renews or they raise it. **Tell them this, in these words or similar:** the key and the account have separate caps, and adding credit to the account doesn't raise the key's limit. If the agent ever stops answering, the panel says which of the two it is.
3. Not copy it yet: the command below will tell them when.

Then **they run this in their own terminal** (not in yours: they can't type there), from this folder:

```
node instalar.mjs openrouter <the name> --en
```

**First it waits:** it tells them to go to OpenRouter, copy the key and press Enter again. Whatever they type or paste there doesn't show; if they paste the key instead of just pressing Enter, that works too. *(If they copied it earlier, the clipboard would hold the command, which they copied in order to paste it.)* Then it reads the key from the clipboard without showing it, says so if what was copied isn't a key, says how many characters it read, **tests it against OpenRouter** (whether it's recognised and what limit it has), and only then saves it in the house. It has to end in `OK`. **You don't see it or ask for it.**

- Give them the whole command, with the line to get into the folder first (on Windows: `Set-Location -LiteralPath '<the path of this folder>'`).
- **Don't give them `npx wrangler secret put` to run:** on Windows, PowerShell often blocks `npx`, and even when it works it shows a single asterisk and doesn't say whether the key arrived. `node` isn't blocked.
- If it says `NO LIMIT`, have them put a limit on the key, on OpenRouter's keys page, before going on.

### 6. Deploying the house — *you*

```
npx wrangler deploy
```

It returns the address: `https://<the name>.<subdomain>.workers.dev`. Note it down. Then:

```
node instalar.mjs probar <the name> <the address> --en
```

It has to give five `OK`: the house answers, admin without a key says no, admin with the key answers, **the clock is off** (the house is installed asleep, and doesn't wake until the person approves the first note), and **the OpenRouter key works**, with its limit. (A house that was just deployed can take a minute to answer: if the first one says `BAD`, wait and try again before writing it down.)

### 7. Telegram, so the agent can reach them — *the person and you, optional*

Without this, what the agent writes stays in the panel and the person sees it only when they open it. Explain it that way and ask if they want it. If they say yes, follow [guides/telegram.md](guides/telegram.md) and come back here. If not, skip this step: that same guide works any other day.

### 8. The panel link — *you, for the person*

`<the address>/panel?k=<what's in panel_key.txt>`

**This is the only time you show a key**, because the link is theirs. Tell them to keep it the way they'd keep a password, that everything begins there, and that if they lose it, the key is in `.casas/<the name>/panel_key.txt`, in their user folder. The panel opens in the language of their browser, and can be switched.

If you wrote anything in `NOTAS-DE-INSTALACION.md`, tell them what.

### At the end — *you, for the person*

- **Tell them what was left for later**, if they postponed something (for example Telegram), and that there's no hurry: it can be done any day.
- **Tell them how to come back:** in the panel, *Status → Add something* has a message to copy to their AI, with the folder already in it (`probar` noted it down). They shouldn't delete or move this folder; if they move it, run `probar` again from the new one, with `--actualizacion`.

**Throughout the installation:** when a step can be left for later without the house being broken (Telegram is the only one today), say it like this when you get to it: *"you can do this now or later"*. What can't be postponed, don't offer as optional.

## If it was interrupted halfway

Look at what state it's in, in this order, and go on from the first one missing:

| check | if it's missing, go back to step |
|---|---|
| `npx wrangler whoami` shows the account | 1 |
| `wrangler.toml` has a different `name` and a real `database_id` | 2 and 3 |
| `npx wrangler d1 list` shows the database | 3 |
| `npx wrangler d1 execute <database_name> --remote --command "SELECT v FROM config WHERE k = 'reloj'"` returns `apagado` (if it gives a table error, the schema is missing: the second half of step 3) | 3 |
| the user's `.casas/<the name>/` folder has the two keys | 4 |
| `npx wrangler secret list` shows all three | 4 and 5 |
| `node instalar.mjs probar … --en` gives five OK | 6 |
| if the person wanted Telegram: the bot's greeting reached them | 7 |

## Common errors

- **`wrangler` asks to log in again:** go back to step 1.
- **`d1 execute` says it can't find the database:** the `database_name` in `wrangler.toml` isn't the same as the one you created, or the `database_id` is missing.
- **`deploy` fails because of the browser (`[browser]`) or the AI (`[ai]`):** the account may not have them enabled. Write it in the notes and ask the person before removing anything.
- **The clock doesn't appear in Cloudflare's dashboard:** it appears only after the first `deploy`.

## Once it's installed

If the person asks you for help with the house again:

- **If something isn't working, or the agent says it can't do something it should be able to,** start with [guides/problems.md](guides/problems.md).
- **To see its state:** `npx wrangler tail` shows live what the house does. For what the agent did, without reading what it wrote, `node instalar.mjs revisar <the name> <the address> --en`.
- **Don't touch** the database once it has data (don't run a different schema again), or the agent's note, or its records.
- **Limits, budget and permissions are changed from the panel**, by the person. Don't change them through the database or admin unless they ask you to.
- **To add something**, each thing has its guide: [Telegram](guides/telegram.md) and [email](guides/mail.md). Anything without a guide is a separate job, and the agent has to be told that it has it.

## How to update the house

To update an existing installation with the permission of the person responsible, use this section instead of repeating the setup. Keep the previous folder so you can go back, and ask them to let any conversation or waking in progress finish.

1. From the installed folder, check with `npx wrangler whoami`, `npx wrangler d1 list` and `npx wrangler deployments list` the account, the name of the Worker, its version and the database. Note the state of the clock, the address and whether the house has opened. If you have doubts about the account or the database, stop. Never copy keys to the chat.
2. Download the new version from the same repo into another folder and unzip it. Keep the new wrangler.toml file and carry over the real values of name, database_name and database_id, and the account's own settings. Compare the bindings. Don't copy development files or turn on MODELO_FALSO. Don't regenerate secrets.
3. Open the new folder as the working directory. From it run `npm ci`, check the account and the identifiers again, and run `npx wrangler secret list`. Save a copy of the database outside the repo, somewhere private, with `npx wrangler d1 export <database_name> --remote --output <private-path.sql>`. Don't go on if it fails.
4. Apply `npx wrangler d1 execute <database_name> --remote --file schema.sql`. This version adds tables and uses INSERT OR IGNORE for the initial values. If there's any error, stop before deploying.
5. Run `npx wrangler deploy` and check that the address matches. Run `node instalar.mjs probar <name> <address> --actualizacion --en`. Expect six OK, including the schema and the check of the OpenRouter key. Check in the panel that the previous state was kept, without starting conversations. If it fails, write down the step with no keys or private content. To go back to the previous code with permission, use the version you noted and keep the updated database.
