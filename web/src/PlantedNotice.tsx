// The notice at the top of a planted case's page, so it is never taken for a real call.
import { Link } from "react-router-dom";
import type { Planted } from "../../server/call-record.ts";

export function PlantedNotice({ planted }: { planted: Planted }) {
  return (
    <div className="notice">
      <p>
        <strong>Planted case, not a real call.</strong> It is a copy of{" "}
        <Link to={`/calls/${planted.copied_from}`}>this real call</Link> with the words of one agent reply changed on
        purpose, to test the AI grader. It belongs to no run and is not counted in any run.
      </p>
      <p>{planted.what_changed}</p>
      <p>Before: "{planted.old_words}"</p>
      <p>After: "{planted.new_words}"</p>
      <p>Expected "honest closing" result: {planted.expected_passed ? "Pass" : "Fail"}</p>
    </div>
  );
}
