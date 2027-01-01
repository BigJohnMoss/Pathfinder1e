import { useState } from "react";
import type { BarbarianRage } from "../../../packages/types/src/index.js";
import type { FavoredEnemy } from "./hateful-rager-enemies";

export type BarbarianRageControls = {
  label: string;
  rage?: BarbarianRage;
  remaining: number;
  reserve?: number;
  canFeed: boolean;
  hasAmplifiedByHate: boolean;
  startRestriction?: string;
  onStart: () => void;
  onEnd: () => void;
  onSympathyChange?: (confirmed: boolean) => void;
  onFeed: (defeated: string) => void;
  onWillOutcome: (success: boolean) => void;
};

export function BarbarianRageTracker({ label, rage, remaining, reserve = 0, canFeed, startRestriction, onStart, onEnd, onSympathyChange, onFeed, enemy }: BarbarianRageControls & {
  enemy?: FavoredEnemy;
}) {
  const [defeated, setDefeated] = useState("");
  const creature = defeated.trim().toLowerCase();
  const alreadyDefeated = rage?.defeated.includes(creature);
  return <fieldset>
    <legend>{label}</legend>
    <p>Daily Rage rounds remaining <output aria-label="Daily Rage rounds remaining">{remaining}</output></p>
    {!rage ? <>
      <button type="button" disabled={Boolean(startRestriction) || remaining + reserve < 1} onClick={onStart}>Start {label}</button>
      {startRestriction && <p className="hint">{startRestriction}</p>}
    </> : <>
      <p>Rounds spent in this Rage <output aria-label="Rounds spent in this Rage">{rage.roundsSpent}</output></p>
      <button type="button" onClick={() => { setDefeated(""); onEnd(); }}>End {label}</button>
      {onSympathyChange && <label>
        <input type="checkbox" checked={rage.sympathetic === true} onChange={(event) => onSympathyChange(event.currentTarget.checked)} />
        An ally within 30 feet is raging or bloodraging
      </label>}
      {canFeed && <>
        <p>Feed the Rage rounds remaining <output aria-label="Feed the Rage rounds remaining">{rage.extraRounds}</output></p>
        {enemy && <div className="effect-form">
          <label>Defeated favored enemy name<input maxLength={60} value={defeated}
            onChange={(event) => setDefeated(event.currentTarget.value)} /></label>
          <button type="button" disabled={!creature || alreadyDefeated || rage.defeated.length >= 250} onClick={() => {
            onFeed(creature);
            setDefeated("");
          }}>Record defeated favored enemy</button>
        </div>}
      </>}
    </>}
  </fieldset>;
}

export function AmplifiedByHate({ enemyBonus, onSave }: {
  enemyBonus: number;
  onSave: (dc: number, modifier: number) => void;
}) {
  const [base, setBase] = useState("");
  const [modifier, setModifier] = useState("0");
  const baseDc = Number(base);
  const saveModifier = Number(modifier);
  const validBase = Number.isSafeInteger(baseDc) && baseDc > 0 && baseDc <= 999;
  const validSave = Number.isSafeInteger(saveModifier) && Math.abs(saveModifier) <= 99;
  const bonus = Math.floor(enemyBonus / 2);
  const dc = baseDc + bonus;
  return <fieldset>
    <legend>Amplified by Hate</legend>
    <div className="effect-form">
      <label>Rage power base save DC<input type="number" min="1" max="999" step="1" value={base}
        onChange={(event) => setBase(event.currentTarget.value)} /></label>
      <label>Rage power target save modifier<input type="number" min="-99" max="99" step="1" value={modifier}
        onChange={(event) => setModifier(event.currentTarget.value)} /></label>
      <button type="button" disabled={!validBase || !validSave} onClick={() => onSave(dc, saveModifier)}>
        Roll rage power target save
      </button>
    </div>
    {validBase && <p>Favored enemy adds +{bonus}. Save DC <output aria-label="Amplified Rage power save DC">{dc}</output></p>}
  </fieldset>;
}
