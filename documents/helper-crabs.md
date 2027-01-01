# Helper Crabs

One crab works through a list from top to bottom. With helpers, several crabs read at the same time and the main crab puts the answer together.

## Turn It On

**Settings**, **How it works**, **Let it call helper crabs**. It is off by default, because it uses several times more of your model.

| Setting | Meaning |
|---|---|
| Helpers at the same time | 1 to 5, normally 3 |
| Steps per helper | How long each one may work |
| Model for helpers | A cheaper model of the same provider saves the most. Leave it empty to use your usual model |

It is not available with **Ask every time** or with Ollama.

## Use It

Just ask, in your own words:

```
Compare the price and battery life of these four headphones, use helper crabs.
```

Crab may also decide on its own to call helpers when a job has separate parts.

The card in the chat shows what each crab is doing: working and at which step, finished, stopped early or failed, with the reason.

## How They Work Together

- Each helper has its own background tab. Your tab is left alone.
- Helpers write notes with a quote from the page. Crab checks that the quote really is on that page and marks the ones it could not find.
- They can send each other short messages, and the main crab can give a finished or failed helper more to do.
- While they work you can ask how it is going, or add something.

## What Helpers Cannot Do

Helpers only read. They cannot press buttons on a page, fill in forms, download files, or open sign-in, bank and payment pages. Anything that changes something is done by the main crab, with your usual permission settings. So helpers do not make a job faster that is only clicking, such as a quiz.

Opening an address can still have an effect on a badly built site, and helpers use your logins like any other tab. Do not point them at pages where that would hurt.
