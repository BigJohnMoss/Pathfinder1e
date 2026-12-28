import { useState } from "react";
import type { ActiveEffect } from "../../../packages/types/src/index.js";
import type { AbsorbingIounStone } from "./ioun-stones";

type AbsorptionActor = AbsorbingIounStone["owner"];
const readinessPrefix = (actor: AbsorptionActor) => `ioun-absorption-ready-${actor}-`;
const actorLabel = { self: "Your absorption", animal: "Spirit animal’s absorption" };

function AbsorptionAction({ actor, stones, effects, restriction, onReady, onClear, onAbsorb }: {
  actor: AbsorptionActor;
  stones: AbsorbingIounStone[];
  effects: ActiveEffect[];
  restriction?: string;
  onReady: (effect: ActiveEffect) => void;
  onClear: (id: string) => void;
  onAbsorb: (stone: AbsorbingIounStone, levels: number) => void;
}) {
  const [stoneKey, setStoneKey] = useState("");
  const [spellLevel, setSpellLevel] = useState("1");
  const [aimedAtRecipient, setAimedAtRecipient] = useState(false);
  const [outcome, setOutcome] = useState("");
  const prefix = readinessPrefix(actor);
  const spentId = `ioun-absorption-spent-${actor}`;
  const ready = effects.find(({ id }) => id.startsWith(prefix));
  const spent = effects.some(({ id }) => id === spentId);
  const chosen = ready
    ? stones.find(({ key }) => ready.id === prefix + key)
    : stones.find(({ key }) => key === stoneKey) ?? stones[0];
  const remaining = chosen ? chosen.capacity - chosen.expended : 0;
  const canReady = Boolean(chosen && remaining > 0 && !ready && !spent && !restriction);
  const rank = Number(spellLevel);
  const validSpellLevel = spellLevel.trim() !== "" && Number.isInteger(rank) && rank >= 0 && rank <= 9;
  const fits = Boolean(chosen && validSpellLevel && rank <= Math.min(remaining, chosen.maximumSpellLevel));
  const canAbsorb = Boolean(ready && remaining > 0 && fits && aimedAtRecipient && !restriction);
  const prepare = () => {
    if (!chosen || !canReady) return;
    onReady({
      id: prefix + chosen.key, name: `Readied ioun absorption (${actor === "self" ? "self" : "spirit animal"})`,
      target: "self", bonus: 0, roundsRemaining: 1,
      description: `Ready ${chosen.label} to absorb a qualifying spell or spell-like ability.`,
    });
    setAimedAtRecipient(false);
    setOutcome("");
  };
  const finishReadiedAction = () => {
    if (!ready) return;
    onClear(ready.id);
    onReady({
      id: spentId, name: `Ioun absorption action spent (${actor === "self" ? "self" : "spirit animal"})`,
      target: "self", bonus: 0, roundsRemaining: 1,
      description: "You can ready this stone’s absorption again next round.",
    });
  };
  const absorb = () => {
    if (!chosen || !ready || !canAbsorb) return;
    onAbsorb(chosen, rank);
    finishReadiedAction();
    setOutcome(`Spell absorbed. ${rank === remaining ? "The stone turns dull gray." : `${remaining - rank}/${chosen.capacity} levels remain.`}`);
  };
  const cancel = () => {
    finishReadiedAction();
    setAimedAtRecipient(false);
  };
  if (!stones.length && !ready) return null;
  return <article>
    <h3>{actorLabel[actor]}</h3>
    <label>Absorption stone<select value={chosen?.key ?? ""} disabled={Boolean(ready)}
      onChange={(event) => {
        setStoneKey(event.target.value);
        setOutcome("");
      }}>
      {!chosen && <option value="">Readied stone is unavailable</option>}
      {stones.map((stone) => <option key={stone.key} value={stone.key}>{stone.label}</option>)}
    </select></label>
    {chosen && <p>{remaining}/{chosen.capacity} levels left · spell level {chosen.maximumSpellLevel} or lower
      {remaining ? "" : " · dull gray"}</p>}
    {ready ? <>
      <label>Incoming spell level<input type="number" min="0" max="9" value={spellLevel}
        onChange={(event) => setSpellLevel(event.target.value)} /></label>
      <label><input type="checkbox" checked={aimedAtRecipient} onChange={(event) => setAimedAtRecipient(event.target.checked)} />
        A single-target spell, spell-like ability, or ray targets the recipient or their gear
      </label>
      {!fits && chosen && <p>The spell level must fit this stone’s limit and remaining capacity.</p>}
      <button type="button" disabled={!canAbsorb} title={restriction} onClick={absorb}>Absorb incoming spell</button>
      <button type="button" className="secondary-button" onClick={cancel}>Cancel readied absorption</button>
    </> : <button type="button" disabled={!canReady} title={restriction ?? (spent ? "Your readied action is spent for this round." : undefined)}
      onClick={prepare}>Ready absorption (standard)</button>}
    {outcome && <p role="status">{outcome}</p>}
  </article>;
}

export function IounAbsorption({ stones, shares, animalCanAct, effects, restriction, onReady, onClear, onAbsorb }: {
  stones: AbsorbingIounStone[];
  shares: boolean;
  animalCanAct: boolean;
  effects: ActiveEffect[];
  restriction?: string;
  onReady: (effect: ActiveEffect) => void;
  onClear: (id: string) => void;
  onAbsorb: (stone: AbsorbingIounStone, levels: number) => void;
}) {
  return <section className="class-options" aria-label="Ioun stone spell absorption">
    <header><h2>Ioun stone spell absorption</h2></header>
    <AbsorptionAction actor="self" stones={stones.filter((stone) => shares || stone.owner === "self")}
      effects={effects} restriction={restriction} onReady={onReady} onClear={onClear} onAbsorb={onAbsorb} />
    <AbsorptionAction actor="animal" stones={stones.filter((stone) => shares || stone.owner === "animal")}
      effects={effects} restriction={animalCanAct ? undefined : "Your spirit animal cannot ready an action."}
      onReady={onReady} onClear={onClear} onAbsorb={onAbsorb} />
  </section>;
}
