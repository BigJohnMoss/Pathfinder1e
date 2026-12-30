import { useState, type Dispatch, type SetStateAction } from "react";
import { rollD20Check } from "../../../packages/engine/src/index.js";
import { roundsPerMinute } from "../../../packages/engine/src/resist-energy.js";
import type { ActiveEffect } from "../../../packages/types/src/index.js";

export const covenantResourceId = "witchWatcherCovenant";
export const covenantAllyKey = "witch-watcher-covenant-current";
const pendingAllyKey = "witch-watcher-covenant-next";
const prefix = "witch-watcher-ward-";

export function prepareCovenant(choices: Record<string, string>) {
  return { ...choices, [covenantAllyKey]: normalizedName(choices[pendingAllyKey] ?? "").slice(0, 40) };
}

export const isCovenantEffect = ({ id }: ActiveEffect) => id.startsWith(prefix);

export function advanceCovenantEffect(effect: ActiveEffect, rounds: number): ActiveEffect[] {
  if (effect.untilEnded) return [effect];
  const remaining = effect.roundsRemaining - rounds;
  if (remaining > 0) return [{ ...effect, roundsRemaining: remaining }];
  if (effect.covenantResumeRounds === undefined) return [];
  const resumedRounds = effect.covenantResumeRounds + remaining;
  if (effect.covenantResumeRounds > 0 && resumedRounds <= 0) return [];
  return [{ ...effect, covenantResumeRounds: undefined, roundsRemaining: Math.max(1, resumedRounds),
    untilEnded: effect.covenantResumeRounds === 0, description: "The spell has resumed for the covenant ally." }];
}

const normalizedName = (value: string) => value.trim().replace(/\s+/g, " ");
const integerInput = (value: string, minimum: number, maximum: number) =>
  Boolean(value.trim()) && Number.isInteger(Number(value)) && Number(value) >= minimum && Number(value) <= maximum;

const powerNames = { health: "Health", safeguard: "Safeguard", solace: "Solace", resistance: "Spell Resistance" } as const;

