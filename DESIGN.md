# Paisa Mahal: flow design

The app answers three questions in this order: how much can I spend today, where is my money, what is coming up. Everything else is secondary.

## Screens

| Tab | Id | Purpose |
| --- | --- | --- |
| Aaj | `home` | Hero number, one-tap chips, account strip, today's entries |
| Kharche | `entries` | Month list, filter, tap to edit |
| Paisa | `paisa` | Accounts, salary status, total breakdown |
| Bills | `bills` | Rent, EMI, bills, SIP, card bills |
| Aur | `more` | Udhaar, Aage (health and projection), Compare, What-if, Setup |

Phone: bottom bar with the five tabs and a floating add button. Desktop: add form in the left column, same tabs.

## User paths

1. First run: Aaj shows the Shuruaat checklist (accounts, salary and goal, fixed bills). It disappears when income is set.
2. Repeat expense: chip on Aaj, one tap, Undo toast. Chips come from the user's own entries of the last 60 days (same note and amount at least twice).
3. New expense: add button, amount, note (category is guessed), Add. Account is the main spending account, date is today. "Aur" opens the full category list, account chips and date.
4. Wrong entry: Kharche, tap the row, change amount, date, category or account, or delete. Undo for both.
5. Salary day: Paisa, salary card. Nothing is added until the user says so.
6. Check today: Aaj hero is spendable money after card bill, remaining bills, SIP and udhaar. Second line is the per-day figure.
7. Udhaar: Aaj shows one row when something is late or due this month. It opens Udhaar under Aur.
8. Month end: Aur, Aage. Health score, stat cards, next month plan.

## Aaj by data state

| State | Hero | Extra |
| --- | --- | --- |
| No income, no accounts | none | Shuruaat checklist |
| Income, no accounts | Budget left this month | Button to add accounts |
| Accounts | Spendable money | Account strip, card bill row |
| Demo | Same as accounts | Chips open the sheet instead of adding |

## State model

One UI state owns navigation and the add sheet:

```
ui = { tab, sheet }              sheet = null | { n, prefill }
events: nav(tab) | openAdd(prefill) | closeAdd
```

- `nav` also closes the sheet, so the sheet can never stay open across screens.
- `openAdd` bumps `n`; the form is keyed by `n`, so every open starts from the given prefill.
- Emitters: tab bar and menu rows (nav), add button and chips in demo (openAdd), form submit, Escape, backdrop and close button (closeAdd).
- Liveness: no event depends on a network or a timer. The sheet closes on any of the three exits.

Data state is unchanged (`reducer.js`). One-tap chips call the same `addTx` action as the form.

## Code layout

- `lib/ui.js`: pure `uiReducer`.
- `lib/quick.js`: pure `quickList(data)` and `topCats(data)`.
- `panels/HomePanel.jsx`: Aaj.
- `components/AddForm.jsx`: amount first, progressive disclosure.
- `panels/ProjectionPanel.jsx`: renders Hud and StatsRow on top.
- `App.jsx`: owns `ui`, passes `tab`, `setTab`, `openAdd`, `closeAdd` through context.

## Failure cases

- Chip category or account was deleted: chip falls back to the main account and the category stays.
- Demo mode: a chip must not silently replace the example data, so it opens the sheet.
- No accounts: the form hides account chips and entries carry no account.
- Savings account is never the default source.

## Checks

- `tests/ui.test.js`: nav closes the sheet, openAdd carries prefill, closeAdd is idempotent.
- `tests/quick.test.js`: chips need two uses, ignore auto entries and old entries, rank by count.
- Journey script: repeat expense takes one tap, new expense at most three, first screen shows hero and chips.
