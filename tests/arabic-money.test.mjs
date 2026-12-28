import assert from "node:assert/strict";
import { describe, test } from "node:test";

import {
  addMoney,
  allocateMoney,
  compareMoney,
  convertDigits,
  divideMoney,
  equalsMoney,
  formatMoney,
  fromMinorUnits,
  isZero,
  minorToDecimalString,
  money,
  moneyFromAmount,
  multiplyMoney,
  negateMoney,
  normalizeDigits,
  parseMoney,
  splitMoney,
  subtractMoney,
  sumMoney,
  toMinorUnits,
} from "../dist/esm/index.js";

describe("toMinorUnits — exact decimal rounding", () => {
  test("converts major units to integer minor units", () => {
    assert.equal(toMinorUnits(12.34), 1234);
    assert.equal(toMinorUnits("12.34"), 1234);
    assert.equal(toMinorUnits(0), 0);
    assert.equal(toMinorUnits(-0.01), -1);
    assert.equal(toMinorUnits("1,234.56"), 123456);
    assert.equal(toMinorUnits("١٢٫٣٤"), 1234);
  });

  test("does not suffer float error: 1.005 -> 101, 2.675 -> 268", () => {
    // Math.round(1.005 * 100) === 100 in plain JS.
    assert.equal(toMinorUnits(1.005), 101);
    assert.equal(toMinorUnits(2.675), 268);
    assert.equal(toMinorUnits("1.004"), 100);
    assert.equal(toMinorUnits(-1.005), -101); // half away from zero
  });

  test("supports rounding modes", () => {
    assert.equal(toMinorUnits("1.005", "half-even"), 100);
    assert.equal(toMinorUnits("1.015", "half-even"), 102);
    assert.equal(toMinorUnits("1.009", "down"), 100);
    assert.equal(toMinorUnits("-1.009", "down"), -100);
    assert.equal(toMinorUnits("1.001", "up"), 101);
    assert.equal(toMinorUnits("-1.001", "floor"), -101);
    assert.equal(toMinorUnits("-1.009", "ceil"), -100);
  });

  test("rejects invalid amounts", () => {
    assert.throws(() => toMinorUnits(Number.NaN), RangeError);
    assert.throws(() => toMinorUnits(Number.POSITIVE_INFINITY), RangeError);
    assert.throws(() => toMinorUnits("12 EGP"), RangeError);
    assert.throws(() => toMinorUnits("1,5"), RangeError); // ambiguous grouping
    assert.throws(() => toMinorUnits("99999999999999999999"), RangeError);
  });
});

describe("money / conversions", () => {
  test("money() validates and freezes", () => {
    const value = money(123456, "EGP");
    assert.deepEqual(value, { minorUnits: 123456, currency: "EGP" });
    assert.ok(Object.isFrozen(value));
    assert.throws(() => money(12.5, "EGP"), RangeError);
    assert.throws(() => money(100, "GBP"), RangeError);
  });

  test("moneyFromAmount / fromMinorUnits / minorToDecimalString", () => {
    assert.deepEqual(moneyFromAmount(12.34, "SAR"), money(1234, "SAR"));
    assert.equal(fromMinorUnits(123456), 1234.56);
    assert.equal(minorToDecimalString(123456), "1234.56");
    assert.equal(minorToDecimalString(-5), "-0.05");
    assert.equal(minorToDecimalString(123456, 0), "1235");
    assert.equal(minorToDecimalString(123450, 3), "1234.500");
  });
});

