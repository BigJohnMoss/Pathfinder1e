import { useState, type Dispatch, type SetStateAction } from "react";
import { resolveAttackRoll, rollD20Check, rollDice } from "../../../packages/engine/src/index.js";
import { channelEnergyProgression } from "../../../packages/engine/src/channel-energy.js";
import type { ActiveEffect } from "../../../packages/types/src/index.js";

type Energy = "positive" | "negative";
type Recipient = { id: number; name: string; save: string; excluded: boolean };
const luckChannelPrefix = "shaman-channel-luck-";
const healingPrefix = luckChannelPrefix + "heal-";
const harmfulPrefix = luckChannelPrefix + "harm-";
const maximumNameLength = 80 - healingPrefix.length;
const durationText = "Until the end of your next turn.";
const energyModes = {
  positive: [{ id: "heal", label: "Heal living" }, { id: "harm", label: "Harm undead" }],
  negative: [{ id: "heal", label: "Heal undead" }, { id: "harm", label: "Harm living" }],
} as const;

export function ChannelLuck({ level, charismaModifier, alignment, polarity, selective, resource, effects, onPolarityChange, onEffectsChange }: {
  level: number;
  charismaModifier: number;
  alignment: string;
  polarity: string;
  selective: boolean;
  resource: { used: number; maximum: number | null; onUsedChange: (used: number) => void };
  effects: ActiveEffect[];
  onPolarityChange: (polarity: Energy) => void;
  onEffectsChange: Dispatch<SetStateAction<ActiveEffect[]>>;
}) {
  const [mode, setMode] = useState("heal");
  const [recipients, setRecipients] = useState<Recipient[]>([]);
  const [nextRecipient, setNextRecipient] = useState(1);
  const [result, setResult] = useState<string[]>([]);
  const progression = channelEnergyProgression(level, charismaModifier);
  const scale = Math.min(5, 1 + Math.floor(level / 5));
  const energyByAlignment = alignment.endsWith("good") ? "positive" : alignment.endsWith("evil") ? "negative" : undefined;
  const energy = energyByAlignment ?? (polarity === "negative" ? "negative" : "positive");
  const isHarm = mode === "harm";
  const variant = energy === "positive" ? !isHarm : isHarm;
  const remaining = Math.max(0, progression.usesPerDay - resource.used);
  const exclusionLimit = selective ? Math.max(0, charismaModifier) : 0;
  const targets = recipients.map((target) => ({ ...target, name: target.name.trim() }));
  const excluded = targets.filter((target) => selective && target.excluded);
  const affected = targets.filter((target) => !selective || !target.excluded);
  const valid = targets.every(({ name }) => Boolean(name))
    && new Set(targets.map(({ name }) => name.toLowerCase())).size === targets.length
    && excluded.length <= exclusionLimit
    && (!isHarm || affected.every(({ save }) => save.trim() && Number.isInteger(Number(save)) && Math.abs(Number(save)) <= 999));
  const bonuses = effects.filter(({ id }) => id.startsWith(healingPrefix));

  const updateRecipient = (id: number, patch: Partial<Recipient>) => {
    setRecipients((current) => current.map((target) => target.id === id ? { ...target, ...patch } : target));
  };
  const channel = () => {
    if (!valid || !remaining) return;
    resource.onUsedChange(resource.used + 1);
    const roll = rollDice(progression.dice, 6);
    const amount = variant ? Math.floor(roll.total / 2) : roll.total;
    const pending: ActiveEffect[] = [];
    const resolution = affected.map(({ name, save }) => {
      const check = isHarm ? rollD20Check(Number(save)) : undefined;
      const saved = check ? resolveAttackRoll(check, progression.saveDC).hit : false;
      const effectAmount = saved && !variant ? Math.floor(amount / 2) : amount;
      if (variant && !saved) pending.push({
        id: (isHarm ? harmfulPrefix : healingPrefix) + name.toLowerCase(),
        name: `Channel Luck (${name})`,
        target: isHarm ? "enemy" : "allies",
        bonus: isHarm ? -scale : scale,
        roundsRemaining: 2,
        description: isHarm ? `−${scale} on all d20 rolls. ${durationText}`
          : `+${scale} sacred or luck bonus on one attack, combat maneuver, saving throw, or skill check. ${durationText}`,
      });
      return isHarm ? `${name}: Will ${check?.total} (${saved ? "saved" : "failed"}), ${effectAmount} damage.`
        : `${name}: ${effectAmount} HP healed.`;
    });
    if (pending.length) onEffectsChange((current) => [
      ...current.filter(({ id }) => !pending.some((effect) => effect.id === id)), ...pending,
    ]);
    const outcome = isHarm
      ? variant ? `${amount} damage per eligible creature. Will negates the −${scale} penalty on d20 rolls.`
        : `${amount} damage per eligible creature. Will halves damage.`
      : variant ? `${amount} HP healed and one +${scale} sacred or luck bonus per eligible creature.`
        : `${amount} HP healed per eligible creature.`;
    setResult([`Rolled ${roll.total}. ${outcome}`, ...resolution,
      ...(excluded.length ? [`Excluded: ${excluded.map(({ name }) => name).join(", ")}.`] : [])]);
  };

  return <section className="class-options" aria-label="Channel Luck">
    <article>
      <h3>Channel Luck</h3>
      <p>Standard action · 30-foot burst · {progression.dice}d6 · Will DC {progression.saveDC}</p>
      <output aria-label="Channel Luck uses">{remaining}/{progression.usesPerDay} uses remaining</output>
      {energyByAlignment ? <p>{energy === "positive" ? "Positive energy" : "Negative energy"}</p>
        : <label>Channel Luck energy<select value={energy} onChange={(event) => onPolarityChange(event.target.value as Energy)}>
          <option value="positive">Positive energy</option><option value="negative">Negative energy</option>
        </select></label>}
      <label>Channel Luck mode<select value={mode} onChange={(event) => setMode(event.target.value)}>
        {energyModes[energy].map(({ id, label }) => <option key={id} value={id}>{label}</option>)}
      </select></label>
      {selective && <p>Selective Channeling can exclude up to {exclusionLimit} creatures.</p>}
      {recipients.map((recipient, index) => <fieldset key={recipient.id}>
        <legend>Creature {index + 1}</legend>
        <label>Creature {index + 1} name<input value={recipient.name} maxLength={maximumNameLength}
          onChange={(event) => updateRecipient(recipient.id, { name: event.target.value })} /></label>
        {isHarm && (!selective || !recipient.excluded) && <label>Creature {index + 1} Will modifier
          <input type="number" min={-999} max={999} value={recipient.save}
            onChange={(event) => updateRecipient(recipient.id, { save: event.target.value })} /></label>}
        {selective && <label><input type="checkbox" checked={recipient.excluded}
          disabled={!recipient.excluded && excluded.length >= exclusionLimit}
          onChange={(event) => updateRecipient(recipient.id, { excluded: event.target.checked })} />
          Exclude creature {index + 1}</label>}
        <button type="button" className="secondary-button"
          onClick={() => setRecipients((current) => current.filter(({ id }) => id !== recipient.id))}>Remove creature {index + 1}</button>
      </fieldset>)}
      <button type="button" className="secondary-button" onClick={() => {
        setRecipients((current) => [...current, { id: nextRecipient, name: "", save: "0", excluded: false }]);
        setNextRecipient(nextRecipient + 1);
      }}>Add Channel Luck recipient</button>
      <button type="button" disabled={!valid || !remaining} onClick={channel}>Use Channel Luck</button>
      {result.length > 0 && <output aria-label="Channel Luck result">{result.map((line) => <span key={line} style={{ display: "block" }}>{line}</span>)}</output>}
      {bonuses.map(({ id, name, bonus }) => <button key={id} type="button" className="secondary-button"
        onClick={() => onEffectsChange((current) => current.filter((effect) => effect.id !== id))}>
        Spend {name} +{bonus} bonus
      </button>)}
    </article>
  </section>;
}
