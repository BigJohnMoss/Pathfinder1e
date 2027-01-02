import { useState } from "react";
import { animalCompanionProgression, drakeCompanionProgression, eidolonProgression, familiarProgression, phantomProgression, rollDiceExpression } from "../../../packages/engine/src/index.js";
import { hippogriffCompanionProfile } from "../../../packages/engine/src/sable-company-marine.js";
import type { CharacterDraftV1 } from "../../../packages/types/src/index.js";
import { CoralFamiliarRecovery } from "./coral-witch";
import type { animalRagePowers } from "./animal-rage-powers";

type CompanionState = NonNullable<CharacterDraftV1["companions"]>[string];
export type CompanionDescriptor = { id: string; kind: CompanionState["kind"]; optionId: string; label: string; effectiveLevel: number; bonusHitPoints?: number; bonusSkillRanks?: number; bonusNaturalArmor?: number; bonusNaturalAttackDamage?: number; damageReduction?: number; rageAbilityBonus?: number; rageFatigueRounds?: number; ragePowers?: ReturnType<typeof animalRagePowers>; losesAlertness?: boolean; drakePowerLevels?: number[]; drakeSizeLevels?: number[]; monstrousMountMastery?: boolean; rules?: string[] };

function CompanionNaturalDamage({ bonus }: { bonus: number }) {
  const [expression, setExpression] = useState("");
  const [result, setResult] = useState<{ total: number; rolls: number[] } | null>(null);
  const [invalid, setInvalid] = useState(false);
  const roll = () => {
    try {
      const base = expression.trim();
      const damage = /^\d{1,3}$/.test(base) ? { total: Number(base) + bonus, rolls: [] } : rollDiceExpression(base, bonus);
      setResult({ ...damage, total: Math.max(1, damage.total) });
      setInvalid(false);
    } catch (error) {
      if (!(error instanceof TypeError || error instanceof RangeError)) throw error;
      setResult(null);
      setInvalid(true);
    }
  };
  return <fieldset>
    <legend>Natural attack damage</legend>
    <p>+{bonus} favored class damage per hit</p>
    <div className="companion-fields">
      <label>Base damage<input value={expression} placeholder="1d6+2"
        onChange={(event) => {
          setExpression(event.currentTarget.value);
          setResult(null);
          setInvalid(false);
        }} /></label>
      <button type="button" onClick={roll} disabled={!expression.trim()}>Roll companion natural attack damage</button>
    </div>
    {invalid && <p role="alert">Enter a damage roll such as 1d6+2 or a flat damage number.</p>}
    {result && <p>Damage <output aria-label="Companion natural attack damage total">{result.total}</output>
      {result.rolls.length > 0 && ` · Rolled ${result.rolls.join(", ")}`}</p>}
  </fieldset>;
}

