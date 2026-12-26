import { useState } from "react";
import { rollDice } from "../../../packages/engine/src/index.js";
import type { shamanLifeSpirit } from "../../../packages/engine/src/shaman-life-spirit.js";

export function ShamanLifeSpirit({ title = "Life spirit", progression, channelUsed, quickUsed, onSpend }: {
  title?: string;
  progression: NonNullable<ReturnType<typeof shamanLifeSpirit>>;
  channelUsed: number;
  quickUsed: number;
  onSpend: (channelUses: number, quickUses: number) => void;
}) {
  const [target, setTarget] = useState<"living" | "undead">("living");
  const [result, setResult] = useState("");
  const channelRemaining = Math.max(0, progression.usesPerDay - channelUsed);
  const quickRemaining = Math.max(0, progression.quickHealingUses - quickUsed);

  const channel = (swift: boolean) => {
    if (!channelRemaining || (swift && !quickRemaining)) return;
    const roll = rollDice(progression.dice, 6);
    setResult(target === "living"
      ? `Heal ${roll.total} HP per living creature. Rolled ${roll.rolls.join(" + ")}.`
      : `${roll.total} damage per undead creature. Will DC ${progression.saveDC} halves damage. Rolled ${roll.rolls.join(" + ")}.`);
    onSpend(1, swift ? 1 : 0);
  };

  return <section className="class-options" aria-label={title}>
    <article>
      <h3>{title}</h3>
      {!progression.suppressChannel && <div className="channel-tracker">
        <div><strong>Positive energy {progression.dice}d6</strong><span>Will DC {progression.saveDC}</span></div>
        <output aria-label={`${title} channel uses`}>{channelRemaining}/{progression.usesPerDay} uses remaining</output>
        <label>Channel target <select value={target} onChange={(event) => setTarget(event.target.value === "undead" ? "undead" : "living")}>
          <option value="living">Heal living creatures</option>
          <option value="undead">Harm undead creatures</option>
        </select></label>
        <div>
          <button type="button" disabled={!channelRemaining} onClick={() => channel(false)}>Channel positive energy</button>
          {progression.quickHealingUses > 0 && <button type="button" disabled={!channelRemaining || !quickRemaining} onClick={() => channel(true)}>Channel as a swift action</button>}
        </div>
        {result && <output aria-label={`${title} channel result`}>{result}</output>}
      </div>}
      {progression.healBonus > 0 && <p><strong>Healer’s Touch</strong> grants +4 Heal. As a standard action, move up to half speed and stabilize up to six dying creatures you touch.</p>}
      {progression.quickHealingUses > 0 && <div className="channel-tracker">
        <output aria-label="Quick Healing uses">{quickRemaining}/{progression.quickHealingUses} uses remaining</output>
        <button type="button" disabled={!quickRemaining} onClick={() => onSpend(0, 1)}>Use Quick Healing for a cure spell</button>
        <small>Cast the cure spell using its normal slot in Spells.</small>
      </div>}
    </article>
  </section>;
}