describe("formatMoney", () => {
  test("formats each currency with its symbol", () => {
    assert.equal(formatMoney(123456, { currency: "EGP" }), "1,234.56 ج.م.");
    assert.equal(formatMoney(123456, { currency: "SAR" }), "1,234.56 ر.س.");
    assert.equal(formatMoney(123456, { currency: "AED" }), "1,234.56 د.إ.");
    assert.equal(formatMoney(123456, { currency: "USD" }), "$1,234.56");
    assert.equal(formatMoney(money(123456, "EGP")), "1,234.56 ج.م.");
    assert.equal(formatMoney(0, { currency: "EGP" }), "0.00 ج.م.");
    assert.equal(formatMoney(5, { currency: "EGP" }), "0.05 ج.م.");
    assert.equal(
      formatMoney(123456789, { currency: "EGP" }),
      "1,234,567.89 ج.م.",
    );
  });

  test("eastern digits use Arabic thousands/decimal separators", () => {
    assert.equal(
      formatMoney(123456, { currency: "EGP", digits: "eastern" }),
      "١٬٢٣٤٫٥٦ ج.م.",
    );
    assert.equal(
      formatMoney(-123456, { currency: "SAR", digits: "eastern" }),
      "-١٬٢٣٤٫٥٦ ر.س.",
    );
  });

  test("negatives and accounting style", () => {
    assert.equal(formatMoney(-123456, { currency: "EGP" }), "-1,234.56 ج.م.");
    assert.equal(formatMoney(-123456, { currency: "USD" }), "-$1,234.56");
    assert.equal(
      formatMoney(-123456, { currency: "EGP", accounting: true }),
      "(1,234.56 ج.م.)",
    );
  });

  test("currency display variants", () => {
    assert.equal(
      formatMoney(123456, { currency: "EGP", currencyDisplay: "code" }),
      "1,234.56 EGP",
    );
    assert.equal(
      formatMoney(123456, { currency: "EGP", currencyDisplay: "name" }),
      "1,234.56 جنيه مصري",
    );
    assert.equal(
      formatMoney(123456, { currency: "EGP", currencyDisplay: "none" }),
      "1,234.56",
    );
    assert.equal(
      formatMoney(123456, { currency: "USD", symbolPosition: "after" }),
      "1,234.56 $",
    );
  });

  test("fraction options", () => {
    assert.equal(
      formatMoney(1200, { currency: "SAR", showFraction: "auto" }),
      "12 ر.س.",
    );
    assert.equal(
      formatMoney(1250, { currency: "SAR", showFraction: "auto" }),
      "12.50 ر.س.",
    );
    assert.equal(
      formatMoney(123456, { currency: "EGP", showFraction: "never" }),
      "1,235 ج.م.",
    );
    assert.equal(
      formatMoney(123456, { currency: "EGP", fractionDigits: 0, rounding: "down" }),
      "1,234 ج.م.",
    );
    assert.equal(
      formatMoney(123456, { currency: "EGP", fractionDigits: 3 }),
      "1,234.560 ج.م.",
    );
    assert.throws(
      () => formatMoney(100, { currency: "EGP", fractionDigits: 7 }),
      RangeError,
    );
  });

  test("grouping can be disabled or customized", () => {
    assert.equal(
      formatMoney(123456, { currency: "EGP", useGrouping: false }),
      "1234.56 ج.م.",
    );
    assert.equal(
      formatMoney(123456, {
        currency: "EGP",
        thousandsSeparator: " ",
        decimalSeparator: ",",
      }),
      "1 234,56 ج.م.",
    );
  });

  test("rejects a currency that contradicts the Money value", () => {
    assert.throws(
      () => formatMoney(money(100, "EGP"), { currency: "USD" }),
      TypeError,
    );
  });
});