export function CovenantAlly({ level, casterLevel, intelligence, resource, choices, effects, restriction, onChoices, onEffects }: {
  level: number; casterLevel: number; intelligence: number; choices: Record<string, string>; effects: ActiveEffect[];
  resource: { maximum: number | null; used: number; onUsedChange: (uses: number) => void }; restriction?: string;
  onChoices: Dispatch<SetStateAction<Record<string, string>>>; onEffects: Dispatch<SetStateAction<ActiveEffect[]>>;
}) {
  const [power, setPower] = useState<keyof typeof powerNames>("health");
  const [distance, setDistance] = useState("30");
  const [guardAc, setGuardAc] = useState("0");
  const [enemySpell, setEnemySpell] = useState("");
  const [spellCasterLevel, setSpellCasterLevel] = useState("3");
  const [spellRounds, setSpellRounds] = useState("4");
  const [eligibleSpell, setEligibleSpell] = useState(false);
  const [damage, setDamage] = useState("1");
  const [result, setResult] = useState("");

  const ally = choices[covenantAllyKey];
  const remaining = Math.max(0, (resource.maximum ?? 0) - resource.used);
  const safeguard = Math.max(1, Math.floor(level / 2));
  const minimumAc = Math.max(0, safeguard - 5);
  const maximumAc = Math.min(5, safeguard);
  const armor = Math.max(minimumAc, Math.min(maximumAc, Number(guardAc) || 0));
  const allyKey = ally?.toLowerCase().slice(0, 34);
  const healthId = prefix + "health-" + allyKey;
  const health = effects.find(({ id }) => id === healthId);
  const spell = normalizedName(enemySpell);
  const effectId = power === "solace"
    ? prefix + "solace-" + allyKey + "-" + spell.toLowerCase().slice(-18) : prefix + power + "-" + allyKey;
  const alreadySuppressed = power === "solace" && effects.some(({ id, covenantResumeRounds }) => id === effectId && covenantResumeRounds !== undefined);
  const canGrant = Boolean(ally && remaining && !restriction && integerInput(distance, 0, 30)
    && (power !== "solace" ? intelligence > 0 : eligibleSpell && spell && !alreadySuppressed
      && integerInput(spellCasterLevel, 1, 999) && (!spellRounds.trim() || integerInput(spellRounds, 1, 99999))));

  const grant = () => {
    if (!canGrant) return;
    let rounds = power === "resistance" ? intelligence : intelligence * roundsPerMinute;
    let description: string;
    let covenantHealthHp: number | undefined;
    let covenantResumeRounds: number | undefined;
    const consumed = new Set<string>();
    if (power === "health") {
      covenantHealthHp = Math.max(1, level + intelligence);
      description = `${covenantHealthHp} temporary HP. Reapplication replaces the prior amount and duration.`;
    } else if (power === "safeguard") {
      description = `+${armor} deflection to AC and +${safeguard - armor} resistance on saves.`;
    } else if (power === "resistance") {
      description = `Spell resistance ${(level >= 10 ? 11 : 6) + level}. It cannot be suppressed and does not apply to your spells.`;
    } else {
      const bonuses = effects.filter(({ target }) => target === "casterLevelChecks");
      for (const effect of bonuses) if (effect.consumeOnUse) consumed.add(effect.id);
      const check = rollD20Check(casterLevel + bonuses.reduce((total, effect) => total + effect.bonus, 0));
      const dc = 11 + Number(spellCasterLevel);
      resource.onUsedChange(resource.used + 1);
      const verdict = `Dispel check ${check.total} (rolled ${check.natural}) vs. DC ${dc}.`;
      if (check.total < dc) {
        setResult(`${verdict} ${spell} remains active.`);
        if (consumed.size) onEffects((current) => current.filter(({ id }) => !consumed.has(id)));
        return;
      }
      rounds = Math.max(1, intelligence);
      covenantResumeRounds = Number(spellRounds);
      description = `${spell} is suppressed for this ally. Its remaining duration is paused.`;
      setResult(`${verdict} ${description}`);
    }
    const effect: ActiveEffect = {
      id: effectId, name: `${powerNames[power]} · ${ally}${power === "solace" ? ` · ${spell}` : ""}`,
      target: "allies", bonus: 0, roundsRemaining: rounds, description,
      ...(covenantHealthHp !== undefined ? { covenantHealthHp } : {}),
      ...(covenantResumeRounds !== undefined ? { covenantResumeRounds } : {}),
    };
    onEffects((current) => [...current.filter(({ id }) => id !== effectId && !consumed.has(id)), effect].slice(-20));
    if (power !== "solace") {
      resource.onUsedChange(resource.used + 1);
      setResult(`${ally} · ${description}`);
    }
  };

  const reduceHealth = () => {
    if (!health || !integerInput(damage, 1, 999)) return;
    onEffects((current) => current.flatMap((effect) => {
      if (effect.id !== healthId) return [effect];
      const hp = Math.max(0, (effect.covenantHealthHp ?? 0) - Number(damage));
      return hp ? [{ ...effect, covenantHealthHp: hp, description: `${hp} temporary HP remaining.` }] : [];
    }));
  };

  return <section className="class-options" aria-label="Witch-Watcher Covenant Ally">
    <article>
      <h3>Covenant Ally</h3>
      <label>Ally for next Witch preparation<input maxLength={40} value={choices[pendingAllyKey] ?? ""}
        onChange={(event) => {
          const value = event.target.value;
          onChoices((current) => ({ ...current, [pendingAllyKey]: value }));
        }} /></label>
      <p>Refresh your Witch spells to choose this ally and replenish the covenant.</p>
      <output aria-label="Current covenant ally">{ally || "No ally chosen for this preparation"}</output>
      <output aria-label="Covenant grants remaining">{remaining} of {resource.maximum ?? 0} daily grants</output>
      <label>Ally distance in feet<input type="number" min="0" max="30" value={distance} onChange={(event) => setDistance(event.target.value)} /></label>
      <label>Covenant protection<select value={power} onChange={(event) => {
        const value = event.target.value;
        if (value === "health" || value === "safeguard" || value === "solace" || value === "resistance") setPower(value);
      }}>{Object.entries(powerNames).map(([id, label]) => <option value={id} key={id}>{label}</option>)}</select></label>
      {power === "safeguard" && <>
        <label>Deflection bonus to AC<select value={armor} onChange={(event) => setGuardAc(event.target.value)}>
          {Array.from({ length: maximumAc - minimumAc + 1 }, (_, index) => minimumAc + index)
            .map((bonus) => <option key={bonus} value={bonus}>+{bonus}</option>)}</select></label>
        <p>+{safeguard - armor} resistance on saves</p>
      </>}
      {power === "solace" && <>
        <label>Spell affecting the ally<input value={enemySpell} maxLength={70} onChange={(event) => {
          setEnemySpell(event.target.value);
          setEligibleSpell(false);
        }} /></label>
        <label>Other spell’s caster level<input type="number" min="1" max="999" value={spellCasterLevel} onChange={(event) => setSpellCasterLevel(event.target.value)} /></label>
        <label>Remaining spell rounds (leave empty until discharged)<input type="number" min="1" max="99999" value={spellRounds} onChange={(event) => setSpellRounds(event.target.value)} /></label>
        <label><input type="checkbox" checked={eligibleSpell} onChange={(event) => setEligibleSpell(event.target.checked)} />
          The spell is ongoing and dispellable</label>
      </>}
      <button type="button" disabled={!canGrant} title={restriction} onClick={grant}>Grant covenant protection (standard action)</button>
      {result && <output aria-label="Covenant Ally result">{result}</output>}
      {health && <fieldset>
        <legend>Covenant temporary hit points</legend>
        <output aria-label="Covenant temporary HP">{health.covenantHealthHp}</output>
        <label>Damage taken by the ally<input type="number" min="1" max="999" value={damage} onChange={(event) => setDamage(event.target.value)} /></label>
        <button type="button" disabled={!integerInput(damage, 1, 999)} onClick={reduceHealth}>Deduct from temporary HP</button>
      </fieldset>}
    </article>
  </section>;
}
