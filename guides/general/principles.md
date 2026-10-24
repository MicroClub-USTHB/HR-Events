# Engineering principles

Apply to every change in every package. Where a stack-specific guide is more precise, it wins.

## Order of precedence when principles conflict

1. **Correctness and security** (including the spec's privacy and permission rules).
2. **YAGNI + KISS**: is this structure needed at all? Prefer the smallest change that fully solves the task.
3. **SOLID + DRY**: shape the structure that survived step 2.

Duplication beats the wrong abstraction. Written twice is a signal; written three times is a defect.

## Rules

- **Understand before changing.** Read the task, the spec section, the layer's guide and the neighbouring code, and
  trace the real flow end to end before editing. The smallest diff in the wrong place is a second bug.
- **Fix root causes**, not symptoms. A bug fix starts with a failing test and is made where every caller routes through.
- **Build the correct shape and change every call site.** No deprecated-but-kept fields, no `v2` beside `v1`, no flags
  preserving old behaviour, no compatibility shims. When an existing design is wrong, replace it.
- **Do not build what is not asked or not in scope.** No speculative abstractions, no folders for later, no config for
  values that never change, no features from phase 2/3.
- **Do not add dependencies** outside the fixed stack. Stdlib and installed packages first.
- **Boring over clever.** Names and structure are the documentation; comments explain a non-obvious why only.
- **Fail loudly and early** at boundaries (validate input, validate environment at boot). Never swallow errors.
- **Least privilege and default deny** for anything touching access, data or secrets.
- **Idempotency and atomicity** for anything that retries or spans tables (unique keys, transactions).
- **Small, reviewable changes** with tests. One concern per commit.
- **Report honestly.** If a check fails, say so with the output; if something was skipped, say that; never claim success
  you did not verify. Do not weaken a test, a check or a guardrail to get green.
- **Divergence check.** If best practice clashes hard with an established pattern here, warn the owner before applying;
  for minor local differences, follow the existing pattern.

## When in doubt

Stop and ask the owner. Typical triggers: the spec is silent or marks the point open; two guides seem to disagree;
the task needs a library outside the stack; a rule blocks the obvious solution.
