import { useState } from "react";
import type { ActiveEffect } from "../../../packages/types/src/index.js";

export type HideFromConstructsControls = {
  dc: number;
  active?: ActiveEffect;
  canStart: boolean;
  remaining: number;
  onStart: () => void;
  onEnd: () => void;
};

export function HideFromConstructs({ dc, active, canStart, remaining, onStart, onEnd, onCheck }: HideFromConstructsControls & {
  onCheck: (name: string, intelligent: boolean, modifier: number) => void;
}) {
  const [name, setName] = useState("");
  const [intelligent, setIntelligent] = useState(false);
  const [will, setWill] = useState("0");
  const target = name.trim();
  const checks = active?.constructDetection ?? [];
  const alreadyChecked = checks.some(({ name }) => name.toLowerCase() === target.toLowerCase());
  const valid = target && checks.length < 40 && !alreadyChecked
    && (!intelligent || (Number.isInteger(Number(will)) && Math.abs(Number(will)) <= 99));
  return <fieldset>
    <legend>Hide from Constructs</legend>
    {!active ? <button type="button" disabled={!canStart} onClick={onStart}>Activate Hide from Constructs</button> : <>
      <p>Active. Spend one daily Rage round each round after paying for Rage itself. {remaining} daily rounds remain.</p>
      <p>Intelligent constructs roll one Will save against DC <output aria-label="Hide from Constructs DC">{dc}</output>.</p>
      <label>Construct name<input maxLength={50} value={name} onChange={(event) => setName(event.currentTarget.value)} /></label>
      <label><input type="checkbox" checked={intelligent} onChange={(event) => setIntelligent(event.currentTarget.checked)} />
        Intelligent construct
      </label>
      {intelligent && <label>Construct Will modifier<input type="number" min="-99" max="99" value={will}
        onChange={(event) => setWill(event.currentTarget.value)} /></label>}
      <button type="button" disabled={!valid} onClick={() => onCheck(target, intelligent, Number(will))}>
        {intelligent ? "Roll construct Will save" : "Record mindless construct"}
      </button>
      {checks.length > 0 && <ul>{checks.map(({ name, detects }) => <li key={name}>{name} · {detects ? "Detects you" : "You remain hidden"}</li>)}</ul>}
      <button type="button" onClick={onEnd}>End Hide from Constructs</button>
      <p className="hint">End the effect after touching a construct or taking an offensive action that breaks the ward.</p>
    </>}
  </fieldset>;
}
