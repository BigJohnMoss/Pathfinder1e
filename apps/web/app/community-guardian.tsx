import { rollDice } from "../../../packages/engine/src/index.js";
import type { ActiveEffect } from "../../../packages/types/src/index.js";

type Resource = { maximum: number | null; used: number; onUsedChange: (used: number) => void };
type SpiritAlly = { name: string; spent?: boolean; donatedTo?: string };
type Radiance = { allies: Array<{ name: string; result?: string }>; dice: number; charismaBonus: number };
const allyNamesId = "community-guardian-allies";
const spiritChoicesId = "community-guardian-spirit-choices";
const radianceChoicesId = "community-guardian-radiance-choices";
const spiritEffectId = "community-guardian-spirit";
const radianceEffectId = "community-guardian-radiance";

function readSelection(value: string | undefined): unknown {
  if (!value) return undefined;
  try {
    return JSON.parse(value);
  } catch {
    return undefined;
  }
}

function readAllies<T extends { name: string }>(value: unknown, select: (entry: Record<string, unknown>, name: string) => T): T[] {
  return Array.isArray(value) ? value.flatMap((entry) => {
    if (!entry || typeof entry !== "object" || typeof entry.name !== "string" || !entry.name.trim()) return [];
    return [select(entry, entry.name)];
  }) : [];
}

function readSpirit(value: unknown): SpiritAlly[] {
  return readAllies(value, (entry, name) => ({
    name, spent: entry.spent === true, donatedTo: typeof entry.donatedTo === "string" ? entry.donatedTo : undefined,
  }));
}

function readRadiance(value: unknown): Radiance | undefined {
  if (!value || typeof value !== "object" || !("dice" in value) || !("charismaBonus" in value) || !("allies" in value)
      || typeof value.dice !== "number" || ![1, 2, 3].includes(value.dice)
      || typeof value.charismaBonus !== "number" || !Number.isInteger(value.charismaBonus) || value.charismaBonus < 0) return undefined;
  return {
    dice: value.dice, charismaBonus: value.charismaBonus,
    allies: readAllies(value.allies, (entry, name) => ({ name, result: typeof entry.result === "string" ? entry.result : undefined })),
  };
}

