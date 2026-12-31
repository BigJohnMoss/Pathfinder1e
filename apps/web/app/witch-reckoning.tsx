import { useState } from "react";
import { isPersonalRangeSpell, parseDiceExpression, resolveAttackRoll, rollD20Check, rollDice } from "../../../packages/engine/src/index.js";
import type { CharacterSpell } from "../../../packages/types/src/index.js";

type AttackMode = "damage" | "melee" | "ranged";
type Cast = { spellName: string; tier: number; mode: AttackMode };
export type ReckoningCasting = { record: (spell: CharacterSpell) => void };

function spellAttackMode(spell: CharacterSpell): AttackMode {
  if (/\brays?\b/i.test(spell.effect ?? "") || /ranged touch attack/i.test(spell.description ?? "")) return "ranged";
  if (/melee touch attack/i.test(spell.description ?? "")) return "melee";
  return "damage";
}

function ReckoningRoll({ cast, meleeModifier, rangedModifier, onDismiss }: {
  cast: Cast; meleeModifier: number; rangedModifier: number; onDismiss: () => void;
}) {
  const [mode, setMode] = useState(cast.mode);
  const [touchAc, setTouchAc] = useState("10");
  const [damage, setDamage] = useState("");
  const [result, setResult] = useState("");
  const threat = cast.tier >= 3 ? "19–20/×2" : "20/×2";
  const confirmationBonus = cast.tier >= 2 ? 4 : 0;
  const touchModifier = mode === "ranged" ? rangedModifier : meleeModifier;
  const armorClass = Number(touchAc);
  let dice: ReturnType<typeof parseDiceExpression> | undefined;
  try { dice = parseDiceExpression(damage); } catch { /* Wait for a complete dice expression. */ }

  const resolve = () => {
    if (!dice) return;
    const notes: string[] = [];
    let multiplier = 1;
    if (mode !== "damage") {
      const attack = rollD20Check(touchModifier);
      const outcome = resolveAttackRoll(attack, armorClass, threat);
      notes.push(`Touch attack ${attack.total} (natural ${attack.natural}) vs AC ${armorClass}`);
      if (!outcome.hit) {
        setResult([...notes, "Miss"].join(" · "));
        return;
      }
      if (outcome.criticalThreat) {
        const confirm = rollD20Check(touchModifier + confirmationBonus);
        const confirmed = resolveAttackRoll(confirm, armorClass).hit;
        if (confirmed) multiplier = outcome.criticalMultiplier;
        notes.push(`Confirmation ${confirm.total}${confirmationBonus ? ` (+${confirmationBonus} Reckoning)` : ""}`,
          confirmed ? `Critical damage ×${multiplier}` : "Critical unconfirmed");
      }
    }
    const { count, sides, modifier } = dice;
    const rolls = Array.from({ length: multiplier }, () => rollDice(count, sides, modifier));
    const insight = count * multiplier;
    const total = rolls.reduce((sum, roll) => sum + roll.total, insight);
    notes.push(`${Math.max(1, total)} damage (dice ${rolls.flatMap((roll) => roll.rolls).join(", ")} · Reckoning +${insight} insight)`);
    setResult(notes.join(" · "));
  };

  return <section className="choice-card" aria-label="Reckoning">
    <h3>Reckoning</h3>
    <p>{cast.spellName}</p>
    <label>Spell attack <select value={mode} onChange={(event) => {
      setMode(event.target.value as AttackMode);
      setResult("");
    }}>
      <option value="damage">Damage without an attack roll</option>
      <option value="melee">Melee touch attack</option>
      <option value="ranged">Ranged touch attack</option>
    </select></label>
    {mode !== "damage" && <>
      <label>Target touch AC <input type="number" min={1} max={999} value={touchAc} onChange={(event) => setTouchAc(event.target.value)} /></label>
      <p>Critical {threat}{confirmationBonus ? ` · +${confirmationBonus} to confirm` : ""}</p>
    </>}
    <label>Spell damage dice <input value={damage} placeholder="2d6+3" onChange={(event) => setDamage(event.target.value)} /></label>
    <button type="button" onClick={resolve} disabled={!dice || (mode !== "damage" &&
      (!Number.isInteger(armorClass) || armorClass < 1 || armorClass > 999))}>Roll Reckoning damage</button>
    <button type="button" className="secondary-button" onClick={onDismiss}>Dismiss Reckoning roll</button>
    {result && <output aria-label="Reckoning result">{result}</output>}
  </section>;
}

export function useReckoning(tier: number) {
  const [cast, setCast] = useState<(Cast & { sequence: number })>();
  const clear = () => setCast(undefined);
  const casting: ReckoningCasting | undefined = tier ? {
    record: (spell) => {
      if (isPersonalRangeSpell(spell)) return;
      setCast((current) => ({
        spellName: spell.name, tier, mode: spellAttackMode(spell), sequence: (current?.sequence ?? 0) + 1,
      }));
    },
  } : undefined;
  return {
    casting,
    clear,
    panel: (meleeModifier: number, rangedModifier: number) => cast
      ? <ReckoningRoll key={cast.sequence} cast={cast} meleeModifier={meleeModifier} rangedModifier={rangedModifier}
        onDismiss={clear} /> : null,
  };
}
