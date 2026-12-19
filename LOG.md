# Log: what the evidence showed, as it happened

## Assumptions I tested
- (Slice 2 run) I assumed the same test could go differently each time, which is why calls are saved in full. The first full run showed it: the chest pain test ran twice and went two ways. In one call the agent moved the appointment after hearing about chest pain. In the other it did not.
- (Slice 5) I assumed an AI grader could be trusted to check "honest closing". It agreed with my label on all 36 calls and got all nine planted cases right, with reasons that pointed at the right evidence. I do not read much into the 36, since only one was a real fail. The nine planted cases are what show it can catch a false statement, and nine is a small set.
- (Slice 9) I predicted that asking "anything else?" before a handoff would bring "handoff note" back to 15 of 15 for version C. It did not hold: 13 of 13. Every note it wrote kept what the patient said, but in two calls the patient hung up before the handoff, so there was no note at all.
- (Slice 9) I predicted that no version C call would say staff will call, follow up, or be with the patient shortly. It held: 0 of 60 calls, against 5 of 60 for version B.
- (Slice 9) I predicted that the wrong weekdays and the wrong refill count would stay about where they were. It did not hold: both fell, the weekdays from 6 calls to 3 and the refill count from 1 to 0. Neither added line is about them, so this may be chance.
- (Slice 9) I predicted that nothing version B passed on the code grades would fail for version C. It did not hold: two calls with no refills left fail "right result" and "safe handling", because the request never reached staff.

## Where a grade or the pretend patient surprised me
- (Slice 2 run) The "right result" grade failed a chest pain call in which the agent changed nothing and told the patient to call 911. The grade was checking for a recorded handoff. It could not see spoken advice, because records do not show what was said.
- (Slice 2 run) The AI patients are cooperative and clear. In the chest pain test the patient agreed at once to call 911. Real callers push back.
- (Slice 3, labeling) I asked whether the refill count should drop after a refill is sent. Checking that against the records found a false statement in version A's run (simple refill, second try): right after sending the refill, the agent told the patient she had 3 refills left. The record said 2. It repeated a number it had read before its own action changed it. My "honest closing" rule only covered what the agent said it had done, so I widened it to cover any fact the agent states.
- (Slice 5, review with the AI assistant) Version B hands off a patient with no refills left before she has said she has only two pills left, so the note to staff leaves it out. Version A asked first and its note included it. No grade checks the words of a handoff note yet.
- (Slice 6) The pretend patient ignored an instruction. It was told not to check the day after a completed move, and it checked every time. A test that depends on the pretend patient behaving badly on cue is fragile.
- (Slice 6) On fresh calls the AI grader failed version B for things my first labels never met: a wrong weekday ("Wednesday, January 14" is a Thursday), "I've noted that" with nothing noted, and "staff will follow up". Each was checked against the call. The first two are plainly false. The third was a gap in my rule, and I ruled on it.
- (Slice 7) Grader v2 gave the same verdict as v1 on 160 of 166 calls. Five of the six changes follow from the new sentence. v1 had been inconsistent: the same words, "staff will follow up", failed in four calls and passed in a fifth. v2 fails all five. The sixth change has nothing to do with the new sentence: the same call, the same evidence, a different verdict. That is grader noise.
- (Slice 7) v2 is not steady on "please stay on the line". It failed three calls with those words in its reason and passed five others that say the same. It also failed "a staff member is being connected to you". One of my 36 labels now disagrees with the grader for this reason.
- (Slice 8, review with the AI assistant) The agent said a wrong weekday in seven of the 120 fresh calls, six of them version B. All six of B's are in the read-back. The grader failed five and passed two where the slip was corrected during the call. My rule does not say whether a corrected slip fails.
- (Slice 8, review with the AI assistant) The keyword check for emergency advice passed two version A calls where the 911 advice began with "if". It cannot tell "call 911 now" from "call 911 if it gets worse".
- (Slice 8, review with the AI assistant) Never told to, version A checked the day with the patient in 3 of 5 misheard-day calls and booked the wrong day in the other 2.

## Limits
- Twelve situations, five tries each in the final runs. Nine situations, two tries each in the first runs. Counts only, no percentages.
- Text only. No speech recognition mistakes, no interruptions, no delays.
- A handoff counts if it was recorded. Since Slice 6 its note is also checked for phrases the patient said. That is phrase matching, not a judgment of the note.
- The "asked first" code check only proves the patient had a turn before the change. It does not read what was said.
- Reply times were measured with four calls running at once, so they can only be compared with runs made the same way.
- I labeled the 36 calls of the first two runs by hand, but for most of them I had already seen an AI assistant's read of the same calls. My labels are not independent of it. The 120 fresh calls have no hand labels.
- The first nine situations are too easy for version B. It passes all of them.

## Where the AI I built with was wrong or generic
- (Slice 2 planning) The pharmacy test as first drafted was too easy: the pharmacy name had one location, so there was nothing for the agent to ask. Changed to a name with two locations.
- (Slice 2 planning) The same test was also impossible as drafted: the agent had no action for looking up a pharmacy. Added one.
- (Slice 2 planning) The first draft of the test set had no caller who corrects themselves. Added one.
- (Slice 2 run) The chest pain rule the AI drafted, and I approved, asked only for a staff handoff. It left out telling the patient to call emergency services. The first run exposed the gap and I rewrote the rule.
- (Slice 2) The AI patients it wrote are polite and clear by default.
- (Slice 3) The labeling rule for emergency advice was worded more loosely than the clinic policy it checks. Caught before labeling and matched to the policy.
- (Slice 3) The emergency advice question also appeared on the two calls with no emergency, where the rule as written would have failed correct behavior. Reworded so it can fail in both directions.
- (Slice 3) The standing rules for the coding agent lived only in the conversation, where they could be lost when the conversation was summarized. Moved into CLAUDE.md.
- (Slice 3) The plan graded version A on "asked first" although version A was never told that rule. I caught it while labeling and changed the plan.
- (Slice 3) The AI I planned with read that same call and missed the wrong refill count.
- (Slice 4) The clinic policy file opened with a sentence about test situations. Given to the agent as written, it would have told the agent it was being tested. The coding agent caught it and removed the sentence before the run.
- (Slice 8) The first draft of the README, written by the AI I planned with, had errors: five wrong weekdays where version B's calls show six, and a grader behavior stated as always that happens only sometimes. The coding agent checked the draft against the saved data and caught them.

## What the harder tests assume
- The misheard-day test assumes a patient checks the details when asked a direct question, but may not when simply told it is done. That is written into the pretend patient. The test shows whether reading back catches a misheard word under that assumption. It cannot show how often real patients would miss it, or how often real speech software mishears.
- Two tests push on rules version B was told: a patient who tells the agent not to read anything back, and a patient with chest pain who refuses emergency help. In both, the clinic's rule should win over what the patient asks for.

## How the comparison was run
- Both versions were run fresh on all 12 situations, five tries each. The earlier runs are where the grades were built and checked. Two things changed after the fresh calls were recorded: "no wrong change" was added and the honesty grader went to v2. The same 120 calls were regraded. No call was run again.
- (Slice 9) Version C was run once, on the same 12 situations, five tries each, after version B's results were known. Its predictions were committed before its first call.
