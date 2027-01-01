![SplitMate: split the bill, keep the friend. Three screens from the app.](docs/cover.png)

# SplitMate

[![Checks](https://github.com/sawravph/splitmate/actions/workflows/checks.yml/badge.svg)](https://github.com/sawravph/splitmate/actions/workflows/checks.yml)

SplitMate helps friends, flatmates and travel groups share costs without awkward conversations. This is a working mobile prototype, built from 125 designed screens.

It's a concept project, not a real payment service. Everything is saved in the browser, and no money moves.

## Screens

| Dashboard | Group | Balances | Settle up |
|:---:|:---:|:---:|:---:|
| <img src="docs/screenshots/dashboard.png" width="200" alt="Dashboard: you are owed 1,200 rupees and you owe 650"> | <img src="docs/screenshots/group.png" width="200" alt="Flat 4B group with its photo, balance and expenses"> | <img src="docs/screenshots/balances.png" width="200" alt="Balances in Flat 4B, showing who is owed and who owes"> | <img src="docs/screenshots/settle-up.png" width="200" alt="Settle up: who pays whom in each group"> |

| Welcome | Add expense | Review split | Pay with UPI |
|:---:|:---:|:---:|:---:|
| <img src="docs/screenshots/welcome.png" width="200" alt="Welcome screen: Split the bill. Keep the friend."> | <img src="docs/screenshots/add-expense.png" width="200" alt="Adding 1,000 rupees of cooking gas"> | <img src="docs/screenshots/review-split.png" width="200" alt="Reviewing an equal split of 250 rupees each"> | <img src="docs/screenshots/pay-with-upi.png" width="200" alt="Steps for paying a friend in a UPI app"> |

## What you can do

- **Share costs:** create groups, invite friends, and split equally, by amount or by percent.
- **See where you stand:** who owes whom, in every group, always calculated from the expenses and payments.
- **Settle up:** pay with your own UPI app, or record a payment. A payment counts only when the person receiving it says it arrived.
- **Fix mistakes:** edit or delete an expense and see how the balance changes first.
- **Keep in touch:** messages, quiet nudges, notifications and an activity history.

## Run it

You need [Node.js](https://nodejs.org) 22.12 or newer.

```bash
npm install
npm run dev
```

Open http://localhost:5173. On a computer the app appears in a phone frame. To try it on a phone on the same Wi-Fi, open the "Network" address the command prints.

### Two ways in

- **Log in** (any method) opens Arun's sample data.
- **Sign up** starts a new, empty account. Any made-up details work.

### Demo panel

Friends aren't real in the prototype, so you can play their part. Press **Shift + D** on a computer, or press and hold the status bar on a phone. You can then:

- see the phone code
- answer payments, add expenses or send messages as a friend
- let an invited friend join, or make an invite link run out
- turn the network off
- switch to the story date (22 December 2026)
- reset all data

## What is simulated

- Google, Apple, text messages and email. Passwords are not saved.
- UPI. Copying the ID works, but no UPI app opens and no money moves. Don't pay with the QR code: the UPI IDs are made up.
- Invite links. They work only in the same browser.

## How it's built

React, TypeScript, Vite, React Router and Zustand, with plain CSS and design tokens.

| Folder | What's inside |
|---|---|
| `src/domain` | Money, splits and balances, with no screens involved |
| `src/store` | Saved data, sample data and every action |
| `src/components` | Buttons, sheets, rows, icons and navigation |
| `src/screens` | The screens |
| `src/demo` | The demo panel and pretend friends |
| `design-source` | The original designs, unpacked, and a [map of where each one lives](design-source/screen-map.md) |
| `tests` | Money rules, journeys, accessibility and design comparison |

Money is stored in whole paise. When an amount doesn't divide evenly, the spare paise go out one at a time, payer first.

## Checks

| Command | What it checks |
|---|---|
| `npm run typecheck` | Types |
| `npm test` | Money rules, including thousands of random splits |
| `npm run test:e2e` | Usability tasks, journeys, edge cases and accessibility (needs Google Chrome) |
| `npm run compare` | Every design against the app (needs `npm run dev` running) |

The first three run on GitHub after every push. `npm run screenshots` takes the pictures on this page again.

## Added beyond the designs

<details>
<summary>Parts the designs didn't cover, built from existing components</summary>

- **Start and join:** hints for missing or wrong details, a step to paste an invite link, "Make a new link" for an expired invite, and a "Start with a group" screen if you add an expense with no groups. Signing up again replaces the earlier new account. After you share an invite, three sample friends are invited and two join by themselves (you can turn this off in the demo panel).
- **Expenses:** you can also change who shares an expense when editing it, notes show on the expense page, and the repeat check has a general title for expenses that aren't groceries.
- **Payments:** the QR code is a real, scannable one, the QR screen offers "Copy UPI ID" above ₹2,000, and the history shows payments that didn't arrive.
- **Groups:** an empty group also has the settings gear. In groups you don't own, "…" beside a member explains who can remove people.
- **Messages:** short messages for "Your password is changed" and for being offline.

Activity also lists November's payments (design 113), and payment history also lists Farhan's unchecked ₹400 (designs 98 and 99), because the app shows all the real data.

</details>

## Not included

Tablet and desktop layouts, a server, and app store versions.

## Credits

- Typeface: [Figtree](https://github.com/erikdkennedy/figtree), [SIL Open Font License](licenses/Figtree-OFL.txt)
- Icons: [Lucide](https://lucide.dev), [ISC License](licenses/Lucide-ISC.txt)
- Characters: [Open Peeps](https://www.openpeeps.com) by Pablo Stanley, CC0
- Google, Apple, Google Pay, PhonePe, Paytm and BHIM names and logos belong to their owners. SplitMate isn't connected to them.

No licence is given for the rest of this project, so all rights are reserved.
