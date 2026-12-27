import { useState, type Dispatch, type SetStateAction } from "react";
import { resolveAttackRoll, rollD20Check, rollDice } from "../../../packages/engine/src/index.js";
import { roundsPerMinute } from "../../../packages/engine/src/resist-energy.js";
import type { ActiveEffect, CharacterSpell } from "../../../packages/types/src/index.js";

export const brineDragonFeatureId = "shaman-deep-shaman-brine-dragon-form-su-16";
export const brineDragonPrefix = "brine-dragon-form-";
export const brineBreathUsedId = "brine-dragon-breath-used";
export const brineBreathCooldownId = "brine-dragon-breath-cooldown";
const roundsPerHour = 60 * roundsPerMinute;
const currencyInGold: Record<string, number> = { cp: 0.01, sp: 0.1, gp: 1, pp: 10 };

export function brineSpellBlockReason(spell: CharacterSpell, divine: boolean, eschewMaterials: boolean) {
  const materials = (spell.components ?? []).filter((component) =>
    /^M\b/.test(component.trim()) && !(divine && /^M\/DF\b/.test(component.trim())));
  if (!materials.length) return;
  const costly = materials.some((component) =>
    [...component.matchAll(/([\d,]+(?:\.\d+)?)\s*(cp|sp|gp|pp)\b(\s*(?:\/|per\b))?/gi)].some(([, amount, currency, scales]) =>
      Number(amount.replaceAll(",", "")) * currencyInGold[currency.toLowerCase()] > 1 || Boolean(scales)));
  if (!eschewMaterials || costly) return costly
    ? "This spell needs costly material components that are melded into Brine Dragon Form."
    : "This spell needs material components. Eschew Materials can replace minor components.";
}

const forms = [
  { size: "medium", level: 16, strength: 4, constitution: 2, naturalArmor: 4, fly: 60, darkvision: 60, blindsense: 0, dr: 0, acidImmune: false },
  { size: "large", level: 16, strength: 6, constitution: 4, naturalArmor: 6, fly: 90, darkvision: 60, blindsense: 0, dr: 5, acidImmune: false },
  { size: "huge", level: 18, strength: 10, constitution: 8, naturalArmor: 8, fly: 120, darkvision: 120, blindsense: 60, dr: 10, acidImmune: true },
] as const;
const attacks = {
  medium: { bite: "1d8", claw: "1d6", wing: "1d4", tail: "", reach: 5, biteReach: 10, breathDice: 6, line: 60, spellLevel: 6, breathLimit: 1 },
  large: { bite: "2d6", claw: "1d8", wing: "1d6", tail: "1d8", reach: 5, biteReach: 10, breathDice: 8, line: 80, spellLevel: 7, breathLimit: 2 },
  huge: { bite: "2d8", claw: "2d6", wing: "1d8", tail: "2d6", reach: 10, biteReach: 15, breathDice: 12, line: 100, spellLevel: 8, breathLimit: null },
} as const;

const modes = ["land", "submerged", "flight"] as const;
type Mode = typeof modes[number];

export function brineNaturalAttacks(size: keyof typeof attacks) {
  const { bite, claw, wing, tail, reach, biteReach } = attacks[size];
  return [
    { kind: "bite", name: "Dragon bite", damage: bite, secondary: false, strengthMultiplier: 1.5, reach: biteReach, damageType: "bludgeoning, piercing, and slashing" },
    ...[1, 2].map((number) => ({ kind: "claw", name: `Dragon claw ${number}`, damage: claw, secondary: false, strengthMultiplier: 1, reach, damageType: "piercing and slashing" })),
    ...[1, 2].map((number) => ({ kind: "wing", name: `Dragon wing ${number}`, damage: wing, secondary: true, strengthMultiplier: 0.5, reach, damageType: "bludgeoning" })),
    ...(tail ? [{ kind: "tail-slap", name: "Dragon tail slap", damage: tail, secondary: true, strengthMultiplier: 1.5, reach, damageType: "bludgeoning" }] : []),
  ];
}

