import { useState } from "react";
import type { ActiveEffect } from "../../../packages/types/src/index.js";

export const deepwaterBreathId = "barbarian-deepwater-rager-held-breath";
export const deepwaterSpeechOptionId = "barbarian-deepwater-rager-speech";

export type StrongLungsControls = {
  breath?: ActiveEffect;
  capacity: number;
  constitutionModifier: number;
  canSpeak: boolean;
  speechBlocked: boolean;
  onSpeech: (canSpeak: boolean) => void;
  onStart: () => void;
  onStop: () => void;
  onCheck: (dc: number) => void;
};

export function StrongLungs({ breath, capacity, constitutionModifier, canSpeak, speechBlocked,
  onSpeech, onStart, onStop, onCheck, round }: StrongLungsControls & { round: number }) {
  const [checkedRound, setCheckedRound] = useState<number>();
  const dc = breath?.d20Check?.targetDc;
  return <fieldset>
    <legend>Strong Lungs</legend>
    <p>Breath reserve {capacity} rounds</p>
    <label className="attack-damage-toggle">
      <input type="checkbox" checked={canSpeak} disabled={speechBlocked} onChange={(event) => onSpeech(event.currentTarget.checked)} />
      Able to speak for Strong Lungs
    </label>
    {canSpeak && <p>Constitution adds {constitutionModifier < 0 ? "" : "+"}{constitutionModifier} to Intimidate.</p>}
    {!breath ? <button type="button" onClick={() => { setCheckedRound(undefined); onStart(); }}>Hold breath</button> : <>
      <p>Breath rounds remaining <output aria-label="Strong Lungs breath remaining">{breath.untilEnded ? 0 : breath.roundsRemaining}</output></p>
      {dc !== undefined && <>
        <p>Constitution check DC <output aria-label="Strong Lungs Constitution DC">{dc}</output></p>
        <button type="button" disabled={checkedRound === round} onClick={() => { setCheckedRound(round); onCheck(dc); }}>
          Roll Strong Lungs Constitution check
        </button>
      </>}
      {breath.untilEnded && dc === undefined && <p>Resolve suffocation after the failed Constitution check.</p>}
      <button type="button" onClick={onStop}>Resume breathing</button>
    </>}
  </fieldset>;
}
