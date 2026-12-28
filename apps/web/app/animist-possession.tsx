import { useState, type Dispatch, type SetStateAction } from "react";
import { rollD20Check } from "../../../packages/engine/src/index.js";
import type { ActiveEffect } from "../../../packages/types/src/index.js";

const possessionPrefix = "animist-possession-";
const vesselId = `${possessionPrefix}vessel`;
const creatureId = `${possessionPrefix}creature`;
const objectId = `${possessionPrefix}object`;
const failedPrefix = `${possessionPrefix}resisted-`;
const activeIds = new Set([vesselId, creatureId, objectId]);
const objectSizeCosts = { fine: 1, diminutive: 1, tiny: 1, small: 1, medium: 2, large: 4, huge: 8, gargantuan: 16, colossal: 32 };

export const animistPossessionBody = (effects: ActiveEffect[]) => {
  const active = effects.find(({ id, roundsRemaining }) => activeIds.has(id) && roundsRemaining > 0);
  return active?.id === vesselId ? "vessel" : active?.id === objectId ? "object" : active ? "creature" : undefined;
};

export function AnimistPossession({ resource, casterLevel, charismaModifier, effects, castingRestriction, fullRoundRestriction, onEffectsChange }: {
  resource: { used: number; maximum: number | null; onUsedChange: (used: number) => void };
  casterLevel: number;
  charismaModifier: number;
  effects: ActiveEffect[];
  castingRestriction?: string;
  fullRoundRestriction?: string;
  onEffectsChange: Dispatch<SetStateAction<ActiveEffect[]>>;
}) {
  const [familiarNear, setFamiliarNear] = useState(false);
  const [host, setHost] = useState("");
  const [object, setObject] = useState("");
  const [objectSize, setObjectSize] = useState<keyof typeof objectSizeCosts>("medium");
  const [distance, setDistance] = useState("10");
  const [objectDistance, setObjectDistance] = useState("10");
  const [will, setWill] = useState("0");
  const [resistance, setResistance] = useState("0");
  const [warded, setWarded] = useState(false);
  const [reachable, setReachable] = useState(true);
  const [result, setResult] = useState("");
  const current = effects.find(({ id, roundsRemaining }) => activeIds.has(id) && roundsRemaining > 0);
  const inVessel = current?.id === vesselId;
  const remaining = Math.max(0, (resource.maximum ?? 0) - resource.used);
  const dc = 15 + charismaModifier;
  const hostRange = casterLevel * 10;
  const normalize = (name: string) => name.trim().replace(/\s+/g, " ");
  const withinRange = (value: string, range: number) => Boolean(value.trim()) && Number(value) >= 0 && Number(value) <= range;
  const validCheck = (input: string, min: number, max: number) =>
    Boolean(input.trim()) && Number.isInteger(Number(input)) && Number(input) >= min && Number(input) <= max;
  const hostName = normalize(host);
  const objectName = normalize(object);
  const failedId = failedPrefix + hostName.toLowerCase();
  const previouslyResisted = effects.some(({ id }) => id === failedId);
  const canStart = !current && remaining > 0 && !castingRestriction;
  const canAttempt = inVessel && !fullRoundRestriction && Boolean(hostName) && reachable && withinRange(distance, hostRange)
    && validCheck(resistance, 0, 999) && validCheck(will, -99, 99) && !previouslyResisted;
  const effect = (id: string, name: string, description: string, roundsRemaining: number): ActiveEffect =>
    ({ id, name, description, roundsRemaining, bonus: 0, target: "self" });
  const vessel = (roundsRemaining: number) => effect(vesselId, "Dominate Spirit · spirit animal vessel",
    "Your spirit animal retains control of itself. Sense nearby life forces from the vessel and communicate with the animal telepathically.", roundsRemaining);
  const start = (entry: ActiveEffect) => {
    resource.onUsedChange(resource.used + 1);
    onEffectsChange((effectsBefore) => [...effectsBefore.filter(({ id }) => !id.startsWith(possessionPrefix)), entry]);
    setResult("");
  };
  const markResisted = (roundsRemaining: number) => onEffectsChange((effectsBefore) => [...effectsBefore,
    effect(failedId, `Dominate Spirit resisted · ${hostName}`, "This target resists further attempts from this casting.", roundsRemaining)]);
  const attempt = () => {
    if (!canAttempt || !current) return;
    if (warded) {
      setResult(`A ward prevents possession of ${hostName}.`);
      return;
    }
    if (Number(resistance) > 0) {
      const check = rollD20Check(casterLevel);
      if (check.total < Number(resistance)) {
        markResisted(current.roundsRemaining);
        setResult(`${hostName} resists. Caster level check ${check.total} vs. spell resistance ${resistance}.`);
        return;
      }
    }
    const save = rollD20Check(Number(will));
    const saved = save.natural === 20 || (save.natural !== 1 && save.total >= dc);
    if (saved) markResisted(current.roundsRemaining);
    else onEffectsChange((effectsBefore) => effectsBefore.map((entry) => entry.id === vesselId
      ? effect(creatureId, `Dominate Spirit · possessing ${hostName}`, "Use the host’s physical body and retain your own mental abilities.", entry.roundsRemaining)
      : entry));
    setResult(`${hostName} rolled Will ${save.total} vs. DC ${dc}. ${saved ? "The target resists." : "You possess the target."}`);
  };
  const returnToBody = () => {
    onEffectsChange((effectsBefore) => effectsBefore.filter(({ id }) => !id.startsWith(possessionPrefix)));
    setResult("Your spirit returns to your own body.");
  };

  return (
    <section className="class-options" aria-label="Dominate Spirit">
      <header><h2>Dominate Spirit</h2><p>{remaining}/{resource.maximum} shared uses remaining today</p></header>
      {castingRestriction && <p role="status">{castingRestriction}</p>}
      <article>
        <h3>Creature possession</h3>
        <output aria-label="Use Dominate Spirit on a creature save DC">Will save DC {dc}</output>
        <label><input type="checkbox" aria-label="Use Dominate Spirit on a creature Your spirit animal is within 10 feet"
          checked={familiarNear} onChange={(event) => setFamiliarNear(event.target.checked)} /> Your spirit animal is within 10 feet</label>
        <button type="button" disabled={!canStart || !familiarNear} onClick={() => start(vessel(casterLevel * 600))}>Use Dominate Spirit on a creature</button>
        {inVessel && <>
          <label>Possession target<input value={host} maxLength={54} onChange={(event) => setHost(event.target.value)} /></label>
          <label>Target distance from spirit animal in feet<input type="number" min="0" max={hostRange} value={distance} onChange={(event) => setDistance(event.target.value)} /></label>
          <label>Possession target Will modifier<input type="number" min="-99" max="99" value={will} onChange={(event) => setWill(event.target.value)} /></label>
          <label>Possession target spell resistance<input type="number" min="0" max="999" value={resistance} onChange={(event) => setResistance(event.target.value)} /></label>
          <label><input type="checkbox" checked={reachable} onChange={(event) => setReachable(event.target.checked)} />Same plane and clear line of effect</label>
          <label><input type="checkbox" checked={warded} onChange={(event) => setWarded(event.target.checked)} />A ward blocks possession</label>
          <button type="button" disabled={!canAttempt} onClick={attempt}>Attempt creature possession (full-round)</button>
          {previouslyResisted && <p>This creature already resisted this casting.</p>}
        </>}
      </article>
      <article>
        <h3>Object possession</h3>
        <p>Choose an unattended, nonmagical object of a size you can animate.</p>
        <label>Nonmagical object to possess<input value={object} maxLength={54} onChange={(event) => setObject(event.target.value)} /></label>
        <label>Possession object size<select value={objectSize} onChange={(event) => setObjectSize(event.target.value as keyof typeof objectSizeCosts)}>
          {Object.keys(objectSizeCosts).map((size) => <option value={size} key={size}>{size}</option>)}
        </select></label>
        <label>Object distance in feet<input type="number" min="0" max={100 + hostRange} value={objectDistance} onChange={(event) => setObjectDistance(event.target.value)} /></label>
        {objectSizeCosts[objectSize] > casterLevel && <p>This object is too large for your caster level.</p>}
        <button type="button" disabled={!canStart || !objectName || objectSizeCosts[objectSize] > casterLevel || !withinRange(objectDistance, 100 + hostRange)}
          onClick={() => start(effect(objectId, `Dominate Spirit · possessing ${objectName}`,
            "Use animated object statistics for the occupied object. While in the object, you cannot speak or cast spells.", casterLevel * 600))}>Use Dominate Spirit on an object</button>
      </article>
      {current && <article>
        <p aria-label="Active possession">{current.name} · {current.roundsRemaining} rounds remaining</p>
        {current.id === creatureId ? <button type="button" disabled={Boolean(castingRestriction)} onClick={() => {
          onEffectsChange((effectsBefore) => effectsBefore.map((entry) => entry.id === creatureId ? vessel(entry.roundsRemaining) : entry));
          setResult("You release the creature and return to your spirit animal.");
        }}>Return to the spirit animal</button>
          : <button type="button" disabled={Boolean(castingRestriction)} onClick={returnToBody}>Return to your own body</button>}
      </article>}
      {result && <p role="status" aria-label="Dominate Spirit result">{result}</p>}
    </section>
  );
}
