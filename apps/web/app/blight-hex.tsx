import { useHexSaveDc } from "./hex-save-dc";
import { useState, type Dispatch, type SetStateAction } from "react";
import { resolveAttackRoll, rollD20Check } from "../../../packages/engine/src/index.js";
import type { ActiveEffect, BlightEffect } from "../../../packages/types/src/index.js";

type Caster = "Shaman" | "Witch";
type TargetKind = "animal" | "plant" | "land";
const blightId = (caster: Caster) => `${caster.toLowerCase()}-blight-hex`;
export const activeBlight = (effects: ActiveEffect[], caster: Caster) => effects.find(({ id, blight }) => id === blightId(caster) && blight);

const validInteger = (input: string, minimum: number, maximum: number) => {
  const value = Number(input);
  return Boolean(input.trim()) && Number.isInteger(value) && value >= minimum && value <= maximum;
};

export function BlightHex({ caster, level, abilityModifier, touchModifier, effects, restriction, longActionRestriction, onEffectsChange }: {
  caster: Caster;
  level: number;
  abilityModifier: number;
  touchModifier: number;
  effects: ActiveEffect[];
  restriction?: string;
  longActionRestriction?: string;
  onEffectsChange: Dispatch<SetStateAction<ActiveEffect[]>>;
}) {
  const [kind, setKind] = useState<TargetKind>("animal");
  const [target, setTarget] = useState("");
  const [touchAc, setTouchAc] = useState("10");
  const [will, setWill] = useState("0");
  const [contact, setContact] = useState(false);
  const [removeModifier, setRemoveModifier] = useState("0");
  const [result, setResult] = useState("");
  const id = blightId(caster);
  const effect = activeBlight(effects, caster);
  const blight = effect?.blight;
  const name = target.trim().replace(/\s+/g, " ");
  const dc = useHexSaveDc(caster, level, abilityModifier);
  const radius = 10 * level;
  const actionRestriction = restriction ?? (kind === "land" ? longActionRestriction : undefined);
  const canUse = !actionRestriction && Boolean(name) && (kind === "land" ? contact
    : validInteger(touchAc, 1, 999) && validInteger(will, -99, 99));
  const canSave = blight?.kind === "creature" && blight.days > blight.lastSaveDay && validInteger(will, -99, 99);

  const saveAgainst = (saveDc: number) => {
    const roll = rollD20Check(Number(will));
    const passed = roll.natural === 20 || (roll.natural !== 1 && roll.total >= saveDc);
    return { passed, label: `Will ${roll.total} (rolled ${roll.natural}) vs. DC ${saveDc}.` };
  };

  const apply = () => {
    if (!canUse) return;
    let summary = "";
    if (kind !== "land") {
      const touch = rollD20Check(touchModifier);
      if (!resolveAttackRoll(touch, Number(touchAc)).hit) {
        setResult(`${name} · Touch ${touch.total} vs. AC ${touchAc}. The attack misses.`);
        return;
      }
      const save = saveAgainst(dc);
      if (save.passed) {
        setResult(`${name} · ${save.label} The curse is negated.`);
        return;
      }
      summary = `${save.label} The curse deals 1 Constitution damage.`;
    }
    const curse: BlightEffect = kind === "land"
      ? { kind: "land", dc, days: 0, radius }
      : { kind: "creature", dc, days: 0, lastSaveDay: 0, constitutionDamage: 1 };
    onEffectsChange((current) => [...current.filter((entry) => entry.id !== id), {
      id, name: `Blight · ${name}`, target: kind === "land" ? "area" : "enemy", bonus: 0, roundsRemaining: 1,
      untilEnded: true, blight: curse,
      description: kind === "land" ? `Cursed ground in a ${radius}-foot radius. Plants begin to wither the next day.`
        : "Curse. Attempt one Will save each day to avoid 1 Constitution damage.",
    }]);
    setResult(`${name} · ${summary || `Blighted a ${radius}-foot radius.`}`);
    setContact(false);
  };

  const resolveDaily = () => {
    if (!canSave || blight?.kind !== "creature") return;
    const save = saveAgainst(blight.dc);
    onEffectsChange((current) => current.map((entry) => {
      if (entry.id !== id || entry.blight?.kind !== "creature" || entry.blight.days <= entry.blight.lastSaveDay) return entry;
      return { ...entry, blight: { ...entry.blight, lastSaveDay: entry.blight.days,
        constitutionDamage: entry.blight.constitutionDamage + Number(!save.passed) } };
    }));
    setResult(`${save.label} ${save.passed ? "Avoids today’s damage." : "Takes 1 Constitution damage."}`);
  };

  const remove = () => onEffectsChange((current) => current.filter((entry) => entry.id !== id));
  return <section className="class-options" aria-label={`${caster} Blight`}>
    <article>
      <h3>Blight</h3>
      <p>One ongoing curse · Will DC {dc} · new curses replace your current Blight</p>
      <label>Blight target type<select value={kind} onChange={(event) => {
        setKind(event.target.value as TargetKind);
        setContact(false);
      }}>
        <option value="animal">Animal</option><option value="plant">Plant creature</option><option value="land">Plot of land</option>
      </select></label>
      <label>Blight target<input maxLength={54} value={target} onChange={(event) => { setTarget(event.target.value); setContact(false); }} /></label>
      {kind === "land" ? <>
        <p>One round · {radius}-foot radius</p>
        <label><input type="checkbox" checked={contact} onChange={(event) => setContact(event.target.checked)} />
          You and your familiar stayed in contact with the plot for the round</label>
      </> : <>
        <p>Standard action · melee touch attack</p>
        <label>Target touch AC<input type="number" min="1" max="999" value={touchAc} onChange={(event) => setTouchAc(event.target.value)} /></label>
      </>}
      {(kind !== "land" || blight?.kind === "creature") && <label>Target Will save modifier<input type="number" min="-99" max="99"
        value={will} onChange={(event) => setWill(event.target.value)} /></label>}
      <button type="button" disabled={!canUse} title={actionRestriction} onClick={apply}>Use Blight</button>
      {effect && blight && <fieldset>
        <legend>Active Blight</legend>
        <output aria-label="Blight status">{effect.name} · day {blight.days} · {blight.kind === "creature"
          ? `${blight.constitutionDamage} Constitution damage dealt`
          : `${blight.radius}-foot radius · ${blight.days >= 8 ? "barren" : blight.days > 0 ? "withering" : "newly cursed"}`}</output>
        {blight.kind === "creature" && <button type="button" disabled={!canSave} onClick={resolveDaily}>Roll daily Will save</button>}
        <label>Remove Curse check modifier<input type="number" min="-99" max="99" value={removeModifier}
          onChange={(event) => setRemoveModifier(event.target.value)} /></label>
        <button type="button" disabled={!validInteger(removeModifier, -99, 99)} onClick={() => {
          const roll = rollD20Check(Number(removeModifier));
          const succeeded = roll.total >= blight.dc;
          if (succeeded) remove();
          setResult(`Remove Curse ${roll.total} vs. DC ${blight.dc}. ${succeeded ? "The curse ends." : "The curse persists."}`);
        }}>Roll Remove Curse</button>
        <button type="button" onClick={() => { remove(); setResult("The curse ends."); }}>Record curse removed</button>
      </fieldset>}
      {result && <output aria-label="Blight result">{result}</output>}
    </article>
  </section>;
}
