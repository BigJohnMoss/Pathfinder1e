import { useState } from "react";
import { rollD20Check, spellHasDescriptor } from "../../../packages/engine/src/index.js";
import type { ActiveEffect, CharacterSpell } from "../../../packages/types/src/index.js";
import { hexSaveDc } from "./hex-save-dc";

export const crashingWavesHexId = "shaman-spirit-hex-crashing-waves";

export type CrashingWavesCasting = {
  bonus: (spell: CharacterSpell) => number;
  onCast: (spell: CharacterSpell, casterLevel: number) => void;
};

export type CrashingWavesCast = {
  sequence: number;
  spell: string;
  casterLevel: number;
  bonus: number;
  dc?: number;
};

export function crashingWavesCasting(level: number, modifier: number, record: (cast: Omit<CrashingWavesCast, "sequence">) => void, dcBonus = 0): CrashingWavesCasting {
  const bonus = (spell: CharacterSpell) => spellHasDescriptor(spell, "water") ? (level >= 8 ? 2 : 1) : 0;
  return { bonus, onCast: (spell, casterLevel) => {
    const casterLevelBonus = bonus(spell);
    const dc = casterLevelBonus || level >= 16 ? hexSaveDc(level, modifier, dcBonus) : undefined;
    record({ spell: spell.name, casterLevel, bonus: casterLevelBonus, dc });
  } };
}

export function CrashingWaves({ cast, onAddEffect }: {
  cast: CrashingWavesCast | undefined;
  onAddEffect: (effect: ActiveEffect) => void;
}) {
  const [target, setTarget] = useState("");
  const [fortitude, setFortitude] = useState("0");
  const [confirmed, setConfirmed] = useState(false);
  const [saves, setSaves] = useState(new Map<string, string>());
  const name = target.trim().replace(/\s+/g, " ");
  const targetId = name.toLowerCase();
  const validSave = fortitude.trim() && Number.isInteger(Number(fortitude));
  const result = saves.get(targetId);
  const save = () => {
    if (!cast || cast.dc === undefined || !name || !validSave || !confirmed || result) return;
    const roll = rollD20Check(Number(fortitude));
    const passed = roll.natural === 20 || (roll.natural !== 1 && roll.total >= cast.dc);
    setSaves((current) => new Map(current).set(targetId, `${name} · Fortitude ${roll.total} (rolled ${roll.natural}) vs. DC ${cast.dc}. ${passed ? "Remains standing." : "Knocked prone."}`));
    if (!passed) onAddEffect({
      id: `waves-crashing-prone-${targetId}`, name: `Prone · ${name}`, target: "enemy", bonus: 0,
      roundsRemaining: 1, untilEnded: true, description: "Crashing Waves knocked this creature prone. End this condition when it stands.",
    });
  };
  return <section className="spell-panel" aria-label="Crashing Waves">
    <h2>Crashing Waves</h2>
    {cast && <output aria-label="Crashing Waves cast">{cast.spell} cast at caster level {cast.casterLevel}{cast.bonus > 0 ? ` (+${cast.bonus} from Crashing Waves)` : ""}.</output>}
    {cast?.dc !== undefined && <>
      <p>Creatures damaged by this spell must pass a Fortitude save against DC {cast.dc} or fall prone.</p>
      <label>Damaged creature <input value={target} maxLength={70} onChange={(event) => {
        setTarget(event.target.value);
        setConfirmed(false);
      }} /></label>
      <label>Creature Fortitude modifier <input type="number" step={1} value={fortitude} onChange={(event) => setFortitude(event.target.value)} /></label>
      <label><input type="checkbox" checked={confirmed} onChange={(event) => setConfirmed(event.target.checked)} /> This spell dealt damage to the creature</label>
      <button type="button" disabled={!name || !validSave || !confirmed || Boolean(result)} onClick={save}>Roll Crashing Waves Fortitude</button>
      {result && <output aria-label="Crashing Waves result" aria-live="polite">{result}</output>}
    </>}
  </section>;
}
