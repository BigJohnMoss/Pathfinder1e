import { useState } from "react";
import type { ActiveEffect } from "../../../packages/types/src/index.js";
import { parseCriticalThreatRange } from "../../../packages/engine/src/index.js";
import type { DailyResource } from "./class-features";
import { equipmentItems } from "./equipment-panel";

export const spiritWarriorEffectId = "speaker-spirit-warrior";

const warriorWeapons = [
  { id: "unarmed-strike", name: "Unarmed strike" },
  ...equipmentItems.filter(({ category, damage }) => category === "weapon" && damage),
];

export function warriorImprovedCritical(profile: string) {
  const { minimum, multiplier } = parseCriticalThreatRange(profile);
  const expandedMinimum = Math.max(2, 21 - 2 * (21 - minimum));
  return `${expandedMinimum}–20/×${multiplier}`;
}

export function SpeakerSpiritWarrior({ level, resource, effects, onEffectsChange }: {
  level: number;
  resource: DailyResource;
  effects: ActiveEffect[];
  onEffectsChange: (update: (effects: ActiveEffect[]) => ActiveEffect[]) => void;
}) {
  const [weaponId, setWeaponId] = useState("");
  const [rounds, setRounds] = useState("1");
  const maximum = resource.maximum ?? 0;
  const remaining = Math.max(0, maximum - resource.used);
  const active = effects.find(({ id }) => id === spiritWarriorEffectId);
  const duration = Number(rounds);
  const weapon = warriorWeapons.find(({ id }) => id === weaponId);
  const canActivate = !active && weapon && Number.isInteger(duration) && duration > 0 && duration <= remaining;
  const activate = () => {
    if (!canActivate || !weapon) return;
    resource.onUsedChange(resource.used + duration);
    const effect: ActiveEffect = {
      id: spiritWarriorEffectId, name: "Spirit of the Warrior", target: "self", bonus: 0,
      roundsRemaining: duration, weaponIds: [weapon.id], description: `Possessed by your ancestor. Improved Critical applies to ${weapon.name}.`,
    };
    onEffectsChange((current) => [...current.filter(({ id }) => id !== spiritWarriorEffectId), effect].slice(-20));
  };

  return <section className="class-options" aria-label="Spirit of the Warrior">
    <article>
      <h3>Spirit of the Warrior</h3>
      <p>{remaining} of {maximum} rounds remaining · Standard action</p>
      <p>+4 enhancement to Strength, Dexterity, and Constitution · +4 natural armor · Base attack +{level}</p>
      <label>Spirit of the Warrior weapon<select value={weaponId} disabled={Boolean(active)} onChange={(event) => setWeaponId(event.target.value)}>
        <option value="">Choose a weapon for Improved Critical</option>
        {warriorWeapons.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
      </select></label>
      <label>Possession rounds<input type="number" min={1} max={Math.max(1, remaining)} value={rounds} disabled={Boolean(active)} onChange={(event) => setRounds(event.target.value)} /></label>
      <button type="button" disabled={!canActivate} onClick={activate}>Channel Spirit of the Warrior</button>
      {active && <output aria-label="Spirit of the Warrior duration">{active.roundsRemaining} rounds remaining · {active.description}</output>}
    </article>
  </section>;
}
