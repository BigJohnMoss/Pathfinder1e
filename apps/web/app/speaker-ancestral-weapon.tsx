import { useState } from "react";
import type { ActiveEffect } from "../../../packages/types/src/index.js";
import { roundsPerMinute } from "../../../packages/engine/src/resist-energy.js";
import type { DailyResource } from "./class-features";
import { equipmentItems } from "./equipment-panel";

export const ancestralWeaponEffectId = "speaker-ancestral-weapon";
export const ancestralWeaponReleasedId = "speaker-ancestral-weapon-released";

const ancestralWeapons = equipmentItems.filter(({ category, damage, weaponProficiency }) =>
  category === "weapon" && damage && (weaponProficiency === "simple" || weaponProficiency === "martial"));

export function ancestralWeaponProfile(level: number) {
  return { masterwork: level >= 3, ghostTouch: level >= 11, enhancement: level >= 19 ? 3 : level >= 15 ? 2 : level >= 7 ? 1 : 0 };
}

export function summonedAncestralWeapon(effects: ActiveEffect[]) {
  const summoned = effects.find(({ id }) => id === ancestralWeaponEffectId);
  const weapon = ancestralWeapons.find(({ id }) => id === summoned?.weaponIds?.[0]);
  return summoned && weapon ? { summoned, weapon } : undefined;
}

export function SpeakerAncestralWeapon({ level, resource, effects, onEffectsChange }: {
  level: number;
  resource: DailyResource;
  effects: ActiveEffect[];
  onEffectsChange: (update: (effects: ActiveEffect[]) => ActiveEffect[]) => void;
}) {
  const [weaponId, setWeaponId] = useState("");
  const [minutes, setMinutes] = useState("1");
  const selection = ancestralWeapons.find(({ id }) => id === weaponId);
  const active = summonedAncestralWeapon(effects);
  const released = effects.some(({ id }) => id === ancestralWeaponReleasedId);
  const maximum = resource.maximum ?? 0;
  const remaining = Math.max(0, maximum - resource.used);
  const duration = Number(minutes);
  const profile = ancestralWeaponProfile(level);
  const canSummon = selection && Number.isInteger(duration) && duration > 0 && duration <= remaining;
  const summon = () => {
    if (!canSummon || !selection) return;
    resource.onUsedChange(resource.used + duration);
    const effect: ActiveEffect = {
      id: ancestralWeaponEffectId, name: `Ancestral Weapon · ${selection.name}`, target: "self",
      bonus: 0, roundsRemaining: duration * roundsPerMinute,
      weaponIds: [selection.id], description: "You are proficient with this summoned weapon.",
    };
    onEffectsChange((current) => [...current.filter(({ id }) => id !== ancestralWeaponEffectId && id !== ancestralWeaponReleasedId), effect].slice(-20));
  };
  const release = () => {
    if (!active || released) return;
    const effect: ActiveEffect = {
      id: ancestralWeaponReleasedId, name: "Released ancestral weapon", target: "self", bonus: 0,
      roundsRemaining: 1, description: "Your ancestral weapon will disappear after one round outside your grasp.",
    };
    onEffectsChange((current) => {
      const currentSummon = summonedAncestralWeapon(current);
      if (!currentSummon) return current;
      return [...current.filter(({ id }) => id !== ancestralWeaponEffectId && id !== ancestralWeaponReleasedId),
        currentSummon.summoned, effect].slice(-20);
    });
  };
  const retrieve = () => onEffectsChange((current) => current.filter(({ id }) => id !== ancestralWeaponReleasedId));

  return <section className="class-options" aria-label="Ancestral Weapon">
    <article>
      <h3>Ancestral Weapon</h3>
      <p>{remaining} of {maximum} minutes remaining · Standard action</p>
      <p>{profile.enhancement > 0 ? `+${profile.enhancement} enhancement` : profile.masterwork ? "Masterwork" : "Standard weapon"}{profile.ghostTouch ? " · Ghost touch" : ""}</p>
      <label>Summoned weapon<select value={weaponId} onChange={(event) => setWeaponId(event.target.value)}>
        <option value="">Choose a weapon</option>
        {ancestralWeapons.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
      </select></label>
      <label>Ancestral Weapon minutes<input type="number" min={1} max={Math.max(1, remaining)}
        value={minutes} onChange={(event) => setMinutes(event.target.value)} /></label>
      <button type="button" disabled={!canSummon} onClick={summon}>Summon ancestral weapon</button>
      {active && <>
        <output aria-label="Ancestral Weapon duration">{active.weapon.name} · {active.summoned.roundsRemaining} rounds remaining</output>
        {released ? <button type="button" onClick={retrieve}>Retrieve ancestral weapon</button>
          : <button type="button" onClick={release}>Release ancestral weapon</button>}
      </>}
    </article>
  </section>;
}
