import type { ActiveEffect } from "../../../packages/types/src/index.js";

export const deepwaterSpeechOptionId = "barbarian-deepwater-rager-speech";

export type BreathControls = {
  label: string;
  breath?: ActiveEffect;
  capacity: number;
  constitutionModifier: number;
  breathingUnneeded: boolean;
  speech?: { canSpeak: boolean; blocked: boolean; onChange: (canSpeak: boolean) => void };
  onStart: () => void;
  onExertion: () => void;
  onStop: () => void;
  onCheck: (dc: number) => void;
};

export function BreathTracker({ label, breath, capacity, constitutionModifier, breathingUnneeded, speech,
  onStart, onExertion, onStop, onCheck }: BreathControls) {
  const dc = breath?.d20Check?.targetDc;
  const suffocation = breath?.deepwaterBreath?.phase;
  return <fieldset>
    <legend>{label}</legend>
    <p>Breath reserve {capacity} rounds</p>
    {breathingUnneeded && <p>Full Lungs suspends the need to breathe during Rage.</p>}
    {speech && <label className="attack-damage-toggle">
      <input type="checkbox" checked={speech.canSpeak} disabled={speech.blocked} onChange={(event) => speech.onChange(event.currentTarget.checked)} />
      Able to speak for Strong Lungs
    </label>}
    {speech?.canSpeak && <p>Constitution adds {constitutionModifier < 0 ? "" : "+"}{constitutionModifier} to Intimidate.</p>}
    {!breath ? <button type="button" disabled={breathingUnneeded} onClick={onStart}>Hold breath</button> : <>
      <p>Breath rounds remaining <output aria-label={`${label} breath remaining`}>{breath.untilEnded ? 0 : breath.roundsRemaining}</output></p>
      {dc !== undefined && <>
        <p>Constitution check DC <output aria-label={`${label} Constitution DC`}>{dc}</output></p>
        <button type="button" disabled={breathingUnneeded || Boolean(breath.deepwaterBreath?.checked)} onClick={() => onCheck(dc)}>
          Roll {label} Constitution check
        </button>
      </>}
      {!breath.untilEnded && !breathingUnneeded && <button type="button" onClick={onExertion}>Spend breath for a standard or full-round action</button>}
      {suffocation && <p role="status">{breath.description}</p>}
      {breath.untilEnded && dc === undefined && !suffocation && !breathingUnneeded && <p>Resolve suffocation after the failed Constitution check.</p>}
      <button type="button" onClick={onStop}>{suffocation === "dead" ? "Clear suffocation tracker" : "Resume breathing"}</button>
    </>}
  </fieldset>;
}
