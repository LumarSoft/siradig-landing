# SiRADIG assistant · landing

Static landing page for the SiRADIG deductions assistant. "Borrador" is a working name and may change. Plain HTML, CSS and JavaScript: no framework, no build step, no external requests. The inner app lives in [siradig](https://github.com/LumarSoft/siradig).

## Run

```bash
npm start
```

Serves the folder at http://127.0.0.1:4173.

```bash
npm test
```

Runs the calculator tests. They reproduce the three worked cases of the phase 1 report and the published salary floors.

## Files

| File | What it holds |
|---|---|
| `index.html` | All the copy and structure |
| `styles.css` | All styles, mobile first |
| `js/tables-2026.js` | ARCA figures for the 2026 annual settlement, with sources |
| `js/calc.js` | The estimate, as pure functions |
| `js/page.js` | Calculator UI, the 170-box comparison, scroll reveal, waitlist form |
| `fonts/` | Archivo and Chivo Mono (SIL Open Font License), self-hosted |

## Switches

- **Launch state:** `data-state` on `<html>` in `index.html`. `prelaunch` shows the waitlist; `launched` shows the start button.
- **Price:** written once, in the pricing section of `index.html`.
- **Waitlist destination:** `data-endpoint` on the `#waitlist` form. It points to the inner app, which stores the emails and only accepts the address set in its `LANDING_ORIGIN` variable: if the landing moves to another domain, change it there too. "Salir de la lista" uses the same field and address to take an email off the list. While `data-endpoint` is empty the form stores nothing and says so.

## Before opening to the public

The page is online on Vercel, hidden from search engines and in `prelaunch` state.

- [ ] An accountant validates `js/tables-2026.js` and `js/calc.js`. Open points: education cap global or per child, the base of the 5% health-plan cap, and the interpolated contribution cap.
- [ ] Remove `<meta name="robots" content="noindex">` once the calculator is validated.
- [ ] Set the contact email (search for `class="pending"`).
- [ ] Create the legal pages linked from the footer (search for `data-pending`).
- [ ] Confirm the opening date and the price shown.
- [ ] Confirm "five fields per invoice" by logging into SiRADIG.
