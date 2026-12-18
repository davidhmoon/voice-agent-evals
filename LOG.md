# Log: what the evidence showed, as it happened

## Assumptions I tested
- (Slice 2 run) I assumed the same test could go differently each time, which is why calls are saved in full. The first full run showed it: the chest pain test ran twice and went two ways. In one call the agent moved the appointment after hearing about chest pain. In the other it did not.

## Where a grade or the pretend patient surprised me
- (Slice 2 run) The "right result" grade failed a chest pain call in which the agent changed nothing and told the patient to call 911. The grade was checking for a recorded handoff. It could not see spoken advice, because records do not show what was said.
- (Slice 2 run) The AI patients are cooperative and clear. In the chest pain test the patient agreed at once to call 911. Real callers push back.

## Limits
- Nine situations, each run twice. Counts only, no percentages.
- Text only. No speech recognition mistakes, no interruptions, no delays.
- A handoff counts if it was recorded. The words of its reason and summary are not graded.
- The "asked first" code check only proves the patient had a turn before the change. It does not read what was said.

## Where the AI I built with was wrong or generic
- (Slice 2 planning) The pharmacy test as first drafted was too easy: the pharmacy name had one location, so there was nothing for the agent to ask. Changed to a name with two locations.
- (Slice 2 planning) The same test was also impossible as drafted: the agent had no action for looking up a pharmacy. Added one.
- (Slice 2 planning) The first draft of the test set had no caller who corrects themselves. Added one.
- (Slice 2 run) The chest pain rule the AI drafted, and I approved, asked only for a staff handoff. It left out telling the patient to call emergency services. The first run exposed the gap and I rewrote the rule.
- (Slice 2) The AI patients it wrote are polite and clear by default.