export function CommunityGuardianControls({ oracleLevel, charismaModifier, spirit, radiance, selections, effects, onSelectionChange, onAddEffect }: {
  oracleLevel: number;
  charismaModifier: number;
  spirit: Resource;
  radiance?: Resource;
  selections: Record<string, string>;
  effects: ActiveEffect[];
  onSelectionChange: (id: string, value: string) => void;
  onAddEffect: (effect: ActiveEffect) => void;
}) {
  const names = selections[allyNamesId] ?? "";
  const allies = [...new Set(names.split(/[,\n]/).map((name) => name.trim()).filter(Boolean))].map((name) => ({ name }));
  const spiritActive = effects.some(({ id, roundsRemaining }) => id === spiritEffectId && roundsRemaining > 0);
  const radianceActive = effects.some(({ id, roundsRemaining }) => id === radianceEffectId && roundsRemaining > 0);
  const spiritAllies = spiritActive ? readSpirit(readSelection(selections[spiritChoicesId])) : [];
  const radianceState = radianceActive ? readRadiance(readSelection(selections[radianceChoicesId])) : undefined;
  const spiritRemaining = Math.max(0, (spirit.maximum ?? 0) - spirit.used);
  const radianceRemaining = Math.max(0, (radiance?.maximum ?? 0) - (radiance?.used ?? 0));
  const strength = oracleLevel >= 14 ? 3 : oracleLevel >= 7 ? 2 : 1;
  const skillBonus = (name: string) => Math.min(5, 1 + spiritAllies.filter(({ donatedTo }) => donatedTo === name).length);

  const updateSpirit = (name: string, change: Partial<SpiritAlly>) => onSelectionChange(
    spiritChoicesId, JSON.stringify(spiritAllies.map((ally) => ally.name === name ? { ...ally, ...change } : ally)),
  );
  const giveRadiance = (name: string, choice: "armor" | "healing" | "stabilize") => {
    if (!radianceState) return;
    const result = choice === "armor" ? `+${radianceState.dice} sacred AC for 1 round`
      : choice === "stabilize" ? "Stabilized"
      : `Heals ${rollDice(radianceState.dice, 6, radianceState.charismaBonus).total} HP`;
    onSelectionChange(radianceChoicesId, JSON.stringify({
      ...radianceState,
      allies: radianceState.allies.map((ally) => ally.name === name && !ally.result ? { ...ally, result } : ally),
    }));
  };

  return <section className="class-options" aria-label="Community Guardian">
    <article>
      <h3>Community Guardian</h3>
      <label>Allies within 30 feet<textarea rows={2} value={names} onChange={(event) => onSelectionChange(allyNamesId, event.target.value)} placeholder="Enter one ally per line" /></label>
      <div className="channel-tracker">
        <h4>Spirit of Community</h4>
        <output aria-label="Spirit of Community uses">{spiritRemaining}/{spirit.maximum} uses remaining</output>
        <button type="button" disabled={!spiritRemaining || !allies.length} onClick={() => {
          spirit.onUsedChange(spirit.used + 1);
          onSelectionChange(spiritChoicesId, JSON.stringify(allies));
          onAddEffect({ id: spiritEffectId, name: "Spirit of Community", target: "allies", bonus: 0, roundsRemaining: 1, description: "One competence skill bonus per ally" });
        }}>Use Spirit of Community (move action)</button>
        {spiritAllies.map((ally) => <div key={ally.name}>
          <strong>{ally.name}</strong>
          <output aria-label={`Spirit of Community for ${ally.name}`}>{ally.donatedTo ? `Gave +1 to ${ally.donatedTo}` : ally.spent ? "Skill bonus used" : `+${skillBonus(ally.name)} competence on one skill check`}</output>
          {!ally.spent && !ally.donatedTo && <>
            <button type="button" onClick={() => updateSpirit(ally.name, { spent: true })}>Use {ally.name}’s skill bonus</button>
            <label>Share {ally.name}’s bonus <select value="" onChange={(event) => {
              if (event.target.value) updateSpirit(ally.name, { donatedTo: event.target.value });
            }}>
              <option value="">Keep bonus</option>
              {spiritAllies.filter((candidate) => candidate.name !== ally.name && !candidate.spent && !candidate.donatedTo && skillBonus(candidate.name) < 5).map((candidate) =>
                <option key={candidate.name} value={candidate.name}>{candidate.name}</option>)}
            </select></label>
          </>}
        </div>)}
      </div>
      {radiance && <div className="channel-tracker">
        <h4>Renewing Radiance</h4>
        <output aria-label="Renewing Radiance uses">{radianceRemaining}/{radiance.maximum} uses remaining</output>
        <p>Each ally chooses on its turn. Grant +{strength} sacred AC, heal {strength}d6 + {Math.max(0, charismaModifier)} HP, or stabilize if dying.</p>
        <button type="button" disabled={!radianceRemaining || !allies.length} onClick={() => {
          radiance.onUsedChange(radiance.used + 1);
          onSelectionChange(radianceChoicesId, JSON.stringify({ allies, dice: strength, charismaBonus: Math.max(0, charismaModifier) }));
          onAddEffect({ id: radianceEffectId, name: "Renewing Radiance", target: "allies", bonus: 0, roundsRemaining: 1, description: "Each ally chooses a benefit on its turn" });
        }}>Use Renewing Radiance (standard action)</button>
        {radianceState?.allies.map((ally) => <div key={ally.name}>
          <strong>{ally.name}</strong>
          {ally.result ? <output aria-label={`Renewing Radiance for ${ally.name}`}>{ally.result}</output> : <>
            <button type="button" onClick={() => giveRadiance(ally.name, "armor")}>Protect {ally.name}</button>
            <button type="button" onClick={() => giveRadiance(ally.name, "healing")}>Heal {ally.name}</button>
            <button type="button" onClick={() => giveRadiance(ally.name, "stabilize")}>Stabilize {ally.name} if dying</button>
          </>}
        </div>)}
      </div>}
    </article>
  </section>;
}
