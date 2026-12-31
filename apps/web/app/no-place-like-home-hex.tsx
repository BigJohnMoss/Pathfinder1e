import { useHexSaveDc } from "./hex-save-dc";
import { useState, type Dispatch, type SetStateAction } from "react";
import { resolveAttackRoll, rollD20Check } from "../../../packages/engine/src/index.js";
import type { ActiveEffect } from "../../../packages/types/src/index.js";
import { witchHexRange } from "./witch-scar-range";

type Caster = "Shaman" | "Witch";
type TrapRoll = "reflex" | "attack";
const prefix = (caster: Caster) => `no-place-like-home-${caster.toLowerCase()}-`;
const lockPrefix = "no-place-like-home-cooldown-";
const signed = (value: number) => value < 0 ? String(value) : `+${value}`;
const validNumber = (input: string, low: number, high: number) => {
  const value = Number(input);
  return Boolean(input.trim()) && Number.isInteger(value) && value >= low && value <= high;
};

export function NoPlaceLikeHomeHex({ caster, level, abilityModifier, effects, restriction, onEffectsChange }: {
  caster: Caster;
  level: number;
  abilityModifier: number;
  effects: ActiveEffect[];
  restriction?: string;
  onEffectsChange: Dispatch<SetStateAction<ActiveEffect[]>>;
}) {
  const [recipient, setRecipient] = useState("");
  const [distance, setDistance] = useState("30");
  const [isAlly, setIsAlly] = useState(true);
  const [waivesSave, setWaivesSave] = useState(true);
  const [willInput, setWillInput] = useState("0");
  const [recipientId, setRecipientId] = useState("");
  const [rollType, setRollType] = useState<TrapRoll>("reflex");
  const [modifierInput, setModifierInput] = useState("0");
  const [defenseInput, setDefenseInput] = useState("15");
  const [result, setResult] = useState("");
  const [trapResult, setTrapResult] = useState("");
  const name = recipient.trim().replace(/\s+/g, " ");
  const maxRange = caster === "Witch" ? witchHexRange(effects, name, 30) : 30;
  const key = name.toLowerCase();
  const id = prefix(caster) + key;
  const lockId = lockPrefix + key;
  const locked = effects.some((effect) => effect.id === lockId);
  const active = effects.filter((effect) => effect.id.startsWith(prefix(caster)));
  const target = active.find((effect) => effect.id === recipientId) ?? active[0];
  const dc = useHexSaveDc(caster, level, abilityModifier);
  const magnitude = level >= 16 ? 6 : level >= 8 ? 4 : 2;
  const bonus = isAlly ? magnitude : -magnitude;
  const waive = isAlly && waivesSave;
  const canUse = !restriction && Boolean(name) && !locked && validNumber(distance, 0, maxRange)
    && (waive || validNumber(willInput, -999, 999));
  const canRoll = Boolean(target && validNumber(modifierInput, -990, 990) && validNumber(defenseInput, 1, 999));

  const use = () => {
    if (!canUse) return;
    const save = waive ? undefined : rollD20Check(Number(willInput));
    const negated = save && (save.natural === 20 || (save.natural !== 1 && save.total >= dc));
    const lock: ActiveEffect = {
      id: lockId, name: `No Place Like Home cooldown · ${name}`, target: isAlly ? "allies" : "enemy",
      bonus: 0, roundsRemaining: 1, daysRemaining: 1,
      description: "This creature can be targeted by No Place Like Home again after 24 hours.",
    };
    const effect: ActiveEffect = {
      id, name: `No Place Like Home · ${name}`, target: isAlly ? "allies" : "enemy",
      bonus, roundsRemaining: 10,
      description: `${signed(bonus)} to AC and Reflex saves against traps for 1 minute.`,
    };
    onEffectsChange((current) => current.some((entry) => entry.id === lockId)
      ? current : [...current, lock, ...(negated ? [] : [effect])].slice(-20));
    if (!negated) setRecipientId(id);
    const saveText = save ? `Will ${save.total} (rolled ${save.natural}) vs. DC ${dc}.` : "Will save waived.";
    const outcome = negated ? "Hex negated." : `${signed(bonus)} to AC and Reflex against traps for 1 minute.`;
    setResult(`${name} · ${saveText} ${outcome}`);
  };

  const rollTrap = () => {
    if (!target || !canRoll) return;
    const modifier = Number(modifierInput);
    const defense = Number(defenseInput);
    if (rollType === "attack") {
      const armorClass = Math.max(1, Math.min(999, defense + target.bonus));
      const roll = rollD20Check(modifier);
      const attack = resolveAttackRoll(roll, armorClass);
      setTrapResult(`Trap attack ${roll.total} (rolled ${roll.natural}) vs. AC ${armorClass} (${signed(target.bonus)} from hex). ${attack.hit ? "Hit." : "Miss."}`);
      return;
    }
    const roll = rollD20Check(modifier + target.bonus);
    const success = roll.natural === 20 || (roll.natural !== 1 && roll.total >= defense);
    setTrapResult(`Reflex ${roll.total} (rolled ${roll.natural}, ${signed(target.bonus)} from hex) vs. DC ${defense}. ${success ? "Success." : "Failure."}`);
  };

  return <section className="class-options" aria-label={`${caster} No Place Like Home`}>
    <article>
      <h3>No Place Like Home</h3>
      <p>Standard action · one creature within {maxRange} feet · Will DC {dc} negates</p>
      <p>Allies gain a +{magnitude} dodge bonus to AC and Reflex against traps. Opponents take a −{magnitude} penalty.</p>
      <label>No Place Like Home target<input maxLength={46} value={recipient} onChange={(event) => {
        setRecipient(event.target.value);
        setResult("");
      }} /></label>
      <label>Target distance in feet<input type="number" min="0" max={maxRange} value={distance}
        onChange={(event) => setDistance(event.target.value)} /></label>
      <label>Target relation<select value={isAlly ? "ally" : "opponent"} onChange={(event) => setIsAlly(event.target.value === "ally")}>
        <option value="ally">Ally</option><option value="opponent">Opponent</option>
      </select></label>
      {isAlly && <label><input type="checkbox" checked={waivesSave} onChange={(event) => setWaivesSave(event.target.checked)} />
        Ally chooses to waive the Will save</label>}
      {!waive && <label>Target Will save modifier<input type="number" min="-999" max="999" value={willInput}
        onChange={(event) => setWillInput(event.target.value)} /></label>}
      <button type="button" disabled={!canUse} title={restriction} onClick={use}>Use No Place Like Home</button>
      {locked && <p>This creature can be targeted again after 24 hours.</p>}
      {result && <output aria-label="No Place Like Home result">{result}</output>}
      {target && <fieldset>
        <legend>Resolve a trap against an affected creature</legend>
        <label>Affected creature<select value={target.id} onChange={(event) => {
          setRecipientId(event.target.value);
          setTrapResult("");
        }}>{active.map((effect) => <option key={effect.id} value={effect.id}>
          {effect.name.slice("No Place Like Home · ".length)} ({signed(effect.bonus)}, {effect.roundsRemaining} rounds left)
        </option>)}</select></label>
        <label>Trap resolution<select value={rollType} onChange={(event) => {
          setRollType(event.target.value as TrapRoll);
          setTrapResult("");
        }}><option value="reflex">Reflex save</option><option value="attack">Trap attack</option></select></label>
        <label>{rollType === "reflex" ? "Base Reflex modifier" : "Trap attack modifier"}<input type="number" min="-990" max="990"
          value={modifierInput} onChange={(event) => setModifierInput(event.target.value)} /></label>
        <label>{rollType === "reflex" ? "Trap save DC" : "Creature’s base AC"}<input type="number" min="1" max="999"
          value={defenseInput} onChange={(event) => setDefenseInput(event.target.value)} /></label>
        <button type="button" disabled={!canRoll} onClick={rollTrap}>Roll against trap</button>
        {trapResult && <output aria-label="Trap resolution result">{trapResult}</output>}
      </fieldset>}
    </article>
  </section>;
}
