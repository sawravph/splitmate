# SplitMate prototype

A working mobile prototype of SplitMate. Everything is saved in the browser. There is no server.

## Run it

You need Node.js. In this folder:

```powershell
npm install
```

```powershell
npm run dev
```

Open http://localhost:5173. To try it on a phone on the same Wi-Fi, open the "Network" address the command prints.

## Two ways in

- **Log in** (any method) opens Arun's sample data, as designed.
- **Sign up** starts a new, empty account. Any made-up details work.

## Demo panel

Press **Shift + D** on a computer, or press and hold the status bar on a phone. Use it to:

- see the phone code
- answer payments, add expenses or send messages as a friend
- let an invited friend join, or make an invite link run out
- turn the network off
- switch to the story date (22 December 2026)
- reset all data

## What is simulated

- Google, Apple, text messages and email. Passwords are not saved.
- UPI. Copying the ID works, but no UPI app opens and no money moves.
- Invite links. They work only in the same browser.

## Added beyond the designs

Please review these. They reuse your existing components.

- **Start and join:** hints for missing or wrong details, a step to paste an invite link, "Make a new link" for an expired invite, and a "Start with a group" screen if you add an expense with no groups. Signing up again replaces the earlier new account. After you share an invite, three sample friends are invited and two join by themselves (you can turn this off in the demo panel).
- **Expenses:** you can also change who shares an expense when editing it, notes show on the expense page, and the repeat check has a general title for expenses that aren't groceries.
- **Payments:** the QR code is real and scannable, the QR screen offers "Copy UPI ID" above ₹2,000, and the history shows payments that didn't arrive.
- **Groups:** an empty group also has the settings gear. In groups you don't own, "…" beside a member explains who can remove people.
- **Messages:** short messages for "Your password is changed" and for being offline.

Small differences from single designs, because the app shows all the real data: Activity also lists November's payments (design 113), and payment history also lists Farhan's unchecked ₹400 (designs 98 and 99).

## Checks

| Command | What it checks |
|---|---|
| `npm test` | Money rules, including thousands of random splits |
| `npm run test:e2e` | Usability tasks, journeys, edge cases and accessibility (needs Google Chrome) |
| `node tests/visual/compare.mjs out` | Every design against the app (needs `npm run dev` running) |

`design-source/screen-map.md` lists where each of the 125 designs lives.
