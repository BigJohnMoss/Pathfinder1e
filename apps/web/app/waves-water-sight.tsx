import { useHexSaveDc } from "./hex-save-dc";
import { useState, type Dispatch, type SetStateAction } from "react";
import { rollD20Check, rollDice } from "../../../packages/engine/src/index.js";
import type { ActiveEffect } from "../../../packages/types/src/index.js";
import { scarPrefix } from "./witch-scar-range";

export const waterSightHexId = "shaman-spirit-hex-water-sight";
const dailyPrefix = "waves-water-sight-uses-";
const sensorPrefix = "waves-water-sight-sensor-";
const immunePrefix = "waves-water-sight-immune-";
export const waterSightDailyId = (caster: string) => dailyPrefix + caster;
export const waterSightSensorId = (caster: string) => sensorPrefix + caster;
export const isWaterSightDailyEffect = ({ id }: ActiveEffect) => id.startsWith(dailyPrefix) || id.startsWith(sensorPrefix);

const familiarity = [
  ["Familiar", -5], ["Firsthand", 0], ["Secondhand", 5], ["No knowledge", 10],
] as const;
const connections = [
  ["None", 0], ["Likeness", -2], ["Possession", -4], ["Body part", -10],
] as const;
const sensorSpells = ["Detect Chaos", "Detect Evil", "Detect Good", "Detect Law", "Detect Magic", "Message"];
const greaterSensorSpells = [...sensorSpells, "Read Magic", "Tongues"];
const integer = (raw: string, min: number, max: number) => Boolean(raw.trim()) && Number.isInteger(Number(raw)) && Number(raw) >= min && Number(raw) <= max;