export function brineFormPaused(id: string) {
  return id.startsWith(brineDragonPrefix) && /-submerged(?:-\d+)?$/.test(id);
}

export function resumeBrineSurfaceTime(effect: ActiveEffect) {
  const [size, mode, retainedLand] = effect.id.slice(brineDragonPrefix.length).split("-");
  const pausedRounds = Number(retainedLand);
  if (mode === "flight" && Number.isInteger(pausedRounds) && pausedRounds > 0) {
    return { ...effect, id: `${brineDragonPrefix}${size}-land`, roundsRemaining: pausedRounds, description: "Surface time is spent in one-hour increments." };
  }
}

export function activeBrineDragon(effects: ActiveEffect[], level: number) {
  const effect = effects.find(({ id }) => id.startsWith(brineDragonPrefix));
  if (!effect) return;
  const [size, mode, retainedLand] = effect.id.slice(brineDragonPrefix.length).split("-");
  const form = forms.find((entry) => entry.size === size && entry.level <= level);
  if (!form || !modes.some((entry) => entry === mode)) return;
  return { ...form, mode: mode as Mode, pausedRounds: mode === "land" ? 0 : Number(retainedLand) || 0, effect };
}

type Hours = { maximum: number | null; used: number; onUsedChange: (used: number) => void };

export function BrineDragonForm({ level, active, resource, unavailable, submerged, onEnvironmentChange, onEffectsChange }: {
  level: number;
  active: ReturnType<typeof activeBrineDragon>;
  resource: Hours;
  unavailable: boolean;
  submerged: boolean;
  onEnvironmentChange: (mode: Mode) => void;
  onEffectsChange: Dispatch<SetStateAction<ActiveEffect[]>>;
}) {
  const [size, setSize] = useState("large");
  const [chosenMode, setMode] = useState<Mode>();
  const [amount, setAmount] = useState("1");
  const mode = chosenMode ?? active?.mode ?? (submerged ? "submerged" : "land");
  const form = active ?? forms.find((entry) => entry.size === size && entry.level <= level) ?? forms[1];
  const remaining = Math.max(0, (resource.maximum ?? 0) - resource.used);
  const duration = Number(amount);
  const resumeLand = mode === "land" && Boolean(active?.pausedRounds);
  const free = mode === "submerged" || resumeLand;
  const cost = free ? 0 : Math.ceil(duration);
  const validDuration = free || (Number.isFinite(duration) && duration > 0 && (mode === "flight" || Number.isInteger(duration)));
  const canActivate = !unavailable && validDuration && cost <= remaining && (mode !== "submerged" || active?.mode !== mode);
  const remove = () => onEffectsChange((current) => current.filter(({ id }) => !id.startsWith(brineDragonPrefix)));

  const activate = () => {
    if (!canActivate) return;
    if (cost) resource.onUsedChange(resource.used + cost);
    const pausedRounds = active?.mode === "land" ? active.effect.roundsRemaining : active?.pausedRounds ?? 0;
    const rounds = resumeLand ? pausedRounds
      : mode === "land" ? duration * roundsPerHour : mode === "flight" ? Math.ceil(duration * roundsPerMinute) : 1;
    const time = !free && active?.mode === mode ? active.effect.roundsRemaining + rounds : rounds;
    const effect: ActiveEffect = {
      id: `${brineDragonPrefix}${form.size}-${mode}${pausedRounds && mode !== "land" ? `-${pausedRounds}` : ""}`,
      name: "Brine Dragon Form", target: "self", bonus: 0, roundsRemaining: time,
      description: mode === "submerged" ? "Underwater time is free." : mode === "flight" ? "Flight costs one hour per started minute." : "Surface time is spent in one-hour increments.",
    };
    onEffectsChange((current) => [...current.filter(({ id }) => !id.startsWith(brineDragonPrefix)), effect]);
    onEnvironmentChange(mode);
    setMode(undefined);
  };

  return <section className="class-options" aria-label="Brine Dragon Form"><article>
    <h3>Brine Dragon Form</h3>
    <output aria-label="Brine Dragon hours">{remaining}/{resource.maximum} hours remaining</output>
    {!active && <label>Brine dragon size<select value={form.size} onChange={(event) => setSize(event.target.value)}>
      {forms.filter((entry) => entry.level <= level).map((entry) => <option value={entry.size} key={entry.size}>{entry.size}</option>)}
    </select></label>}
    <label>Brine dragon activity<select value={mode} onChange={(event) => {
      setMode(event.target.value as Mode);
      setAmount("1");
    }}>
      <option value="land">At the surface or on land</option><option value="submerged">Underwater</option><option value="flight">Flying</option>
    </select></label>
    {!free && <label>{mode === "flight" ? "Minutes of flight" : "Hours on the surface"}
      <input type="number" step={mode === "flight" ? "any" : 1} min={mode === "flight" ? 0 : 1} max={remaining}
        value={amount} onChange={(event) => setAmount(event.target.value)} />
    </label>}
    <button type="button" disabled={!canActivate} onClick={activate}>{active ? resumeLand ? "Resume paid surface time" : "Change or extend Brine Dragon activity" : "Assume Brine Dragon Form"}</button>
    {active && <>
      <button type="button" className="secondary-button" onClick={remove}>End Brine Dragon Form</button>
      <p>Fly {active.fly} ft. (poor) · breathe underwater</p>
      {active.mode !== "land" && active.pausedRounds > 0 && <p>{active.pausedRounds} paid surface rounds paused {active.mode === "submerged" ? "underwater" : "during flight"}.</p>}
    </>}
  </article></section>;
}

