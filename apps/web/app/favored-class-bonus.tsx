import { arcanistReservoirFavoredRewards, arcanistReservoirRewardFor } from "../../../packages/engine/src/index.js";

export interface AlternateFavoredClassReward {
  id: string;
  ancestryId: string;
  classId: string;
  label: string;
  description: string;
  divisor?: number;
  increment?: number;
  maximum?: number;
  resource?: "bardic-performance";
}

export const alternateFavoredClassRewards: AlternateFavoredClassReward[] = [
  { id: "dwarf-barbarian-rage", ancestryId: "dwarf", classId: "barbarian", label: "Rage", description: "+1 round of rage per day." },
  { id: "dwarf-cleric-domain", ancestryId: "dwarf", classId: "cleric", label: "Domain power", description: "+1/2 use of a 1st-level domain power.", divisor: 2 },
  { id: "dwarf-fighter-cmd", ancestryId: "dwarf", classId: "fighter", label: "Defensive training", description: "+1 CMD against bull rush and trip." },
  { id: "dwarf-oracle-weapon", ancestryId: "dwarf", classId: "oracle", label: "Ancestral weapon", description: "Reduce the nonproficiency penalty for one weapon by 1." },
  { id: "dwarf-paladin-concentration", ancestryId: "dwarf", classId: "paladin", label: "Concentration", description: "+1 on concentration checks." },
  { id: "dwarf-ranger-wild-empathy", ancestryId: "dwarf", classId: "ranger", label: "Underground empathy", description: "+1/2 on wild empathy checks with underground animals.", divisor: 2 },
  { id: "dwarf-rogue-stone-traps", ancestryId: "dwarf", classId: "rogue", label: "Stone traps", description: "+1/2 on Disable Device and trap sense against stone traps.", divisor: 2 },
  { ...arcanistReservoirFavoredRewards.capacity, ancestryId: "elf", classId: "arcanist", label: "Arcane Reservoir capacity", description: "+1 maximum point per selection. Daily recovery is unchanged." },
  { id: "elf-barbarian-speed", ancestryId: "elf", classId: "barbarian", label: "Speed", description: "+1 foot to the speed bonus gained while raging (effective in increments of 5).", divisor: 5, increment: 5 },
  { id: "elf-bard-magic", ancestryId: "elf", classId: "bard", label: "Elven magic", description: "+1 to CMD against disarm and sunder." },
  { id: "elf-cavalier-mount", ancestryId: "elf", classId: "cavalier", label: "Mount vitality", description: "+1 hit point to the cavalier's class mount." },
  { id: "elf-fighter-cmd", ancestryId: "elf", classId: "fighter", label: "Graceful defence", description: "+1 CMD against disarm and sunder." },
  { id: "elf-ranger-critical", ancestryId: "elf", classId: "ranger", label: "Elven weapon criticals", description: "+1/2 on critical confirmation rolls with one elven weapon (maximum +4).", divisor: 2, maximum: 4 },
  { id: "elf-sorcerer-power", ancestryId: "elf", classId: "sorcerer", label: "Bloodline power", description: "+1/2 use of a 1st-level bloodline power.", divisor: 2 },
  { id: "elf-wizard-school", ancestryId: "elf", classId: "wizard", label: "Arcane school", description: "+1/2 use of a 1st-level arcane school power.", divisor: 2 },
  { ...arcanistReservoirFavoredRewards.daily, ancestryId: "gnome", classId: "arcanist", label: "Arcane Reservoir daily recovery", description: "+1 point on daily refresh per six selections. Capacity is unchanged." },
  { id: "gnome-bard-performance", ancestryId: "gnome", classId: "bard", label: "Bardic performance", description: "+1 round of bardic performance per day.", resource: "bardic-performance" },
  { id: "gnome-alchemist-bombs", ancestryId: "gnome", classId: "alchemist", label: "Bombs", description: "+1/2 bomb per day.", divisor: 2 },
  { id: "gnome-summoner-eidolon-hp", ancestryId: "gnome", classId: "summoner", label: "Eidolon vitality", description: "+1 hit point to the summoner's eidolon." },
  { id: "gnome-druid-resistance", ancestryId: "gnome", classId: "druid", label: "Energy resistance", description: "+1 energy resistance to acid, cold, electricity, or fire (maximum 10).", maximum: 10 },
  { id: "gnome-oracle-curse", ancestryId: "gnome", classId: "oracle", label: "Oracle curse", description: "+1/2 effective level for the oracle's curse.", divisor: 2 },
  { id: "gnome-ranger-companion", ancestryId: "gnome", classId: "ranger", label: "Companion defence", description: "+1/2 DR/magic for an animal companion (maximum DR 10/magic).", divisor: 2, maximum: 10 },
  { id: "gnome-rogue-writings", ancestryId: "gnome", classId: "rogue", label: "Magical writings", description: "+1 on Disable Device and Use Magic Device checks involving glyphs, symbols, scrolls, and magical writings." },
  { id: "gnome-wizard-school", ancestryId: "gnome", classId: "wizard", label: "Arcane school", description: "+1/2 use of a 1st-level arcane school power.", divisor: 2 },
  { id: "half-elf-bard-performance", ancestryId: "half-elf", classId: "bard", label: "Bardic performance", description: "+1 round of bardic performance per day.", resource: "bardic-performance" },
  { id: "half-elf-summoner-evolutions", ancestryId: "half-elf", classId: "summoner", label: "Evolution pool", description: "+1/4 point to the eidolon's evolution pool.", divisor: 4 },
  { id: "half-elf-witch-spell", ancestryId: "half-elf", classId: "witch", label: "Familiar spell", description: "Add one eligible witch spell to the familiar." },
  { id: "half-elf-druid-bond", ancestryId: "half-elf", classId: "druid", label: "Nature bond", description: "+1/2 use of a domain power or +1 skill rank for an animal companion.", divisor: 2 },
  { id: "half-elf-fighter-cmd", ancestryId: "half-elf", classId: "fighter", label: "Combat manoeuvre defence", description: "+1 CMD against disarm and overrun." },
  { id: "half-elf-ranger-companion", ancestryId: "half-elf", classId: "ranger", label: "Companion training", description: "+1 skill rank for an animal companion." },
  { id: "half-elf-rogue-social", ancestryId: "half-elf", classId: "rogue", label: "Social expertise", description: "+1/2 on Bluff checks to feint and Diplomacy checks to gather information.", divisor: 2 },
  { id: "half-orc-barbarian-rage", ancestryId: "half-orc", classId: "barbarian", label: "Rage", description: "+1 round of rage per day." },
  { id: "half-orc-alchemist-bomb-damage", ancestryId: "half-orc", classId: "alchemist", label: "Bomb damage", description: "+1/2 damage with bombs.", divisor: 2 },
  { id: "half-orc-inquisitor-hunter", ancestryId: "half-orc", classId: "inquisitor", label: "Creature hunter", description: "+1/2 on Intimidate and creature-identification Knowledge checks.", divisor: 2 },
  { id: "half-orc-witch-familiar", ancestryId: "half-orc", classId: "witch", label: "Familiar skill", description: "+1 skill rank to the witch's familiar." },
  { id: "half-orc-fighter-stability", ancestryId: "half-orc", classId: "fighter", label: "Stability", description: "+2 on Constitution checks to stabilize when dying." },
  { id: "half-orc-ranger-companion", ancestryId: "half-orc", classId: "ranger", label: "Companion vitality", description: "+1 hit point for an animal companion." },
  { id: "half-orc-sorcerer-fire", ancestryId: "half-orc", classId: "sorcerer", label: "Fire spell damage", description: "+1/2 damage on sorcerer fire spells.", divisor: 2 },
  { id: "orc-alchemist-mutagen-duration", ancestryId: "orc", classId: "alchemist", label: "Mutagen duration", description: "+10 minutes to your mutagens.", increment: 10 },
  { id: "orc-barbarian-rage", ancestryId: "orc", classId: "barbarian", label: "Rage", description: "+1 round of rage per day." },
  { id: "orc-cavalier-challenge-maneuvers", ancestryId: "orc", classId: "cavalier", label: "Challenged maneuvers", description: "+1 CMB to bull rush or overrun a challenged target." },
  { id: "orc-druid-companion-damage", ancestryId: "orc", classId: "druid", label: "Companion natural damage", description: "+1/2 damage to your animal companion’s natural attacks.", divisor: 2 },
  { id: "orc-fighter-survival", ancestryId: "orc", classId: "fighter", label: "Death threshold", description: "Survive 2 more points of damage below 0 HP per selection.", increment: 2 },
  { id: "orc-ranger-companion", ancestryId: "orc", classId: "ranger", label: "Companion vitality", description: "+1 hit point to the ranger’s animal companion." },
  { id: "orc-witch-spell", ancestryId: "orc", classId: "witch", label: "Familiar spell", description: "Add one witch spell below the highest spell level you can cast." },
  { id: "halfling-bard-social", ancestryId: "halfling", classId: "bard", label: "Social performance", description: "+1/2 on selected social skill checks.", divisor: 2 },
  { id: "halfling-summoner-eidolon-skill", ancestryId: "halfling", classId: "summoner", label: "Eidolon skill", description: "+1 skill rank to the summoner's eidolon." },
  { id: "halfling-cleric-domain", ancestryId: "halfling", classId: "cleric", label: "Domain power", description: "+1/2 use of a 1st-level domain power.", divisor: 2 },
  { id: "halfling-fighter-cmd", ancestryId: "halfling", classId: "fighter", label: "Combat manoeuvre defence", description: "+1 CMD against grapple and trip." },
  { id: "halfling-monk-defence", ancestryId: "halfling", classId: "monk", label: "Grapple defence and stunning fist", description: "+1 CMD against grapple and +1/2 stunning attack per day.", divisor: 2 },
  { id: "halfling-paladin-lay-on-hands", ancestryId: "halfling", classId: "paladin", label: "Lay on hands", description: "+1/2 hit point healed by lay on hands.", divisor: 2 },
  { id: "halfling-ranger-defence", ancestryId: "halfling", classId: "ranger", label: "Favoured enemy defence", description: "+1/3 dodge bonus to AC against favoured enemies.", divisor: 3 },
  { id: "halfling-rogue-critical", ancestryId: "halfling", classId: "rogue", label: "Halfling weapon criticals", description: "+1/2 on critical confirmation rolls with a sling, dagger, or halfling weapon (maximum +4).", divisor: 2, maximum: 4 },
  { id: "human-barbarian-trap-sense", ancestryId: "human", classId: "barbarian", label: "Trap sense", description: "+1/2 to trap sense.", divisor: 2 },
  { id: "human-alchemist-formula", ancestryId: "human", classId: "alchemist", label: "Formula", description: "Add one eligible extract formula to the formula book." },
  { id: "human-cavalier-banner", ancestryId: "human", classId: "cavalier", label: "Banner", description: "+1/4 to the cavalier's banner bonus.", divisor: 4 },
  { id: "human-inquisitor-spell", ancestryId: "human", classId: "inquisitor", label: "Spell known", description: "Add one eligible inquisitor spell known." },
  { id: "human-summoner-eidolon", ancestryId: "human", classId: "summoner", label: "Eidolon training", description: "+1 hit point or skill rank to the summoner's eidolon." },
  { id: "human-witch-spell", ancestryId: "human", classId: "witch", label: "Familiar spell", description: "Add one eligible witch spell to the familiar." },
  { id: "human-bard-spell", ancestryId: "human", classId: "bard", label: "Spell known", description: "Add one bard spell known below the highest spell level available." },
  { id: "human-cleric-spell-resistance", ancestryId: "human", classId: "cleric", label: "Outsider spell resistance", description: "+1 on caster-level checks to overcome outsider spell resistance." },
  { id: "human-druid-attitude", ancestryId: "human", classId: "druid", label: "Animal attitude", description: "+1/2 on Diplomacy and Intimidate checks to change a creature's attitude.", divisor: 2 },
  { id: "human-fighter-cmd", ancestryId: "human", classId: "fighter", label: "Combat manoeuvre defence", description: "+1 CMD against two selected combat manoeuvres." },
  { id: "human-monk-ki", ancestryId: "human", classId: "monk", label: "Ki pool", description: "+1/4 point to the monk's ki pool.", divisor: 4 },
  { id: "human-oracle-spell", ancestryId: "human", classId: "oracle", label: "Spell known", description: "Add one oracle spell known below the highest spell level available." },
  { id: "human-paladin-resistance", ancestryId: "human", classId: "paladin", label: "Energy resistance", description: "+1 resistance to one energy type (maximum 10).", maximum: 10 },
  { id: "human-ranger-companion", ancestryId: "human", classId: "ranger", label: "Companion training", description: "+1 hit point or skill rank for an animal companion." },
  { id: "human-rogue-talent", ancestryId: "human", classId: "rogue", label: "Rogue talent", description: "+1/6 of a new rogue talent.", divisor: 6 },
  { id: "human-sorcerer-spell", ancestryId: "human", classId: "sorcerer", label: "Spell known", description: "Add one sorcerer spell known below the highest spell level available." },
  { id: "human-wizard-spell", ancestryId: "human", classId: "wizard", label: "Spellbook spell", description: "Add one wizard spell below the highest spell level available to the spellbook." }
];

