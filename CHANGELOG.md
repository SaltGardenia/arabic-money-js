# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added

- Opt-in `notation: "compact"` for `formatMoney`, abbreviating large amounts
  with the Arabic scale words ألف / مليون / مليار while keeping exact
  minor-unit rounding.

## [0.1.0] - 2026-12-27

### Added

- Initial release.
- Exact money handling in integer minor units: `money`, `moneyFromAmount`,
  `toMinorUnits`, `fromMinorUnits`, `minorToDecimalString`, with six rounding
  modes and a safe-integer guard.
- `formatMoney` / `parseMoney` for EGP, SAR, AED and USD with western and
  eastern (Arabic-Indic) digits, Arabic separators and accounting negatives.
- Arithmetic that refuses currency mismatches: `addMoney`, `subtractMoney`,
  `negateMoney`, `compareMoney`, `equalsMoney`, `isZero`, `sumMoney`,
  `multiplyMoney`, `divideMoney`, and lossless `splitMoney` / `allocateMoney`.
- `normalizeDigits` / `convertDigits` helpers.
- Dual ESM/CJS builds with matching TypeScript declarations for both, zero
  runtime dependencies, Node >= 18.
