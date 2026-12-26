import { useState, type Dispatch, type SetStateAction } from "react";
import { rollD20Check } from "../../../packages/engine/src/index.js";
import type { ActiveEffect } from "../../../packages/types/src/index.js";

type EffectDispatch = Dispatch<SetStateAction<ActiveEffect[]>>;
export const benefactorBoonPrefix = "shaman-boon-";
const poolPrefix = benefactorBoonPrefix + "pool-";
const bonusPrefix = benefactorBoonPrefix + "bonus-";
const selfKey = "you";
const suppressPrefix = "shaman-suppress-curse-";
const boonModes = [
  { id: "save", label: "Saving throws" },
  { id: "ability", label: "Ability checks", hex: "shaman-benefactor-hex-expanded-boon-ability" },
  { id: "attack", label: "Attack rolls", hex: "shaman-benefactor-hex-expanded-boon-attack" },
  { id: "skill", label: "Skill checks", hex: "shaman-benefactor-hex-expanded-boon-skill" },
] as const;

export function BoonReservoir({ level, resource, hexIds, effects, onEffectsChange }: {
  level: number;
  resource: { used: number; onUsedChange: (used: number) => void };
  hexIds: string[];
  effects: ActiveEffect[];
  onEffectsChange: EffectDispatch;
}) {
  const [alliesInput, setAlliesInput] = useState("");
  const [recipient, setRecipient] = useState(selfKey);
  const [mode, setMode] = useState("save");
  const [rollInput, setRollInput] = useState("10");
  const [otherInsightInput, setOtherInsightInput] = useState("0");
  const [result, setResult] = useState("");
  const limit = 1 + Math.floor(level / 3);
  const points = Math.max(1, Math.floor(level / 2));
  const names = alliesInput.split(",").map((name) => name.trim()).filter(Boolean);
  const keys = names.map((name) => name.toLowerCase());
  const canRitual = resource.used === 0 && names.length >= 1 && names.length <= limit &&
    names.every((name) => name.length <= 60) && !keys.includes(selfKey) && new Set(keys).size === names.length;
  const pools = effects.filter(({ id }) => id.startsWith(poolPrefix));
  const pool = pools.find(({ id }) => id === poolPrefix + recipient);
  const bonus = effects.find(({ id }) => id === bonusPrefix + recipient);
  const modes = boonModes.filter((entry) => !("hex" in entry) || hexIds.includes(entry.hex));
  const chosenMode = modes.find(({ id }) => id === mode) ?? modes[0];
  const roll = Number(rollInput);
  const otherInsight = Number(otherInsightInput);
  const canApply = rollInput.trim() && otherInsightInput.trim() &&
    Number.isInteger(roll) && Math.abs(roll) <= 999 && Number.isInteger(otherInsight) && otherInsight >= 0 && otherInsight <= 99;
  const nameFromPool = (effectsName: string) => effectsName.slice("Boon Reservoir (".length, -1);

  const ritual = () => {
    if (!canRitual) return;
    resource.onUsedChange(1);
    setRecipient(selfKey);
    setResult("");
    onEffectsChange((current) => [...current.filter(({ id }) => !id.startsWith(benefactorBoonPrefix)),
      ...["You", ...names].map((name): ActiveEffect => ({
        id: poolPrefix + name.toLowerCase(), name: `Boon Reservoir (${name})`, target: "allies",
        bonus: points, roundsRemaining: 1, daysRemaining: 1, description: `${points} boon points remaining.`,
      })),
    ]);
  };
  const spend = () => {
    if (!pool?.bonus || bonus) return;
    setResult("");
    onEffectsChange((current) => [...current.map((effect) => effect.id === pool.id
      ? { ...effect, bonus: effect.bonus - 1, description: `${effect.bonus - 1} boon points remaining.` }
      : effect), {
      id: bonusPrefix + recipient, name: `Boon bonus (${nameFromPool(pool.name)})`,
      target: "allies", bonus: 2, roundsRemaining: 1,
      description: `+2 insight on ${chosenMode.label.toLowerCase()} until the start of the participant’s next turn.`,
    }]);
  };

  return <section className="class-options" aria-label="Boon Reservoir">
    <article>
      <h3>Boon Reservoir</h3>
      <p>10-minute ritual once per day · up to {limit} allies · {points} points per participant for 24 hours</p>
      <label>Ritual allies, separated by commas<input value={alliesInput} onChange={(event) => setAlliesInput(event.target.value)} /></label>
      <button type="button" disabled={!canRitual} onClick={ritual}>Perform Boon Reservoir ritual</button>
      {pools.length > 0 && <>
        <label>Boon participant<select value={recipient} onChange={(event) => {
          setRecipient(event.target.value);
          setResult("");
        }}>{pools.map(({ id, name, bonus: available }) =>
          <option value={id.slice(poolPrefix.length)} key={id}>{nameFromPool(name)} · {available} points</option>)}</select></label>
        <label>Boon roll type<select value={chosenMode.id} onChange={(event) => setMode(event.target.value)}>
          {modes.map(({ id, label }) => <option value={id} key={id}>{label}</option>)}
        </select></label>
        <button type="button" disabled={!pool?.bonus || Boolean(bonus)} onClick={spend}>Spend one boon point</button>
      </>}
      {bonus && <>
        <p>{bonus.description}</p>
        <label>Roll total before insight bonuses<input type="number" min={-999} max={999} value={rollInput}
          onChange={(event) => setRollInput(event.target.value)} /></label>
        <label>Other insight bonus<input type="number" min={0} max={99} value={otherInsightInput}
          onChange={(event) => setOtherInsightInput(event.target.value)} /></label>
        <button type="button" disabled={!canApply}
          onClick={() => setResult(`Adjusted total ${roll + Math.max(2, otherInsight)} with a +${Math.max(2, otherInsight)} insight bonus.`)}>Apply boon to roll</button>
        {result && <output aria-label="Boon Reservoir result">{result}</output>}
      </>}
    </article>
  </section>;
}

