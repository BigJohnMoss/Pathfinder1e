import { useState } from "react";
import { confirmCriticalThreat, resolveAttackRoll, rollD20Check, rollDice } from "../../../packages/engine/src/index.js";
import type { ShamanSpiritBonds } from "../../../packages/engine/src/shaman-spirit-hexes.js";

type TouchRule = {
  name: string;
  damage: string;
  sides: number;
  healsUndead?: boolean;
  pushFeet?: number;
};

const touchRules = new Map<string, TouchRule>([
  ["shaman-spirit-bones", { name: "Touch of the Grave", damage: "negative energy", sides: 4, healsUndead: true }],
  ["shaman-spirit-flame", { name: "Touch of Flame", damage: "fire", sides: 6 }],
  ["shaman-spirit-stone", { name: "Touch of Acid", damage: "acid", sides: 6 }],
  ["shaman-spirit-waves", { name: "Wave Strike", damage: "nonlethal", sides: 6, pushFeet: 5 }],
  ["shaman-spirit-wind", { name: "Shocking Touch", damage: "electricity", sides: 6 }],
]);

export const spiritTouchUsedPrefix = "spirit-touch-used-";

export function spiritTouchPowers(
  shamanSpirits: ShamanSpiritBonds,
  shamanLevel: number,
  oracleSpirit: string | undefined,
  oracleLevel: number,
  charismaModifier: number,
  deepWave?: { submerged: boolean; levelBonus: number; wisdomModifier: number },
) {
  const bonds = [
    { spirit: shamanSpirits.primary, classId: "shaman", level: shamanLevel, minimum: 1 },
    { spirit: shamanSpirits.suppressWanderingAbility ? undefined : shamanSpirits.wandering, classId: "shaman", level: shamanLevel, minimum: shamanSpirits.wanderingStartAt ?? 4 },
    { spirit: shamanSpirits.wanderingSecond, classId: "shaman", level: shamanLevel, minimum: 6 },
    { spirit: oracleSpirit, classId: "oracle", level: oracleLevel, minimum: 7 },
  ] as const;
  const powers = bonds.flatMap(({ spirit, classId, level, minimum }) => {
    const rule = touchRules.get(spirit ?? "");
    if (!rule || level < minimum) return [];
    const key = `${classId}-${spirit}`;
    const deep = classId === "shaman" && spirit === "shaman-spirit-waves" ? deepWave : undefined;
    const effectiveLevel = level + (deep?.levelBonus ?? 0);
    return [{
      ...rule, key, classId, bonus: Math.floor(effectiveLevel / 2), usesPerDay: Math.max(0, 3 + charismaModifier),
      ...(deep?.submerged ? { damage: "bludgeoning", pushFeet: 5 + 5 * Math.floor(effectiveLevel / 6) } : {}),
      proneDc: deep?.levelBonus ? 10 + Math.floor(effectiveLevel / 2) + deep.wisdomModifier : undefined,
    }];
  });
  return [...new Map(powers.map((power) => [power.key, power])).values()];
}

export function SpiritTouchControls({ power, used, touchModifier, confirmsCriticals, onUse }: {
  power: ReturnType<typeof spiritTouchPowers>[number];
  used: number;
  touchModifier: number;
  confirmsCriticals: boolean;
  onUse: () => void;
}) {
  const [targetAc, setTargetAc] = useState("10");
  const [healUndead, setHealUndead] = useState(false);
  const [result, setResult] = useState("");
  const remaining = Math.max(0, power.usesPerDay - used);
  const armorClass = Number(targetAc);
  const canAttack = Number.isInteger(armorClass) && armorClass >= 1 && armorClass <= 999;
  const activate = () => {
    if (remaining === 0 || (!healUndead && !canAttack)) return;
    onUse();
    if (healUndead) {
      const healing = rollDice(1, power.sides, power.bonus);
      setResult(`Restore ${healing.total} HP to the willing undead creature.`);
      return;
    }
    const attack = rollD20Check(touchModifier);
    const resolution = resolveAttackRoll(attack, armorClass);
    const rollText = `Touch attack ${attack.total} (rolled ${attack.natural}) vs. touch AC ${armorClass}.`;
    if (!resolution.hit) {
      setResult(`${rollText} Miss.`);
      return;
    }
    const confirmed = resolution.criticalThreat &&
      (confirmsCriticals || confirmCriticalThreat(resolution, rollD20Check(touchModifier)).confirmed);
    const multiplier = confirmed ? resolution.criticalMultiplier : 1;
    const damage = rollDice(multiplier, power.sides, multiplier * power.bonus);
    setResult(`${rollText} ${confirmed ? "Critical hit." : "Hit."} ${damage.total} ${power.damage} damage.`
      + (power.pushFeet ? ` Push the target ${power.pushFeet} feet directly away without provoking attacks of opportunity.` : "")
      + (power.proneDc === undefined ? "" : ` Fortitude DC ${power.proneDc} or fall prone.`));
  };
  return <section className="class-options" aria-label={`${power.name} (${power.classId === "oracle" ? "Oracle" : "Shaman"})`}>
    <article>
      <h3>{power.name}</h3>
      <p>Melee touch attack, 1d{power.sides}{power.bonus ? ` + ${power.bonus}` : ""} {power.damage} damage.</p>
      {power.healsUndead && <label><input type="checkbox" checked={healUndead}
        onChange={(event) => setHealUndead(event.target.checked)} /> Heal a willing undead creature</label>}
      {!healUndead && <label>Target touch AC<input type="number" min={1} max={999} value={targetAc}
        onChange={(event) => setTargetAc(event.target.value)} /></label>}
      <output aria-label={`${power.name} uses`}>{remaining}/{power.usesPerDay} uses remaining</output>
      <button type="button" disabled={!remaining || (!healUndead && !canAttack)} onClick={activate}>Use {power.name} (standard action)</button>
      {result && <output aria-label={`${power.name} result`}>{result}</output>}
    </article>
  </section>;
}
