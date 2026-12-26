import { useState, type Dispatch, type SetStateAction } from "react";
import { characterAlignmentLabel, characterAlignments, resolveAttackRoll, rollD20Check } from "../../../packages/engine/src/index.js";
import type { ActiveEffect, Alignment } from "../../../packages/types/src/index.js";

export const magicalExpertiseStudyPrefix = "visionary-studying-";
const magicalExpertiseLockPrefix = "visionary-expertise-target-";
const maximumNameLength = 80 - magicalExpertiseLockPrefix.length;
const detectionSpells = [
  ["magic", "Detect Magic"],
  ["chaotic", "Detect Chaos"],
  ["evil", "Detect Evil"],
  ["good", "Detect Good"],
  ["lawful", "Detect Law"],
];

export function VisionaryExpertise({ shamanLevel, wisdomModifier, effects, onEffectsChange }: {
  shamanLevel: number;
  wisdomModifier: number;
  effects: ActiveEffect[];
  onEffectsChange: Dispatch<SetStateAction<ActiveEffect[]>>;
}) {
  const [target, setTarget] = useState("");
  const [detector, setDetector] = useState("magic");
  const [alignment, setAlignment] = useState<Alignment>("neutral");
  const [willModifier, setWillModifier] = useState("0");
  const [result, setResult] = useState("");
  const study = effects.find(({ id }) => id.startsWith(magicalExpertiseStudyPrefix));
  const targetName = target.trim().replace(/\s+/g, " ");
  const targetId = targetName.toLowerCase().slice(0, maximumNameLength);
  const studyLock = magicalExpertiseLockPrefix + targetId;
  const targetLocked = effects.some(({ id }) => id === studyLock);
  const matchesAlignment = detector === "magic" || alignment.split("-").includes(detector);
  const canStudy = targetName.length > 0 && !targetLocked && matchesAlignment;
  const saveDc = 10 + Math.floor(shamanLevel / 2) + wisdomModifier;
  const saveModifier = Number(willModifier);
  const validSaveModifier = willModifier.trim() !== "" && Number.isInteger(saveModifier) && Math.abs(saveModifier) <= 999;
  const start = () => {
    if (!canStudy || study) return;
    const spell = detectionSpells.find(([id]) => id === detector)?.[1];
    if (!spell) return;
    setResult("");
    onEffectsChange((current) => [...current, {
      id: magicalExpertiseStudyPrefix + targetId,
      name: `Studying ${targetName}`,
      target: "enemy",
      bonus: 0,
      roundsRemaining: 1,
      startsAfterRounds: 2,
      description: `Continue studying with ${spell} for two rounds. Then attempt to discern magical expertise.`,
    }]);
  };
  const cancel = () => {
    if (study) onEffectsChange((current) => current.filter(({ id }) => id !== study.id));
  };
  const resolve = () => {
    if (!study || study.startsAfterRounds || !validSaveModifier) return;
    const roll = rollD20Check(saveModifier);
    const saved = resolveAttackRoll(roll, saveDc).hit;
    onEffectsChange((current) => {
      const remaining = current.filter(({ id }) => id !== study.id);
      if (saved) return remaining;
      return [...remaining, {
        id: magicalExpertiseLockPrefix + study.id.slice(magicalExpertiseStudyPrefix.length),
        name: `Expertise revealed: ${study.name.slice("Studying ".length)}`,
        target: "enemy",
        bonus: 0,
        roundsRemaining: 1,
        daysRemaining: 1,
        description: "This creature's magical expertise has been revealed. It is immune to this ability for 24 hours.",
      }];
    });
    setResult(`Will ${roll.total} vs. DC ${saveDc}. ${saved
      ? "The creature resists the study."
      : "Reveal any bloodlines, domains, hexes, schools, and mysteries the creature possesses."}`);
  };
  return <section className="class-options" aria-label="Discern Magical Expertise">
    <article>
      <h3>Discern Magical Expertise</h3>
      <p>Study one creature with an active detection spell for two rounds. Will DC {saveDc} negates the effect.</p>
      {study ? <>
        <output aria-label="Expertise study status">{study.startsAfterRounds
          ? `${study.name} · ${study.startsAfterRounds} round${study.startsAfterRounds === 1 ? "" : "s"} remaining`
          : `${study.name} · Ready to resolve`}</output>
        {!study.startsAfterRounds && <>
          <label>Target Will modifier<input type="number" min={-999} max={999} value={willModifier}
            onChange={(event) => setWillModifier(event.target.value)} /></label>
          <button type="button" disabled={!validSaveModifier} onClick={resolve}>Roll Discern Magical Expertise</button>
        </>}
        <button type="button" className="secondary-button" onClick={cancel}>Cancel expertise study</button>
      </> : <>
        <label>Creature to study<input value={target} maxLength={maximumNameLength}
          onChange={(event) => setTarget(event.target.value)} /></label>
        <label>Detection spell<select value={detector} onChange={(event) => setDetector(event.target.value)}>
          {detectionSpells.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
        </select></label>
        {detector !== "magic" && <label>Creature alignment<select value={alignment}
          onChange={(event) => setAlignment(event.target.value as Alignment)}>
          {characterAlignments.map((id) => <option key={id} value={id}>{characterAlignmentLabel(id)}</option>)}
        </select></label>}
        {!matchesAlignment && <p>The detection spell requires a matching alignment.</p>}
        {targetLocked && <p>This creature’s expertise can be revealed again after 24 hours.</p>}
        <button type="button" disabled={!canStudy} onClick={start}>Study magical expertise</button>
      </>}
      {result && <output aria-label="Discern Magical Expertise result">{result}</output>}
    </article>
  </section>;
}
