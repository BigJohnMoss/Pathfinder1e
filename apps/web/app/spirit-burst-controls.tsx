import { useState } from "react";
import { rollDice } from "../../../packages/engine/src/index.js";
import { spiritBurstCooldownPrefix, spiritBurstUsedPrefix, type SpiritBurstPower } from "../../../packages/engine/src/greater-spirit-powers.js";
import type { ActiveEffect } from "../../../packages/types/src/index.js";

export function SpiritBurstControls({ power, effects, selections, onSpend, onAddEffect }: {
  power: SpiritBurstPower;
  effects: ActiveEffect[];
  selections: Record<string, string>;
  onSpend: (id: string, value: string) => void;
  onAddEffect: (effect: ActiveEffect) => void;
}) {
  const [result, setResult] = useState("");
  const usedId = spiritBurstUsedPrefix + power.key;
  const used = Math.max(0, Number.parseInt(selections[usedId] ?? "", 10) || 0);
  const remaining = Math.max(0, 3 - used);
  const cooldownId = spiritBurstCooldownPrefix + power.key;
  const cooldown = effects.find(({ id }) => id === cooldownId)?.roundsRemaining ?? 0;
  const prone = power.proneDc === undefined ? "" : ` Targets damaged by this attack also attempt a Fortitude save at DC ${power.proneDc} or fall prone.`;
  const activate = () => {
    if (!remaining || cooldown) return;
    const damage = rollDice(power.dice, power.sides);
    const wait = rollDice(1, 4).total;
    setResult(`${damage.total} ${power.damageType} damage. Reflex DC ${power.saveDc} halves damage${power.pushes ? " and negates the 5-foot push" : ""}.${prone} Rolled ${wait} round${wait === 1 ? "" : "s"} before reuse.`);
    onSpend(usedId, String(used + 1));
    onAddEffect({
      id: cooldownId, name: `${power.name} cooldown (${power.classId === "oracle" ? "Oracle" : "Shaman"})`,
      target: "self", bonus: 0, roundsRemaining: wait, description: "Rounds until this power can be used again",
    });
  };
  return <section className="class-options" aria-label={`${power.name} (${power.classId === "oracle" ? "Oracle" : "Shaman"})`}>
    <article>
      <h3>{power.name}</h3>
      <p>{power.area}, {power.dice}d{power.sides} {power.damageType} damage. Reflex DC {power.saveDc} halves damage.</p>
      {prone && <p>{prone.trim()}</p>}
      {power.swim && <p>Gain a swim speed equal to your base land speed and breathe underwater.</p>}
      <output aria-label={`${power.name} uses`}>{remaining}/3 uses remaining{cooldown ? ` · ready in ${cooldown} round${cooldown === 1 ? "" : "s"}` : ""}</output>
      <button type="button" disabled={!remaining || cooldown > 0} onClick={activate}>Use {power.name} (standard action)</button>
      {result && <output aria-label={`${power.name} result`}>{result}</output>}
    </article>
  </section>;
}