export function favoredClassRewardsFor(ancestryId: string, classId: string) {
  const reservoirRewardId = arcanistReservoirRewardFor(ancestryId, classId)?.id;
  return alternateFavoredClassRewards.filter((reward) =>
    reward.id === reservoirRewardId || (reward.ancestryId === ancestryId && reward.classId === classId));
}

export function alternateRewardValue(reward: AlternateFavoredClassReward, levels: number) {
  const value = Math.floor(levels / (reward.divisor ?? 1)) * (reward.increment ?? 1);
  return Math.min(reward.maximum ?? Number.POSITIVE_INFINITY, value);
}

export function favoredBarbarianRageRounds(ancestryId: string, favoredClassId: string, allocations: Record<string, number>) {
  if (favoredClassId !== "barbarian") return 0;
  const reward = favoredClassRewardsFor(ancestryId, favoredClassId).find(({ id }) => id === `${ancestryId}-barbarian-rage`);
  return reward ? alternateRewardValue(reward, allocations[reward.id] ?? 0) : 0;
}

export function activeFavoredClassBenefits(allocations: Record<string, number>) {
  return alternateFavoredClassRewards.flatMap(reward => {
    const allocated = allocations[reward.id] ?? 0;
    if (allocated <= 0) return [];
    return [{ id: reward.id, label: reward.label, value: alternateRewardValue(reward, allocated), allocated, description: reward.description }];
  });
}

