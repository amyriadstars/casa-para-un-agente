# Adding Telegram

*It can be done during the installation or any other day. It takes a few minutes and costs nothing.*

**If you are the person:** in the panel, *Status → Add something*, copy the Telegram message and paste it into your AI chat. It already says which folder the house is in. The rest is for the AI.

**What changes:** what the agent writes to you with `write_to_person` reaches your phone, as well as staying in the panel. And you can write to it there whenever you like: it answers in the same chat, and everything also stays in the panel conversation.

**Before you start:** run the commands from the folder of the installed house, the one with its `wrangler.toml`. `<the name>` is the `name` in that file, and `<the address>` is the house's (`https://….workers.dev`).

### How to guide them

They may never have heard of BotFather or opened a terminal. So:

- **One step per message.** Give them one, wait until they tell you it's done, and only then the next. Don't send them the whole list.
- **Before each step, one line saying what it is and what it's for.**
- **The shortest way, straight off:** the link to tap or the whole command to copy. Never a bare name they'd have to look up.
- **Tell them what they'll see** when it works, so they know they can go on.

### The steps

**1. Open BotFather** — *the person*. Explain it more or less like this: *"For your agent to write to you on Telegram, it needs a bot account. BotFather creates them: it's Telegram's official bot for making bots, it's free, and you talk to it like any other contact."* Give them both links and let them use whichever suits them:

- if they have the Telegram app, on the computer or the phone: https://t.me/BotFather
- if not, from the browser (it asks them to sign in with their account): https://web.telegram.org/k/#@BotFather

They should see a chat called **BotFather**, with a verified tick, and a *Start* button at the bottom. Have them press it.

**2. Create the bot** — *the person*. In that chat they type `/newbot` and send it. BotFather asks two questions, and it's best to tell them one at a time:

- **the name**, which is what they'll see in their chat list: suggest the agent's name;
- **the username**, which must be unique across Telegram and has to end in `bot`: suggest one made from the name and a number. If BotFather answers that it's taken, have them try another.

When it works, BotFather sends a long message that begins with *"Done!"* and contains a key: numbers, a colon and many letters. **Tell them to leave it there, not to copy it yet and never to paste it into the chat:** whoever has that key controls the bot.

**3. Save the key** — *the person, in their terminal*. Explain why there: that way the key goes straight to their house and you never see it. Tell them how to open it (on Windows: Windows key, type `PowerShell`, Enter; on Mac: Cmd+Space, type `Terminal`, Enter) and give them the full commands, ready to paste:

```
cd "<the path of this folder>"
node instalar.mjs telegram-llave <the name> --en
```

**First it waits:** only when the command asks do they go back to the chat with BotFather, copy the key (tapping it copies it) and press Enter in the terminal. The command tests it against Telegram, tells them the bot's name and saves it. It has to end in `OK`.

**4. Ask for the code** — *you*:

```
node instalar.mjs telegram <the name> <the address> --en
```

The first time it gives `ONE STEP LEFT` with a code (`casa-` and eight letters and numbers) and the bot's username. **That code you do show them**: it isn't a key, it works only once and expires in 30 minutes. That's how the house knows the chat belongs to the person, and not to anyone else who wrote to the bot.

**5. Send the code** — *the person*. Give them the link to their bot, `https://t.me/<the bot's username, without the @>`. Have them press *Start* and send the code, on its own, with nothing else. The bot doesn't answer yet: that's normal.

**6. Finish** — *you*: the same command from step 4 again. It has to give `OK`, and a greeting from the bot reaches the person. Ask whether they saw it, and tell them what changed: from now on they can write to each other there, and it's the same conversation as in the panel. Have them try it: send a *hello* and see it answer, almost always in under a minute.

### If something doesn't work

- `WAITING`: the code hasn't reached the bot yet. If it expired, add `--nuevo` at the end to ask for another.
- `HALFWAY`: it's connected, but the greeting didn't go out. **Don't ask the person to write to the bot as a test**: run `node instalar.mjs telegram-estado <the name> <the address> --en`, which looks at Telegram's technical log and sends the person a test message from the house. (Until the house opens, what the person writes to the bot doesn't reach the agent: the bot answers that it hasn't opened yet.)
- `BAD`: it's disconnected. Read the error, write it down and run it again from step 4.

To disconnect it later: `node instalar.mjs sacar-telegram <the name> <the address> --en`.
