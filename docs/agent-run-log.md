# Evidence of real agent runs

Times below are Europe/Vienna (UTC+1). Hashes are from `git log` on `main`. Nothing here is a guessed count.

## The support desk

The Grok Bot routine "Brewly support desk" receives customer email at a Grok Bot mailbox, runs the five roles, and POSTs each step to `/api/agent-run` with the founder key. This repository does not contain that routine. It contains the desk the routine posts to.

## Engineering

The Engineering step for the daylight-saving bug was this Grok Build cloud agent. It wrote the fix on branch `fix/dst-1.2.1` and opened [PR #1](https://github.com/christianmettri/brewly-agent-ops/pull/1). Checked on 18 Dec 2026: the pull request is open, `mergedAt` is null, and the GitHub Actions check `dst` in the workflow `tests` completed with conclusion success (run `50334125576`, finished 17:06).

## QA

From this branch, `npm test` prints `1 failed | 19 passed (20)`. The failure is `src/firmware/schedule.test.ts`: it expects 07:30 and gets 08:30. On `fix/dst-1.2.1`, the same command prints `20 passed (20)`.

## Security review

Grok Build's security review blocked the publish twice: anonymous writes could change the gates, and the customer's text was on the public case. Both were fixed by checking the founder key's hash on every write and by returning an anonymized public view.

| When | Commit | What the message says |
|---|---|---|
| 16:12 | `79316db` | Show posted agent notes and leave gate approvals open |
| 16:32 | `7dbaec5` | Require the desk key for every write and hide the message |
| 16:34 | `514e18f` | Check the database certificate and keep every write behind the desk key |

`7dbaec5` is the change that put the hash check on every write and stopped the public response from including the message. The app published after that fix.

## Commits from this build

`git shortlog -sn` at `242b10e`: 45 commits by Cursor, 1 commit by christianmettri (`957fa6d`, 12:31, "Initial commit").

| When | Commit | Subject |
|---|---|---|
| 10:54 | `496d3e6` | Initialize project |
| 11:50 | `c9dcfbb` | Add the Brewly fictional hardware-startup demo |
| 12:31 | `957fa6d` | Initial commit (christianmettri) |
| 12:51 | `d3b151f` | Add a posted agent desk and three demo bugs |
| 16:12 | `79316db` | Show posted agent notes and leave gate approvals open |
| 16:32 | `7dbaec5` | Require the desk key for every write and hide the message |
| 16:34 | `514e18f` | Check the database certificate and keep every write behind the desk key |
| 16:56 | `242b10e` | Add a local contact page and tidy Agent Ops |
