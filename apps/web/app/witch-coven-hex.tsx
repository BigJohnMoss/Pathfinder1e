import { useState, type Dispatch, type SetStateAction } from "react";
import type { ActiveEffect } from "../../../packages/types/src/index.js";

type CovenCaster = "Witch" | "Shaman";
const incomingPrefix = (caster: CovenCaster) => `coven-aid-received-${caster.toLowerCase()}-`;
const outgoingPrefix = "coven-aid-granted-";
const normalizeName = (name: string) => name.trim().replace(/\s+/g, " ");
export const isCovenAid = (effect: ActiveEffect) => effect.id.startsWith("coven-aid-");

export function covenCasterLevelBonus(effects: ActiveEffect[], caster: CovenCaster) {
  return effects.filter(({ id }) => id.startsWith(incomingPrefix(caster))).length;
}

export function CovenHex({ caster, casterLevel, characterName, effects, restriction, aidBlocked = false, onEffectsChange }: {
  caster: CovenCaster;
  casterLevel: number;
  characterName: string;
  effects: ActiveEffect[];
  aidBlocked?: boolean;
  restriction?: string;
  onEffectsChange: Dispatch<SetStateAction<ActiveEffect[]>>;
}) {
  const [partner, setPartner] = useState("");
  const [distance, setDistance] = useState("30");
  const [qualified, setQualified] = useState(false);
  const [result, setResult] = useState("");
  const name = normalizeName(partner);
  const key = name.toLowerCase();
  const self = key === "self" || key === "your character" || key === normalizeName(characterName).toLowerCase();
  const feet = Number(distance);
  const eligible = Boolean(name && distance.trim()) && !self && qualified && feet >= 0 && feet <= 30;
  const incomingId = incomingPrefix(caster) + key;
  const outgoingId = outgoingPrefix + key;
  const canReceive = !aidBlocked && eligible && !effects.some(({ id }) => id === incomingId);
  const canGrant = !aidBlocked && eligible && !restriction && !effects.some(({ id }) => id === outgoingId);
  const bonus = aidBlocked ? 0 : covenCasterLevelBonus(effects, caster);

  const recordAid = (receiving: boolean) => {
    if (receiving ? !canReceive : !canGrant) return;
    const effect: ActiveEffect = {
      id: receiving ? incomingId : outgoingId, name: receiving ? `Coven aid from ${name}` : `Coven aid for ${name}`,
      target: receiving ? "self" : "allies", bonus: 0, roundsRemaining: 1,
      description: "+1 caster level for the recipient’s spells and hexes for 1 round.",
    };
    onEffectsChange((current) => current.some(({ id }) => id === effect.id) ? current : [...current, effect].slice(-20));
    setResult(receiving ? `Recorded caster-level aid from ${name}.` : `${name} gains +1 caster level for 1 round.`);
  };

  return <section className="class-options" aria-label={`${caster} Coven`}>
    <article>
      <h3>Coven</h3>
      <p>You qualify as a hag for membership. The coven still needs at least one actual hag.</p>
      <p>Aid another Coven witch within 30 feet as a standard action to grant +1 caster level for 1 round.</p>
      {aidBlocked && <p>Hag’s Calling bars you from giving or receiving Aid Another.</p>}
      <p aria-label="Coven caster level">Caster level {casterLevel}{bonus ? ` (+${bonus} from Coven)` : ""}</p>
      <label>Other Coven witch<input maxLength={54} value={partner} onChange={(event) => {
        setPartner(event.target.value);
        setQualified(false);
        setResult("");
      }} /></label>
      <label>Other witch’s distance in feet<input type="number" min="0" max="30" value={distance}
        onChange={(event) => setDistance(event.target.value)} /></label>
      <label><input type="checkbox" checked={qualified} onChange={(event) => setQualified(event.target.checked)} />
        The other witch has the Coven hex</label>
      <button type="button" disabled={!canGrant} title={restriction} onClick={() => recordAid(false)}>Grant Coven aid</button>
      <button type="button" disabled={!canReceive} onClick={() => recordAid(true)}>Receive Coven aid</button>
      {result && <output aria-label="Coven aid result">{result}</output>}
    </article>
  </section>;
}
