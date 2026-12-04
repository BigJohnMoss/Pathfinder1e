import { useState } from "react";

type MovementPace = "half" | "full" | "prone";
type MovementCheck = { dc: number; throughSpace: boolean; action: "move" | "full-round" };

function boundedInteger(value: string, minimum: number, maximum: number) {
  return Math.max(minimum, Math.min(maximum, Math.trunc(Number(value)) || 0));
}

export function AcrobaticsMovement({ modifier, ranks, fullSpeedPenalty, speedRestricted, onRoll }: {
  modifier: number;
  ranks: number;
  fullSpeedPenalty: number;
  speedRestricted: boolean;
  onRoll: (input: MovementCheck) => void;
}) {
  const [throughSpace, setThroughSpace] = useState(false);
  const [pace, setPace] = useState<MovementPace>("half");
  const [cmd, setCmd] = useState(10);
  const [previousOpponents, setPreviousOpponents] = useState(0);
  const [situational, setSituational] = useState(0);
  const prone = pace === "prone";
  const dc = Math.max(0, cmd + (throughSpace ? 5 : 0) + 2 * previousOpponents
    + (prone ? 5 : pace === "full" ? fullSpeedPenalty : 0) + situational);
  const requiresTraining = throughSpace && ranks < 1;
  return <details className="maneuver-controls">
    <summary>Move past enemies (Acrobatics)</summary>
    <div className="custom-roll maneuver-fields">
      <label>Acrobatics route<select value={throughSpace ? "space" : "threatened"}
        onChange={(event) => setThroughSpace(event.target.value === "space")}>
        <option value="threatened">Threatened area</option>
        <option value="space">Enemy’s space</option>
      </select></label>
      <label>Acrobatics movement pace<select value={pace} onChange={(event) => setPace(event.target.value as MovementPace)}>
        <option value="half">Half speed</option><option value="full">Full speed</option><option value="prone">Prone (5 feet, full-round)</option>
      </select></label>
      <label>Acrobatics opponent CMD<input type="number" min="1" max="999" value={cmd}
        onChange={(event) => setCmd(boundedInteger(event.target.value, 1, 999))} /></label>
      <label>Previous opponents this round<input type="number" min="0" max="99" value={previousOpponents}
        onChange={(event) => setPreviousOpponents(boundedInteger(event.target.value, 0, 99))} /></label>
      <label>Acrobatics movement DC adjustment<input type="number" min="-99" max="99" value={situational}
        onChange={(event) => setSituational(boundedInteger(event.target.value, -99, 99))} /></label>
      {speedRestricted && <p>Armor or encumbrance prevents Acrobatics movement past enemies.</p>}
      {requiresTraining && <p>Moving through an enemy’s space requires at least one rank in Acrobatics.</p>}
      <button type="button" disabled={speedRestricted || requiresTraining}
        onClick={() => onRoll({ dc, throughSpace, action: prone ? "full-round" : "move" })}>
        Roll movement Acrobatics ({modifier < 0 ? "−" : "+"}{Math.abs(modifier)} vs. DC {dc})
      </button>
    </div>
  </details>;
}
