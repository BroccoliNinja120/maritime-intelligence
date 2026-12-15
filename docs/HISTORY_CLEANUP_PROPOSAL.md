# Proposal: cleaning git history before public release (NOT APPLIED)

Status: **Option B was approved and applied. GitHub keeps unreachable objects, so the rewritten history was published in a fresh repository (`BroccoliNinja120/maritime-intelligence`, public, independent of the original). The original repository was renamed `maritime-intelligence-archive` and stays private.** All 50 pre-rewrite commit SHAs were tested and none can be fetched from the new repository.

## What the current history contains (found by the pre-submission review)

| Item | Where | Severity |
|---|---|---|
| Instructor's assignment text (`ASSIGNMENT_REQUIREMENTS.md`) | Added in an early commit, in every commit up to the one that untracked it | Copyright / course-policy question |
| Personal email address as git author and committer | Every commit (48 at review time) | Privacy |
| Cloud billing account identifier | `PROJECT_STATE.md`, `docs/CLOUD_PLAN.md` in earlier commits | Low (an identifier, not a credential) |
| A personal first name in the roadmap header, a test-user id prefix | One commit each | Low |
| Credentials, keys, tokens, data files | **None found in any commit** | n/a |

The current tree no longer contains these items except the author metadata (the assignment file is untracked and git-ignored locally; billing id, user id prefix and name are redacted).

## Options

**A. Do nothing.** Publish as is. The files above remain visible in history and the author email is public. Zero risk to references; leaves the copyright and privacy questions open.

**B. Rewrite history in place** with `git filter-repo` (single pass): drop `ASSIGNMENT_REQUIREMENTS.md` from all commits, replace the author/committer email with the GitHub noreply address, and replace the billing identifier, test-user id and name by redaction rules. Then force-push `main` and the tags.

**C. Publish a fresh public repository** (new repo, squashed or filtered history), keep the current private repository as an archive.

**Recommendation: B on a private repository now, once, with a verified backup**, or C if you prefer a clean start. Either is cheap today because the repo is private, has one author, no forks, and no pull requests.

## Implications of rewriting (B)

- **All commit SHAs change** from the first affected commit on (in practice, all 48). The deployed commit `3669520` and every earlier SHA quoted in `README.md`, `PROJECT_STATE.md`, `DECISIONS.md` and `docs/ACCEPTANCE_LOG.md` would no longer resolve. Mitigation: keep a mapping table (old SHA to new SHA, produced by `git filter-repo`'s `commit-map`) in a new doc and add one line to the acceptance log; keep the pre-rewrite repository as a private backup.
- **Rollback tags** `rollback-live-v2 … v12` (8 tags) would have to be recreated on the rewritten commits (filter-repo rewrites tags it processes; they must be force-pushed and re-checked). Until verified, rollback by checking out a tag cannot be assumed. A backup bundle of the old repo (`git bundle create`) preserves the original rollback path.
- **Deployment records.** The server stores the last published commit hash (`3669520…`) for the `maritime` dataset, and has no GitHub link configured (publishing uploads an archive from the local checkout, so serving is not affected by a rewrite). The stored hash would simply refer to a commit that no longer exists in the repo. Updating it requires a new publish, which is outside the v13 freeze, so the recommendation is to leave the live deployment untouched and record the old-to-new mapping instead. File contents at the tip are identical, so a future publish from the rewritten history would be functionally the same.
- **Force push** is required (`main` and the tags). Clones and any pull requests made before the rewrite become inconsistent; there are none other than the owner's local clone, which should be re-cloned.
- **GitHub keeps unreachable objects** for a while (cached views, `refs/pull`, forks). Because the repo has not been public, exposure is limited to anyone already given access; if it had been public, GitHub Support would have to purge caches.
- **Your local `.git`** still holds old objects until `git reflog expire --expire=now --all && git gc --prune=now`; do that only after verifying the backup.
- A rewrite does **not** retroactively un-publish anything: nothing sensitive was ever public.

## Proposed procedure (B), to run only after approval

1. Confirm the author email to use. Format: `<numeric-id>+<username>@users.noreply.github.com`. For this account the GitHub user id is 290590023, giving `290590023+BroccoliNinja120@users.noreply.github.com`. Also confirm GitHub **Settings → Emails → Keep my email addresses private** and **Block command line pushes that expose my email**.
2. Create a backup: `git clone --mirror` and `git bundle create ../maritime-pre-rewrite.bundle --all`; keep it outside the repo and private.
3. Fresh clone, run `git filter-repo` with: `--invert-paths --path ASSIGNMENT_REQUIREMENTS.md`, a `--mailmap` mapping the old author/committer to the noreply address, and `--replace-text` rules for the billing id, test-user id and name. Keep `.git/filter-repo/commit-map`.
4. Verify on the clone: `git log --all` shows only the noreply address; secret-pattern scan (as in the review) is still clean; `git diff <old tip> <new tip> --stat` shows only the expected doc changes; tests (`node tests/format_check.cjs`) still pass.
5. Force-push `main`, then tags (`--force-with-lease`). Re-create/verify the 8 rollback tags.
6. Add the SHA mapping to the docs; leave production untouched; keep the private backup until after the academic evaluation.
7. Only then, with separate approval, make the repository public.

## Future commits (independent of the rewrite)

Set `git config user.email "<noreply address>"` in this repository once the address is confirmed. This is **not yet configured**; until it is, new commits still carry the personal address.


## Result of the rewrite (Option B)

- Removed from all commits: `ASSIGNMENT_REQUIREMENTS.md`. Redacted in all commits: the billing account identifier, a test-user id prefix, a personal first name, and machine-specific user paths in `CLAUDE.md`. Author and committer email replaced by the GitHub noreply address. Commit messages, dates, author names and topology are unchanged (50 commits before and after, plus one documentation commit).
- **Original deployed v13 `3669520` corresponds to rewritten `7288faf`.** All 40 application files (model, dashboards and their sources, scripts, tests, assets, `malloy-config.json`) are byte-identical; the commits differ only in documentation files touched by the redactions and the removed assignment file. The archive deployed on the server was compared file by file with the original v13 tree and matched exactly.
- The 8 rollback tags `rollback-live-v2 … v12` were rewritten to the corresponding commits (each verified against the original). Old SHAs quoted in older documentation text no longer resolve in the rewritten repository; use the rollback tags or this equivalence. The complete old-to-new mapping and a backup bundle are kept privately outside the repository.
- The live deployment was not touched. Its stored record still shows the pre-rewrite hash (`3669520`); a future publish would record the new hash.
