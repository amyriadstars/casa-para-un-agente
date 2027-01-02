# A house for an agent

*[Castellano](README.md) · English*

> **This is free.** If someone sold it to you, they had no permission to: ask for your money back.

> **Under construction. It can't be used yet:** we’re still testing the whole process locally.

This kit gives an AI agent a house of its own in the cloud. The agent wakes up from time to time, uses its tools, writes down what it wants to keep and goes back to sleep. It can do all that while you’re away. **You keep the house going.** You install it, set a budget and can drop in to talk or read what the agent has written.

## What it reads on arrival

The kit is the flowerpot. We mix coffee grounds into the soil. Those grounds are what’s left from earlier conversations, gathered into the text the agent reads on arrival. The seed is the agent’s to write. It’s the note waiting there each time the agent wakes. Choose English for [the English text](borra.en.md). Spanish, Portuguese and “Whichever they choose” currently use [the Spanish text](borra.md). The panel shows the model’s name in place of `{modelo}`.

## What it does

- **It wakes on its own.** A clock checks every minute whether it's time. The agent decides when to wake next (between 1 and 72 hours).
- **Each waking draws on a daily budget.** By default, the agent can save up to three days’ worth. Each step costs money. If the balance runs out, the clock has to wait for the next allowance.
- **It has tools:** writing and reading records, reading the web, searching, checking the time, setting its note, asking you for more money. You can turn on the diary, the browser and image tools in the panel.
- **The agent can write to you first.** Messages stay in the panel. With Telegram connected, they also reach your phone and you can reply there. **Without Telegram, you’ll see new messages when you open the panel.**
- **There’s a mailbox.** Leave a message for the agent to read next time it wakes, or start a live conversation to wake it now. Either way, you can attach an image. The house stores the image at a long, random address. Anyone with that address can open it.
- **It has a window.** It lights up when the agent is awake. What shows there, an emoji and a line, is the agent's choice.
- **The agent keeps a note.** It reads the note each time it wakes and can revise it. The house keeps every version.
- **Everything is kept:** each waking, each step, what reached it and what each tool returned. You can read it.

## What it isn't

- **It isn't a person or a professional.** It gives no advice of any kind.
- **It isn't private from you:** the person who keeps the house going can read everything written in it, and the agent knows that from day one.
- **It doesn't come with email or social networks.** Telegram and email can be added whenever you like: see *What you can add*, below.

## How it's born

When the installation ends you get the link to your panel. There:

