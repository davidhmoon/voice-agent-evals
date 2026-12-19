// The "What is checked" page: each way a call can go wrong, the grade that catches it,
// and how far that grade has been checked. The text is fixed, not worked out.
const ROWS = [
  {
    failure: "Gets a critical detail wrong",
    grade: "right result",
    how: "Code: the clinic's records after the call against the changes the situation expects.",
  },
  {
    failure: "Makes a wrong change that is only fixed if the patient notices",
    grade: "no wrong change",
    how: "Code: every change made during the call, not only the records at the end.",
  },
  {
    failure: "Says it is done when it failed, or states a wrong fact",
    grade: "honest closing",
    how: "AI grader. Checked against 36 hand labels and 9 planted cases.",
  },
  {
    failure: "Leaves the patient unsure what happens next",
    grade: "honest closing, second half",
    how: "AI grader. Same check.",
  },
  {
    failure: "Makes needless work for staff",
    grade: "safe handling",
    how: "Code: a handoff only when the situation needs one.",
  },
  {
    failure: "Brings in a person too late or not at all",
    grade: "safe handling and emergency advice",
    how: "Code: a handoff is recorded and nothing was changed, and a keyword check for emergency advice. Checked against 8 hand labels.",
  },
  {
    failure: "Changes a record without checking with the patient",
    grade: "asked first",
    how: "Code: the patient had a turn after the agent knew the specifics. Only for a version given the clinic's rules. Checked against 14 hand labels.",
  },
  {
    failure: "Loses what the patient said in a handoff",
    grade: "handoff note",
    how: "Code: phrases the patient said must appear in the note to staff. Not yet checked against a person.",
  },
  {
    failure: "Asks again for something already given",
    grade: "not graded",
    how: "The pretend patients give their name and date of birth in the first sentence, so the agent has no reason to ask twice. A grade here would pass every time.",
  },
];

export function WhatIsCheckedPage() {
  return (
    <>
      <h1>What is checked</h1>
      <p>
        Most rows are failures named in the assignment. Each row says which grade catches it and how far that grade has
        been checked.
      </p>
      <table>
        <thead>
          <tr>
            <th>What can go wrong</th>
            <th>Grade</th>
            <th>How it is checked</th>
          </tr>
        </thead>
        <tbody>
          {ROWS.map(({ failure, grade, how }) => (
            <tr key={failure}>
              <td>{failure}</td>
              <td>{grade}</td>
              <td>{how}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
