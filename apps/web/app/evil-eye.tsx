import { useHexSaveDc } from "./hex-save-dc";
import { useState, type Dispatch, type SetStateAction } from "react";
import { rollD20Check } from "../../../packages/engine/src/index.js";
import type { ActiveEffect } from "../../../packages/types/src/index.js";
import { witchHexRange } from "./witch-scar-range";
import { agonyEffectPrefix } from "./agony-hex";
import { misfortuneEffectPrefix } from "./misfortune-hex";
import { fortuneEffectPrefix } from "./fortune-hex";
import { protectiveLuckPrefix } from "./protective-luck-hex";
import { charmEffectPrefix } from "./charm-hex";
import { furyEffectPrefix } from "./fury-hex";

type Caster = "Shaman" | "Witch";
const categories = {
  ac: "Armor Class", ability: "Ability checks", attack: "Attack rolls", save: "Saving throws", skill: "Skill checks",
} as const;
type Category = keyof typeof categories;
const prefix = (caster: Caster) => `evil-eye-${caster.toLowerCase()}-`;
const effectName = (target: string, category: Category) => `Evil Eye · ${categories[category]} · ${target}`;
const targetOf = (effect: ActiveEffect) => effect.name.split(" · ").slice(2).join(" · ");

export function evilEyeArmorTargets(effects: ActiveEffect[]) {
  const targets = new Map<string, { key: string; name: string; penalty: number }>();
  for (const effect of effects) {
    if (![prefix("Shaman"), prefix("Witch")].some((source) => effect.id.startsWith(source + "ac-"))) continue;
    const name = targetOf(effect);
    if (!name) continue;
    const key = name.toLowerCase();
    targets.set(key, { name, key, penalty: Math.min(targets.get(key)?.penalty ?? 0, effect.bonus) });
  }
  return [...targets.values()];
}

