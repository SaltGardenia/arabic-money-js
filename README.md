# arabic-money-js

Zero-dependency TypeScript library to **format and parse money amounts in
Arabic-speaking contexts** — Egyptian pounds, Saudi riyals, UAE dirhams and
US dollars — with western (`0123`) or eastern Arabic-Indic (`٠١٢٣`) digits,
Arabic thousands/decimal separators (`٬` / `٫`), and exact integer
minor-unit arithmetic (no floating-point money bugs).

```bash
npm install @mohmad-dev/arabic-money-js
```

Works in Node ≥ 18 and browsers, as ESM or CommonJS, with full TypeScript
types. No runtime dependencies.

## Core idea: integer minor units

Amounts are stored as an integer count of minor units — piastres (قرش),
halalas (هللة), fils (فلس) or cents — never as a float:

```ts
import { money, formatMoney } from "@mohmad-dev/arabic-money-js";

const price = money(123456, "EGP"); // 1,234.56 EGP
formatMoney(price); // "1,234.56 ج.م."
```

Converting a decimal amount rounds **exactly** (via decimal-string parsing,
not `amount * 100`), so the classic float trap disappears:

```ts
import { toMinorUnits, moneyFromAmount } from "@mohmad-dev/arabic-money-js";

toMinorUnits(1.005); // 101  (Math.round(1.005 * 100) === 100)
toMinorUnits("١٢٫٣٤"); // 1234
moneyFromAmount(12.34, "SAR"); // { minorUnits: 1234, currency: "SAR" }
```

## Formatting

```ts
import { formatMoney, money } from "@mohmad-dev/arabic-money-js";

formatMoney(123456, { currency: "EGP" }); // "1,234.56 ج.م."
formatMoney(123456, { currency: "EGP", digits: "eastern" }); // "١٬٢٣٤٫٥٦ ج.م."
formatMoney(123456, { currency: "USD" }); // "$1,234.56"
formatMoney(money(1200, "SAR"), { showFraction: "auto" }); // "12 ر.س."
formatMoney(-123456, { currency: "AED", accounting: true }); // "(1,234.56 د.إ.)"
formatMoney(123456, { currency: "EGP", currencyDisplay: "code" }); // "1,234.56 EGP"
formatMoney(123456, { currency: "EGP", currencyDisplay: "name" }); // "1,234.56 جنيه مصري"
formatMoney(123456, { currency: "EGP", showFraction: "never" }); // "1,235 ج.م."
```

Options: `digits` (`"western"` | `"eastern"`), `currencyDisplay`
(`"symbol"` | `"code"` | `"name"` | `"none"`), `fractionDigits` (0–6),
`showFraction` (`"always"` | `"auto"` | `"never"`), `rounding`,
`useGrouping`, `thousandsSeparator`, `decimalSeparator`, `symbolPosition`,
`accounting`, `notation`.

### Compact notation

`notation: "compact"` is opt-in and abbreviates large amounts with the Arabic
scale words ألف / مليون / مليار; default output is unchanged:

```ts
formatMoney(123456, { currency: "EGP", notation: "compact" }); // "1.2 ألف ج.م."
formatMoney(123456, {
  currency: "EGP", notation: "compact", digits: "eastern",
}); // "١٫٢ ألف ج.م."
formatMoney(1_000_000, { currency: "EGP", notation: "compact" }); // "10 ألف ج.م."
formatMoney(-123456, { currency: "EGP", notation: "compact" }); // "-1.2 ألف ج.م."
```

Rules: below 1,000 major units the exact amount is shown, dropping all-zero
piastres (`999` minor units → `"9.99"`, `1,000` → `"10"`). From 1,000 up, the
value uses the largest unit that keeps it at least 1 and is rounded to one
decimal with `rounding` (default half-up, ties away from zero); a zero
fraction is dropped. Rounding never produces `"1,000 ألف"`: `999,999.99` EGP
becomes `"1 مليون"`.

## Parsing

`parseMoney` accepts symbols, ISO codes and Arabic currency names, in either
digit system, including minor-unit phrases. It returns `null` for anything
that is not exactly one amount instead of guessing:

```ts
import { parseMoney } from "@mohmad-dev/arabic-money-js";

parseMoney("1,234.56 ج.م."); // { minorUnits: 123456, currency: "EGP" }
parseMoney("١٬٢٣٤٫٥٦ جنيه"); // { minorUnits: 123456, currency: "EGP" }
parseMoney("12 جنيه و25 قرش"); // { minorUnits: 1225, currency: "EGP" }
parseMoney("25 قرش"); // { minorUnits: 25, currency: "EGP" }
parseMoney("$1,234.56"); // { minorUnits: 123456, currency: "USD" }
parseMoney("500 ريال سعودي"); // { minorUnits: 50000, currency: "SAR" }
parseMoney("(50.00) SAR"); // { minorUnits: -5000, currency: "SAR" }
parseMoney("12.5"); // { minorUnits: 1250, currency: "EGP" } (default currency)
parseMoney("12.5", { defaultCurrency: "AED" }); // { minorUnits: 1250, currency: "AED" }
parseMoney("not money"); // null
parseMoney("12,34 EGP"); // null — invalid grouping is rejected, not guessed
```

Extra fraction digits are rounded exactly (`"1.005 EGP"` → 101 piastres with
the default half-up rule; pass `{ rounding: "down" }` etc. to change it).

## Arithmetic

All operations are exact in minor units and refuse to mix currencies
silently — convert explicitly first if you need to:

```ts
import {
  money, addMoney, multiplyMoney, splitMoney, allocateMoney,
} from "@mohmad-dev/arabic-money-js";

addMoney(money(10000, "EGP"), money(250, "EGP")); // 10250 (102.50 EGP)
multiplyMoney(money(10000, "EGP"), "0.14"); // 1400 — 14% VAT on 100 EGP
splitMoney(money(100, "EGP"), 3); // [34, 33, 33] piastres — nothing lost
allocateMoney(money(10000, "EGP"), [70, 30]); // [7000, 3000]
```

Also available: `subtractMoney`, `divideMoney`, `negateMoney`,
`compareMoney`, `equalsMoney`, `isZero`, `sumMoney`.

## API summary

| Function | Purpose |
| --- | --- |
| `money(minorUnits, currency)` | Create a validated, frozen `Money` |
| `moneyFromAmount(amount, currency, options?)` | Decimal amount → `Money` |
| `toMinorUnits(amount, options?)` | Decimal amount → integer minor units |
| `fromMinorUnits(minorUnits)` | Minor units → major-unit number |
| `minorToDecimalString(minorUnits, fractionDigits?)` | Exact decimal string |
| `formatMoney(moneyOrMinorUnits, options?)` | Display string |
| `parseMoney(text, options?)` | String → `Money \| null` |
| `addMoney` / `subtractMoney` / `sumMoney` | Same-currency addition |
| `multiplyMoney` / `divideMoney` | Exact decimal factor/divisor |
| `splitMoney(money, parts)` | Equal shares, remainder distributed |
| `allocateMoney(money, ratios)` | Proportional shares (largest remainder) |
| `compareMoney` / `equalsMoney` / `isZero` / `negateMoney` | Comparisons |
| `convertDigits(text, to)` / `normalizeDigits(text)` | Digit-system conversion |
| `CURRENCIES` | Metadata for EGP, SAR, AED, USD |

Rounding modes everywhere: `"half-up"` (default, half away from zero),
`"half-even"`, `"down"`, `"up"`, `"floor"`, `"ceil"`.

## Limitations

- Currencies: EGP, SAR, AED, USD (all with 2 fraction digits). No exchange
  rates or cross-currency conversion — that is deliberately out of scope.
- Amounts must fit in a safe integer of minor units
  (±9,007,199,254,740,991), i.e. about ±90 trillion major units.
- Amounts written as Arabic words ("خمسة جنيه") are not parsed.
- A comma is always a thousands separator, never a decimal comma;
  ambiguous input like `"12,34"` is rejected rather than guessed.

## Development

```bash
npm install
npm run typecheck
npm test   # builds ESM + CJS, then runs the node:test suite
```

## License

MIT © Mohamed Ahmed Marai Omar