export function SuppressCurse({ level, onEffectsChange }: { level: number; onEffectsChange: EffectDispatch }) {
  const [curseInput, setCurseInput] = useState("");
  const [dcInput, setDcInput] = useState("15");
  const [result, setResult] = useState("");
  const curse = curseInput.trim();
  const dc = Number(dcInput);
  const valid = curse && Number.isInteger(dc) && dc >= 1 && dc <= 999;

  const suppress = () => {
    if (!valid) return;
    const check = rollD20Check(level);
    const success = check.total >= dc;
    if (success) {
      const id = suppressPrefix + curse.toLowerCase();
      onEffectsChange((current) => [...current.filter((effect) => effect.id !== id), {
        id, name: `Suppressed curse (${curse})`, target: "area", bonus: 0, roundsRemaining: 600,
        description: "The curse is suppressed for one hour. A cursed item can be removed during this time.",
      }]);
    }
    setResult(`Caster level check ${check.total} vs. DC ${dc}. ${success ? "Curse suppressed for one hour." : "The curse remains active."}`);
  };

  return <section className="class-options" aria-label="Suppress Curse">
    <article>
      <h3>Suppress Curse</h3>
      <p>Standard action · touch · caster level {level}</p>
      <label>Curse or cursed item<input value={curseInput} maxLength={80 - suppressPrefix.length}
        onChange={(event) => setCurseInput(event.target.value)} /></label>
      <label>Curse DC<input type="number" min={1} max={999} value={dcInput} onChange={(event) => setDcInput(event.target.value)} /></label>
      <button type="button" disabled={!valid} onClick={suppress}>Attempt Suppress Curse</button>
      {result && <output aria-label="Suppress Curse result">{result}</output>}
    </article>
  </section>;
}
