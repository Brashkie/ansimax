# Ansimax — Development

[← Back to the README](../README.md)

---

## 🧪 Testing

```bash
npm test              # Run all 5,633 tests
npm run test:watch    # Watch mode
npm run test:coverage # Coverage report
```

Coverage (as of v1.15.2):

| Metric | Score |
|---|:-:|
| **Statements** | 100% |
| **Branches** | ~97% |
| **Functions** | 100% |
| **Lines** | 100% |
| **Total tests** | **5,633** |
| **Test suites** | 80 |
| **CI matrix** | Node 18, 20, 22 |
| **Platforms tested** | Linux, macOS, Windows |

---

## 🧰 Development

Ansimax uses [Biome](https://biomejs.dev) for linting — one Rust-powered tool
in place of ESLint + Prettier, and the same command locally and in CI.

```bash
npm ci                # Install (zero runtime deps, dev deps only)

npm run lint          # Biome lint
npm run lint:fix      # Biome lint, applying safe fixes
npm run ci            # Exactly what CI runs
npm run typecheck     # tsc --noEmit
npm test              # Jest
npm run build         # tsup → dist/ (CJS + ESM + .d.ts)
npm run bench         # Benchmark the hot paths
```

### Benchmarks

Performance is a design goal, so it is measured rather than assumed:

```bash
npm run bench                  # table of µs/op and ops/sec
npm run bench -- --save        # record bench/baseline.json
npm run bench -- --check       # fail on a regression beyond 1.5x
npm run bench -- --filter=wrap # just one area
```

Zero dependencies, like the library. The harness enforces the two rules that
make a JavaScript timing meaningful: results are **consumed**, or V8 deletes
the work being measured, and inputs are **rotated** across 16 variants, or V8
hoists a pure call out of the loop and you time one call amortized over N
iterations. Both of those produced badly wrong numbers while v1.9.4 was being
measured.

CI publishes the table to the job summary and the JSON as an artifact, but
does not gate on it — `bench/baseline.json` is recorded on a developer machine
and a shared runner's absolute timings differ enough that `--check` would fail
on noise. Gate locally against your own baseline.

The Biome **formatter is intentionally disabled** in `biome.json`: enabling it
would reformat nearly every file at once. The settings are already there
(2 spaces, single quotes, semicolons, 100 cols) — flip `formatter.enabled` to
`true` and run `npm run format` whenever you want to make that jump.

### Releasing

Releases are **driven by tags** — nothing is published from a laptop:

```bash
npm version patch          # bumps package.json + creates the v* tag
git push --follow-tags     # ← this publishes
```

Pushing a `v*.*.*` tag runs [`release.yml`](../.github/workflows/release.yml),
which verifies the tag matches `package.json`, runs lint + typecheck + tests +
build, publishes to npm and opens the GitHub Release.

Publishing authenticates with the `NPM_TOKEN` repository secret. Since npm
revoked all classic tokens on 2025-12-09 this must be a **granular access
token** with *Bypass 2FA* enabled — and write tokens expire after **90 days**,
so an `E401` on release usually just means the token lapsed. Each release still
ships a signed **provenance attestation** (`--provenance`) linking the package
back to the exact commit and workflow that built it.

Tokens can be dropped entirely by switching to
[npm Trusted Publishing](https://docs.npmjs.com/trusted-publishers/) (OIDC) —
no secret, no expiry. See the comments at the top of `release.yml`.

## 📷 Pictures and films

The captures of the README and of [the widgets guide](widgets.md) are taken by a
script, from the scenes in `examples/gallery` and `examples/arcade`. Those of
[the gallery](gallery.md) come from `media/prints.mjs`, which runs the examples and films
what they print:

```bash
npm run build && node media/capture.mjs            # all of them
node media/capture.mjs editor llama                # some
node media/capture.mjs trailer                     # the film that opens the README
```

It needs Chrome and ffmpeg. `CHROME` says where the first is, and `FONT` names a
folder with the `@fontsource/jetbrains-mono` files.
