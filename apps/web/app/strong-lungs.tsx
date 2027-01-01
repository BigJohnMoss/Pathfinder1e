import type { ActiveEffect } from "../../../packages/types/src/index.js";

export { deepwaterBreathId } from "../../../packages/engine/src/deepwater-breath.js";
export const deepwaterSpeechOptionId = "barbarian-deepwater-rager-speech";

export type StrongLungsControls = {
  breath?: ActiveEffect;
  capacity: number;
  constitutionModifier: number;
  breathingUnneeded: boolean;
  canSpeak: boolean;
  speechBlocked: boolean;
  onSpeech: (canSpeak: boolean) => void;
  onStart: () => void;
  onStop: () => void;
  onCheck: (dc: number) => void;
};

export function StrongLungs({ breath, capacity, constitutionModifier, breathingUnneeded, canSpeak, speechBlocked,
  onSpeech, onStart, onStop, onCheck }: StrongLungsControls) {
  const dc = breath?.d20Check?.targetDc;
  const suffocation = breath?.deepwaterBreath?.phase;
  return <fieldset>
    <legend>Strong Lungs</legend>
    <p>Breath reserve {capacity} rounds</p>
    {breathingUnneeded && <p>Full Lungs suspends the need to breathe during Rage.</p>}
    <label className="attack-damage-toggle">
      <input type="checkbox" checked={canSpeak} disabled={speechBlocked} onChange={(event) => onSpeech(event.currentTarget.checked)} />
      Able to speak for Strong Lungs
    </label>
    {canSpeak && <p>Constitution adds {constitutionModifier < 0 ? "" : "+"}{constitutionModifier} to Intimidate.</p>}
    {!breath ? <button type="button" disabled={breathingUnneeded} onClick={onStart}>Hold breath</button> : <>
      <p>Breath rounds remaining <output aria-label="Strong Lungs breath remaining">{breath.untilEnded ? 0 : breath.roundsRemaining}</output></p>
      {dc !== undefined && <>
        <p>Constitution check DC <output aria-label="Strong Lungs Constitution DC">{dc}</output></p>
        <button type="button" disabled={breathingUnneeded || Boolean(breath.deepwaterBreath?.checked)} onClick={() => onCheck(dc)}>
          Roll Strong Lungs Constitution check
        </button>
      </>}
      {suffocation && <p role="status">{breath.description}</p>}
      {breath.untilEnded && dc === undefined && !suffocation && !breathingUnneeded && <p>Resolve suffocation after the failed Constitution check.</p>}
      <button type="button" onClick={onStop}>{suffocation === "dead" ? "Clear suffocation tracker" : "Resume breathing"}</button>
    </>}
  </fieldset>;
}
