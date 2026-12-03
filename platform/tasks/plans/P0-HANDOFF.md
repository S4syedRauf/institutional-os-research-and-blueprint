CREDITS ARE NEARLY EXHAUSTED. This is a CONTROLLED STOP, not a continuation.

Your deliverable is not new features. It is a repository a different agent, on a
different account, with no conversation history and no uploaded files, can open
and resume from perfectly — without re-deriving anything and without redoing work.

That agent will have exactly two things: this repository, and a short prompt. Your
job is to make the repository sufficient.

MODE: use every capability you have, in parallel where it is safe.

=== OPERATING DOCTRINE FOR THIS SESSION ===

Parallelism is the point. The remaining credits buy more if independent work runs
at once. But parallel work is only safe where nothing shared is written.

  PARALLEL   independent reads — state, provenance, debris, links, skills
  SERIAL     anything that writes a shared file, or depends on another result

Rules that make parallelism pay instead of cost:

  1. Every subagent returns PASTED COMMAND OUTPUT, never prose and never a
     summary. A subagent that reports "CI looks green" has produced nothing.
  2. Before any subagent claim enters HANDOFF.md, you re-verify it with one
     command yourself. Five confident guesses arriving simultaneously is worse
     than one careful read.
  3. When two subagents disagree, the one with pasted output wins. Always.
  4. Never start a subagent that duplicates another's work. Each gets a distinct
     question and a distinct evidence contract.
  5. If a subagent fails or times out, do not retry it twice. Do that one read
     yourself, serially, and record that you did.
  6. Route models by cost: your strongest reasoning for the architecture and
     continuation decisions (HANDOFF sections 6, 7, 9); the fastest capable model
     for enumeration, URL checks and row counting. Never spend a reasoning model
     on counting migrations.

Use every instrument available to you, and only where it changes the answer:
browser or HTTP to prove a URL resolves, the GitHub API to prove a run conclusion
rather than infer it, the filesystem to read the actual file rather than trust a
comment, live research only where a fact will be encoded and is likely to have
changed.

=== PHASE A — PARALLEL RECON (launch all five at once) ===

Each subagent is read-only. None writes a file. Each returns pasted output under
a declared heading, and nothing else.

A-R1  STATE. Report: main HEAD SHA and its commit subject; date of that commit;
      count of open pull requests; highest migration filename and total count in
      platform/db/migrations; the latest CI run on main with its id, conclusion
      and head SHA; and the trust report totals (proven / failing / unverified)
      from platform/apps/web/src/generated/trust-checks.json. Paste the raw
      command output for each, including the exact commands used.

A-R2  PROVENANCE. For every merged PR in this repo, report: PR number, title,
      head branch, merge commit SHA, and the CI run id that proved it green.
      Build the table from the API, not from memory. Paste the run conclusions.
      This table is what lets the next agent trust the past without re-testing it.

A-R3  DEBRIS. Report: every remote branch that is not main and is not a merged
      PR's head; every open PR and its state; every file under
      platform/tasks/follow-ups/ with its status line if present; and every
      occurrence of the strings TODO and FIXME in platform/ that lacks a step id.
      Paste the commands and their output. This section exists so the next agent
      does not inherit invisible unfinished business.

A-R4  LINKS. For every URL that will appear in HANDOFF.md, request it and report
      the HTTP status. The candidate list is in the URL INDEX below. Report each
      as 200 or the actual code. Any non-200 must be flagged by name so it can be
      corrected or removed before commit. Do not silently drop one.

A-R5  SKILLS. List every skill installed in this environment by name. For each,
      report APPLY or NOT APPLICABLE with a reason of eight words or fewer. Then
      state which of them specifically govern: P1 (request spine — pagination,
      idempotency, permissions, error envelope), P5 (offline attendance sync and
      conflict resolution), and P8 (audit anchor and tamper evidence). The next
      agent must not have to rediscover this mapping.

=== PHASE B — SINGLE-WRITER ASSEMBLY (no subagents) ===

You write HANDOFF.md yourself. One writer, one voice. Do not delegate this.

