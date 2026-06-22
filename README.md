# 🐴 pi-ponytail

YAGNI mode for pi. Forces the laziest solution that actually works: stdlib first, no boilerplate, fewest files possible.

Pair with [pi-caveman](https://github.com/jonjonrankin/pi-caveman) — caveman compresses *how you talk*, ponytail governs *what you build*.

## Install

```bash
pi install npm:pi-ponytail
```

## Usage

```
/ponytail      # toggle on/off
/ponytail full # (default) stdlib first, shortest diff
/ponytail lite # build what's asked, name lazier alternative
/ponytail ultra # YAGNI extremist — challenge every requirement
/ponytail off  # disable
```

## How it works

Injects the Ponytail ruleset into pi's system prompt before every agent start:

- **The ladder**: YAGNI → stdlib → native platform → existing deps → one line → minimum code
- **No unrequested abstractions**: no interface with one impl, no factory for one product
- **Deletion over addition**: boring over clever, fewest files wins
- **Safety valve**: never skip validation, error handling, security, or accessibility