export function FavoredClassBenefits({ allocations }: { allocations: Record<string, number> }) {
  const benefits = activeFavoredClassBenefits(allocations);
  if (!benefits.length) return null;
  return <section className="favored-class-benefits" aria-labelledby="favored-benefits-heading"><h3 id="favored-benefits-heading">Active favoured-class benefits</h3><ul>{benefits.map(benefit => <li key={benefit.id}><strong>{benefit.value > 0 ? `+${benefit.value} ${benefit.label}` : `${benefit.label} pending`}</strong><span>{benefit.value > 0 ? benefit.description : `Allocate ${alternateFavoredClassRewards.find(item => item.id === benefit.id)?.divisor ?? 1} levels to unlock the next benefit.`}</span></li>)}</ul></section>;
}

const allocationValue = (value: number, maximum: number) =>
  Math.min(maximum, Math.max(0, Number.isFinite(value) ? Math.trunc(value) : 0));

export function normalizeFavoredClassAllocation(
  level: number,
  hitPoints: number,
  skillRanks: number,
  alternateBonuses: Record<string, number>,
  validRewardIds?: Set<string>,
) {
  let remaining = Math.max(0, Math.trunc(level));
  const normalizedHitPoints = allocationValue(hitPoints, remaining);
  remaining -= normalizedHitPoints;
  const normalizedSkillRanks = allocationValue(skillRanks, remaining);
  remaining -= normalizedSkillRanks;
  const normalizedAlternates: Record<string, number> = {};
  for (const [id, value] of Object.entries(alternateBonuses)) {
    if (validRewardIds && !validRewardIds.has(id)) continue;
    const normalized = allocationValue(value, remaining);
    if (normalized > 0) normalizedAlternates[id] = normalized;
    remaining -= normalized;
  }
  return { hitPoints: normalizedHitPoints, skillRanks: normalizedSkillRanks, alternateBonuses: normalizedAlternates };
}