export function WaterSight({ caster, level, modifier, effects, restriction, onEffectsChange }: {
  caster: "Shaman" | "Witch" | "Oracle";
  level: number;
  modifier: number;
  effects: ActiveEffect[];
  restriction?: string;
  onEffectsChange: Dispatch<SetStateAction<ActiveEffect[]>>;
}) {
  const [pool, setPool] = useState(false);
  const [subject, setSubject] = useState("");
  const [knowledge, setKnowledge] = useState(0);
  const [connection, setConnection] = useState(0);
  const [otherPlane, setOtherPlane] = useState(false);
  const [will, setWill] = useState("0");
  const [resistance, setResistance] = useState("0");
  const [rounds, setRounds] = useState("1");
  const [sensorSpell, setSensorSpell] = useState("Detect Magic");
  const [result, setResult] = useState("");
  const [sensorSpellResult, setSensorSpellResult] = useState("");
  const classId = caster.toLowerCase();
  const dailyId = waterSightDailyId(classId);
  const sensorId = waterSightSensorId(classId);
  const used = effects.find(({ id }) => id === dailyId)?.bonus ?? 0;
  const sensor = effects.find(({ id }) => id === sensorId);
  const remaining = Math.max(0, level - used);
  const greater = level >= 15;
  const name = subject.trim().replace(/\s+/g, " ");
  const key = name.toLowerCase();
  const immune = immunePrefix + key;
  const locked = effects.some(({ id }) => id === immune);
  const scar = caster === "Witch" && effects.some(({ id }) => id === scarPrefix + key);
  const connectionBonus = scar ? -10 : connection;
  const dc = useHexSaveDc(caster, level, modifier);
  const ready = Boolean(!restriction && name && pool && !sensor && !locked && (knowledge !== 10 || connectionBonus < 0))
    && integer(will, -99, 99) && integer(resistance, 0, 99) && integer(rounds, 1, remaining);

  const dailyUse = (spent: number): ActiveEffect => ({
    id: dailyId, name: `${caster} Water Sight daily use`, target: "self",
    bonus: spent, roundsRemaining: 1, daysRemaining: 1, description: `${spent} of ${level} viewing rounds used.`,
  });
  const start = () => {
    if (!ready) return;
    const sr = Number(resistance);
    const penetrate = sr ? rollD20Check(level) : undefined;
    const resisted = Boolean(penetrate && penetrate.total < sr);
    const save = resisted ? undefined : rollD20Check(Number(will) + knowledge + connectionBonus + (otherPlane ? 5 : 0));
    const negated = Boolean(save && (save.natural === 20 || (save.natural !== 1 && save.total >= dc)));
    const duration = resisted || negated ? 1 : Number(rounds);
    const observation: ActiveEffect = {
      id: sensorId, name: `Water Sight · ${name}`, target: "self", bonus: 0,
      roundsRemaining: duration, description: "The sensor follows the subject and observes its immediate surroundings.",
    };
    const immunity: ActiveEffect = {
      id: immune, name: `Water Sight cooldown · ${name}`, target: "enemy", bonus: 0,
      roundsRemaining: 1, daysRemaining: 1, description: "The subject resisted scrying and cannot be targeted again for 24 hours.",
    };
    onEffectsChange((current) => {
      const spent = current.find(({ id }) => id === dailyId)?.bonus ?? 0;
      if (spent + duration > level || current.some(({ id }) => id === sensorId || id === immune)) return current;
      const others = current.filter(({ id }) => id !== dailyId);
      return [...others, dailyUse(spent + duration), ...(negated ? [immunity] : resisted ? [] : [observation])].slice(-20);
    });
    setSensorSpellResult("");
    setResult(resisted ? `${name} resists the sensor. Caster level check ${penetrate?.total} vs. SR ${sr}.`
      : `${name} · Will ${save?.total} (rolled ${save?.natural}) vs. DC ${dc}. ${negated ? "Scrying negated." : "Sensor established."}`);
  };
  const end = () => onEffectsChange((current) => {
    const active = current.find(({ id }) => id === sensorId);
    if (!active) return current;
    const spent = current.find(({ id }) => id === dailyId)?.bonus ?? 0;
    return [...current.filter(({ id }) => id !== sensorId && id !== dailyId), dailyUse(Math.max(0, spent - Math.max(0, active.roundsRemaining - 1)))];
  });

  return <section className="class-options" aria-label={`${caster} Water Sight`}><article>
    <h3>Water Sight</h3>
    <p>See through fog and mist when there is enough light to see.</p>
    {level >= 7 && <>
      <p>{greater ? "Greater scrying · standard action" : "Scrying · one hour"} · Will DC {dc} · calm pool at least 1 foot across</p>
      <output aria-label="Water Sight rounds">{remaining} of {level} viewing rounds available</output>
      <label><input type="checkbox" checked={pool} onChange={(event) => setPool(event.target.checked)} /> You have a calm pool at least 1 foot across</label>
      <label>Water Sight subject<input maxLength={54} value={subject} onChange={(event) => setSubject(event.target.value)} /></label>
      <label>Knowledge of the subject<select value={knowledge} onChange={(event) => setKnowledge(Number(event.target.value))}>
        {familiarity.map(([name, value]) => <option value={value} key={name}>{name}</option>)}
      </select></label>
      <label>Connection to the subject<select value={connectionBonus} disabled={scar} onChange={(event) => setConnection(Number(event.target.value))}>
        {connections.map(([name, value]) => <option value={value} key={name}>{name}</option>)}
      </select></label>
      <label><input type="checkbox" checked={otherPlane} onChange={(event) => setOtherPlane(event.target.checked)} /> The subject is on another plane</label>
      <label>Subject Will modifier<input type="number" min={-99} max={99} value={will} onChange={(event) => setWill(event.target.value)} /></label>
      <label>Subject spell resistance<input type="number" min={0} max={99} value={resistance} onChange={(event) => setResistance(event.target.value)} /></label>
      <label>View for rounds<input type="number" min={1} max={Math.max(1, remaining)} value={rounds} onChange={(event) => setRounds(event.target.value)} /></label>
      <button type="button" disabled={!ready} title={restriction} onClick={start}>Scry through Water Sight</button>
      {locked && <p>This creature cannot be scried upon again for 24 hours.</p>}
      {sensor && <>
        <output aria-label="Water Sight sensor">{sensor.name} · {sensor.roundsRemaining} rounds remaining</output>
        <button type="button" onClick={end}>Dismiss Water Sight sensor</button>
        <label>Spell through Water Sight sensor<select value={sensorSpell} onChange={(event) => setSensorSpell(event.target.value)}>
          {(greater ? greaterSensorSpells : sensorSpells).map((name) => <option key={name}>{name}</option>)}
        </select></label>
        <button type="button" onClick={() => {
          if (greater) setSensorSpellResult(`${sensorSpell} works through the sensor.`);
          else {
            const roll = rollDice(1, 100).total;
            setSensorSpellResult(`${sensorSpell} ${roll <= 5 * level ? "works" : "fails"} through the sensor (rolled ${roll} against ${5 * level}%).`);
          }
        }}>Check spell delivery through the sensor</button>
        {sensorSpellResult && <output aria-label="Water Sight sensor spell">{sensorSpellResult}</output>}
      </>}
      {result && <output aria-label="Water Sight result">{result}</output>}
    </>}
  </article></section>;
}