describe("formatMoney compact notation", () => {
  test("is opt-in and leaves standard output unchanged", () => {
    assert.equal(formatMoney(123456, { currency: "EGP" }), "1,234.56 ج.م.");
    assert.equal(
      formatMoney(123456, { currency: "EGP", notation: "standard" }),
      "1,234.56 ج.م.",
    );
  });

  test("keeps exact piastres below 1,000 major units", () => {
    assert.equal(
      formatMoney(999, { currency: "EGP", notation: "compact" }),
      "9.99 ج.م.",
    );
    assert.equal(
      formatMoney(1_000, { currency: "EGP", notation: "compact" }),
      "10 ج.م.",
    );
    assert.equal(
      formatMoney(5, { currency: "EGP", notation: "compact" }),
      "0.05 ج.م.",
    );
  });

  test("scales at 1,000 / 1,000,000 major-unit boundaries", () => {
    assert.equal(
      formatMoney(100_000, { currency: "EGP", notation: "compact" }),
      "1 ألف ج.م.",
    );
    assert.equal(
      formatMoney(1_000_000, { currency: "EGP", notation: "compact" }),
      "10 ألف ج.م.",
    );
    assert.equal(
      formatMoney(100_000_000, { currency: "EGP", notation: "compact" }),
      "1 مليون ج.م.",
    );
  });

  test("rounds 999,949 minor units up to 10 ألف", () => {
    assert.equal(
      formatMoney(999_949, { currency: "EGP", notation: "compact" }),
      "10 ألف ج.م.",
    );
    // 999,999.99 EGP would round to 1,000 ألف, so it promotes to مليون.
    assert.equal(
      formatMoney(99_999_999, {
        currency: "EGP",
        notation: "compact",
      }),
      "1 مليون ج.م.",
    );
  });

  test("supports negatives and accounting style", () => {
    assert.equal(
      formatMoney(-123_456, { currency: "EGP", notation: "compact" }),
      "-1.2 ألف ج.م.",
    );
    assert.equal(
      formatMoney(-999_949, { currency: "EGP", notation: "compact" }),
      "-10 ألف ج.م.",
    );
    assert.equal(
      formatMoney(-123_456, {
        currency: "EGP",
        notation: "compact",
        accounting: true,
      }),
      "(1.2 ألف ج.م.)",
    );
  });

  test("works with eastern digits and every currency display", () => {
    assert.equal(
      formatMoney(123_456, {
        currency: "EGP",
        notation: "compact",
        digits: "eastern",
      }),
      "١٫٢ ألف ج.م.",
    );
    assert.equal(
      formatMoney(1_000_000, {
        currency: "EGP",
        notation: "compact",
        digits: "eastern",
      }),
      "١٠ ألف ج.م.",
    );
    assert.equal(
      formatMoney(1_234_560, { currency: "USD", notation: "compact" }),
      "$12.3 ألف",
    );
    assert.equal(
      formatMoney(1_234_560, {
        currency: "EGP",
        notation: "compact",
        currencyDisplay: "code",
      }),
      "12.3 ألف EGP",
    );
    assert.equal(
      formatMoney(1_234_560, {
        currency: "EGP",
        notation: "compact",
        currencyDisplay: "none",
      }),
      "12.3 ألف",
    );
  });

  test("honours the rounding mode at the one-decimal boundary", () => {
    // 10,550 EGP is exactly 10.55 ألف.
    assert.equal(
      formatMoney(1_055_000, { currency: "EGP", notation: "compact" }),
      "10.6 ألف ج.م.",
    );
    assert.equal(
      formatMoney(1_055_000, {
        currency: "EGP",
        notation: "compact",
        rounding: "down",
      }),
      "10.5 ألف ج.م.",
    );
    // 10,450 EGP is 10.45 ألف; half-even keeps the even tenth (10.4).
    assert.equal(
      formatMoney(1_045_000, {
        currency: "EGP",
        notation: "compact",
        rounding: "half-even",
      }),
      "10.4 ألف ج.م.",
    );
  });

  test("groups very large values while capped at مليار", () => {
    assert.equal(
      formatMoney(150_000_000_000_000, {
        currency: "EGP",
        notation: "compact",
        currencyDisplay: "none",
      }),
      "1,500 مليار",
    );
  });
});

