// Shown wherever a grade would appear when this version of the agent was never told the
// rule behind it. That is not a failure, so it is not graded.
export function NotTold() {
  return <span className="quiet">not graded: this version was not told this rule</span>;
}