export function EvilEye({ caster, level, abilityModifier, effects, sustainHex, showCast = true, restriction, onEffectsChange }: {
  caster: Caster;
  level: number;
  abilityModifier: number;
  effects: ActiveEffect[];
  sustainHex?: "Chant" | "Cackle";
  showCast?: boolean;
  restriction?: string;
  onEffectsChange: Dispatch<SetStateAction<ActiveEffect[]>>;
}) {
  const [target, setTarget] = useState("");
  const [distance, setDistance] = useState("30");
  const [will, setWill] = useState("0");
  const [visible, setVisible] = useState(true);
  const [immune, setImmune] = useState(false);
  const [category, setCategory] = useState<Category>("ac");
  const [nearby, setNearby] = useState(new Set<string>());
  const [result, setResult] = useState("");
  const name = target.trim().replace(/\s+/g, " ");
  const maxRange = caster === "Witch" ? witchHexRange(effects, name, 30) : 30;
  const casterPrefix = prefix(caster);
  const sustainId = `${casterPrefix}sustain-spent`;
  const active = effects.filter(({ id }) => id.startsWith(casterPrefix) && id !== sustainId);
  const extendable = [...active, ...effects.filter(({ id }) =>
    id.startsWith(charmEffectPrefix(caster)) || id.startsWith(misfortuneEffectPrefix(caster)) || id.startsWith(fortuneEffectPrefix(caster))
    || id.startsWith(protectiveLuckPrefix(caster))
    || sustainHex === "Chant" && id.startsWith(furyEffectPrefix)
    || caster === "Witch" && id.startsWith(agonyEffectPrefix))];
  const targets = [...new Map(extendable.map((effect) => {
    const targetName = targetOf(effect);
    return [targetName.toLowerCase(), targetName] as const;
  })).entries()];
  const dc = useHexSaveDc(caster, level, abilityModifier);
  const penalty = level >= 8 ? -4 : -2;
  const range = Number(distance);
  const modifier = Number(will);
  const canUse = !restriction && Boolean(name && distance.trim()) && visible && range >= 0 && range <= maxRange
    && (immune || Boolean(will.trim()) && Number.isInteger(modifier) && Math.abs(modifier) <= 99);
  const sustained = extendable.filter((effect) => nearby.has(targetOf(effect).toLowerCase()));
  const canSustain = !restriction && sustained.length > 0 && !effects.some(({ id }) => id === sustainId);
  const apply = () => {
    if (!canUse) return;
    if (immune) {
      setResult(`${name} is immune to mind-affecting effects.`);
      return;
    }
    const save = rollD20Check(modifier);
    const succeeds = save.natural === 20 || (save.natural !== 1 && save.total >= dc);
    const duration = succeeds ? 1 : Math.max(1, 3 + abilityModifier);
    const id = `${casterPrefix}${category}-${name.toLowerCase()}`;
    const effect = {
      id, name: effectName(name, category), target: "enemy" as const, bonus: penalty, roundsRemaining: duration,
      description: `${penalty} to ${categories[category]}.`,
    };
    onEffectsChange((current) => [...current.filter((entry) => entry.id !== id), {
      ...effect, roundsRemaining: Math.max(duration, current.find((entry) => entry.id === id)?.roundsRemaining ?? 0),
    }].slice(-20));
    setResult(`${name} · Will ${save.total} (rolled ${save.natural}) vs. DC ${dc}. ${penalty} to ${categories[category]} for ${duration} round${duration === 1 ? "" : "s"}.`);
  };
  const sustain = () => {
    if (!canSustain || !sustainHex) return;
    onEffectsChange((current) => [...current.map((effect) =>
      sustained.some(({ id }) => id === effect.id) ? { ...effect, roundsRemaining: effect.roundsRemaining + 1 } : effect), {
      id: sustainId, name: `${caster} ${sustainHex} move action spent`, target: "self" as const, bonus: 0, roundsRemaining: 1,
      description: "The hexes on nearby creatures last one more round.",
    }].slice(-20));
    setResult(`${sustainHex} extends ${sustained.length} hex effect${sustained.length === 1 ? "" : "s"}.`);
  };
  if (!showCast && !extendable.length) return null;
  return <section className="class-options" aria-label={showCast ? `${caster} Evil Eye` : `${caster} ${sustainHex}`}>
    <article>
      <h3>{showCast ? "Evil Eye" : sustainHex}</h3>
      {showCast && <>
      <p>Standard action · visible target within {maxRange} feet · Will DC {dc}</p>
      <label>Evil Eye target<input maxLength={44} value={target} onChange={(event) => setTarget(event.target.value)} /></label>
      <label>Target distance in feet<input type="number" min="0" max={maxRange} value={distance} onChange={(event) => setDistance(event.target.value)} /></label>
      <label>Target Will save modifier<input type="number" min="-99" max="99" value={will} onChange={(event) => setWill(event.target.value)} /></label>
      <label>Penalty applies to<select value={category} onChange={(event) => setCategory(event.target.value as Category)}>
        {Object.entries(categories).map(([id, label]) => <option value={id} key={id}>{label}</option>)}
      </select></label>
      <label><input type="checkbox" checked={visible} onChange={(event) => setVisible(event.target.checked)} /> You can see this target</label>
      <label><input type="checkbox" checked={immune} onChange={(event) => setImmune(event.target.checked)} /> Target is immune to mind-affecting effects</label>
      <button type="button" disabled={!canUse} title={restriction} onClick={apply}>Use Evil Eye</button>
      </>}
      {result && <output aria-label={showCast ? "Evil Eye result" : `${sustainHex} result`}>{result}</output>}
      {active.length > 0 && <ul aria-label="Active Evil Eye effects">{active.map((effect) => <li key={effect.id}>
        {effect.name} · {effect.bonus} · {effect.roundsRemaining} round{effect.roundsRemaining === 1 ? "" : "s"}
      </li>)}</ul>}
      {sustainHex && targets.length > 0 && <fieldset>
        <legend>Targets within 30 feet for {sustainHex}</legend>
        {targets.map(([key, entry]) => <label key={key}><input type="checkbox" checked={nearby.has(key)}
          onChange={(event) => setNearby((current) => {
            const next = new Set(current);
            if (event.target.checked) next.add(key);
            else next.delete(key);
            return next;
          })} /> {entry}</label>)}
        <button type="button" disabled={!canSustain} onClick={sustain}>{sustainHex} (move action)</button>
      </fieldset>}
    </article>
  </section>;
}