describe("parseMoney", () => {
  test("parses symbols, codes and Arabic names", () => {
    assert.deepEqual(parseMoney("1,234.56 ج.م."), money(123456, "EGP"));
    assert.deepEqual(parseMoney("EGP 1,234.56"), money(123456, "EGP"));
    assert.deepEqual(parseMoney("1234.56 جنيه"), money(123456, "EGP"));
    assert.deepEqual(parseMoney("1234.56 جنيه مصري"), money(123456, "EGP"));
    assert.deepEqual(parseMoney("500 ر.س."), money(50000, "SAR"));
    assert.deepEqual(parseMoney("500 ريال سعودي"), money(50000, "SAR"));
    assert.deepEqual(parseMoney("250.75 د.إ."), money(25075, "AED"));
    assert.deepEqual(parseMoney("250 درهم"), money(25000, "AED"));
    assert.deepEqual(parseMoney("$1,234.56"), money(123456, "USD"));
    assert.deepEqual(parseMoney("99.99 USD"), money(9999, "USD"));
    assert.deepEqual(parseMoney("99 دولار"), money(9900, "USD"));
  });

  test("parses eastern digits and Arabic separators", () => {
    assert.deepEqual(parseMoney("١٬٢٣٤٫٥٦ جنيه"), money(123456, "EGP"));
    assert.deepEqual(parseMoney("٥٠٠ ر.س"), money(50000, "SAR"));
    assert.deepEqual(parseMoney("۱۲٫۵۰ درهم"), money(1250, "AED")); // extended digits
    assert.deepEqual(parseMoney("١٢٣٤"), money(123400, "EGP"));
  });

  test("parses minor-unit phrases", () => {
    assert.deepEqual(parseMoney("25 قرش"), money(25, "EGP"));
    assert.deepEqual(parseMoney("12 جنيه و25 قرش"), money(1225, "EGP"));
    assert.deepEqual(parseMoney("١٢ جنيه و ٢٥ قرشًا"), money(1225, "EGP"));
    assert.deepEqual(parseMoney("50 هللة"), money(50, "SAR"));
    assert.deepEqual(parseMoney("3 ريال و50 هللة"), money(350, "SAR"));
    assert.deepEqual(parseMoney("75 فلس"), money(75, "AED"));
    assert.deepEqual(parseMoney("99 سنت"), money(99, "USD"));
  });

  test("signs, parentheses and defaults", () => {
    assert.deepEqual(parseMoney("-50.25 ج.م"), money(-5025, "EGP"));
    assert.deepEqual(parseMoney("(50.00) SAR"), money(-5000, "SAR"));
    assert.deepEqual(parseMoney("(50.00 SAR)"), money(-5000, "SAR"));
    assert.deepEqual(parseMoney("SAR (50.00)"), money(-5000, "SAR"));
    assert.deepEqual(parseMoney("+12.5"), money(1250, "EGP"));
    assert.deepEqual(
      parseMoney("12.5", { defaultCurrency: "AED" }),
      money(1250, "AED"),
    );
    assert.deepEqual(parseMoney("1 234.56 EGP"), money(123456, "EGP"));
  });

  test("rounds extra fraction digits exactly", () => {
    assert.deepEqual(parseMoney("1.005 EGP"), money(101, "EGP"));
    assert.deepEqual(
      parseMoney("1.005 EGP", { rounding: "down" }),
      money(100, "EGP"),
    );
    assert.deepEqual(parseMoney("12.5 جنيه"), money(1250, "EGP"));
  });

  test("round-trips with formatMoney", () => {
    for (const currency of ["EGP", "SAR", "AED", "USD"]) {
      for (const digits of ["western", "eastern"]) {
        const original = money(-1234567, currency);
        assert.deepEqual(
          parseMoney(formatMoney(original, { digits })),
          original,
        );
      }
    }
  });

  test("returns null for non-money input", () => {
    for (const bad of [
      "",
      "   ",
      "not money",
      "جنيه",
      "1.2.3 EGP",
      "12,34 EGP", // invalid grouping, not guessed as a decimal comma
      "12 EGP USD", // two currencies
      "12 جنيه و25 هللة", // major/minor currency mismatch
      "12.50 جنيه و25 قرش", // fraction plus minor phrase double-counts
      "sale 50", // "le" inside a word is not the EGP alias
      "--50 EGP",
      "50%",
      "1e3 EGP",
    ]) {
      assert.equal(parseMoney(bad), null, JSON.stringify(bad));
    }
    assert.equal(parseMoney(42), null);
    assert.equal(parseMoney(null), null);
  });
});

