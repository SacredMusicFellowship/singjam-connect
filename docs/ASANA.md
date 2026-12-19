# Asana rules: SMF Engineering

How everyone, people and Claude alike, tracks engineering work in SMF's Asana. Follow these every time you read, create or change an Asana task, so the board looks the same whoever made the task.

## 1. Where the work lives

- **Project:** **SMF Engineering**, in SMF's Asana workspace. The engineering lead gives out the link
- **Every task has a Task ID** such as `ENG-107`, given by Asana. Outside Asana, refer to a task by its Task ID: in commit messages, PR titles and descriptions, and code comments
- **Never put Asana links or Asana's long ids in anything public:** the repo, commits, PRs, issues or screenshots. The Task ID is the only Asana reference that goes public
- All engineering and SingJam app work goes in this one project. Don't create new projects, sections or custom fields. If you think one is needed, ask the person you're working with first. The Asana connector can't create custom fields or tags anyway.
- If you can't see or edit the project, ask the engineering lead to add you to it.

## 2. Sections (the board columns)

Sections are the status of a task. Keep every task in exactly one of these, in this order:

| Section | Meaning |
|---|---|
| **To do** | Agreed work that hasn't started. New tasks go here by default. |
| **Needs investigation** | Research or a decision is needed before the work can be planned. Say in the description what the investigation should produce. |
| **Doing** | Work has started. Move a task here when work begins. |
| **In Review** | A pull request has been opened for it. Move the task here when the PR is created, and put the PR link in the task. |
| **Blocked** | Waiting on someone or something outside the team. Say in a comment what it's waiting on. |
| **Done** | Finished. See the rules for Done below. |

### Rules for Done

- **Only move a task to Done when its PR (or PRs) has been merged.** An open, approved or green PR is not done. For a feature branch, the task moves to Done only when the feature branch has been merged into `main`.
- When a task is closed, leave a comment first that says what work went in and links the merged PR(s). Then mark it complete and move it to Done.
- When a PR merges into a feature branch (not `main`), leave a comment on the task saying "Merged into `<feature-branch>`" with the PR link, and keep the task in In Review until the feature branch reaches `main`.
- Non-code tasks (for example a decision or an account setup) can go to Done when the person you're working with confirms they're finished.
- When reporting progress or writing status updates, **never describe something as complete unless its task is in Done in Asana.** Everything else is "in progress".

## 3. Custom fields

The project has these custom fields. Fill them in on every new SingJam app task, and use only the existing options (exact spelling below).

| Field | Type | Options / values |
|---|---|---|
| **Phase** | dropdown | `Mobile MVP`, `Mobile Post-MVP 1: Secure and Stabilize`, `Mobile Post-MVP 2: Store Compliance`, `Mobile Post-MVP 3: Achieve Parity`, `Mobile Post-MVP 4: Beta and Launch`, `Unscheduled`, `Engineering: Architecture`, `Engineering: Context Management`, `Engineering: Process`, `Engineering: Planning` |
| **Type** | dropdown | `Feature`, `Bug`, `Task` |
| **App Module** | dropdown | `Official Events`, `Jams`, `Sets`, `Songs`, `Repertoire`, `Friends and Matches`, `Profile and Account`, `Auth`, `Notifications`, `Legal`. Leave blank when no module fits (for example release, CI or tooling work). |
| **Platform** | text | `iOS`, `Android`, or `Both` for native work. Use `Web` for web-only work. |
| **Release Task** | text | `Yes` on release, build, store, CI and platform/tooling tasks. Leave blank otherwise. |
| **Priority** | dropdown | `Low`, `Medium`, `High` |
| **Status** | dropdown | `On track`, `At risk`, `Off track` (optional, rarely used) |
| **Task ID** | ID | Set by Asana on every task, with the prefix `ENG` (`ENG-107`). Never edit it |

How to choose:
- MVP work for the mobile app gets Phase `Mobile MVP`. Post-MVP work gets the matching numbered Post-MVP phase. Work with no planned phase gets `Unscheduled`.
- Engineering process, planning, architecture and documentation work uses the `Engineering: …` phases.
- Bugs are `Type: Bug` and their names start with `Bug: `.

### Older tasks with labels in the description

For a short time custom fields weren't available, so a few tasks have their labels on the first line of the description instead, like `Phase: Unscheduled | Type: Bug | Platform: Web`. When you work on one of these, set the matching custom fields. Always use the custom fields for new tasks, not description labels or tags.

## 4. Creating tasks

**Before creating anything:**
1. **Check for duplicates.** Search SMF Engineering (or list its tasks) and compare names and descriptions. If a matching task exists, update it or add a comment instead of creating a new one.
2. **When there's more than a handful of tasks, or they come from a plan or research doc, show the person the list first and wait for their OK before creating them.** The engineering lead reviews task lists before they go into Asana.
3. Create each task once. If two sessions might both act on the same request, make sure only one of them writes to Asana, so you don't create duplicate tasks or comments.

**Each task should have:**
- **A name** that says the outcome in plain words, in sentence case. Bugs start with `Bug: ` and describe the symptom, for example `Bug: Google sign-in fails on Android builds`. Don't put labels like `[MVP]` in the name; use the fields.
- **A description** with everything needed to do the work without asking: what and why, the current state, what "done" looks like, and links (PRs, docs, related tasks). For MVP tasks, list everything the MVP needs in the description.
- **Section:** usually `To do` (or `Needs investigation` for research).
- **Custom fields** as above.
- **Assignee:** whoever owns the work. Ask if it isn't clear. Engineering tasks have so far been assigned to the engineering lead unless someone else was named.
- **Due date** only when there's a real deadline.
- **Subtasks** for distinct steps that will each be checked off, such as one subtask per PR in a multi-PR piece of work. Put each PR link on its subtask.
- **Followers:** add the people who need to see it (for example the blog's approvers on blog tasks).

Group large batches by area (App Module), and keep follow-up items from a PR together in one follow-up task rather than many small ones, unless asked otherwise.

## 5. Updating tasks as work moves

- Work starts: move the task to **Doing**.
- PR opened: move it to **In Review** and add the PR link (in the description or a comment).
- PR merged into a feature branch: comment "Merged into `<feature-branch>`" with the PR link. Keep it in In Review.
- PR merged into `main`: comment with a short summary of what changed and the PR link, then complete it and move it to **Done**.
- If a task's scope changes (for example a PR is closed or replaced), update the description and links so they point at the current PR.
- If you put something in Done by mistake, reopen it, move it back to the right section, and add a comment explaining why.
- Keep the board current: when new work starts that has no task, add one so Asana reflects what's actually happening.

## 6. Things the Asana connector can't do

- It can't set a task to **repeat**. For recurring tasks (like the monthly Inside SingJam post), create the task and ask a person to set Repeat in the Asana app.
- **Approvals** have so far been normal subtasks, one per approver, which they complete to approve. Keep doing that unless the person you're working with asks for Asana approval tasks.
- It can't create or apply **tags** or create **custom fields**.
- It can't delete comments. If you post a duplicate comment, tell the person so they can remove it.

## 7. Related conventions (for context)

- Inside SingJam blog posts are Markdown files in this repo. Publishing a post means opening a PR that the blog's approvers approve, then merging it. The monthly task "Write and publish Inside SingJam: <Month Year>" has subtasks: draft the post and open a PR, each approver approves the PR, merge to publish.
- The engineering lead's weekly status updates read the SMF Engineering board and only list Done tasks as done, so keeping sections accurate matters.
