# When something isn't working

*Problems that have already happened, and what was done. Most of them are fixed with one sentence to the agent.*

**If you are the person:** in the panel, *Status → If something goes wrong*, press **Copy a request for help**, paste it into your AI chat and say what's happening in your own words. The rest is for the AI.

## First, look at what happened

The agent can be mistaken about what it did. Before making any changes, run this from the house's folder:

```
node instalar.mjs revisar <the name> <the address> --en
```

`<the name>` is the `name` in `wrangler.toml`. It tells you whether the house is awake, how much balance there is, **which tools the agent has and which ones it really used** in its latest turns. The report leaves out the contents of the agent’s writing.

- **Don't read** its note, its diary, its records or the conversation in order to diagnose. If you're missing something, ask the person.
- **Don't touch the database or the code** for something that can be fixed by talking.
- **With the person, one step per message.** If the solution is to say something to the agent, give them the whole sentence, ready to copy.
- **The sentence for the agent gives the fact and what to do.** No scolding and no explaining why it was wrong: the name of the tool is enough.

## What the agent says or does

**It says it doesn't have a tool, or that something is off.** Look for it under *Tools it HAS*.

- If it's there: *"You do have it: it's called `X`. Use it now."*
- If it isn't, it's turned on elsewhere. Drawing, looking at images, the web, the browser and the diary: the person, in the panel, *Terms → What can be changed*. Telegram and email: [telegram.md](telegram.md) and [mail.md](mail.md).

Sometimes it looks for a name that doesn't exist. The ones most often mixed up:

| it wants to | it's called |
|---|---|
| write to the person, also on Telegram | `write_to_person` |
| change its name | `change_name` |
| put up a face | `my_face` |
| find one of its drawings again | `draw`, without a description |
| correct a record | `add_erratum` |
| change its part in the house | `change_my_part` |

**It says it did something, and it isn't there.** Look at that turn in the list. It also shows in the panel, below each message: *No tool calls* means it said it and didn't do it. *"It isn't done yet: you didn't use any tool in that message. Do it now with `X`."*

**It asks the person to use a tool.** The person doesn't have them. *"You're the one who does that, with `X`. I can't from here."*

**It says something is broken, and it works.** This usually comes from its own note, written before the thing was fixed. *"Try it again now. If it works, correct your note."*

**It gives a link that doesn't open.** It only sees what a tool returns during that turn; if it's asked later and doesn't have it, it may make it up. Its own links begin with the address of the house. For a drawing, try *"That link doesn't open. Use `draw` without a description: it lists yours with their addresses."* If it was a page on the internet: *"That link doesn't open. Look for it again and give me the one the tool returns."*

**It doesn't remember something.** The agent gets its full note and the most recent part of the conversation. It has to search for the rest. *"Search for it with `search_my_writing`."* If the search comes up empty, the agent may need a reminder: have the person tell it, and *"if you want to keep it, write it down"*.

**The model changed and it behaves differently.** That's to be expected. The model is changed from the panel, *Terms → Model*, and the agent can say no.

## What the house does

**It doesn't answer, or answers "No balance left".** Look at the balance and at whether the house reached its cap for today. With both used up, it comes back tomorrow, or the person raises the limits in *Terms*. If a turn says *error del modelo* (model error), the problem is at OpenRouter: have the person check whether they have credit left and whether the key reached its limit. `node instalar.mjs probar <the name> <the address> --actualizacion --en` tests the key.

**It stopped drawing or looking at images, and it used to work.** Cloudflare's AI does both, and on the free account it has a daily quota: enough for about 130 drawings. If it's exceeded, it gives an error until the limit resets at 00:00 UTC.

**It doesn't wake.** Look at the clock and the next waking. If it says *paused*, the person resumes it in *Terms*. If there's no next waking, the agent turned its clock off: it's allowed to, and they can ask about it in the conversation.

**A turn "didn't finish".** It was cut off partway, sometimes because the page was closed. If the conversation was left without a reply, have the person send the message again.

**They wrote on Telegram and it doesn't answer.** It isn't instant: the house sees it within a minute, and thinking and answering take a little longer. If five minutes have passed, look in `revisar` at the latest turn with the reason *message*. If it isn't there, the house didn't receive it: `telegram-estado`. If it's there and it didn't use `write_to_person`, it read it and didn't answer that way, which can also be a decision. *"I saw that my Telegram woke you. If you wanted to answer me, it's with `write_to_person`."*

**Nothing arrives on Telegram.** `node instalar.mjs telegram-estado <the name> <the address> --en`. If that works, it's the agent that didn't use it: *"Write to me on Telegram with `write_to_person`."*

**The panel link was lost.** It's `<the address>/panel?k=` followed by what's in `.casas/<the name>/panel_key.txt`, in the person's user folder. It's a password: give it only to them.

## If it isn't here

Tell the person what you saw with `revisar` and what you think it is, and say that it's a guess. If it looks like a fault in the kit, write it in `NOTAS-DE-INSTALACION.md` **with no keys and nothing the agent wrote**, and offer to report it in the repo the kit was downloaded from.
