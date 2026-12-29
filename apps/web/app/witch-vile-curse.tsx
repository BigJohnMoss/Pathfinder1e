import { useState, type Dispatch, type SetStateAction } from "react";
import { resolveAttackRoll, rollD20Check, rollDice } from "../../../packages/engine/src/index.js";
import type { ActiveEffect } from "../../../packages/types/src/index.js";

const cursePrefix = "witch-vile-curse-active-";
const lockPrefix = "witch-vile-curse-immunity-";
const turnPrefix = "witch-vile-curse-turn-";
const curseLabel = "Vile Curse · ";
const curseKinds = {
  ability: "Reduce one ability score by 6",
  penalty: "−4 on attacks, saves, and checks",
  inaction: "50% chance to lose actions each turn",
  custom: "Custom curse approved at the table",
} as const;
const abilityNames = ["Strength", "Dexterity", "Constitution", "Intelligence", "Wisdom", "Charisma"];
const targetOf = (effect: ActiveEffect) => effect.name.slice(curseLabel.length);
const validInteger = (input: string, minimum: number, maximum: number) => {
  const value = Number(input);
  return Boolean(input.trim()) && Number.isInteger(value) && value >= minimum && value <= maximum;
};

export function VileCurse({ casterLevel, charismaModifier, touchModifier, effects, restriction, onEffectsChange }: {
  casterLevel: number;
  charismaModifier: number;
  touchModifier: number;
  effects: ActiveEffect[];
  restriction?: string;
  onEffectsChange: Dispatch<SetStateAction<ActiveEffect[]>>;
}) {
  const [target, setTarget] = useState("");
  const [touchAc, setTouchAc] = useState("10");
  const [allowsTouch, setAllowsTouch] = useState(false);
  const [will, setWill] = useState("0");
  const [sr, setSr] = useState("0");
  const [waivesSave, setWaivesSave] = useState(false);
  const [secret, setSecret] = useState(false);
  const [kind, setKind] = useState<keyof typeof curseKinds>("ability");
  const [ability, setAbility] = useState("Strength");
  const [score, setScore] = useState("10");
  const [custom, setCustom] = useState("");
  const [selectedId, setSelectedId] = useState("");
  const [checkKind, setCheckKind] = useState("attack");
  const [checkModifier, setCheckModifier] = useState("0");
  const [checkDc, setCheckDc] = useState("15");
  const [removeModifier, setRemoveModifier] = useState("0");
  const [result, setResult] = useState("");
  const name = target.trim().replace(/\s+/g, " ");
  const key = name.toLowerCase();
  const id = cursePrefix + kind + "-" + key;
  const lockId = lockPrefix + key;
  const dc = 13 + charismaModifier;
  const active = effects.filter(({ id: effectId }) => effectId.startsWith(cursePrefix));
  const selected = active.find((effect) => effect.id === selectedId) ?? active[0];
  const turnKind = selected?.id.startsWith(cursePrefix + "inaction-");
  const penaltyKind = selected?.id.startsWith(cursePrefix + "penalty-");
  const turnId = turnPrefix + (selected ? targetOf(selected).toLowerCase() : "");
  const turnSpent = effects.some((entry) => entry.id === turnId);
  const locked = effects.some((entry) => entry.id === lockId);
  const canUse = !restriction && Boolean(name) && !locked && validInteger(sr, 0, 999)
    && (allowsTouch || validInteger(touchAc, 1, 999)) && (waivesSave || validInteger(will, -99, 99))
    && (kind !== "ability" || validInteger(score, 1, 999)) && (kind !== "custom" || Boolean(custom.trim()));
  const canCheck = validInteger(checkModifier, -99, 99) && validInteger(checkDc, 1, 999);
  const use = () => {
    if (!canUse) return;
    if (!allowsTouch) {
      const touch = rollD20Check(touchModifier);
      if (!resolveAttackRoll(touch, Number(touchAc)).hit) {
        setResult(`${name} · Touch ${touch.total} vs. AC ${touchAc}. The attack misses.`);
        return;
      }
    }
    const checks: string[] = [];
    if (Number(sr) > 0) {
      const casterCheck = rollD20Check(casterLevel);
      checks.push(`Caster level check ${casterCheck.total} vs. SR ${sr}.`);
      if (casterCheck.total < Number(sr)) {
        setResult(`${name} · ${checks.join(" ")} Spell resistance stops the curse.`);
        return;
      }
    }
    if (!waivesSave) {
      const save = rollD20Check(Number(will) - (secret ? 2 : 0));
      checks.push(`Will ${save.total} (rolled ${save.natural}${secret ? ", −2 for the known fear or vulnerability" : ""}) vs. DC ${dc}.`);
      if (save.natural === 20 || (save.natural !== 1 && save.total >= dc)) {
        setResult(`${name} · ${checks.join(" ")} Vile Curse negated.`);
        return;
      }
    }
    const description = kind === "ability" ? `${ability} reduced from ${score} to ${Math.max(1, Number(score) - 6)}.`
      : kind === "custom" ? custom.trim() : curseKinds[kind] + ".";
    const curse: ActiveEffect = {
      id, name: curseLabel + name, target: "enemy", bonus: 0, roundsRemaining: 1, daysRemaining: 1, vileCurseDc: dc,
      description,
    };
    const immunity: ActiveEffect = {
      id: lockId, name: `Vile Curse immunity · ${name}`, target: "enemy", bonus: 0, roundsRemaining: 1,
      daysRemaining: 1, description: "This creature is immune to another Vile Curse for 24 hours.",
    };
    onEffectsChange((current) => current.some((entry) => entry.id === lockId) ? current : [...current, immunity, curse].slice(-20));
    setSelectedId(id);
    setResult(`${name} · ${[...checks, description].join(" ")}`);
  };

  return <section className="class-options" aria-label="Witch Vile Curse">
    <article>
      <h3>Vile Curse</h3>
      <p>At will · standard-action touch · Will DC {dc} negates · spell resistance applies · 24 hours</p>
      <label>Vile Curse target<input maxLength={42} value={target} onChange={(event) => {
        setTarget(event.target.value);
        setSecret(false);
        setResult("");
      }} /></label>
      <label><input type="checkbox" checked={allowsTouch} onChange={(event) => setAllowsTouch(event.target.checked)} /> Target permits the touch</label>
      {!allowsTouch && <label>Target touch AC<input type="number" min="1" max="999" value={touchAc}
        onChange={(event) => setTouchAc(event.target.value)} /></label>}
      <label>Target spell resistance<input type="number" min="0" max="999" value={sr}
        onChange={(event) => setSr(event.target.value)} /></label>
      <label><input type="checkbox" checked={waivesSave} onChange={(event) => setWaivesSave(event.target.checked)} /> Target waives the Will save</label>
      {!waivesSave && <>
        <label>Target Will save modifier<input type="number" min="-99" max="99" value={will}
          onChange={(event) => setWill(event.target.value)} /></label>
        <label><input type="checkbox" checked={secret} onChange={(event) => setSecret(event.target.checked)} />
          Tailor the curse to a known secret fear or vulnerability (−2 Will)</label>
      </>}
      <label>Vile Curse effect<select value={kind} onChange={(event) => setKind(event.target.value as keyof typeof curseKinds)}>
        {Object.entries(curseKinds).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
      </select></label>
      {kind === "ability" && <>
        <label>Ability to reduce<select value={ability} onChange={(event) => setAbility(event.target.value)}>
          {abilityNames.map((value) => <option key={value}>{value}</option>)}
        </select></label>
        <label>Target ability score<input type="number" min="1" max="999" value={score}
          onChange={(event) => setScore(event.target.value)} /></label>
      </>}
      {kind === "custom" && <label>Approved curse details<textarea maxLength={180} value={custom}
        onChange={(event) => setCustom(event.target.value)} /></label>}
      <button type="button" disabled={!canUse} title={restriction} onClick={use}>Use Vile Curse</button>
      {locked && <p>This creature is immune to another Vile Curse for 24 hours.</p>}
      {selected && <fieldset>
        <legend>Active Vile Curse</legend>
        <label>Cursed creature<select value={selected.id} onChange={(event) => {
          setSelectedId(event.target.value);
          setResult("");
        }}>{active.map((entry) => <option key={entry.id} value={entry.id}>{targetOf(entry)}</option>)}</select></label>
        <output aria-label="Vile Curse status">{targetOf(selected)} · {selected.description}</output>
        {turnKind && <button type="button" disabled={turnSpent} onClick={() => {
          if (turnSpent) return;
          const roll = rollDice(1, 100, 0).total;
          onEffectsChange((current) => current.some(({ id: entryId }) => entryId === turnId) ? current : [...current, {
            id: turnId, name: `Vile Curse action check · ${targetOf(selected)}`, target: "enemy" as const, bonus: 0,
            roundsRemaining: 1, description: "Action check resolved this turn.",
          }].slice(-20));
          setResult(`${targetOf(selected)} · Rolled ${roll} on d100. ${roll <= 50 ? "Acts normally." : "Takes no action this turn."}`);
        }}>Roll Vile Curse action check</button>}
        {penaltyKind && <>
          <label>Cursed check<select value={checkKind} onChange={(event) => setCheckKind(event.target.value)}>
            <option value="attack">Attack roll</option><option value="save">Saving throw</option><option value="skill">Ability or skill check</option>
          </select></label>
          <label>Uncursed roll modifier<input type="number" min="-99" max="99" value={checkModifier}
            onChange={(event) => setCheckModifier(event.target.value)} /></label>
          <label>Difficulty or Armor Class<input type="number" min="1" max="999" value={checkDc}
            onChange={(event) => setCheckDc(event.target.value)} /></label>
          <button type="button" disabled={!canCheck} onClick={() => {
            if (!canCheck) return;
            const roll = rollD20Check(Number(checkModifier) - 4);
            const succeeds = checkKind === "skill" ? roll.total >= Number(checkDc)
              : resolveAttackRoll(roll, Number(checkDc)).hit;
            setResult(`${targetOf(selected)} · ${roll.total} (rolled ${roll.natural}, −4 from Vile Curse) vs. ${checkDc}. ${succeeds ? "Success." : "Failure."}`);
          }}>Roll cursed check</button>
        </>}
        {selected.vileCurseDc !== undefined && <>
          <label>Remove Curse check modifier<input type="number" min="-99" max="99" value={removeModifier}
            onChange={(event) => setRemoveModifier(event.target.value)} /></label>
          <button type="button" disabled={!validInteger(removeModifier, -99, 99)} onClick={() => {
            if (!validInteger(removeModifier, -99, 99) || selected.vileCurseDc === undefined) return;
            const roll = rollD20Check(Number(removeModifier));
            const success = roll.total >= selected.vileCurseDc;
            if (success) onEffectsChange((current) => current.filter((entry) => entry.id !== selected.id));
            setResult(`Remove Curse ${roll.total} vs. DC ${selected.vileCurseDc}. ${success ? "The curse ends." : "The curse persists."}`);
          }}>Roll Remove Curse</button>
        </>}
        <button type="button" onClick={() => {
          onEffectsChange((current) => current.filter((entry) => entry.id !== selected.id));
          setResult("The curse ends.");
        }}>Record qualifying curse removal</button>
      </fieldset>}
      {result && <output aria-label="Vile Curse result">{result}</output>}
    </article>
  </section>;
}