export function BrineDragonBreath({ size, wisdomModifier, used, cooldown, unavailable, onBreath }: {
  size: keyof typeof attacks;
  wisdomModifier: number;
  used: number;
  cooldown: number;
  unavailable: boolean;
  onBreath: (wait: number) => void;
}) {
  const [damage, setDamage] = useState<number>();
  const [modifierInput, setModifierInput] = useState("0");
  const [result, setResult] = useState("");
  const profile = attacks[size];
  const remaining = profile.breathLimit === null ? null : Math.max(0, profile.breathLimit - used);
  const dc = 10 + profile.spellLevel + wisdomModifier;
  const canBreathe = !unavailable && !cooldown && remaining !== 0;
  const modifier = Number(modifierInput);
  const validSave = modifierInput.trim() && Number.isInteger(modifier) && Math.abs(modifier) <= 999;
  const breathe = () => {
    if (!canBreathe) return;
    setDamage(rollDice(profile.breathDice, 8).total);
    setResult("");
    onBreath(size === "medium" ? 0 : rollDice(1, 4).total);
  };
  const save = () => {
    if (damage === undefined || !validSave) return;
    const roll = rollD20Check(modifier);
    const passed = resolveAttackRoll(roll, Math.max(1, dc)).hit;
    setResult(`Reflex ${roll.total} vs. DC ${dc}. ${passed ? "Saved" : "Failed"}. ${passed ? Math.floor(damage / 2) : damage} acid damage.`);
  };
  return <section className="class-options" aria-label="Brine Dragon Breath"><article>
    <h3>Brine Dragon Breath</h3>
    <p>Standard action · {profile.line}-foot line · {profile.breathDice}d8 acid · Reflex DC {dc} for half</p>
    <output aria-label="Brine Dragon breath uses">{remaining === null ? "Unlimited uses" : `${remaining}/${profile.breathLimit} uses remaining today`}{cooldown ? ` · ready in ${cooldown} round${cooldown === 1 ? "" : "s"}` : ""}</output>
    <button type="button" disabled={!canBreathe} onClick={breathe}>Breathe acid</button>
    {damage !== undefined && <>
      <p>Rolled {damage} acid damage for the line. A successful save reduces it to {Math.floor(damage / 2)}.</p>
      <label>Target Reflex modifier<input type="number" min={-999} max={999}
        value={modifierInput} onChange={(event) => setModifierInput(event.target.value)} /></label>
      <button type="button" disabled={!validSave} onClick={save}>Roll breath target save</button>
      {result && <output aria-label="Breath target result">{result}</output>}
    </>}
  </article></section>;
}