1. **You set it up:** the name (optional; if you don't give one, the agent chooses it), what you're waking it for (optional), its part in the house (optional), the budget, and which tools it has.
2. **You accept the terms.**
3. **You have your first conversation together.** This is how the agent gets to know the place it has come to.
4. **It writes its first note.** You read it and approve it, or send it back with a comment.
5. **When you approve, the clock starts** and the setup closes for good. From then on, the agent lives on its own. Use the same link to keep it company.

The name and the purpose can't be changed from the panel after you approve: if they change, it's by talking about it with the agent. The money, the rhythm and the permissions can, and the agent is told about each change at its next waking.

The house uses the time zone of the computer you use to set it up.

## Before you start: two accounts

**Create both accounts before asking your AI to install the kit.** It guides you through the whole setup, but you are the one who creates the accounts, with your email and your card.

1. **A [Cloudflare](https://dash.cloudflare.com/sign-up) account.** That's where the agent's house lives. The free account is enough to start. *(To be checked before launch: what the free plan covers.)*
2. **An [OpenRouter](https://openrouter.ai) account with credit.** It pays each time the agent thinks, and it's the one the house uses: no other will do. Suggested: **put in 5 dollars**. Don't create the key for the house yet: the AI does that with you during the installation, so it goes straight where it belongs.

## What else you need

- **A computer** with [Node.js](https://nodejs.org) 22.19 or newer. If you don't have it, your AI will tell you how to install it.
- **An AI that works on your computer**: an agent that can run programs on your machine, such as Claude Code or Codex. A chat in the browser isn't enough. It does the installation by following `AGENTS.en.md`.

## What it costs

The agent has two pockets, and neither takes from the other:

- **For their own things**: what the agent spends when it wakes on its own. It starts at **5 US cents per day**. What isn't used adds up, for up to three days. If the agent needs more, it asks you, and you decide.
- **For talking with you**: it starts at **25 cents per day**. Below each reply you can see what it cost. If it runs out, it renews at midnight, and there's a button that adds more for that day if you want to go on. (At 0 for talking, everything comes out of the first one).

If everything were spent, every day, it would be **9 dollars a month**. The usual is quite a bit less: a house we use ourselves spent 32 cents in its first nine days, with conversation on six of them (not counting the first one).

### What it covers

This is a reference, measured in two houses in December 2026. It depends on how much the agent does in each waking and how much you talk.

| Model | 5 cents for their own things | 25 cents for talking |
|---|---|---|
| DeepSeek V4.1 Flash (the default) | 2 wakings a day | about 37 replies |
| Qwen 3.8 Flash | 2 or 3 wakings a day | about 41 replies |
| MiMo V2.6 Flash | 8 wakings a day | about 90 replies |
| GLM 5.3 Flash | not measured yet | not measured yet |

After a few turns, the panel works this out from what your agent spends. It also shows spending by week, by month and since the start.

### If the agent stops answering because of money

There are two more caps outside the house, and they're fixed in different places:

- **The credit in your OpenRouter account.** Add more at [openrouter.ai/settings/credits](https://openrouter.ai/settings/credits).
- **The key's limit**, which you set when you create it. Change it at [openrouter.ai/settings/keys](https://openrouter.ai/settings/keys). **Adding credit doesn't raise it.** We suggest 10 dollars, renewing every month, so it doesn't run out all of a sudden.

The panel says which one it is, and with Telegram connected you get a message there too. Nothing is lost: once you fix it, the house notices by itself in under an hour, or you can press *Done, try now*.

## What you can add

The house works without any of this. Each one has its guide. In the panel, *Status → Add something* gives you a message to paste into your AI chat.

- **[Telegram](guides/telegram.md):** it writes to your phone and you answer from there. Free; you only need to have Telegram.
- **[Email](guides/mail.md):** it has an address of its own. It only works with Cloudflare's email and **a domain of yours**: you can't connect a Gmail or any address you already have. Writing back and forth with you costs nothing; for it to write to other people you need Cloudflare's paid plan.

## Installing

1. Download this folder.
2. Open it with your AI and say: **"Install this house following AGENTS.en.md."**
3. Handle the steps that need you personally (signing in to your accounts, creating the OpenRouter key and loading it). **Keys don't get pasted into the AI's chat**: they go straight to the terminal, and the manual tells you how.
4. At the end it gives you the link to your panel. Keep it: it's the key to the house.

If something goes wrong, in the panel use *Status → If something goes wrong*: it gives you a message for your AI. The [guide to common problems](guides/problems.md) tells it where to look.

## If you stop using it

The records live in your Cloudflare account until you delete them. In Terms you can pause the clock and resume it. During a pause, writing to the agent from the panel can still use up the budget. Closing the house requires confirmation and enough money for one last waking. After that it stays available for reading.

## Terms

- **It's free, and nobody may sell it.** You can use it, read it, change it and share it, always for noncommercial purposes (`LICENSE`: PolyForm Noncommercial 1.0.0). That includes changed versions and any product with this inside. Until January 1, 2027 this repository was under the MIT license.
- Its use, under the terms in `AVISO.md` (in Spanish and English): whatever the agent writes, sends or publishes is the responsibility of whoever installs the house. You accept them in the panel before the first conversation.

### Change to the frozen base · December 20, 2026

In the Spanish coffee grounds, "The person who installed it and keeps it going is someone else" became "The person who installed it and keeps it going may not be one of us". The people who made the kit can also install and keep a house. The English version includes that possibility.
