import { useHexSaveDc } from "./hex-save-dc";
import { useState, type Dispatch, type SetStateAction } from "react";
import { resolveAttackRoll, rollD20Check } from "../../../packages/engine/src/index.js";
import type { ActiveEffect } from "../../../packages/types/src/index.js";

const cursePrefix = "witch-dire-prophecy-active-";
const lockPrefix = "witch-dire-prophecy-limit-";
const label = "Dire Prophecy · ";
const down = (entry: ActiveEffect) => entry.name.slice(label.length);
const parseName = (text: string) => text.trim().replace(/\s+/g, " ");
const rolls = {
  armor: "Armor Class against an incoming attack",
  attack: "Attack roll",
  maneuver: "Combat maneuver check",
  save: "Saving throw",
  opposed: "Opposed ability or skill check",
  check: "Unopposed ability or skill check",
} as const;
type Roll = keyof typeof rolls;

function validInteger(text: string, minimum: number, maximum: number) {
  const value = Number(text);
  return Boolean(text.trim()) && Number.isInteger(value) && value >= minimum && value <= maximum;
}

export function DireProphecy({ level, casterLevel, intelligenceModifier, effects, restriction, onEffectsChange }: {
  level: number;
  casterLevel: number;
  intelligenceModifier: number;
  effects: ActiveEffect[];
  restriction?: string;
  onEffectsChange: Dispatch<SetStateAction<ActiveEffect[]>>;
}) {
  const [target, setTarget] = useState("");
  const [will, setWill] = useState("0");
  const [otherProphecy, setOtherProphecy] = useState(false);
  const [selectedId, setSelectedId] = useState("");
  const [rollType, setRollType] = useState<Roll>("attack");
  const [modifier, setModifier] = useState("0");
  const [difficulty, setDifficulty] = useState("15");
  const [lineOfSight, setLineOfSight] = useState(true);
  const [result, setResult] = useState("");
  const name = parseName(target);
  const key = name.toLowerCase();
  const curseId = cursePrefix + key;
  const lockId = lockPrefix + key;
  const dc = useHexSaveDc("Witch", level, intelligenceModifier);
  const active = effects.filter(({ id }) => id.startsWith(cursePrefix));
  const selected = active.find(({ id }) => id === selectedId) ?? active[0];
  const pendingForce = selected?.direProphecyForce;
  const alreadyAffected = effects.some(({ id }) => id === curseId);
  const hasLock = effects.some(({ id }) => id === lockId);
  const canCurse = !restriction && name && !otherProphecy && !alreadyAffected && !hasLock && validInteger(will, -99, 99);
  const canRoll = validInteger(modifier, -99, 99) && validInteger(difficulty, rollType === "opposed" || rollType === "check" ? -99 : 1, 999);
  const canRelease = !restriction && (lineOfSight ? canRoll && rollType !== "check" : true);

  const applyCurse = () => {
    if (!canCurse) return;
    const save = rollD20Check(Number(will));
    const negated = save.natural === 20 || (save.natural !== 1 && save.total >= dc);
    const limit: ActiveEffect = {
      id: lockId, name: `Dire Prophecy daily limit · ${name}`, target: "enemy", bonus: 0,
      roundsRemaining: 1, daysRemaining: 1, description: "This target cannot receive another Dire Prophecy for one day.",
    };
    const curse: ActiveEffect = {
      id: curseId, name: label + name, target: "enemy", bonus: 0, roundsRemaining: 1, untilEnded: true,
      description: "−4 to AC, attack rolls, saving throws, ability checks, and skill checks.",
    };
    onEffectsChange((current) => current.some(({ id }) => id === lockId || id === curseId)
      ? current : [...current, limit, ...(negated ? [] : [curse])].slice(-20));
    if (!negated) setSelectedId(curseId);
    setResult(`${name} · Will ${save.total} (rolled ${save.natural}) vs. DC ${dc}. ${negated ? "Negates Dire Prophecy." : "Dire Prophecy takes hold."}`);
  };

  const removeCurse = (entry: ActiveEffect) => onEffectsChange((current) => current.filter(({ id }) => id !== entry.id));
  const resolve = (entry: ActiveEffect, penalty: number, consume: boolean) => {
    if (!canRoll || consume && rollType === "check") return;
    const againstArmor = rollType === "armor";
    const targetNumber = Number(difficulty) - (againstArmor ? penalty : 0);
    const roll = rollD20Check(Number(modifier) - (againstArmor ? 0 : penalty));
    const succeeds = rollType === "opposed" ? roll.total > targetNumber
      : rollType === "check" ? roll.total >= targetNumber : resolveAttackRoll(roll, targetNumber).hit;
    const passed = againstArmor || rollType === "attack" ? "Hits." : "Succeeds.";
    const failed = againstArmor || rollType === "attack" ? "Misses." : "Fails.";
    const detail = `Rolled ${roll.natural}, −${penalty}${againstArmor ? " to target AC" : ""}`;
    if (consume) removeCurse(entry);
    setResult(`${down(entry)} · ${roll.total} vs. ${targetNumber} (${detail}). ${succeeds ? passed : failed}${consume ? " Dire Prophecy ends." : ""}`);
  };

  return <section className="class-options" aria-label="Witch Dire Prophecy">
    <article>
      <h3>Dire Prophecy</h3>
      <p>Standard action · Will DC {dc} negates · curse</p>
      <label>Dire Prophecy target<input value={target} maxLength={54} onChange={(event) => {
        setTarget(event.target.value);
        setOtherProphecy(false);
        setResult("");
      }} /></label>
      <label>Target Will save modifier<input type="number" min="-99" max="99" value={will} onChange={(event) => setWill(event.target.value)} /></label>
      <label><input type="checkbox" checked={otherProphecy} onChange={(event) => setOtherProphecy(event.target.checked)} />
        Target already has another Dire Prophecy</label>
      <button type="button" disabled={!canCurse} title={restriction} onClick={applyCurse}>Use Dire Prophecy</button>
      {alreadyAffected ? <p>This creature already has a Dire Prophecy.</p> : hasLock && <p>This creature cannot be targeted again today.</p>}
      {selected && <fieldset>
        <legend>Active Dire Prophecy</legend>
        <label>Cursed creature<select value={selected.id} onChange={(event) => {
          setSelectedId(event.target.value);
          setResult("");
        }}>{active.map((entry) => <option key={entry.id} value={entry.id}>{down(entry)}</option>)}</select></label>
        <output aria-label="Dire Prophecy status">{down(selected)} · {selected.description}</output>
        <label>Prophecy roll<select value={rollType} onChange={(event) => setRollType(event.target.value as Roll)}>
          {Object.entries(rolls).map(([id, name]) => <option value={id} key={id}>{name}</option>)}
        </select></label>
        <label>{rollType === "armor" ? "Incoming attack modifier" : "Uncursed roll modifier"}
          <input type="number" min="-99" max="99" value={modifier} onChange={(event) => setModifier(event.target.value)} /></label>
        <label>{rollType === "armor" ? "Target’s uncursed AC" : "Difficulty or opposing result"}
          <input type="number" min="-99" max="999" value={difficulty} onChange={(event) => setDifficulty(event.target.value)} /></label>
        <button type="button" disabled={!canRoll} onClick={() => resolve(selected, 4, false)}>Roll with ongoing prophecy</button>
        {pendingForce ? <>
          <p>Full force pending. Resolve it when the GM calls for the roll.</p>
          <button type="button" disabled={!canRoll || rollType === "check"} onClick={() => resolve(selected, pendingForce, true)}>
            Resolve pending full force (−{pendingForce})</button>
        </> : <>
          <label><input type="checkbox" checked={lineOfSight} onChange={(event) => setLineOfSight(event.target.checked)} />
            Target is in the witch’s line of sight</label>
          <button type="button" disabled={!canRelease} title={restriction} onClick={() => {
            if (!canRelease) return;
            if (lineOfSight) {
              resolve(selected, casterLevel, true);
            } else {
              onEffectsChange((current) => current.map((entry) => entry.id === selected.id
                ? { ...entry, direProphecyForce: casterLevel } : entry));
              setResult(`Full force (−${casterLevel}) awaits the GM’s timing.`);
            }
          }}>{lineOfSight ? `Roll with full force (−${casterLevel})` : "Defer full force to the GM"}</button>
        </>}
        <button type="button" onClick={() => {
          removeCurse(selected);
          setResult("Dire Prophecy removed.");
        }}>Record qualifying curse removal</button>
      </fieldset>}
      {result && <output aria-label="Dire Prophecy result">{result}</output>}
    </article>
  </section>;
}