const frightfulPrefix = "brine-frightful-";
const frightfulImmunityPrefix = "brine-frightful-ward-";

export function BrineFrightfulPresence({ hitDice, wisdomModifier, effects, onEffectsChange }: {
  hitDice: number;
  wisdomModifier: number;
  effects: ActiveEffect[];
  onEffectsChange: Dispatch<SetStateAction<ActiveEffect[]>>;
}) {
  const [targetInput, setTargetInput] = useState("");
  const [hitDiceInput, setHitDiceInput] = useState("1");
  const [modifierInput, setModifierInput] = useState("0");
  const [inRange, setInRange] = useState(false);
  const [fearImmune, setFearImmune] = useState(false);
  const [result, setResult] = useState("");
  const target = targetInput.trim();
  const targetHitDice = Number(hitDiceInput);
  const modifier = Number(modifierInput);
  const dc = 10 + attacks.huge.spellLevel + wisdomModifier;
  const targetKey = target.toLowerCase();
  const immunityId = frightfulImmunityPrefix + targetKey;
  const immune = effects.some(({ id }) => id === immunityId);
  const valid = target && inRange && !fearImmune && !immune && Number.isInteger(targetHitDice)
    && targetHitDice >= 1 && targetHitDice < hitDice && modifierInput.trim()
    && Number.isInteger(modifier) && Math.abs(modifier) <= 999;

  const frighten = () => {
    if (!valid) return;
    const roll = rollD20Check(modifier);
    const saved = resolveAttackRoll(roll, Math.max(1, dc)).hit;
    const condition = targetHitDice <= 4 ? "Panicked" : "Shaken";
    const rounds = saved ? 1 : rollDice(5, 6).total;
    const id = saved ? immunityId : frightfulPrefix + targetKey;
    onEffectsChange((current) => [...current.filter((effect) => effect.id !== id), {
      id, name: saved ? `Frightful Presence immunity (${target})` : `${condition} (${target})`,
      target: "enemy", bonus: 0, roundsRemaining: rounds,
      ...(saved ? { daysRemaining: 1, description: "Immune to this Shaman’s frightful presence for 24 hours." }
        : { description: `${condition} from Brine Dragon Form’s frightful presence.` }),
    }]);
    setResult(`Will ${roll.total} vs. DC ${dc}. ${saved ? "Saved. Immune for 24 hours." : `${condition} for ${rounds} rounds.`}`);
  };

  return <section className="class-options" aria-label="Brine Dragon Frightful Presence"><article>
    <h3>Frightful Presence</h3>
    <p>Free action during an attack or charge · 30 feet · Will DC {dc} · mind-affecting fear</p>
    <label>Frightful Presence target<input maxLength={54} value={targetInput} onChange={(event) => {
      setTargetInput(event.target.value);
      setResult("");
    }} /></label>
    <label>Target Hit Dice<input type="number" min={1} value={hitDiceInput} onChange={(event) => setHitDiceInput(event.target.value)} /></label>
    <label>Target Will modifier<input type="number" min={-999} max={999} value={modifierInput} onChange={(event) => setModifierInput(event.target.value)} /></label>
    <label><input type="checkbox" checked={inRange} onChange={(event) => setInRange(event.target.checked)} />
      Opponent witnessed the action within 30 feet</label>
    <label><input type="checkbox" checked={fearImmune} onChange={(event) => setFearImmune(event.target.checked)} />
      Opponent is immune to mind-affecting fear</label>
    {targetHitDice >= hitDice && <p>Frightful Presence affects opponents with fewer than {hitDice} Hit Dice.</p>}
    {immune && <p>This opponent saved and is immune for 24 hours.</p>}
    <button type="button" disabled={!valid} onClick={frighten}>Resolve Frightful Presence</button>
    {result && <output aria-label="Frightful Presence result">{result}</output>}
  </article></section>;
}
