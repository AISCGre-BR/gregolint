# gregolint rules

This document lists the diagnostics currently produced by `gregolint`.

## Important notes

- A diagnostic **may** include a `code`. Codes are stable identifiers meant for filtering with `--ignore`.
- Some diagnostics currently **do not** have a `code` (they come from checks that only emit a message). Those **cannot** be filtered with `--ignore`.
- Severities are: `error`, `warning`, `info`.
- JSON output uses **0-based** ranges (`line`, `character`). Text output uses **1-based** `line:column`.

## Diagnostics with codes

### Header / structure

- `line-break-on-first-syllable` (`error`): A line break is not supported on the first syllable.
- `pipe-without-nabc-lines` (`error`): `|` used for NABC in a note group without a `nabc-lines:` header.
- `duplicate-header` (`warning`): Duplicate header key detected (only the last value is effective).
- `missing-name-header` (`warning`): Missing `name:` header.

### Musical constructions

- `oriscus-scapus-isolated` (`warning`): Oriscus scapus without both a preceding and a subsequent note.
- `oriscus-scapus-missing-preceding` (`warning`): Oriscus scapus missing a preceding note.
- `oriscus-scapus-missing-subsequent` (`warning`): Oriscus scapus missing a subsequent note.
- `pes-quadratum-missing-note` (`warning`): `q` (pes quadratum) used without a required subsequent note (unless fused).
- `pes-stratus-equal-or-higher` (`warning`): Pes stratus followed by an equal-or-higher pitch.
- `quilisma-equal-or-lower` (`warning`): Quilisma followed by an equal-or-lower pitch.
- `quilisma-missing-note` (`warning`): Quilisma used without a required subsequent note (unless fused).
- `quilisma-pes-preceded-by-higher` (`warning`): Quilisma-pes preceded by an equal-or-higher pitch.
- `virga-strata-equal-or-higher` (`warning`): Virga strata followed by an equal-or-higher pitch.
- `quilisma-missing-connector` (`info`): Suggests adding the fusion operator `@` (preferred) before quilisma in multi-note neumes; `!` is an alternative.

### NABC

- `nabc-conflicting-liquescence` (`warning`): NABC glyph has both augmentive (`>`) and diminutive (`~`) liquescence.
- `nabc-invalid-pitch` (`warning`): Invalid pitch descriptor in NABC (must be `a-n` or `p`).

## Diagnostics without codes

These checks currently emit diagnostics without a `code` field, so they cannot be ignored via `--ignore`.

- `first-syllable-clef-change` (`error`): Clef change on the first syllable.
- `first-syllable-line-break` (`error`): Line break on the first syllable.
- `nabc-without-header` (`error`): NABC present without `nabc-lines:` header.
- `staff-lines` (`error`): Invalid `staff-lines:` value (must be 2..5).
- `balanced-pitch-descriptors-fused-glyphs` (`warning`): Unbalanced pitch descriptors in fused glyph chains.
- `modifiers-in-fused-glyphs` (`warning`): Modifiers in fused NABC glyphs are only allowed on the last glyph.
- `name-header` (`warning`): Missing `name:` header.
- `quilisma-lower-pitch` (`warning`): Quilisma followed by an equal-or-lower pitch.
- `quilisma-pes-higher-pitch` (`warning`): Quilisma-pes preceded by an equal-or-higher pitch.
- `virga-strata-higher-pitch` (`warning`): Virga strata followed by an equal-or-higher pitch.

