import { useState, type Dispatch, type SetStateAction } from "react";
import { roundsPerMinute } from "../../../packages/engine/src/resist-energy.js";
import type { ActiveEffect } from "../../../packages/types/src/index.js";

export const brineDragonFeatureId = "shaman-deep-shaman-brine-dragon-form-su-16";
export const brineDragonPrefix = "brine-dragon-form-";
const roundsPerHour = 60 * roundsPerMinute;

const forms = [
  { size: "medium", level: 16, strength: 4, constitution: 2, naturalArmor: 4, fly: 60, darkvision: 60, blindsense: 0, dr: 0, acidImmune: false },
  { size: "large", level: 16, strength: 6, constitution: 4, naturalArmor: 6, fly: 90, darkvision: 60, blindsense: 0, dr: 5, acidImmune: false },
  { size: "huge", level: 18, strength: 10, constitution: 8, naturalArmor: 8, fly: 120, darkvision: 120, blindsense: 60, dr: 10, acidImmune: true },
] as const;

const modes = ["land", "submerged", "flight"] as const;
type Mode = typeof modes[number];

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