export function FavoredClassBonus({ ancestryId, ancestryName, classId, className, level, hitPoints, skillRanks, alternateBonuses, onChange }: {
  ancestryId: string;
  ancestryName: string;
  classId: string;
  className: string;
  level: number;
  hitPoints: number;
  skillRanks: number;
  alternateBonuses: Record<string, number>;
  onChange: (hitPoints: number, skillRanks: number, alternateBonuses: Record<string, number>) => void;
}) {
  const rewards = favoredClassRewardsFor(ancestryId, classId);
  const rewardIds = new Set(rewards.map((reward) => reward.id));
  const alternateAllocated = Object.values(alternateBonuses).reduce((total, value) => total + value, 0);
  const allocated = hitPoints + skillRanks + alternateAllocated;
  const remaining = Math.max(0, level - allocated);
  const update = (nextHitPoints: number, nextSkillRanks: number, nextAlternates = alternateBonuses) => {
    const normalized = normalizeFavoredClassAllocation(level, nextHitPoints, nextSkillRanks, nextAlternates, rewardIds);
    onChange(normalized.hitPoints, normalized.skillRanks, normalized.alternateBonuses);
  };
  const updateReward = (rewardId: string, value: number) => {
    const bonuses = { ...alternateBonuses };
    const next = Number.isFinite(value) ? Math.trunc(value) : 0;
    if (next > 0) bonuses[rewardId] = next;
    else delete bonuses[rewardId];
    update(hitPoints, skillRanks, bonuses);
  };
  return <section className="favored-class-bonus" aria-labelledby="favored-class-heading">
    <div>
      <p className="eyebrow">FAVORED CLASS</p>
      <h2 id="favored-class-heading">{className} bonuses</h2>
      <p>Assign one reward for each of your {level} {className} {level === 1 ? "level" : "levels"}. You may mix universal and {ancestryName} rewards.</p>
    </div>
    <div className="favored-class-controls">
      <label>Bonus hit points<input aria-label="Favored class bonus hit points" type="number" inputMode="numeric" step="1" min="0" max={hitPoints + remaining} value={hitPoints} onChange={event => update(Number(event.target.value), skillRanks)} /></label>
      <label>Bonus skill ranks<input aria-label="Favored class bonus skill ranks" type="number" inputMode="numeric" step="1" min="0" max={skillRanks + remaining} value={skillRanks} onChange={event => update(hitPoints, Number(event.target.value))} /></label>
      {rewards.map((reward) => <label key={reward.id}>{reward.label}
        <input aria-label={`${reward.label} favored class allocation`} type="number" inputMode="numeric" step="1" min="0" max={(alternateBonuses[reward.id] ?? 0) + remaining} value={alternateBonuses[reward.id] ?? 0} onChange={event => updateReward(reward.id, Number(event.target.value))} />
        <span className="hint">{reward.description} Current benefit: +{alternateRewardValue(reward, alternateBonuses[reward.id] ?? 0)}.</span>
      </label>)}
    </div>
    <div className="favored-class-actions">
      <button type="button" disabled={remaining === 0} onClick={() => update(hitPoints + remaining, skillRanks)}>Assign remaining to hit points</button>
      <button type="button" disabled={remaining === 0} onClick={() => update(hitPoints, skillRanks + remaining)}>Assign remaining to skill ranks</button>
      <button type="button" disabled={allocated === 0} onClick={() => onChange(0, 0, {})}>Clear bonuses</button>
    </div>
    <p className={`hint${remaining > 0 ? " invalid" : ""}`} aria-live="polite"><strong>{allocated}</strong> of {level} favored-class bonuses assigned · {remaining} remaining.</p>
  </section>;
}