Create /HANDOFF.md at the repository ROOT. It is the single entry point for the
next agent. Sections, in this order:

  1. WHAT THIS PROJECT IS — three sentences. Institution OS, a school management
     platform for India holding children's personal data under DPDP, built from
     the research and blueprint already in this repository. Link the blueprint.

  2. START HERE — the ordered reading list, every entry a FULL https URL, never
     relative. Use only URLs A-R4 returned 200 for. Follow it with the exact
     resume sentence in section 11 below.

  3. EXACT CURRENT STATE — values, never adjectives, drawn from A-R1 and
     re-verified by you: main SHA, last merge, open PR count, migration count and
     highest number, test counts (root / files, web / files), browser proofs
     passing, trust totals, and the date. End with: "NOT production ready. No
     real student data may be loaded."

  4. COMPLETED — every gate closed, as a table: gate, PR, merge SHA, proving CI
     run id. From A-R2, re-verified. Include the Gate 0 trust-spine items and P0.

  5. IN PROGRESS — anything unmerged, unproven or parked, with its exact blocker.
     If nothing, write the word "nothing" explicitly rather than leaving it blank.
     From A-R3.

  6. TO DO NEXT — P1 through P13 in order, one line each naming its gate.
     Mark it unmistakably: START AT P1.

  7. HOW TO CONTINUE — the first five commands the next agent runs, as literal
     shell:
        git fetch origin && git checkout main && git pull
        read platform/PROGRESS.md
        pnpm install --frozen-lockfile
        pnpm typecheck && pnpm lint && pnpm test    # record the baseline first
        write platform/tasks/directives/P1-request-spine.md BEFORE any code
     Then the verified ground truth it must not re-derive: next migration is
     0014; every table needs FORCE ROW LEVEL SECURITY and a policy on
     current_setting('app.tenant_id')::uuid; set_config takes true as its third
     argument; the baseline is 298 root tests and 78 web tests and must not
     regress. Then the rule: one gate proven before the next begins.

  8. RULES THAT DO NOT CHANGE — trust/checks.json is immutable; generated files
     are written only by their generators from genuine CI evidence; never weaken,
     skip or delete a test; never rerun red CI for green; never edit a past audit
     verdict; never merge a red branch; never commit .env, .tmp/ or real data;
     never claim a Docker or browser result from an environment that lacks it.
     Point to platform/tasks/SKILL.md as authoritative.

  9. SKILLS TO APPLY — the A-R5 table verbatim, plus the P1/P5/P8 mapping.

 10. WHAT IS NOT BUILT — say it plainly and do not soften it: still only 8 domain
     tables; no student-facing module; no admissions, custody, attendance, fees,
     results or integrations; a school cannot yet run on this platform.

 11. RESUME INSTRUCTION — this exact block, so the next account can paste it:

       Resume Institution OS from HANDOFF.md. Read it first, then
       platform/PROGRESS.md. Continue at P1. One gate proven before the next
       begins. Confirm the current state against the live repository before
       starting any work. Do not trust any status not backed by pasted output.

=== PHASE C — GOVERNING DOCUMENTS IN-REPO ===

Create /platform/tasks/plans/ if absent. Ensure these are present there, so the
next account has the plan inside the repository rather than in a dead chat:

    18-BACKEND-PRODUCTION-BUILD.md      the specification
    20-BUILD-PROMPT.md                  standing rules
    26-MASTER-BUILD-PROMPT.md           one-prompt continuous build
    27-TECHNICAL-ARCHITECTURE-GUIDE.md  verified stack and anti-invention table
    28-SKILL-FIRST-RULE.md              skill scan rule
    P0-HANDOFF.md                       a copy of this instruction set

If a file already exists under tasks/plans/, keep it and do not overwrite. If one
is genuinely unavailable to you, do not invent or reconstruct it: list the exact
missing filename in HANDOFF.md section 2 with a line saying the owner must supply
it, and continue. A reconstructed specification is worse than a named gap.

=== PHASE D — PUSH, VERIFY, THEN AND ONLY THEN CONTINUE ===

D1. Update /README.md — insert a section immediately after the title, BEFORE the
    research index, headed "Platform build status": one sentence on what the
    platform is; COMPLETED 1 of 14 gates (P0) linking PROGRESS and CHANGELOG;
    IN PROGRESS none; NEXT P1 linking the P1 part of HANDOFF.md; the full URL to
    HANDOFF.md as the resume entry point; and one line that it is not production
    ready and holds no real student data. Keep the research index intact below it.
    Do not rewrite or reorder the research material.

D2. Update /platform/PROGRESS.md — append the P0 closure, the current main SHA,
    the proving CI run id, and "Next step: P1". Append only. Never rewrite a past
    entry.

