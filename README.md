# Uma Veterans Explorer

A local-first analytics and breeding-planning tool for **Uma Musume: Pretty Derby** veteran dumps.

The app accepts the universal `data.json` export produced by [xancia/UmaExtractor](https://github.com/xancia/UmaExtractor), processes it entirely in the browser, and helps find useful parents and inheritance lines without uploading collection data anywhere.

## Live site

After GitHub Pages is enabled through the included workflow:

`https://uz0r.github.io/UmaVeteransExplorer/`

## Current features

### Overview

- Collection health and scenario coverage.
- Strongest direct-parent lines.
- Strongest grandparent/white-factor donors.
- Hidden-value veterans with rich white factors but weak main blue sparks.

### Breeding roadmap

Overview groups Sprint, Mile, Medium and Long by distinct ready donors, active 4★ lines and 7★ lines. Select a distance to see exact-outfit unique targets, suggested crosses and four-character rotations. The shortlist is a dated Global editorial guide. Verify track timing, trainee aptitude and available outfits before training. Loop averages describe the six pairwise overlaps, not a simulation. Missing affinity data is labelled.

### Tachyon

Import a veteran dump, then open **Tachyon**. Compare current role fit or plan 1–3 Spark Research Reports. The recommended split maximizes heuristic upgrade value under the selected budget. Changing the sort only changes the comparison list.

- Grandparent (default) evaluates own sparks. Direct parent adds the two parents.
- Great-grandparent emphasizes white factors on two or three distinct members of the active line.
- Dirt donor counts active Dirt stars and historical G1 wins. Enter the other line’s Dirt stars to see initial aptitude thresholds (1/4/7/10, capped at A). Only the veteran’s own Dirt can be upgraded. G1 saddle IDs come from [uma.moe](https://uma.moe/resources/current/race_to_saddle_mapping.json).
- Parent uses reads `succession_num` without attributing uses to specific players. Popularity is capped and optional. Skill weights are curated heuristics, not simulated odds.

Run tests with Node 24 using `node --test tests/*.mjs`.

### Skill fit

Veteran dialogs show white-factor rank, weighted skill copies by source, exclusions, and optional original ranking component differences against the leader (runner-up for first place). Change style, distance or scope to preview a profile. Rules use factor IDs and selected [skill conditions](https://uma.moe/resources/current/skills.json). Preferences and the 7% per off-style skill penalty (35% cap) are editorial weights. Skills outside the curated map get a general weight.

### Cleanup

Review **all** veterans, including locked ones. The default keep score starts with the best percentile across roles and adds 8 per caution plus up to 30 logarithmic usage points. Switch to Weakest across roles to ignore these bonuses. No deletion or save editing is performed.

G1 coverage now uses unique single-race G1 saddles throughout the app. The report ranking scales upgrade value by 0.5–1.0 over 0–24 G1 wins as a proxy for future overlap.

### Raw Explorer

- Search by character, veteran ID, factor name, or factor ID.
- Sort by any major collection metric.
- Select any factor and rank by total stars or number of copies.
- Evaluate the factor in three scopes:
  - **Own** — the veteran as a future grandparent.
  - **Active** — veteran + two direct parents.
  - **Full** — all seven characters in the exported lineage.
- Export filtered rows to CSV.

### Rankings

Collection-relative scoring profiles for:

- Universal grandparent.
- Universal direct parent.
- Pace Chaser parent.
- Sprint/Mile parent.
- Medium Pace parent.
- Long-distance parent.
- White-first donor.
- Blue-first comparison.

Every component is visible and adjustable: blue factors, white factors, pink factors, G1/affinity, inherited unique utility, and factor diversity.

### Pair Builder

- Select a target character.
- Rank possible parent pairs from the user's own collection.
- Uses individual parent quality, exact `aff2`/`aff3` compatibility when available, G1 intersections, parent-to-parent synergy, and relevant factor coverage.
- Excludes the target character and duplicate character identities from parent slots.

## Data and privacy

- The imported dump stays in browser memory.
- No veteran data is transmitted to this repository, GitHub, or uma.moe.
- The app downloads only public reference resources from uma.moe: factor names, character names, and affinity matrices.
- If public resources cannot be loaded, the explorer continues in offline/fallback mode.

## Scoring model

The scoring model is intentionally transparent and heuristic.

A grandparent is evaluated mostly from **its own factors**, because its parents fall outside the active inheritance line in the next generation. A direct parent is evaluated from the active three-character package: **veteran + its two direct parents**.

Exact target-line base affinity follows this structure:

```text
Aff2(target, parent)
+ Aff3(target, parent, left grandparent)
+ Aff3(target, parent, right grandparent)
+ G1 intersections inside the parent line
```

Pair Builder adds parent-to-parent affinity, their shared G1 wins, and relevant-factor coverage. The final pair score is a planning heuristic rather than an official game formula.

## Development

```bash
npm install
npm run dev
```

Production build:

```bash
npm run build
npm run preview
```

## GitHub Pages

The workflow in `.github/workflows/pages.yml` builds and deploys the Vite site whenever `main` is updated. In the repository settings, Pages should use **GitHub Actions** as the source.

## Roadmap

- User-defined scoring profiles saved locally.
- Multi-factor priority lists and hard requirements.
- Better inherited-unique metadata by course and strategy.
- Course/Champions Meeting profiles with recommended acceleration and speed skills.
- Search for the best owned parent plus a borrowable parent from uma.moe.
- Full CM planner: target character → strategy → course → skill package → parent pair.
- Shareable, privacy-safe analysis snapshots without the original dump.

## Attribution

- Dump format and extraction: [xancia/UmaExtractor](https://github.com/xancia/UmaExtractor)
- Public game reference data and affinity matrices: [uma.moe](https://uma.moe/)
