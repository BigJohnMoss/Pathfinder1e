import { useState } from "react";
import { rollD20Check } from "../../../packages/engine/src/index.js";
import type { Chokehold } from "../../../packages/types/src/index.js";

type ChokeholdRoll = { label: string; formula: string; rolls: number[]; total: number; verdict: string };

export function ChokeholdControls({ hold, onChange, onRoll, onRelease }: {
  hold: Chokehold;
  onChange: (hold: Chokehold) => void;
  onRoll: (roll: ChokeholdRoll) => void;
  onRelease: (targetDead?: boolean) => void;
}) {
  const [usedAction, setUsedAction] = useState(false);
  const resolveTurn = () => {
    setUsedAction(false);
    if (hold.suffocation) {
      const dying = hold.suffocation === "unconscious";
      if (dying) onChange({ ...hold, suffocation: "dying" });
      onRoll({ label: "Chokehold suffocation", formula: "Opponent turn", rolls: [], total: dying ? -1 : 0,
        verdict: dying ? "The opponent drops to −1 hit points and is dying." : "The opponent suffocates." });
      if (!dying) onRelease(true);
      return;
    }
    if (hold.breathRemaining > 0) {
      onChange({ ...hold, breathRemaining: Math.max(0, hold.breathRemaining - (usedAction ? 2 : 1)) });
      return;
    }
    const modifier = Math.floor((hold.constitution - 10) / 2);
    const check = rollD20Check(modifier);
    const success = check.total >= hold.checkDc;
    onChange(success
      ? { ...hold, checkDc: hold.checkDc + 1 }
      : { ...hold, suffocation: "unconscious" });
    onRoll({
      label: "Chokehold Constitution check",
      formula: `1d20 ${modifier < 0 ? "−" : "+"} ${Math.abs(modifier)}`,
      rolls: check.rolls,
      total: check.total,
      verdict: success ? `Success against DC ${hold.checkDc}`
        : `Failure against DC ${hold.checkDc} · The opponent falls unconscious at 0 hit points.`,
    });
  };
  return <fieldset className="precision-damage-controls">
    <legend>Active chokehold</legend>
    <p>The opponent is pinned and cannot breathe, speak, or cast spells with verbal components.</p>
    {hold.suffocation ? <p>Opponent is {hold.suffocation}.</p>
      : hold.breathRemaining > 0 ? <>
        <p>Breath remaining {hold.breathRemaining} rounds.</p>
        <label className="attack-damage-toggle"><input type="checkbox" checked={usedAction} onChange={(event) => setUsedAction(event.target.checked)} />
          Opponent took a standard or full-round action this turn</label>
      </> : <p>Opponent Constitution check DC {hold.checkDc}.</p>}
    <button type="button" onClick={resolveTurn}>Resolve opponent’s turn</button>
    <button type="button" className="secondary-button" onClick={() => onRelease()}>Release grapple</button>
  </fieldset>;
}
