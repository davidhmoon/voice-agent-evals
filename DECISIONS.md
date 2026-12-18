# Decisions

Clock started: 2026-12-18 16:18:12 EST

## Slice 1

- The call record keeps everything: every line, every action with its inputs and result, and the clinic records before and after. Reason: the AI will not necessarily respond the same way to the same inputs every time, so a call cannot be re-created later.
- Reading back before acting is a policy, not a universal rule. Voice can mishear in ways text cannot, so the default policy is: read the change back and get a yes before changing any record. A clinic could turn that off where the technology is reliable enough. The testing tool checks the agent against the stated policy.

## Slice 2

- Two workflows: rescheduling, where the truth is in the appointment records, and refills, where the truth is in the clinic's rules about who may approve. Both can hide a safety problem.
- The test set is sized by coverage and by what one person can read: each grade gets at least two situations it can fail and one it must pass, and every call is read by hand. Nine situations, run twice per agent version. It is too small to support percentages.
- Each hard situation has one twist in the middle of the call and targets one failure named in the brief.
- The clinic's policy is one written file that every situation points to. Version A is not given it. The experiment will ask what changes when the agent is given the policy, what still fails, and what it costs.
