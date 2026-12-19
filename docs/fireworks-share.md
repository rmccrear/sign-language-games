# How much of the code did Fireworks write?

An estimate made on Dec 18, 2026, for the app as of commit `c3ff58a`. It covers
`apps/` and `packages/`, counts non-blank lines, and leaves out docs, images,
lockfiles and `scripts/`.

| Lines | Count | Fireworks | Range |
| --- | --- | --- | --- |
| In the app today, not counting tests | 9,704 | **about 75%** | 75–80% |
| Tests in the repo today | 2,694 | **about 85%** | 85–88% |
| Added Dec 15, not counting tests | 9,729 | about 88% | 88–90% |
| Added Dec 16–18, not counting tests | 1,810 | about 6% | 6–31% |

The low end counts only lines matched to Fireworks. The high end also counts
lines we couldn't place and lines Fireworks copied from Claude's specs. For
Dec 16–18, most of the unplaced lines are probably Claude's, so the true share
is likely near the low end.

## Method

Claude audited the project's Claude Code transcripts, the Nexus task logs and
the git history. A line counts as Fireworks if a Fireworks task wrote that file
between its previous commit and this one, and the line doesn't appear in
anything Claude wrote. `git blame` then shows which lines are still in the app.

As a cross-check, about 17% of today's non-test lines come from commits the
audit credits to Claude or couldn't place, which fits the result.

## Limits

- Fireworks' replies weren't saved, so this rests on timing and text matching.
- Line count measures typing, not design. Claude wrote the specs and the shared
  type contracts, and reviewed the output.
- About 60% of the added lines in Sign Stories' floating gesture box were copied
  from Claude's spec. They are not in the "about 75%".
- Some kept code came from tasks logged as failed: about 4.5% of today's
  non-test lines and 18% of test lines.
- Edits made by hand can't be told apart from unplaced lines.
- The transcripts and logs are private, so others can't rerun the audit. The
  task record is in [fireworks-eval.md](fireworks-eval.md).
- It doesn't cover work merged after `c3ff58a`. See the "What Fireworks did"
  section in later pull requests.