export function CompanionManager({ companions, states, masterHitPoints, onChange, coralFamiliar, meldedWitchFamiliar = false }: {
  companions: CompanionDescriptor[];
  states: Record<string, CompanionState>;
  masterHitPoints: number;
  onChange: (states: Record<string, CompanionState>) => void;
  coralFamiliar?: { dead: boolean; onDeathChange: (dead: boolean) => void };
  meldedWitchFamiliar?: boolean;
}) {
  if (!companions.length) return null;
  const update = (descriptor: CompanionDescriptor, patch: Partial<CompanionState>) => {
    const current = states[descriptor.id];
    onChange({ ...states, [descriptor.id]: {
      kind: descriptor.kind,
      optionId: descriptor.optionId,
      name: patch.name ?? current?.name ?? "",
      currentHitPoints: patch.currentHitPoints !== undefined ? patch.currentHitPoints : current?.currentHitPoints ?? null,
      skillRanks: patch.skillRanks ?? current?.skillRanks ?? {},
      featIds: patch.featIds ?? current?.featIds ?? [],
    } });
  };
  return <section className="companion-manager" aria-labelledby="companion-manager-title">
    <div className="companion-manager-heading"><div><p className="eyebrow">Companions</p><h2 id="companion-manager-title">Companion sheets</h2></div><span>{companions.length} active</span></div>
    <p>Track each bonded creature here. Statistics advance automatically with its effective class level.</p>
    <div className="companion-list">{companions.map(descriptor => {
      const state = states[descriptor.id];
      const animal = descriptor.kind === "animal" || descriptor.kind === "mount" ? animalCompanionProgression(descriptor.effectiveLevel) : null;
      const hippogriff = descriptor.optionId === "sable-company-marine-hippogriff" && animal
        ? hippogriffCompanionProfile(animal.effectiveLevel, animal.strengthDexterityBonus, Boolean(descriptor.monstrousMountMastery))
        : null;
      const familiar = descriptor.kind === "familiar" ? familiarProgression(descriptor.effectiveLevel, masterHitPoints) : null;
      const eidolon = descriptor.kind === "eidolon" ? eidolonProgression(descriptor.effectiveLevel) : null;
      const drake = descriptor.kind === "drake" ? drakeCompanionProgression(descriptor.effectiveLevel, { powerLevels: descriptor.drakePowerLevels, sizeLevels: descriptor.drakeSizeLevels }) : null;
      const phantom = descriptor.kind === "phantom" ? phantomProgression(descriptor.effectiveLevel, descriptor.optionId) : null;
      const melded = descriptor.id === "witch-familiar" && meldedWitchFamiliar;
      const suggestedHp = familiar ? familiar.hitPoints + (descriptor.bonusHitPoints ?? 0) : descriptor.bonusHitPoints ?? null;
      const rageBonus = descriptor.rageAbilityBonus ?? 0;
      const rageHitPoints = (animal?.hitDice ?? 0) * Math.floor(rageBonus / 2);
      const currentHitPoints = state?.currentHitPoints == null ? "" : state.currentHitPoints + rageHitPoints;
      return <article className="companion-card" key={descriptor.id}>
        <header><div><strong>{descriptor.label}</strong><small>{descriptor.kind} · effective level {descriptor.effectiveLevel}</small></div></header>
        {melded && <p>Melded into the Witch. Targeting and ongoing effects are suspended.</p>}
        <div className="companion-fields">
          <label>Name<input value={state?.name ?? ""} placeholder={descriptor.label} onChange={event => update(descriptor, { name: event.target.value })} /></label>
          <label>Current HP<input type="number" disabled={melded} min="-9999" max="9999" inputMode="numeric" value={currentHitPoints}
            placeholder={suggestedHp === null ? "—" : String(suggestedHp + rageHitPoints)}
            onChange={(event) => update(descriptor, { currentHitPoints: event.currentTarget.value === "" ? null
              : Math.max(-9999, Math.min(9999, (Number(event.currentTarget.value) || 0) - rageHitPoints)) })} /></label>
        </div>
        {animal && <div className="companion-stats"><span><b>{animal.hitDice}</b> HD</span><span><b>+{animal.baseAttackBonus}</b> BAB</span><span><b>+{animal.naturalArmorBonus + (hippogriff?.baseNaturalArmor ?? 0)}</b> natural armour</span><span><b>{animal.feats}</b> feats</span><span><b>{animal.skillRanks + (descriptor.bonusSkillRanks ?? 0)}</b> skill ranks</span><span><b>{animal.bonusTricks}</b> bonus tricks</span>{Boolean(descriptor.bonusHitPoints) && <span><b>+{descriptor.bonusHitPoints}</b> favoured HP</span>}</div>}
        {rageBonus > 0 && <p>Ferocious Beast Rage · +{rageBonus} Strength and Constitution · +{Math.floor(rageBonus / 2)} Will · −2 AC</p>}
        {Boolean(descriptor.rageFatigueRounds) && <p>Fatigued for {descriptor.rageFatigueRounds} more rounds · −2 Strength and Dexterity · Cannot run or charge</p>}
        {descriptor.ragePowers && descriptor.ragePowers.powers.length > 0 && <details open>
          <summary>Shared Rage Powers</summary>
          {descriptor.ragePowers.extraSpeed > 0 && <p>Land speed bonus <output aria-label="Companion Rage land speed bonus">+{descriptor.ragePowers.extraSpeed} ft.</output></p>}
          {descriptor.ragePowers.extraNaturalArmor > 0 && <p>Beast Totem natural armor <output aria-label="Companion Beast Totem natural armor">+{descriptor.ragePowers.extraNaturalArmor}</output></p>}
          <ul>{descriptor.ragePowers.powers.map(({ name, benefit }, index) => <li key={index}><strong>{name}</strong> · {benefit}</li>)}</ul>
        </details>}
        {Boolean(descriptor.damageReduction) && <p>Damage reduction <output aria-label="Companion damage reduction">{descriptor.damageReduction}/—</output></p>}
        {hippogriff && <div className="companion-stats">
          <span>{hippogriff.size}</span>
          <span>Land {hippogriff.landSpeed} ft.</span>
          <span>Fly {hippogriff.flySpeed} ft. (average)</span>
          <span>{hippogriff.mountedFlySpeed === null ? "Cannot fly with a rider" : `Mounted flight ${hippogriff.mountedFlySpeed} ft. (average)`}</span>
          <span>{hippogriff.attacks}</span>
          {Object.entries(hippogriff.abilityScores).map(([ability, score]) =>
            <span key={ability}><b>{score}</b> {ability.slice(0, 3).toUpperCase()}</span>
          )}
          <span>Darkvision 60 ft., low-light vision, scent</span>
        </div>}
        {Boolean(descriptor.bonusNaturalAttackDamage) && <CompanionNaturalDamage key={`${descriptor.optionId}:${descriptor.bonusNaturalAttackDamage}`}
          bonus={descriptor.bonusNaturalAttackDamage ?? 0} />}
        {familiar && <div className="companion-stats"><span><b>{familiar.hitPoints + (descriptor.bonusHitPoints ?? 0)}</b> max HP</span><span><b>+{familiar.naturalArmorAdjustment + (descriptor.bonusNaturalArmor ?? 0)}</b> natural armour</span><span><b>{familiar.intelligence}</b> Intelligence</span>{Boolean(descriptor.bonusSkillRanks) && <span><b>+{descriptor.bonusSkillRanks}</b> bonus skill ranks</span>}</div>}
        {eidolon && <div className="companion-stats"><span><b>{eidolon.hitDice}</b> HD</span><span><b>+{eidolon.baseAttackBonus}</b> BAB</span><span><b>+{eidolon.armorBonus}</b> armour</span><span><b>{eidolon.feats}</b> feats</span><span><b>{eidolon.skillRanks + (descriptor.bonusSkillRanks ?? 0)}</b> skill ranks</span><span><b>{eidolon.maxAttacks}</b> max attacks</span>{Boolean(descriptor.bonusHitPoints) && <span><b>+{descriptor.bonusHitPoints}</b> favoured HP</span>}</div>}
        {drake && <div className="companion-stats"><span><b>{drake.hitDice}</b> d12 HD</span><span><b>+{drake.baseAttackBonus}</b> BAB</span><span><b>+{drake.baseSaveBonus}</b> saves</span><span><b>+{drake.naturalArmorBonus}</b> natural armour</span><span><b>{drake.feats}</b> feats</span><span><b>{drake.skillRanks}</b> skill ranks</span><span><b>{drake.drakePowers}</b> drake powers</span></div>}
        {phantom && <><div className="companion-stats"><span><b>{phantom.hitDice}</b> d10 HD</span><span><b>+{phantom.baseAttackBonus}</b> BAB</span><span><b>+{phantom.goodSaveBonus}</b> {phantom.focus?.goodSaves.join("/") ?? "good"} saves</span><span><b>+{phantom.badSaveBonus}</b> other save</span><span><b>+{phantom.armorBonus}</b> armour</span><span><b>2 × {phantom.slamDamage}</b> slams ({phantom.slamCritical})</span><span><b>{phantom.feats}</b> feats</span><span><b>{phantom.skillRanks}</b> free skill ranks</span></div><div className="companion-stats"><span><b>{phantom.abilityScores.strength}</b> Str</span><span><b>{phantom.abilityScores.dexterity}</b> Dex</span><span><b>{phantom.abilityScores.constitution}</b> Con</span><span><b>{phantom.abilityScores.intelligence}</b> Int</span><span><b>{phantom.abilityScores.wisdom}</b> Wis</span><span><b>{phantom.abilityScores.charisma}</b> Cha</span></div>{phantom.focus && <details open><summary>Emotional focus</summary><p><strong>Focus skills:</strong> {phantom.focus.skills.join(" and ")} each gain {phantom.hitDice} ranks.</p><ul>{phantom.focus.traits.map(trait => <li key={trait}>{trait}</li>)}{phantom.focus.abilities.map(ability => <li key={ability.name}><strong>{ability.name} (level {ability.minimumLevel}):</strong> {ability.summary}</li>)}</ul></details>}</>}
        {descriptor.id === "witch-familiar" && !melded && coralFamiliar && suggestedHp !== null && <CoralFamiliarRecovery
          dead={coralFamiliar.dead} wounded={state?.currentHitPoints != null && state.currentHitPoints < suggestedHp}
          onDeathChange={coralFamiliar.onDeathChange} onRestore={() => update(descriptor, { currentHitPoints: suggestedHp })} />}
        {descriptor.rules?.length ? <details><summary>Companion rules</summary><ul>{descriptor.rules.map(rule => <li key={rule}>{rule}</li>)}</ul></details> : null}
        <details><summary>Level abilities</summary><ul>{(animal?.specialAbilities ?? familiar?.specialAbilities ?? drake?.specialAbilities ?? phantom?.specialAbilities ?? ["Link", "Share spells"])
          .filter((ability) => !descriptor.losesAlertness || ability !== "Alertness")
          .map(ability => <li key={ability}>{ability}</li>)}</ul></details>
      </article>;
    })}</div>
  </section>;
}