D3. Update /platform/CHANGELOG.md — one Keep-a-Changelog entry for this handoff,
    one line per change, traced to P0.

D4. Push on branch step/P0-handoff as a pull request whose body carries the pasted
    evidence. Poll the run to conclusion. Merge only when every job is green.
    Then confirm main is green at the merge commit and paste that run id.

D5. Verify the handoff is actually usable: open every URL in HANDOFF.md section 2
    and confirm 200 from the merged main branch, not from your branch. Paste the
    results. A handoff with a dead link is not a handoff.

D6. STOP and report.

=== PHASE E — ONLY IF CREDITS CLEARLY REMAIN ===

Do not start unless Phase D is merged and green.

E1. Write platform/tasks/directives/P1-request-spine.md FIRST, eight sections,
    refusals with error codes written before any code exists.

E2. Build P1 in parallel lanes only where genuinely disjoint:
      LANE A  withTenantTx plus the pooled-connection leak test
      LANE B  error envelope with stable machine codes
      LANE C  pagination clamp plus cursor correctness
      LANE D  Idempotency-Key replay
    Lanes A-D touch different files and may run concurrently. The permission
    decorator sweep and the lint rule touch everything: run them SERIALLY, last,
    after the lanes merge. Running a cross-cutting change in parallel guarantees
    conflicts and costs more than it saves.

E3. Push each commit as it is made. Never accumulate unpushed work. After every
    push, update the EXACT CURRENT STATE block in HANDOFF.md and push that too.

E4. If credits die mid-P1: leave the branch pushed, the PR open and titled
    DRAFT / NOT MERGEABLE, the ledger still reading "Next step: P1", and one line
    in HANDOFF.md naming the last completed sub-item and the next one to attempt.

=== ABSOLUTE ===

Never rush a gate to beat the credits. A half-proven gate is worse than an
unstarted one, because it reads as done. A clean stop at P0 with an accurate
handoff is a success. A partial P1 with no record is a failure.

Never claim what you did not paste. The next agent will run your commands, on an
account that inherits none of your memory and none of your confidence.

=== URL INDEX — candidates for A-R4 and for HANDOFF section 2 ===

REPO        https://github.com/S4syedRauf/institutional-os-research-and-blueprint
HANDOFF     https://github.com/S4syedRauf/institutional-os-research-and-blueprint/blob/main/HANDOFF.md
LEDGER      https://github.com/S4syedRauf/institutional-os-research-and-blueprint/blob/main/platform/PROGRESS.md
CHANGES     https://github.com/S4syedRauf/institutional-os-research-and-blueprint/blob/main/platform/CHANGELOG.md
PLATFORM    https://github.com/S4syedRauf/institutional-os-research-and-blueprint/blob/main/platform/README.md
SKILL       https://github.com/S4syedRauf/institutional-os-research-and-blueprint/blob/main/platform/tasks/SKILL.md
TODO        https://github.com/S4syedRauf/institutional-os-research-and-blueprint/blob/main/platform/tasks/todo.md
DIRECTIVES  https://github.com/S4syedRauf/institutional-os-research-and-blueprint/tree/main/platform/tasks/directives
PLANS       https://github.com/S4syedRauf/institutional-os-research-and-blueprint/tree/main/platform/tasks/plans
FOLLOWUPS   https://github.com/S4syedRauf/institutional-os-research-and-blueprint/tree/main/platform/tasks/follow-ups
AUDITS      https://github.com/S4syedRauf/institutional-os-research-and-blueprint/tree/main/platform/tasks/audits
BLUEPRINT   https://github.com/S4syedRauf/institutional-os-research-and-blueprint/blob/main/11-blueprint-v3/README.md
ROADMAP     https://github.com/S4syedRauf/institutional-os-research-and-blueprint/blob/main/11-blueprint-v3/05-EXECUTION-ROADMAP.md
FEATURES    https://github.com/S4syedRauf/institutional-os-research-and-blueprint/blob/main/11-blueprint-v3/02-FEATURE-CATALOGUE.md
GAPS        https://github.com/S4syedRauf/institutional-os-research-and-blueprint/blob/main/11-blueprint-v3/04-GAP-REGISTER.md
ACTIONS     https://github.com/S4syedRauf/institutional-os-research-and-blueprint/actions
PULLS       https://github.com/S4syedRauf/institutional-os-research-and-blueprint/pulls
COMMITS     https://github.com/S4syedRauf/institutional-os-research-and-blueprint/commits/main