describe("arithmetic", () => {
  test("add / subtract / negate / compare / equals / isZero / sum", () => {
    const a = money(123456, "EGP");
    const b = money(44, "EGP");
    assert.deepEqual(addMoney(a, b), money(123500, "EGP"));
    assert.deepEqual(subtractMoney(a, b), money(123412, "EGP"));
    assert.deepEqual(negateMoney(a), money(-123456, "EGP"));
    assert.equal(compareMoney(a, b), 1);
    assert.equal(compareMoney(b, a), -1);
    assert.equal(compareMoney(a, money(123456, "EGP")), 0);
    assert.ok(equalsMoney(a, money(123456, "EGP")));
    assert.ok(!equalsMoney(a, money(123456, "USD")));
    assert.ok(isZero(money(0, "SAR")));
    assert.deepEqual(sumMoney([a, b, money(500, "EGP")]), money(124000, "EGP"));
    assert.deepEqual(sumMoney([], "AED"), money(0, "AED"));
    assert.throws(() => sumMoney([]), TypeError);
  });

  test("refuses to mix currencies silently", () => {
    assert.throws(
      () => addMoney(money(100, "EGP"), money(100, "USD")),
      TypeError,
    );
    assert.throws(
      () => compareMoney(money(100, "EGP"), money(100, "SAR")),
      TypeError,
    );
  });

  test("multiply / divide with exact decimal factors", () => {
    // 14% VAT on 100.00 EGP.
    assert.deepEqual(
      multiplyMoney(money(10000, "EGP"), "0.14"),
      money(1400, "EGP"),
    );
    assert.deepEqual(multiplyMoney(money(333, "EGP"), 3), money(999, "EGP"));
    assert.deepEqual(
      multiplyMoney(money(101, "EGP"), "0.5"),
      money(51, "EGP"), // 50.5 rounds half-up
    );
    assert.deepEqual(divideMoney(money(10000, "EGP"), 3), money(3333, "EGP"));
    assert.deepEqual(
      divideMoney(money(-100, "EGP"), 3, "floor"),
      money(-34, "EGP"),
    );
    assert.throws(() => divideMoney(money(100, "EGP"), 0), RangeError);
  });

  test("splitMoney loses no minor units", () => {
    assert.deepEqual(
      splitMoney(money(100, "EGP"), 3).map((m) => m.minorUnits),
      [34, 33, 33],
    );
    assert.deepEqual(
      splitMoney(money(-100, "EGP"), 3).map((m) => m.minorUnits),
      [-34, -33, -33],
    );
    assert.deepEqual(
      splitMoney(money(1000, "SAR"), 4).map((m) => m.minorUnits),
      [250, 250, 250, 250],
    );
    assert.throws(() => splitMoney(money(100, "EGP"), 0), RangeError);
  });

  test("allocateMoney uses largest remainders and sums exactly", () => {
    assert.deepEqual(
      allocateMoney(money(100, "EGP"), [1, 1, 1]).map((m) => m.minorUnits),
      [34, 33, 33],
    );
    assert.deepEqual(
      allocateMoney(money(10000, "EGP"), [70, 30]).map((m) => m.minorUnits),
      [7000, 3000],
    );
    const shares = allocateMoney(money(999, "AED"), [1, 2, 3, 0]);
    assert.equal(
      shares.reduce((acc, m) => acc + m.minorUnits, 0),
      999,
    );
    assert.equal(shares[3].minorUnits, 0);
    assert.throws(() => allocateMoney(money(100, "EGP"), [0, 0]), RangeError);
    assert.throws(() => allocateMoney(money(100, "EGP"), []), RangeError);
  });
});

describe("digit conversion", () => {
  test("normalizeDigits and convertDigits", () => {
    assert.equal(normalizeDigits("١٢٣٤٥٦٧٨٩٠"), "1234567890");
    assert.equal(normalizeDigits("۱۲۳"), "123");
    assert.equal(convertDigits("Order 123", "eastern"), "Order ١٢٣");
    assert.equal(convertDigits("طلب ١٢٣", "western"), "طلب 123");
  });
});
