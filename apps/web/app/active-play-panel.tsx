import { symbiosisAttackPrefix } from "./witch-symbiosis-attacks";
import { symbiosisFlightId } from "./witch-synergist";
import { soulWalkerEffectId } from "./witch-soul-walker";
import { hagCronyEffectId, sunderHopeEffectId } from "./witch-hag-of-gyronna";
import { isRaptureTimer } from "./witch-rapture";
import { invokePatronActionId, isPatronInvocation } from "./witch-invoke-patron";
import { isBreathSiphonEffect } from "./witch-flood-siphon";
import { evilEyeArmorTargets } from "./evil-eye";
import { rollFortune, selfFortune, spendFortune } from "./fortune-hex";
import { isUnconsciousFromNonlethal } from "./hp-conditions";
import { brineDragonPrefix, brineFormPaused, resumeBrineSurfaceTime } from "./brine-dragon-form";
import { isVainGlamour } from "./witch-vain-glamour";
import { isCovenAid } from "./witch-coven-hex";
import { eternalSlumberDoseId } from "./witch-eternal-slumber-hex";
import { advanceHagsEye } from "./witch-hags-eye-hex";
import { advanceHoarfrost } from "./hoarfrost-hex";
import { advanceDeathCurse } from "./death-curse-hex";
import { advanceWeatherControl } from "./witch-weather-control";
import { advanceNaturalDisaster } from "./witch-natural-disaster";
import { isShelteredSoul } from "./witch-death-interrupted";
import { witchHutId } from "./witch-hut";
import { advanceSpiritPact, isSpiritPact } from "./witch-summon-spirit";
import { feralSpeechId, isUnnervedBeasts } from "./witch-patron-hexes";
import { shadowboundBlindId } from "./witch-specific-patron-panels";
import { advanceEmpathicTreatment, isEmpathicTreatment } from "./witch-empathic-healing";
import { isHerbalSuppression } from "./witch-herb-lore";
import { isFrostfoot } from "./witch-winter-hexes";
import { ghostwalkEffectId, isAshiftahBattleEffect } from "./witch-ashiftah-battle";
import { isDimensionalContact } from "./dimensional-commune";
import { coralImmovabilityEffectId } from "./coral-witch";
import { isBeckoningChill } from "./deep-shaman-controls";
import { isMistShroud } from "./waves-mist-shroud";
import { isWaterSightDailyEffect } from "./waves-water-sight";
import { consumeStoneWard, isStoneSpiritEffect, selfStoneWardId, stoneWardDr } from "./stone-spirit-hexes";
import { isJinxTrackingEffect } from "./witch-jinx-eating";
import { advanceCovenantEffect, isCovenantEffect } from "./witch-watcher";
import { conduitSurgeEffect } from "./witch-conduit-surge";
import { spiritAnimalChargeId } from "./spirit-animal-casting";
import { ritualHexFatiguePrefix } from "./ritual-hex";
import { primalBlessingEffectPrefix } from "./primal-blessing";
import { magicalExpertiseStudyPrefix } from "./visionary-expertise";
import { splitNonlethalDamage } from "../../../packages/engine/src/nonlethal-damage.js";
import { resolveStabilizationCheck, stabilizationDC, type HitPointChange } from "../../../packages/engine/src/stabilization.js";
import { ReceiveResistEnergy } from "./resist-energy-cast";
import { activeResistEnergy, deductResistEnergyMinutes, roundsPerMinute } from "../../../packages/engine/src/resist-energy.js";
import { singleWeaponFullAttack, type SingleWeaponStrike } from "../../../packages/engine/src/full-attack.js";
import { SingleWeaponFullAttack } from "./single-weapon-full-attack";
import { hasteAttackEffectId, refreshHasteAttackEffect } from "./haste-effect";
import { useEffect, useRef, useState, type Dispatch, type SetStateAction } from "react";
import type { AbilityName, ActiveEffect, ActiveEffectTarget, CharacterDraftV1, EnergyType, Chokehold, GrabHold, GrappleCondition, QuiveringPalmMark } from "../../../packages/types/src/index.js";
import { resolveAttackConcealment, type AttackConcealment } from "../../../packages/engine/src/attack-concealment.js";
import { abilityNames, confirmCriticalThreat, creatureSizes, grabAvoidsGrappledCondition, resolveAttackRoll, resolveCombatManeuver, rollD20Check, rollDice, rollDiceExpression, type CreatureSize } from "../../../packages/engine/src/index.js";
import type { ConditionalSkillModifier } from "../../../packages/engine/src/index.js";
import { isManufacturedMeleeWeapon, type EquipmentAttack } from "./equipment-panel";
import { CombatManeuverControls, maneuverFeatBonus, type ManeuverMasterFlurry, type ManeuverRollInput, type ManeuverStats } from "./combat-maneuver-controls";
import type { FavoredEnemy } from "./hateful-rager-enemies";
import { AmplifiedByHate, BarbarianRageTracker, type BarbarianRageControls } from "./hateful-rager-rage";
import { BreathTracker, type BreathControls } from "./strong-lungs";
import { SeaReaverTerrain, type SeaReaverControls } from "./sea-reaver";
import { TightTunnels, type TightTunnelsMovement } from "./tight-tunnels";
import { GiantBaiter, type GiantBaiterControls } from "./giant-baiter";
import { GiantUnderfoot } from "./giant-underfoot";
import { ScarredTolerance } from "./scarred-tolerance";
import { FearsomeDefender, type FearsomeDefenderRules } from "./fearsome-defender";
import { ImprovisedWeaponControls } from "./improvised-weapon-controls";
import { evadeReachEffectId, TitanMaulerControls, type TitanMaulerRules } from "./titan-mauler-controls";
import { ferociousFetchEffectId, MadDogCombatControls, type FerociousFetchInput, type WarBeastManeuver } from "./mad-dog-combat-controls";
import { improvisedWeaponPrefix } from "../../../packages/engine/src/improvised-weapon.js";
import { BurnRiderMovementControls, type BurnRiderMovement } from "./shoanti-burn-rider";
import { advanceScarredCondition, isScarredCondition, makeScarredCondition, scarredToleranceConditions } from "../../../packages/engine/src/scarred-tolerance.js";
import { JungleHomeGround, type JungleHomeGroundControls } from "./jungle-home-ground";
import { giantUnderfootId } from "../../../packages/engine/src/giant-underfoot.js";
import { advanceGiantBaiter, changeGiantBaiter, giantBaiterEffectId, readGiantBaiter } from "../../../packages/engine/src/giant-baiter.js";
import { BrutishSwamper, stubbornAttitudeId, type BrutishSwamperControls } from "./brutish-swamper";
import { DefensiveCasting, type NumerianLiberatorControls } from "./numerian-liberator";
import { HideFromConstructs, type HideFromConstructsControls } from "./hide-from-constructs";
import { hideFromConstructsActionId, hideFromConstructsId } from "../../../packages/engine/src/hide-from-constructs.js";
import { applySharptoothBleed } from "../../../packages/engine/src/sharptooth-bleed.js";
import { isHeldBreathEffect } from "../../../packages/engine/src/deepwater-breath.js";
import { deepwaterHoldId, deepwaterReleasePrefix, DisorientingGrappleCheck } from "./deepwater-grapple";
import { DrunkenRage, type DrunkenRageControls } from "./drunken-rage";
import { RagingDrunk, type RagingDrunkControls } from "./raging-drunk";
import { changeDrunkenRage, drunkenDrinkId, drunkenRageDuration, drunkenSpeedId, drunkenSwingCritical, drunkenSwingId, tickDrunkenRage } from "../../../packages/engine/src/drunken-rage.js";
import { SpiralingCharge, type ChargeMovement, type SpiralingChargeAttack } from "./spiraling-charge";
import { cinderDanceStaggeredId, flameRunnerRoundId, giveMeFireRoundId, isBarbarianRageId, ragingDrunkMoveId } from "../../../packages/engine/src/barbarian-rage.js";
import { CounterGrappleControls } from "./counter-grapple-controls";
import { ChokeholdControls } from "./chokehold-controls";
import { dazzlingRetryPrefix, DramaticSlamControls, type DramaticSlamTarget } from "./dramatic-slam-controls";
import { FlurryControls, type FlurryStrike, type MonkFlurry } from "./flurry-controls";
import { AcrobaticsMovement } from "./acrobatics-movement";
import { PhantomPresenceControls, TrapSaboteurControls, trapSaboteurPrefix, type SaboteurCheck } from "./cat-burglar-controls";
import { felineFormsAtLevel, guardianFelinePrefix, guardianFelineRounds, type ActiveGuardianFeline } from "./guardian-feline";
import { DefensiveAidControls, FormCombatControls, TrampleControls, GuardianFelineControls, type DefensiveAidInput, type DefensiveMasteryResult, type TrampleTarget } from "./nimble-guardian-controls";
import { HurricanePunchControls, WindStepControls, windStepAirborneId, windStepDistanceId, windStepSustainId } from "./windstep-controls";
import { IncomingManeuverDamage, ManeuverMasterFocusControls, meditativeManeuverId, reliableManeuverId, type IncomingManeuver } from "./maneuver-master-controls";
import { HealingKiControls, HoneBodyControls, HoneSoulControls, honeBodyWardIds, type HoneBodyWard, type HoneSoulEffect } from "./disciple-wholeness-controls";
import { CalmingStrikeControls, SoulJudgmentControls, calmingHauntEffectPrefix, spiritSenseEffectId, type CalmingStrikeInput, type SoulJudgmentInput } from "./soul-shepherd-controls";
import { WoodAffinityControls, treetopFreedomEffectId, treetopFreedomFeatureId, woodAffinityItemPrefix, woodLungePenaltyId, woodLungeReachId } from "./treetop-monk-controls";
import { EarthblastControls, ElementalFistControls, StoneConfirmationControls, bonesOfStoneChaoticId, bonesOfStoneMagicId, shaitanStyleId, soulOfStoneId, type ArmorClassVariant, type FistEnergy, type PreparedElementalFist, type ShaitanTarget, type StoneBypass } from "./student-of-stone-controls";
import type { DailyResource } from "./class-features";
import { speakerRollEffects, type SpeakerRollKind } from "./speaker-roll-revelations";
import { ancestralWeaponEffectId, ancestralWeaponReleasedId } from "./speaker-ancestral-weapon";
import { lifeGivingBlowsEffectId, legacyLifeGivingBlowsEffectId, LifeGivingBlowsDamage, tenetOfLifeEffectId, WholenessOfBodyControls, type LifeGivingTarget, type WholenessRecipient } from "./softstrike-controls";

const resistEnergyTimeLabel = (rounds: number) => {
  const minutes = Math.floor(rounds / roundsPerMinute);
  const seconds = (rounds % roundsPerMinute) * (60 / roundsPerMinute);
  return [minutes ? `${minutes} min` : "", seconds ? `${seconds} sec` : ""].filter(Boolean).join(" ");
};

const madDogOpportunityId = "mad-dog-opportunity-attacks";
const scarificationReductionId = "scarred-rager-bleed-reduction";
const scarificationIgnoreId = "scarred-rager-ignore-bleed";

type IncomingEnergy = EnergyType;
const incomingWeaponDamageTypes = ["bludgeoning", "piercing", "slashing"] as const;
type WeaponDamageType = typeof incomingWeaponDamageTypes[number];
type IncomingDamageType = "physical" | "other" | IncomingEnergy | WeaponDamageType;
export type IncomingEnergyResistances = Partial<Record<IncomingEnergy, number>>;
export type WeaponDamageReduction = { value: number; bypass: readonly WeaponDamageType[] };

const isWeaponDamageType = (type: IncomingDamageType): type is WeaponDamageType =>
  incomingWeaponDamageTypes.some((weaponType) => type === weaponType);

type CheckRoll = { id: string; name: string; modifier: number; ranks?: number; ability?: AbilityName; description?: string; automaticNatural20?: boolean;
  temporalCelerity?: { rolls: 2 | 3; surpriseRound: boolean } };
type InitiativeChoices = { modifier: number; rolls: ReturnType<typeof rollD20Check>[] };
type ConcealedRewind = { label: string; resolve: (reroll: boolean) => void };
type RollHistory = { id: string; label: string; formula: string; rolls: number[]; total: number; outcome?: string; verdict?: string;
  knowledge?: { round: number; modifier: number } };
type CraftingOppositionSchool = { id: string; name: string };
type RecurringHealingRule = {
  id: string;
  kind: "fastHealing" | "regeneration";
  label: string;
  value: number;
  condition?: string;
  source: string;
};
type SkillCheckRule = { id: string; label: string; skills: string[]; result: 10 | 20; allowsStress?: boolean; trainedOnly?: boolean; condition?: string; source: string };
type PrecisionDamageRule = { id: string; label: string; dice: number; dieSides: 6; condition: string; attackMode: "any" | "melee" | "ranged"; maximumRange?: number; source: string };
const stunningFistConditions = [
  { condition: "Stunned", level: 0, duration: " for 1 round" },
  { condition: "Fatigued", level: 4, duration: "" },
  { condition: "Sickened", level: 8, duration: " for 1 minute" },
  { condition: "Staggered", level: 12, duration: "1d6+1" },
  { condition: "Blinded", level: 16, duration: " permanently" },
  { condition: "Deafened", level: 16, duration: " permanently" },
  { condition: "Paralyzed", level: 20, duration: "1d6+1" },
] as const;
type NeckbreakerTarget = { ability: "Strength" | "Dexterity"; score: number; immune: boolean };
type DebilitatingBlows = { rounds: number; entangles: boolean; exhausts: boolean };
type StunningFistAttempt = {
  dc: number;
  fortitude: number;
  immune: boolean;
} & ({ effect: typeof stunningFistConditions[number]; debilitatingBlows?: DebilitatingBlows } | { neckbreaker: NeckbreakerTarget });
type PalmAttempt = { name: string; mark: QuiveringPalmMark; immune: boolean; sequence: number };
type AttackOptions = { opportunityLabel?: string; counterMissChance?: number; stunningAttempt?: StunningFistAttempt; palmAttempt?: PalmAttempt; flurryStrike?: FlurryStrike; defenseReaction?: boolean; felineCharge?: boolean; spiralingChargeDistance?: number; fullAttackNumber?: number; drunkenSwingProfile?: string };
const spiralingChargePenaltyId = "deepwater-spiraling-charge-ac";
type PendingDamage = Omit<AttackOptions, "counterMissChance"> & {
  multiplier: number;
  favoredEnemyBonus?: number;
  reckoning?: boolean;
  elementalExecution?: boolean;
  concealmentAllowsPrecision?: boolean;
  strikeDamage?: Pick<EquipmentAttack, "damage" | "nonlethal" | "physicalDamageType">;
  lifeGivingTarget?: LifeGivingTarget;
  targetHardness?: number;
  sharptoothBleed?: { target: string; damage: number };
};
const stunningAttemptName = (attempt: StunningFistAttempt) => "neckbreaker" in attempt ? "Neckbreaker" : "Stunning Fist";
export const savageLeapFlatFootedId = "savage-leap-flat-footed";
export const monkKiDodgeId = "monk-ki-dodge";
export const monkKiSpeedId = "monk-ki-speed";

const magicSchools = [
  { id: "abjuration", name: "Abjuration" },
  { id: "conjuration", name: "Conjuration" },
  { id: "divination", name: "Divination" },
  { id: "enchantment", name: "Enchantment" },
  { id: "evocation", name: "Evocation" },
  { id: "illusion", name: "Illusion" },
  { id: "necromancy", name: "Necromancy" },
  { id: "transmutation", name: "Transmutation" },
] as const;

const targets: Array<{ id: ActiveEffectTarget; name: string }> = [
  { id: "initiative", name: "Initiative" },
  { id: "armorClass", name: "Armor Class" },
  { id: "fortitude", name: "Fortitude" },
  { id: "reflex", name: "Reflex" },
  { id: "will", name: "Will" },
  { id: "attackRolls", name: "Attack rolls" },
  { id: "meleeAttackRolls", name: "Melee attack rolls" },
  { id: "damageRolls", name: "Damage rolls" },
  { id: "weaponDamageRolls", name: "Weapon damage rolls" },
  { id: "damageReduction", name: "Damage reduction" },
  { id: "spellResistance", name: "Spell resistance" },
  { id: "casterLevel", name: "Caster level" },
  { id: "spellSaveDc", name: "Spell save DC" },
  { id: "exploitEffectiveLevel", name: "Exploit effective level" },
  { id: "casterLevelChecks", name: "Caster level checks" },
  { id: "savingThrows", name: "Saving throws" },
  { id: "savingThrowsAgainstCharmAndFear", name: "Saves against charm and fear" },
  { id: "savingThrowsAgainstParalysisAndSleep", name: "Saves against paralysis and sleep" },
  { id: "meleeDamageRolls", name: "Melee damage rolls" },
  { id: "healingReceived", name: "Magical healing received" },
  { id: "skillChecks", name: "Skill checks" },
  { id: "strength", name: "Strength" },
  { id: "dexterity", name: "Dexterity" },
  { id: "constitution", name: "Constitution" },
  { id: "intelligence", name: "Intelligence" },
  { id: "wisdom", name: "Wisdom" },
  { id: "charisma", name: "Charisma" }
];

const abilityName = (id: AbilityName) => id[0].toUpperCase() + id.slice(1);

const effectTargetName = (target: ActiveEffectTarget) =>
  target === "allies" ? "Allies"
    : target === "self" ? "Self"
      : target === "area" ? "Area"
        : target === "enemy" ? "Enemy"
        : targets.find(item => item.id === target)?.name;

function SharedSkillCheck({ rule, bonus, condition, onRollSelf, onRollRecipient }: {
  rule: NonNullable<ConditionalSkillModifier["sharedCheck"]>;
  bonus: number;
  condition: string;
  onRollSelf: () => void;
  onRollRecipient: (name: string, modifier: number) => void;
}) {
  const [recipientName, setRecipientName] = useState("");
  const [baseModifier, setBaseModifier] = useState("");
  const modifier = Number(baseModifier);
  const validModifier = baseModifier !== "" && Number.isInteger(modifier) && Math.abs(modifier) <= 999;
  return <fieldset className="shared-skill-check">
    <legend>{rule.label}</legend>
    <p>{condition} {rule.skill} bonus {bonus >= 0 ? "+" : "−"}{Math.abs(bonus)}.</p>
    <button type="button" onClick={onRollSelf}>Roll own {rule.skill}</button>
    <div className="skill-roll">
      <label>{rule.recipient} name<input value={recipientName} maxLength={80} onChange={event => setRecipientName(event.target.value)} /></label>
      <label>{rule.recipient} base {rule.skill} modifier<input type="number" min="-999" max="999" step="1" value={baseModifier} onChange={event => setBaseModifier(event.target.value)} /></label>
      <button type="button" disabled={!recipientName.trim() || !validModifier} onClick={() => onRollRecipient(recipientName.trim(), modifier)}>
        Roll {rule.recipient.toLowerCase()} {rule.skill}
      </button>
    </div>
  </fieldset>;
}

export function ActivePlayPanel({ maximumHitPoints, currentHitPoints, stabilization, temporaryHitPoints, sourcedTemporaryHp, nonlethalDamage = 0, conditionActionRestriction: actionRestriction, conditionFullRoundRestriction: fullRoundRestriction, conditionPreventsCharge = false, dazzlingDisplaySize, conditionSenses, planarForm, incorporeal = false, grappleCondition = "none", grabHold, onGrabHoldChange, chokehold, onChokeholdChange, jointLockFatigueRounds, onJointLockChange, grappleDexterityPenalty = 4, onGrappleConditionChange, passiveDamageReduction = 0, invulnerabilityReduction = 0, jungleDamageReduction = 0, magicDamageReduction = 0, adamantineDamageReduction = 0, energyResistances, energyImmunities = [], energyVulnerabilities = [], weaponDamageReduction, ironBodyActive = false, ironBodySource = "Iron Body", catsLuck, guardianFeline, plantFormCombat, symbiosisCombatSize, symbiosisConstrict, defensiveAid, evasion, ignoresFlatFooted = false, phantomPresence = false, trapSaboteur, attacks, pathfindersPastAttack = false, softstrikeDamage, lifeGivingBlows, wholenessOfBody, healingKi, honeBody, honeSoul, calmingStrike, spiritSense, soulJudgment, treetop, studentOfStone, elementalFist, shaitan, resilientBody = false, tenetOfLife, maneuvers, counterGrapple, ghostTouchGrappleDc, stunningFist, quiveringPalm, monkFlurry, masterFlurry, masterFocus, hurricanePunch, windStep, monkKiActions, onRoundReset, onAdvanceRound, onAdvanceDailyUses, abilityChecks, checks, skills, knowledgeOfAges, rewindTime, movementAcrobatics, effects, recurringHealing = [], regenerationSuppression, onRegenerationSuppressionChange, skillCheckRules = [], favoredEnemies = [], barbarianRage, drunkenRage, ragingDrunk, trapSenseArmorClass, breathControl, seaReaver, tightTunnels, brutishSwamper, jungleHomeGround, numerianLiberator, giantBaiter, giantUnderfoot, scarredRagerLevel = 0, immuneConditions = [], fearsomeDefender, burnRiderMovement, onFireDamage, lockjaw, improvised, titanMauler, madDogCombat, constructHiding, sharptoothBleed = 0, deepwaterGrapple, spiralingCharge, conditionalSkillModifiers = [], precisionDamageRules = [], attackVision, elementalExecution, craftingOppositionSchools = [], onCurrentHitPointsChange, onTemporaryHitPointsChange, onNonlethalDamageChange = () => {}, onEffectsChange }: {
  maximumHitPoints: number;
  currentHitPoints: number;
  stabilization?: { constitution: number; modifier: number; stable: boolean; diehard: boolean; ferocity?: boolean; onRecordStable: () => void };
  temporaryHitPoints: number;
  sourcedTemporaryHp?: { name: string; points: number; spend: (points: number) => void };
  symbiosisCombatSize?: CreatureSize;
  symbiosisConstrict?: EquipmentAttack;
  nonlethalDamage?: number;
  conditionActionRestriction?: string;
  conditionFullRoundRestriction?: string;
  conditionPreventsCharge?: boolean;
  dazzlingDisplaySize?: CreatureSize;
  conditionSenses?: { blinded: boolean; deafened: boolean; canMove: boolean };
  planarForm?: "Ethereal" | "Astral";
  incorporeal?: boolean;
  grappleCondition?: GrappleCondition;
  grabHold?: GrabHold;
  onGrabHoldChange?: (hold: GrabHold | undefined) => void;
  chokehold?: Chokehold;
  onChokeholdChange?: (hold: Chokehold) => void;
  jointLockFatigueRounds?: number;
  onJointLockChange?: (rounds: number | undefined) => void;
  grappleDexterityPenalty?: number;
  onGrappleConditionChange?: (condition: GrappleCondition) => void;
  passiveDamageReduction?: number;
  invulnerabilityReduction?: number;
  jungleDamageReduction?: number;
  magicDamageReduction?: number;
  adamantineDamageReduction?: number;
  energyImmunities?: readonly EnergyType[];
  energyVulnerabilities?: readonly EnergyType[];
  weaponDamageReduction?: WeaponDamageReduction;
  energyResistances?: IncomingEnergyResistances;
  ironBodyActive?: boolean;
  ironBodySource?: "Iron Body" | "Cabochon Form";
  phantomPresence?: boolean;
  trapSaboteur?: { hasTools: boolean; trapfindingBonus: number };
  catsLuck?: { used: boolean; spend: () => void; refresh: () => void };
  guardianFeline?: { level: number; form?: ActiveGuardianFeline; cannotTransform: boolean; strength: number; trampleDc: number;
    ki: { remaining: number; spend: (points: number) => void } };
  plantFormCombat?: { size: CreatureSize; strength: number; constrict?: string; trample?: { damage: string; dc: number }; canMove: boolean };
  defensiveAid?: { remaining: number; spend: () => void; allowedArmor: boolean; canReact: boolean;
    mastery: boolean; ki?: { remaining: number; spend: (points: number) => void } };
  evasion?: { canEvade: boolean; improved?: boolean; reflex: number };
  ignoresFlatFooted?: boolean;
  attacks: EquipmentAttack[];
  pathfindersPastAttack?: boolean;
  softstrikeDamage?: { lethal: string; nonlethal: string };
  lifeGivingBlows?: { constructs: boolean; rounds: number; ki?: MonkFlurry["ki"] };
  wholenessOfBody?: { monkLevel: number; spirit: boolean; dc: number; ki: NonNullable<MonkFlurry["ki"]> };
  healingKi?: { monkLevel: number; enhanced: boolean; ki: NonNullable<MonkFlurry["ki"]> };
  honeBody?: { greater: boolean; ki: NonNullable<MonkFlurry["ki"]>; hasAbilityDamage: boolean; onAbilityDamageChange: (value: boolean) => void };
  honeSoul?: { monkLevel: number; ki: NonNullable<MonkFlurry["ki"]> };
  calmingStrike?: { level: number; dc: number; touchModifier: number; remaining: number; spend: () => void };
  spiritSense?: { rounds: number; ki: NonNullable<MonkFlurry["ki"]> };
  soulJudgment?: { monkLevel: number; ki: NonNullable<MonkFlurry["ki"]> };
  treetop?: {
    ki: NonNullable<MonkFlurry["ki"]>; canLunge: boolean; canUseFreedom: boolean;
    madeAttackThisTurn: boolean; onAttack: () => void; brokenItems: Array<{ id: string; name: string }>;
  };
  studentOfStone?: {
    armorClass: Record<ArmorClassVariant, number>;
    grounded?: { checked: boolean; onChange: (grounded: boolean) => void };
    fortification: number;
    stoneSelf: boolean;
    bones: boolean;
    chaoticDr: number;
    tremorsense: number;
    ki?: NonNullable<MonkFlurry["ki"]>;
  };
  elementalFist?: { acidOnly: boolean; remaining: number; spentThisRound: boolean; spend: (cost: number) => void };
  shaitan?: { style: boolean; skin: boolean; earthblast: boolean; dc: number; wisdomBonus: number };
  resilientBody?: boolean;
  tenetOfLife?: { kiLoss: number; ki?: MonkFlurry["ki"]; abilityModifiers: Record<AbilityName, number>; penalty: number };
  maneuvers?: ManeuverStats;
  counterGrapple?: { level: number; attacksPerRound: number; combatReflexes: boolean };
  ghostTouchGrappleDc?: number;
  stunningFist?: {
    dc: number; monkLevel: number; maximum: number; remaining: number; spentThisRound: boolean; canPin: boolean; canNeckbreaker: boolean;
    debilitatingBlows?: { exhausts: boolean; extension?: { rounds: number; available: boolean; spend: () => void } };
    spend: () => void; refresh: () => void;
  };
  quiveringPalm?: {
    name: string; outcome: "choice" | "unconscious" | "lethal";
    monkLevel: number; dc: number; used: boolean; mark?: QuiveringPalmMark;
    declare: () => void; setMark: (mark: QuiveringPalmMark | undefined) => void; advanceDay: () => void;
  };
  monkFlurry?: MonkFlurry;
  masterFlurry?: ManeuverMasterFlurry;
  masterFocus?: { ki?: MonkFlurry["ki"]; wisdomModifier?: number };
  hurricanePunch?: { largestTarget: CreatureSize; extraDistance: number; avoidsOpportunityAttack: boolean };
  windStep?: { distance: number; ki?: MonkFlurry["ki"]; movementBlocked: boolean };
  monkKiActions?: { ki: NonNullable<MonkFlurry["ki"]>; canIncreaseSpeed: boolean };
  onRoundReset?: () => void;
  onAdvanceRound?: () => void;
  checks: CheckRoll[];
  onAdvanceDailyUses?: () => void;
  abilityChecks?: { abilityModifiers: Record<AbilityName, number>; modifier: number };
  knowledgeOfAges?: { resource: DailyResource; insight: number };
  rewindTime?: DailyResource;
  skills: CheckRoll[];
  movementAcrobatics?: { fullSpeedPenalty: number; speedRestricted: boolean };
  effects: ActiveEffect[];
  recurringHealing?: RecurringHealingRule[];
  regenerationSuppression?: CharacterDraftV1["regenerationSuppression"];
  onRegenerationSuppressionChange?: Dispatch<SetStateAction<CharacterDraftV1["regenerationSuppression"]>>;
  skillCheckRules?: SkillCheckRule[];
  conditionalSkillModifiers?: ConditionalSkillModifier[];
  favoredEnemies?: FavoredEnemy[];
  barbarianRage?: BarbarianRageControls;
  drunkenRage?: DrunkenRageControls;
  ragingDrunk?: RagingDrunkControls;
  trapSenseArmorClass?: number;
  breathControl?: Omit<BreathControls, "onCheck"> & { onCheckResult: (dc: number, success: boolean) => void };
  seaReaver?: SeaReaverControls;
  tightTunnels?: TightTunnelsMovement;
  brutishSwamper?: BrutishSwamperControls;
  jungleHomeGround?: JungleHomeGroundControls & { reflexModifier: number };
  numerianLiberator?: NumerianLiberatorControls;
  giantBaiter?: GiantBaiterControls;
  giantUnderfoot?: { raging: boolean; size: CreatureSize };
  scarredRagerLevel?: number;
  immuneConditions?: string[];
  fearsomeDefender?: FearsomeDefenderRules;
  burnRiderMovement?: BurnRiderMovement;
  onFireDamage?: () => void;
  improvised?: { held?: ActiveEffect; canPickUp: boolean; catchOffGuard: boolean };
  titanMauler?: TitanMaulerRules;
  madDogCombat?: { name: string; level: number; strengthModifier: number; speedBonus: number; attacksPerRound: number; canReact: boolean };
  lockjaw?: { attackId: string; size: CreatureSize; maximumSizeIncrease: number; improved: boolean };
  constructHiding?: HideFromConstructsControls;
  sharptoothBleed?: number;
  deepwaterGrapple?: { constricts: boolean };
  spiralingCharge?: ChargeMovement[];
  precisionDamageRules?: PrecisionDamageRule[];
  attackVision?: { feats: string[]; precisionThroughTotal?: boolean; blindsightRange?: number; trueSeeingRange?: number; fogSight?: boolean; cinderSight?: boolean };
  elementalExecution?: { allowsImmuneOutsiders: boolean };
  craftingOppositionSchools?: CraftingOppositionSchool[];
  onCurrentHitPointsChange: (value: number, change: HitPointChange) => void;
  onTemporaryHitPointsChange: (value: number) => void;
  onNonlethalDamageChange?: (value: number, change?: HitPointChange) => void;
  onEffectsChange: Dispatch<SetStateAction<ActiveEffect[]>>;
}) {
  const [softstrikeNonlethal, setSoftstrikeNonlethal] = useState(true);
  const [incomingPrecision, setIncomingPrecision] = useState(0);
  const [selectedAbility, setSelectedAbility] = useState<AbilityName>("strength");
  const activeAbilityChecks = abilityChecks ?? (tenetOfLife ? {
    abilityModifiers: tenetOfLife.abilityModifiers, modifier: tenetOfLife.penalty,
  } : undefined);
  const [weaponDamageTypes, setWeaponDamageTypes] = useState<Record<string, string>>({});
  const [titanTargetSize, setTitanTargetSize] = useState<CreatureSize>("medium");
  const [titanInMelee, setTitanInMelee] = useState(false);
  const [warBeastFlanking, setWarBeastFlanking] = useState(false);
  const [warBeastManeuver, setWarBeastManeuver] = useState<WarBeastManeuver>();
  const packTactics = madDogCombat && warBeastFlanking ? 4 : 0;
  const titanHunting = Boolean(titanMauler && titanInMelee
    && creatureSizes.indexOf(titanTargetSize) > creatureSizes.indexOf(titanMauler.size));
  const [lifeGivingTarget, setLifeGivingTarget] = useState<LifeGivingTarget>({ name: "", kind: "other" });
  const [lifeGivingHit, setLifeGivingHit] = useState<LifeGivingTarget>();
  const [hurricaneTarget, setHurricaneTarget] = useState("");
  const [hurricaneHits, setHurricaneHits] = useState(new Map<string, number>());
  const hurricaneTargetKey = hurricaneTarget.trim().toLowerCase();
  const [windSpeed, setWindSpeed] = useState(0);
  const windStepAirborne = effects.some(({ id }) => id === windStepAirborneId);
  const windStepSustainRounds = effects.find(({ id }) => id === windStepSustainId)?.roundsRemaining ?? 0;
  const windStepDistanceBonus = effects.find(({ id }) => id === windStepDistanceId)?.bonus ?? 0;
  const selectedLifeGivingTarget = lifeGivingBlows && lifeGivingTarget.kind !== "other" && lifeGivingTarget.name.trim()
    ? { ...lifeGivingTarget, name: lifeGivingTarget.name.trim() } : undefined;
  const lifeGivingEffect = (target: LifeGivingTarget) => {
    const targetId = lifeGivingBlowsEffectId(target);
    const legacyId = legacyLifeGivingBlowsEffectId(target);
    return effects.find(({ id, name }) => id === targetId ||
      ((id === legacyId || id === legacyId.slice(0, 80)) && name.toLowerCase() === `life-giving blows · ${target.name.toLowerCase()}`));
  };
  const currentLifeGivingEffect = selectedLifeGivingTarget ? lifeGivingEffect(selectedLifeGivingTarget) : undefined;
  const appliesToAttack = (effect: ActiveEffect, attack: EquipmentAttack) => !effect.weaponIds?.length || effect.weaponIds.includes(attack.id);
  const attackEffectBonus = (effect: ActiveEffect, attack: EquipmentAttack) => effect.weaponEnhancementBonus ? Math.max(0, effect.bonus - (attack.enhancementBonus ?? 0)) : effect.bonus;
  const attackRollEffects = effects.filter((effect) => !effect.consumeOnUse
    && (effect.target === "attackRolls" || effect.target === "meleeAttackRolls"));
  const meleeManeuverBonus = attackRollEffects.filter((effect) => !effect.weaponIds?.length && !effect.weaponEnhancementBonus)
    .reduce((total, effect) => total + effect.bonus, 0);
  const impactBullRushBonus = Math.max(0, ...attacks.filter(({ impact }) => impact).map((attack) =>
    Math.max(attack.enhancementBonus ?? 0, ...effects.filter((effect) => effect.weaponEnhancementBonus &&
      appliesToAttack(effect, attack)).map(({ bonus }) => bonus))));
  const activeAttacks = attacks.map((attack) => {
    const attackRollBonus = attackRollEffects.filter((effect) =>
      (effect.target === "attackRolls" || attack.range === undefined) && appliesToAttack(effect, attack))
      .reduce((total, effect) => total + attackEffectBonus(effect, attack), 0);
    const damageEffects = effects.filter((effect) => !effect.consumeOnUse && (effect.target === "damageRolls" || effect.target === "weaponDamageRolls" || (effect.target === "meleeDamageRolls" && !attack.range)) && appliesToAttack(effect, attack));
    const damageRollBonus = damageEffects.reduce((total, effect) => total + attackEffectBonus(effect, attack), 0);
    const softstrike = softstrikeDamage && (attack.id === "unarmed-strike" || !attack.range || attack.nonlethal);
    const nonlethal = softstrike ? softstrikeNonlethal : attack.nonlethal;
    const convertsToLethal = softstrike && !nonlethal && attack.nonlethal;
    const physicalDamageType = weaponDamageTypes[attack.id] ?? attack.selectableDamageTypes?.[0] ?? attack.physicalDamageType;
    const nonproficiencyPenalty = attack.proficientOnlyWithBludgeoning && physicalDamageType !== "bludgeoning"
      ? -4 : attack.nonproficiencyPenalty ?? 0;
    const proficiencyAdjustment = nonproficiencyPenalty - (attack.nonproficiencyPenalty ?? 0);
    const bigGameHunter = Number(titanHunting && attack.range === undefined);
    const packAttack = attack.range === undefined ? packTactics : 0;
    return {
      ...attack,
      nonlethal,
      physicalDamageType,
      nonproficiencyPenalty,
      damage: softstrikeDamage && attack.id === "unarmed-strike" && !ironBodyActive
        ? softstrikeDamage[nonlethal ? "nonlethal" : "lethal"] : attack.damage,
      attack: attack.attack + attackRollBonus + proficiencyAdjustment + bigGameHunter + packAttack - (convertsToLethal ? 4 : 0),
      maneuverModifier: (attack.maneuverModifier ?? 0) + attackRollBonus + proficiencyAdjustment + bigGameHunter + packAttack,
      damageBonus: attack.damageBonus + damageRollBonus,
      damageType: damageEffects.findLast((effect) => effect.damageType)?.damageType,
    };
  });
  const [name, setName] = useState("");
  const [target, setTarget] = useState<ActiveEffectTarget>("armorClass");
  const [bonus, setBonus] = useState(1);
  const [rounds, setRounds] = useState(1);
  const currentResistEnergy = activeResistEnergy(effects);
  const [resistEnergyMinutes, setResistEnergyMinutes] = useState("");
  const minutesToDeduct = Number(resistEnergyMinutes);
  const canDeductResistEnergy = Number.isSafeInteger(minutesToDeduct) && minutesToDeduct >= 1 && minutesToDeduct <= 10000;

  const [hasteRounds, setHasteRounds] = useState(1);
  const hasteAttackEffect = effects.find(({ id, roundsRemaining }) => id === hasteAttackEffectId && roundsRemaining > 0);
  const applyHaste = () => {
    onEffectsChange((current) => refreshHasteAttackEffect(current, hasteRounds));
  };
  const [hitPointEntry, setHitPointEntry] = useState<string>();
  const [continuousStabilizationDamage, setContinuousStabilizationDamage] = useState(false);
  const [adjustment, setAdjustment] = useState(1);
  const [damageFromAttack, setDamageFromAttack] = useState(true);
  const [damageFromSwarm, setDamageFromSwarm] = useState(false);
  const [incorporealDamageSource, setIncorporealDamageSource] = useState("nonmagical");
  const [incomingMelee, setIncomingMelee] = useState(false);
  const stoneWard = effects.find(({ id }) => id === selfStoneWardId);
  const [incomingDamageType, setIncomingDamageType] = useState<IncomingDamageType>("physical");
  const hasTypedDamage = Boolean(stoneWard || ironBodyActive || energyResistances || energyImmunities.length || energyVulnerabilities.length || weaponDamageReduction || jungleDamageReduction || onFireDamage);
  const damageType = hasTypedDamage && (weaponDamageReduction || !isWeaponDamageType(incomingDamageType)) ? incomingDamageType : "physical";
  useEffect(() => {
    setIncomingDamageType((current) => !hasTypedDamage || (!weaponDamageReduction && isWeaponDamageType(current)) ? "physical" : current);
  }, [hasTypedDamage, weaponDamageReduction]);
  const [damageBypassesDamageReduction, setDamageBypassesDamageReduction] = useState(false);
  const [incomingNonlethal, setIncomingNonlethal] = useState(false);
  const nonlethalHit = invulnerabilityReduction > 0 && incomingNonlethal;
  const nonlethalDr = nonlethalHit ? 2 * invulnerabilityReduction : 0;
  const [damageReductionBypass, setDamageReductionBypass] = useState({ magic: false, chaotic: false, adamantine: false });
  const [fortificationExtra, setFortificationExtra] = useState(0);
  const [preparedElementalFist, setPreparedElementalFist] = useState<PreparedElementalFist>();
  const [earthblastUsed, setEarthblastUsed] = useState(false);
  const shaitanStyleActive = Boolean(shaitan?.style && effects.some(({ id }) => id === shaitanStyleId));
  const [damageBypassesRegeneration, setDamageBypassesRegeneration] = useState(false);
  const [combatRound, setCombatRound] = useState(1);
  const [fullAttackWeaponId, setFullAttackWeaponId] = useState("");
  const [speedWeaponIds, setSpeedWeaponIds] = useState<string[]>([]);
  const [fullAttackTurn, setFullAttackTurn] = useState<{
    weaponId: string; strikeIds: string[]; committed?: boolean; ended?: boolean;
  }>();
  const [flurryTurn, setFlurryTurn] = useState(0);
  const [rollHistory, setRollHistory] = useState<RollHistory[]>([]);
  const [knowledgeRollId, setKnowledgeRollId] = useState("");
  const [rewindArmed, setRewindArmed] = useState(false);
  const [concealedRewind, setConcealedRewind] = useState<ConcealedRewind>();
  const rewindRemaining = rewindTime ? Math.max(0, (rewindTime.maximum ?? 0) - rewindTime.used) : 0;
  const [initiativeChoices, setInitiativeChoices] = useState<InitiativeChoices>();
  const initiativeCheck = checks.find(({ id }) => id === "initiative");
  const temporalCelerity = initiativeCheck?.temporalCelerity;
  const initiativeChoiceCount = initiativeCheck?.automaticNatural20 ? undefined : temporalCelerity?.rolls;
  useEffect(() => setInitiativeChoices(undefined), [initiativeChoiceCount]);
  const [pendingDamage, setPendingDamage] = useState<Record<string, PendingDamage[]>>({});
  const [pendingStunningSaves, setPendingStunningSaves] = useState<StunningFistAttempt[]>([]);
  const [pendingPalmMark, setPendingPalmMark] = useState<QuiveringPalmMark>();
  const [palmTarget, setPalmTarget] = useState("");
  const [palmImmune, setPalmImmune] = useState(false);
  const [palmFortitude, setPalmFortitude] = useState(0);
  const [lethalPalm, setLethalPalm] = useState(false);
  const palmSequence = useRef(0);
  const [stunningCondition, setStunningCondition] = useState<string>("Stunned");
  const [stunningFortitude, setStunningFortitude] = useState(0);
  const [stunningImmune, setStunningImmune] = useState(false);
  const [extendDebilitatingBlows, setExtendDebilitatingBlows] = useState(false);
  const [targetImmuneToEntangled, setTargetImmuneToEntangled] = useState(false);
  const [targetImmuneToExhausted, setTargetImmuneToExhausted] = useState(false);
  const [stunningPinReady, setStunningPinReady] = useState(false);
  const [neckbreakerReady, setNeckbreakerReady] = useState(false);
  const [neckbreakerHelpless, setNeckbreakerHelpless] = useState(false);
  const [neckbreakerLarger, setNeckbreakerLarger] = useState(false);
  const [neckbreakerTarget, setNeckbreakerTarget] = useState<NeckbreakerTarget>({ ability: "Strength", score: 10, immune: false });
  const [selectedSkill, setSelectedSkill] = useState(skills[0]?.id ?? "");
  const [favoredEnemyId, setFavoredEnemyId] = useState("");
  const [favoredEnemySkill, setFavoredEnemySkill] = useState(false);
  const [awareOfFavoredEnemy, setAwareOfFavoredEnemy] = useState(false);
  const [targetBlocksFavoredEnemy, setTargetBlocksFavoredEnemy] = useState(false);
  const favoredEnemy = favoredEnemies.find(({ id }) => id === favoredEnemyId);
  const favoredEnemyBonus = favoredEnemy?.bonus ?? 0;
  const isBarbarianRaging = Boolean(barbarianRage?.rage);
  const suffocationPhase = breathControl?.breath?.deepwaterBreath?.phase;
  const breathCheckNeeded = Boolean(breathControl?.breath?.d20Check && !breathControl.breath.deepwaterBreath?.checked
    && !breathControl.breathingUnneeded);
  const hatefulWillOutcome = barbarianRage?.rage?.canAttackOtherTargets;
  const mustCheckHatefulWill = isBarbarianRaging && favoredEnemies.length > 0 && awareOfFavoredEnemy && !favoredEnemy && !targetBlocksFavoredEnemy;
  const hatefulAttackRestriction = mustCheckHatefulWill && hatefulWillOutcome !== true
    ? hatefulWillOutcome === false ? "Attack the favored enemy or move closer to it this round."
      : "Roll a DC 20 Will save before attacking this creature."
    : undefined;
  useEffect(() => {
    setAwareOfFavoredEnemy(false);
    setTargetBlocksFavoredEnemy(false);
  }, [isBarbarianRaging]);
  const favoredEnemySkillEligible = favoredEnemyBonus > 0 && (
    ["Bluff", "Perception", "Sense Motive", "Survival"].includes(selectedSkill) || selectedSkill.startsWith("Knowledge (")
  );
  const selectedSkillAbility = skills.find(({ id }) => id === selectedSkill)?.ability;
  const rageSkillBlocked = Boolean(barbarianRage?.rage && !barbarianRage.deadCalm && !barbarianRage.controlled && selectedSkillAbility
    && ["charisma", "dexterity", "intelligence"].includes(selectedSkillAbility)
    && !["Acrobatics", "Fly", "Intimidate", "Ride"].includes(selectedSkill)
    && !(barbarianRage?.allowsStealth && selectedSkill === "Stealth"));
  const [perceptionMode, setPerceptionMode] = useState("general");
  const [weatherPerceptionPenalty, setWeatherPerceptionPenalty] = useState(0);
  const usesWeatherPerception = Boolean(seaReaver?.eyesOfTheStorm && selectedSkill === "Perception");
  const selfSkillChecks = conditionalSkillModifiers.filter(({ selfCheck }) => selfCheck?.skill === selectedSkill);
  const [craftingSkillId, setCraftingSkillId] = useState(skills.find((skill) => skill.id.toLowerCase() === "spellcraft")?.id ?? skills[0]?.id ?? "");
  const [craftingSpellSchool, setCraftingSpellSchool] = useState("");
  const [craftedItemCasterLevel, setCraftedItemCasterLevel] = useState(1);
  const [customCount, setCustomCount] = useState(1);
  const [customSides, setCustomSides] = useState(20);
  const [customModifier, setCustomModifier] = useState(0);
  const [baseTargetArmorClass, setTargetArmorClass] = useState(10);
  const [targetHardness, setTargetHardness] = useState(0);
  const selectedTargetHardness = numerianLiberator ? targetHardness : 0;
  const effectiveHardness = (hardness: number) => Math.max(0, hardness - (numerianLiberator?.hardnessBypass ?? 0));
  const [bleedTarget, setBleedTarget] = useState("");
  const [canTargetBleed, setCanTargetBleed] = useState(false);
  const ongoingBleed = effects.flatMap((effect) => effect.sharptoothBleed ? [{ effect, bleed: effect.sharptoothBleed }] : []);
  const toleranceEffects = effects.filter((effect) => isScarredCondition(effect) && scarredToleranceConditions(scarredRagerLevel).includes(effect.name));
  const [incomingBleed, setIncomingBleed] = useState("1");
  const bleedAmount = Number(incomingBleed);
  const validBleedAmount = Number.isSafeInteger(bleedAmount) && bleedAmount >= 1 && bleedAmount <= 9999;
  const scarificationLimit = Math.floor(scarredRagerLevel / 3);
  const scarificationSpent = effects.find(({ id }) => id === scarificationReductionId)?.bonus ?? 0;
  const scarificationRemaining = Math.max(0, scarificationLimit - scarificationSpent);
  const ignoredBleedEffect = effects.some(({ id }) => id === scarificationIgnoreId);
  const evadeReachActive = effects.find(({ id }) => id === evadeReachEffectId);
  const ferociousFetch = effects.find(({ id }) => id === ferociousFetchEffectId);
  const otherActiveEffects = effects.filter((effect) => effect.id !== evadeReachEffectId && effect.id !== ferociousFetchEffectId
    && effect.id !== madDogOpportunityId && !effect.sharptoothBleed && effect.id !== giantBaiterEffectId
    && effect.id !== giantUnderfootId && effect.id !== scarificationReductionId && effect.id !== scarificationIgnoreId
    && effect.id !== giveMeFireRoundId && effect.id !== flameRunnerRoundId
    && effect.id !== improvised?.held?.id && !toleranceEffects.includes(effect));
  const [opponentSeesGhostwalk, setOpponentSeesGhostwalk] = useState(false);
  const ghostwalkActive = effects.some(({ id }) => id === ghostwalkEffectId);
  useEffect(() => { if (!ghostwalkActive) setOpponentSeesGhostwalk(false); }, [ghostwalkActive]);
  const [evilEyeTargetKey, setEvilEyeTargetKey] = useState("");
  const eyeTargets = evilEyeArmorTargets(effects);
  const eyeTarget = eyeTargets.find(({ key }) => key === evilEyeTargetKey);
  const [waterCoverBonus, setWaterCoverBonus] = useState(0);
  const ignoredWaterCover = seaReaver ? waterCoverBonus : 0;
  const underfootEffect = effects.find(({ id }) => id === giantUnderfootId);
  const underfootPosition = giantUnderfoot?.raging ? underfootEffect?.giantUnderfoot : undefined;
  const [attackGiantUnderfoot, setAttackGiantUnderfoot] = useState(true);
  const underfootTarget = attackGiantUnderfoot ? underfootPosition : undefined;
  const targetArmorClass = Math.max(1, (underfootTarget?.armorClass ?? baseTargetArmorClass) + (eyeTarget?.penalty ?? 0) - ignoredWaterCover);
  const [incorporealOpponent, setIncorporealOpponent] = useState(false);
  const [materialOpponent, setMaterialOpponent] = useState(false);
  const planarTargetRestriction = planarForm && materialOpponent
    ? `You cannot attack this material creature from the ${planarForm} Plane.` : undefined;
  const conditionActionRestriction = actionRestriction ?? planarTargetRestriction;
  const conditionFullRoundRestriction = fullRoundRestriction ?? planarTargetRestriction;
  useEffect(() => { setMaterialOpponent(false); }, [planarForm]);
  const [opponentReflex, setOpponentReflex] = useState(0);
  const [targetDistance, setTargetDistance] = useState(5);
  const [improvisedUnarmedTarget, setImprovisedUnarmedTarget] = useState(false);
  const [improvisedFlatFootedAc, setImprovisedFlatFootedAc] = useState("");
  const improperThrowDistance = (attack: EquipmentAttack) => Boolean(
    attack.id.startsWith(improvisedWeaponPrefix) && attack.range && targetDistance > attack.range * 5,
  );
  const [executionTarget, setExecutionTarget] = useState<"ordinary" | "elemental" | "immune-outsider">("ordinary");
  const effectiveExecutionTarget = elementalExecution && (executionTarget !== "immune-outsider" || elementalExecution.allowsImmuneOutsiders)
    ? executionTarget : "ordinary";
  const executionApplies = effectiveExecutionTarget !== "ordinary";
  const inGrapple = grappleCondition === "grappled" || (grappleCondition === "pinning" && !grabAvoidsGrappledCondition(grabHold));
  const lockjawHolding = grabHold === "lockjaw";
  const woodLungeActive = Boolean(treetop?.canLunge && effects.some(({ id }) => id === woodLungeReachId));
  const woodLungeSpent = effects.some(({ id }) => id === woodLungePenaltyId);
  const canStartWoodLunge = Boolean(treetop?.canLunge && !woodLungeSpent && !treetop.madeAttackThisTurn && grappleCondition !== "pinned"
    && activeAttacks.some(({ wooden, range, requiresTwoHands }) => wooden && range === undefined && (!inGrapple || !requiresTwoHands)));
  const enlargedReach = titanMauler?.enlargedReach;
  const meleeReach = (attack: EquipmentAttack) => (attack.naturalReach
    ?? (attack.meleeReach !== undefined ? attack.meleeReach * (enlargedReach ? enlargedReach / 5 : 1) : enlargedReach ?? 5))
    + (woodLungeActive && attack.wooden ? 5 : 0);
  const outOfMeleeReach = (attack: EquipmentAttack) => Boolean((enlargedReach || treetop?.canLunge || guardianFeline?.form || plantFormCombat)
    && attack.range === undefined && (targetDistance > meleeReach(attack)
      || (attack.meleeReach !== undefined && (enlargedReach ? targetDistance <= enlargedReach : targetDistance < attack.meleeReach))));
  const treetopFreedomActive = effects.some(({ id, target }) =>
    target === "self" && (id === treetopFreedomEffectId || id.startsWith(`${treetopFreedomFeatureId}-resource-spell-`)));
  const targetDistanceControl = <label className="precision-target-distance">Target distance<input aria-label="Target distance in feet"
    type="number" min="0" max="999" value={targetDistance} onChange={(event) =>
      setTargetDistance(Math.max(0, Math.min(999, Number(event.target.value) || 0)))} /> ft.</label>;
  const [targetConcealment, setTargetConcealment] = useState<AttackConcealment>("none");
  const blinded = Boolean(conditionSenses?.blinded);
  const sensoryPerception = selectedSkill === "Perception" && (blinded || conditionSenses?.deafened);
  const [visualConcealment, setVisualConcealment] = useState(false);
  const [fogConcealment, setFogConcealment] = useState(false);
  const [cinderConcealment, setCinderConcealment] = useState(false);
  const [weatherConcealment, setWeatherConcealment] = useState(false);
  const trackConcealment = Boolean(precisionDamageRules.length || attackVision || seaReaver?.eyesOfTheStorm);
  const attackConcealment = (attack: EquipmentAttack, distance = targetDistance) => resolveAttackConcealment(
    blinded ? "total" : trackConcealment ? targetConcealment : "none",
    {
      melee: attack.range === undefined,
      feats: attackVision?.feats,
      precisionThroughTotal: attackVision?.precisionThroughTotal,
      bypass: Boolean((attackVision?.blindsightRange && distance <= attackVision.blindsightRange)
        || (!blinded && visualConcealment && attackVision?.trueSeeingRange && distance <= attackVision.trueSeeingRange)
        || (!blinded && fogConcealment && attackVision?.fogSight)
        || (!blinded && cinderConcealment && attackVision?.cinderSight)
        || (!blinded && targetConcealment === "partial" && weatherConcealment && seaReaver?.eyesOfTheStorm)),
    },
  );
  const [enabledPrecisionDamageIds, setEnabledPrecisionDamageIds] = useState<string[]>([]);
  const [effectCheckDcs, setEffectCheckDcs] = useState<Record<string, number>>({});
  const [successfulMeleeAttackIds, setSuccessfulMeleeAttackIds] = useState<string[]>([]);
  const [chargeTurnUsed, setChargeTurnUsed] = useState(false);
  const ragingDrunkMoveSpent = effects.some(({ id }) => id === ragingDrunkMoveId);
  const giantBaiterState = readGiantBaiter(effects);
  const giantBaiterMoveSpent = giantBaiterState.action === "move";
  const moveActionSpent = ragingDrunkMoveSpent || giantBaiterMoveSpent || Boolean(underfootEffect);
  const constructHidingActivationSpent = effects.some(({ id }) => id === hideFromConstructsActionId);
  const drunkenDrinkSpent = Boolean(drunkenRage && effects.some(({ id }) => id === drunkenDrinkId));
  const drunkenSwing = drunkenRage ? effects.find(({ id }) => id === drunkenSwingId) : undefined;
  const drunkenSpeedActive = Boolean(drunkenRage && effects.some(({ id }) => id === drunkenSpeedId));
  const spiralingChargeSpent = effects.some(({ id }) => id === spiralingChargePenaltyId);
  const [grabReady, setGrabReady] = useState(false);
  const [grappleStartedThisRound, setGrappleStartedThisRound] = useState(false);
  const [localOpportunityAttacksSpent, setOpportunityAttacksSpent] = useState(0);
  const opportunityAttacksSpent = Math.max(localOpportunityAttacksSpent,
    effects.find(({ id }) => id === madDogOpportunityId)?.bonus ?? 0);
  const spendOpportunityAttack = () => {
    const next = opportunityAttacksSpent + 1;
    setOpportunityAttacksSpent(next);
    if (madDogCombat) onEffectsChange((current) => [...current.filter(({ id }) => id !== madDogOpportunityId), {
      id: madDogOpportunityId, name: "Spent attacks of opportunity", description: "Tracks attacks of opportunity used this round.",
      target: "self", roundsRemaining: 1, bonus: next,
    }]);
  };
  const [incomingManeuver, setIncomingManeuver] = useState<IncomingManeuver>();
  const [rapidGrapplerReady, setRapidGrapplerReady] = useState(false);
  const [swiftActionUsed, setSwiftMaintenanceSpent] = useState(false);
  const [bypassedTrap, setBypassedTrap] = useState<string>();
  const [felineStandardUsed, setFelineStandardUsed] = useState(false);
  const [plantAttackUsed, setPlantAttackUsed] = useState(false);
  const [plantTrampleUsed, setPlantTrampleUsed] = useState(false);
  const [felineRakeUsed, setFelineRakeUsed] = useState(false);
  const [naturalRiderHits, setNaturalRiderHits] = useState<string[]>([]);
  const plantGrabActive = Boolean(plantFormCombat?.constrict);
  const deepwaterHold = deepwaterGrapple ? effects.find(({ id }) => id === deepwaterHoldId) : undefined;
  const deepwaterGrappleEnded = (grappleCondition === "none" && !grabHold) || grappleCondition === "pinned";
  const deepwaterGrappleDefense = maneuvers?.defense;
  useEffect(() => {
    if (!deepwaterHold || !deepwaterGrappleEnded || deepwaterGrappleDefense === undefined) return;
    const releaseId = deepwaterReleasePrefix + (globalThis.crypto?.randomUUID?.() ?? Date.now());
    onEffectsChange((current) => current.some(({ id }) => id === deepwaterHoldId)
      ? [...current.filter(({ id }) => id !== deepwaterHoldId), {
        id: releaseId, name: "Disorienting Grapple release", target: "enemy", bonus: 0,
        roundsRemaining: 1, untilEnded: true, description: "The released opponent must check Acrobatics or fall prone.",
        d20Check: { label: "Disorienting Grapple Acrobatics", modifier: 0,
          targetDc: Math.max(1, Math.min(999, deepwaterGrappleDefense)) },
      }]
      : current);
  }, [deepwaterGrappleDefense, deepwaterGrappleEnded, deepwaterHold, onEffectsChange]);
  const previousPlantGrab = useRef(plantGrabActive);
  useEffect(() => {
    if (previousPlantGrab.current && !plantGrabActive) {
      setNaturalRiderHits([]);
      if (grabHold) {
        onGrabHoldChange?.(undefined);
        onGrappleConditionChange?.("none");
      }
    }
    previousPlantGrab.current = plantGrabActive;
  }, [plantGrabActive, grabHold, onGrabHoldChange, onGrappleConditionChange]);
  const [defensiveMasteryDamage, setDefensiveMasteryDamage] = useState<DefensiveMasteryResult>();
  const [incomingReflexDc, setIncomingReflexDc] = useState("10");
  const [useCatsLuckForDamage, setUseCatsLuckForDamage] = useState(false);
  const [dispelUsedThisRound, setDispelUsedThisRound] = useState(false);
  const activeManeuverFocus = masterFocus ? effects.find(({ id }) => id === reliableManeuverId || id === meditativeManeuverId) : undefined;
  const swiftMaintenanceSpent = swiftActionUsed || giantBaiterState.action === "swift"
    || Boolean(activeManeuverFocus || drunkenSwing || evadeReachActive || ferociousFetch);
  const [nextSwiftReason, setNextSwiftReason] = useState<"Savage Slam" | "Calming Strike" | "Defensive Aid" | "Cinder Dance">();
  const swiftReservedForNextRound = Boolean(nextSwiftReason);
  const [counterThrowStatus, setCounterThrowStatus] = useState<"available" | "readied" | "follow-up" | "spent">("available");
  const [dramaticSlamReady, setDramaticSlamReady] = useState(false);
  const [hazardEscapePending, setHazardEscapePending] = useState(false);
  const [roundHealingResult, setRoundHealingResult] = useState("");
  const availableStunningConditions = stunningFistConditions.filter(({ level }) => level <= (stunningFist?.monkLevel ?? 0));
  const stunningEffect = availableStunningConditions.find(({ condition }) => condition === stunningCondition) ?? stunningFistConditions[0];
  const canUseStunningFist = Boolean(stunningFist && stunningFist.remaining > 0 && !stunningFist.spentThisRound);
  const debilitatingExtension = stunningEffect.condition === "Stunned" ? stunningFist?.debilitatingBlows?.extension : undefined;
  const useDebilitatingKi = Boolean(extendDebilitatingBlows && debilitatingExtension?.available);
  const canDeclarePalm = Boolean(quiveringPalm && !quiveringPalm.used && palmTarget.trim());
  const canTryNeckbreaker = canUseStunningFist && neckbreakerReady && !neckbreakerLarger && grappleCondition !== "pinned"
    && (grappleCondition === "pinning" || (neckbreakerHelpless && (grappleCondition === "grappled" || Boolean(grabHold))));
  const deathReleaseActive = effects.some((effect) => effect.deathRelease);
  const whirlingHoldActive = effects.some((effect) => effect.heldOpponent);
  useEffect(() => {
    const available = new Set(precisionDamageRules.map((rule) => rule.id));
    setEnabledPrecisionDamageIds((current) => current.filter((id) => available.has(id)));
  }, [precisionDamageRules.map((rule) => rule.id).join("|")]);
  useEffect(() => {
    const ruleById = new Map(recurringHealing.map((rule) => [`archetype-healing-${rule.id}`, rule]));
    let changed = false;
    const next = effects.flatMap((effect) => {
      if (!effect.id.startsWith("archetype-healing-")) return [effect];
      const rule = ruleById.get(effect.id);
      if (!rule) {
        changed = true;
        return [];
      }
      const description = `${rule.kind === "fastHealing" ? "Fast healing" : "Regeneration"} ${rule.value}${rule.condition ? ` ${rule.condition}` : ""}`;
      if (effect.bonus === rule.value && effect.fastHealing === (rule.kind === "fastHealing" ? rule.value : undefined) && effect.regeneration === (rule.kind === "regeneration" ? rule.value : undefined) && effect.description === description) return [effect];
      changed = true;
      return [{ ...effect, bonus: rule.value, fastHealing: rule.kind === "fastHealing" ? rule.value : undefined, regeneration: rule.kind === "regeneration" ? rule.value : undefined, description }];
    });
    if (changed) onEffectsChange(next);
  }, [effects, onEffectsChange, recurringHealing]);
  const concealRewindRoll = (label: string, modifier: number, resolve: (result: ReturnType<typeof rollD20Check>) => void) => {
    if (!rewindArmed || !rewindRemaining || concealedRewind) return false;
    const original = rollD20Check(modifier);
    setConcealedRewind({ label, resolve: (reroll) => resolve(reroll ? rollD20Check(modifier) : original) });
    setRewindArmed(false);
    return true;
  };
  const revealRewindRoll = (reroll: boolean) => {
    if (!concealedRewind || (reroll && (!rewindTime || !rewindRemaining))) return;
    if (reroll && rewindTime) rewindTime.onUsedChange(rewindTime.used + 1);
    setConcealedRewind(undefined);
    concealedRewind.resolve(reroll);
  };
  const useSpeakerRollBonus = (kind: SpeakerRollKind, currentInsight = 0) => {
    const { council, glimpse, prescience } = speakerRollEffects(effects, kind);
    const largestInsight = prescience && (!glimpse || prescience.bonus >= glimpse.bonus) ? prescience : glimpse;
    const insight = largestInsight && largestInsight.bonus > currentInsight ? largestInsight : undefined;
    if (!council && !insight) return 0;
    onEffectsChange((current) => current.filter(({ id }) => id !== council?.id && id !== insight?.id));
    return (council?.bonus ?? 0) + (insight ? insight.bonus - currentInsight : 0);
  };
  const oneShotEffects = (effectTarget: ActiveEffectTarget) => effects.filter((effect) => effect.consumeOnUse && effect.target === effectTarget);
  const consumeOneShotEffects = (effectTarget: ActiveEffectTarget) => {
    const consumedIds = new Set(oneShotEffects(effectTarget).map((effect) => effect.id));
    if (consumedIds.size) onEffectsChange((current) => current.filter((effect) => !consumedIds.has(effect.id)));
  };
  const timedSkillBonus = (skillId: string) => effects.filter((effect) => effect.target === "skillChecks" && !effect.consumeOnUse
    && (!effect.skillIds?.length || effect.skillIds.includes(skillId))).reduce((total, effect) => total + effect.bonus, 0);
  const rollSequence = useRef(0);
  const fortune = selfFortune(effects);
  const [fortuneArmed, setFortuneArmed] = useState(false);
  const fortuneArmedRef = useRef(false);
  const setFortuneReady = (armed: boolean) => {
    fortuneArmedRef.current = armed;
    setFortuneArmed(armed);
  };
  useEffect(() => { setFortuneReady(false); }, [fortune?.id]);
  const fortuneReady = Boolean(fortune && !fortune.fortuneSpent && fortuneArmed);
  const rollFortunateCheck = (modifier: number) => {
    if (!fortune || fortune.fortuneSpent || !fortuneArmedRef.current) return rollD20Check(modifier);
    setFortuneReady(false);
    onEffectsChange((current) => spendFortune(current, fortune.id));
    return rollFortune(modifier);
  };
  const recordRoll = (roll: Omit<RollHistory, "id">) => {
    const id = `roll-${++rollSequence.current}`;
    setRollHistory(current => [{ ...roll, id }, ...current].slice(0, 20));
  };
  const recordPlantConstrict = () => {
    if (!plantFormCombat?.constrict) return;
    const damage = rollDiceExpression(plantFormCombat.constrict, Math.floor(plantFormCombat.strength * 1.5));
    recordRoll({ label: "Shambling mound constrict damage", formula: `${plantFormCombat.constrict} and 1.5 × Strength modifier`,
      rolls: damage.rolls, total: Math.max(1, damage.total), verdict: "Bludgeoning damage from a successful grapple check." });
  };
  const rollStabilization = () => {
    if (!stabilization || stabilization.stable || stabilization.diehard || stabilization.ferocity || regenerationWorking) return;
    const { constitution, modifier } = stabilization;
    const result = resolveStabilizationCheck({ hp: currentHitPoints, constitution, modifier, continuousDamage: continuousStabilizationDamage });
    if (!result) return;
    if (result.stable) stabilization.onRecordStable();
    else onCurrentHitPointsChange(result.hp, "damage");
    recordRoll({
      label: "Stabilization check",
      formula: result.roll ? `1d20 ${modifier >= 0 ? "+" : "−"} ${Math.abs(modifier)} Con − ${-currentHitPoints} HP · DC ${stabilizationDC}` : "Automatic failure · continuous damage",
      rolls: result.roll?.rolls ?? [],
      total: result.roll?.total ?? 0,
      outcome: result.roll?.outcome === "natural-20" ? result.roll.outcome : undefined,
      verdict: result.stable ? "Stable. HP unchanged." : result.reachedDeathThreshold
        ? "Lost 1 HP and reached the normal death threshold." : "Failed. Lost 1 HP.",
    });
  };
  const startStunningFist = ({ neckbreaker, viaPin = false }: { neckbreaker?: NeckbreakerTarget; viaPin?: boolean } = {}): StunningFistAttempt | undefined => {
    if (!stunningFist || !canUseStunningFist) return;
    stunningFist.spend();
    const save = { dc: stunningFist.dc, fortitude: stunningFortitude };
    if (neckbreaker) return { ...save, neckbreaker, immune: neckbreaker.immune };
    const debilitatingBlows = stunningEffect.condition === "Stunned" ? stunningFist.debilitatingBlows : undefined;
    const extension = debilitatingBlows?.extension;
    const boost = !viaPin && useDebilitatingKi ? extension : undefined;
    boost?.spend();
    return {
      ...save, effect: stunningEffect, immune: stunningImmune || (incorporealOpponent && stunningEffect.condition === "Stunned"),
      debilitatingBlows: debilitatingBlows ? {
        rounds: boost?.rounds ?? 1,
        entangles: !targetImmuneToEntangled, exhausts: debilitatingBlows.exhausts && !targetImmuneToExhausted,
      } : undefined,
    };
  };
  const resolveStunningFist = (attempt: StunningFistAttempt, label = stunningAttemptName(attempt)) => {
    const { dc, fortitude, immune } = attempt;
    if (immune) {
      recordRoll({ label, formula: "Target immunity", rolls: [], total: 0, verdict: `The target is immune to ${"effect" in attempt ? attempt.effect.condition.toLowerCase() : "Neckbreaker"}.` });
      return;
    }
    const save = rollD20Check(fortitude);
    const saved = save.natural === 20 || (save.natural !== 1 && save.total >= dc);
    let effectResult = "";
    if (!saved && "effect" in attempt) {
      const { condition, duration } = attempt.effect;
      effectResult = ` · ${condition}${duration === "1d6+1" ? ` for ${rollDice(1, 6, 1).total} rounds` : duration}.`;
    }
    recordRoll({
      label: `${label} Fortitude save`,
      formula: `1d20 ${fortitude < 0 ? "−" : "+"} ${Math.abs(fortitude)}`,
      rolls: save.rolls, total: save.total, outcome: save.outcome,
      verdict: saved ? `Success against DC ${dc}` : `Failure against DC ${dc}${effectResult}`,
    });
    if (!saved && "effect" in attempt && attempt.debilitatingBlows) {
      const { entangles, exhausts, rounds } = attempt.debilitatingBlows;
      addTrackedCondition("Stunning Fist stun", "The target is stunned.", 1);
      if (entangles) addTrackedCondition("Debilitating Blows entangled", "The target is entangled after the stun.", rounds, { startsAfterRounds: 1 });
      if (exhausts) addTrackedCondition("Debilitating Blows exhausted", "The target is exhausted after the stun.", rounds, { startsAfterRounds: 1 });
    }
    if (!saved && "neckbreaker" in attempt) {
      const damage = rollDice(2, 6);
      const abilityDamage = Math.min(damage.total, attempt.neckbreaker.score);
      const constitutionDamage = damage.total - abilityDamage;
      recordRoll({
        label: "Neckbreaker ability damage",
        formula: "2d6",
        rolls: damage.rolls,
        total: damage.total,
        verdict: `${abilityDamage} ${attempt.neckbreaker.ability} damage${constitutionDamage ? ` and ${constitutionDamage} Constitution damage` : ""}.`,
      });
    }
  };
  const recurringRuleIsActive = (rule: RecurringHealingRule) => !rule.condition || effects.some((effect) => effect.id === `archetype-healing-${rule.id}`);
  const currentFastHealing = Math.max(
    0,
    ...recurringHealing.filter((rule) => rule.kind === "fastHealing" && recurringRuleIsActive(rule)).map((rule) => rule.value),
    ...effects.filter((effect) => ["self", "allies"].includes(effect.target)).map((effect) => effect.fastHealing ?? 0),
  );
  const currentRegeneration = Math.max(
    0,
    ...recurringHealing.filter((rule) => rule.kind === "regeneration" && recurringRuleIsActive(rule)).map((rule) => rule.value),
    ...effects.filter((effect) => ["self", "allies"].includes(effect.target)).map((effect) => effect.regeneration ?? 0),
  );
  const regenerationWorking = currentRegeneration > 0 && !regenerationSuppression?.currentRound;
  const perfectBastionActive = recurringHealing.some((rule) => rule.kind === "regeneration" && rule.label === "Perfect Bastion" && recurringRuleIsActive(rule));
  const magicBypassDr = Math.max(magicDamageReduction, effects.find(({ id }) => id === bonesOfStoneMagicId)?.bonus ?? 0);
  const chaoticBypassDr = Math.max(studentOfStone?.stoneSelf ? 5 : 0, effects.find(({ id }) => id === bonesOfStoneChaoticId)?.bonus ?? 0);
  const adamantineBypassDr = Math.max(ironBodyActive ? 15 : 0, adamantineDamageReduction);
  const ordinaryDamageReduction = Math.max(passiveDamageReduction, jungleDamageReduction * (damageFromSwarm ? 2 : 1),
    damageReductionBypass.adamantine ? 0 : adamantineBypassDr,
    damageReductionBypass.magic ? 0 : magicBypassDr, damageReductionBypass.chaotic ? 0 : chaoticBypassDr,
    ...effects.filter((effect) => effect.target === "damageReduction" && effect.id !== bonesOfStoneMagicId && effect.id !== bonesOfStoneChaoticId).map((effect) => effect.bonus));
  const bypassesWeaponDr = isWeaponDamageType(damageType) && weaponDamageReduction?.bypass.includes(damageType);
  const currentDamageReduction = Math.max(ordinaryDamageReduction, bypassesWeaponDr ? 0 : weaponDamageReduction?.value ?? 0);
  const wardApplies = Boolean(stoneWard && incomingMelee);
  const wardDamageReduction = wardApplies && !damageReductionBypass.adamantine ? stoneWardDr : 0;
  const previewDr = Math.max(currentDamageReduction, nonlethalDr, damageFromAttack ? wardDamageReduction : 0);
  const resetRoundActions = (reserveSwift = false) => {
    setChargeTurnUsed(false);
    setFullAttackTurn(undefined);
    setPreparedElementalFist(undefined);
    setEarthblastUsed(false);
    setFlurryTurn((current) => current + 1);
    setLifeGivingHit(undefined);
    setHurricaneHits(new Map());
    setOpportunityAttacksSpent(0);
    setWarBeastManeuver(undefined);
    setGrappleStartedThisRound(false);
    setRapidGrapplerReady(false);
    setSwiftMaintenanceSpent(reserveSwift);
    setDispelUsedThisRound(false);
    setNextSwiftReason(undefined);
    setDefensiveMasteryDamage(undefined);
    setFelineStandardUsed(false);
    setPlantAttackUsed(false);
    setPlantTrampleUsed(false);
    setFelineRakeUsed(false);
    setNaturalRiderHits([]);
    setAttackGiantUnderfoot(true);
    setCounterThrowStatus("available");
    setDramaticSlamReady(false);
    setHazardEscapePending(false);
    setGrabReady(false);
    setStunningPinReady(false);
    setNeckbreakerReady(false);
    onRoundReset?.();
  };
  const advanceRound = () => {
    setCombatRound((current) => current + 1);
    resetRoundActions(swiftReservedForNextRound);
    if (windStep && windStepAirborne) {
      if (windSpeed >= 21) {
        const drift = 5 * Math.floor(windSpeed / 5);
        recordRoll({ label: "Wind Step drift", formula: `${windSpeed} mph wind`, rolls: [], total: drift,
          verdict: `The wind pushes you ${drift} ft. downwind.` });
      }
      if (windStepSustainRounds <= 1) recordRoll({ label: "Wind Step fall", formula: "Turn end or Swift Ki expiry",
        rolls: [], total: 0, verdict: "You fall from your current elevation." });
    }
    const atNormalDeathThreshold = Boolean(stabilization && currentHitPoints <= -stabilization.constitution);
    const atDeathThresholdWhileSuppressed = atNormalDeathThreshold && Boolean(regenerationSuppression);
    const suppressRegeneration = Boolean(regenerationSuppression?.nextRound || atDeathThresholdWhileSuppressed || suffocationPhase === "dead");
    // Fast healing works below 0, but not after death. Keep death adjudication at
    // the table, and preserve the exception for functioning regeneration.
    const pauseAutomaticHealing = suffocationPhase === "dead" || (atNormalDeathThreshold && (currentRegeneration === 0 || suppressRegeneration));
    if (regenerationSuppression) {
      onRegenerationSuppressionChange?.(suppressRegeneration ? { currentRound: true } : undefined);
    }
    const missingHp = Math.max(0, maximumHitPoints - currentHitPoints);
    const healed = pauseAutomaticHealing ? 0 : Math.min(currentFastHealing, missingHp);
    const regenerated = suppressRegeneration ? 0 : Math.min(currentRegeneration, missingHp - healed);
    const ferocityLoss = stabilization?.ferocity && currentHitPoints < 0 && !atNormalDeathThreshold && !suffocationPhase ? 1 : 0;
    const hitPointChange = healed + regenerated - ferocityLoss;
    if (hitPointChange !== 0) onCurrentHitPointsChange(currentHitPoints + hitPointChange, hitPointChange > 0 ? "healing" : "damage");
    if (regenerated > 0 && nonlethalDamage > 0) onNonlethalDamageChange(Math.max(0, nonlethalDamage - regenerated));
    setRoundHealingResult([
      pauseAutomaticHealing && (currentFastHealing > 0 || atDeathThresholdWhileSuppressed) ? "Resolve the normal death threshold at the table before resuming automatic healing." : "",
      !pauseAutomaticHealing && currentFastHealing > 0 ? `Fast healing restored ${healed} hit point${healed === 1 ? "" : "s"}.` : "",
      currentRegeneration > 0 && !suppressRegeneration ? `Regeneration restored ${regenerated} hit point${regenerated === 1 ? "" : "s"}.` : "",
      ferocityLoss ? "Ferocity cost 1 hit point this round." : "",
    ].filter(Boolean).join(" "));
    const expiringTemporaryHitPoints = effects.filter((effect) => effect.roundsRemaining <= 1 && effect.temporaryHitPointsGranted).reduce((maximum, effect) => Math.max(maximum, effect.temporaryHitPointsGranted ?? 0), 0);
    if (expiringTemporaryHitPoints > 0) onTemporaryHitPointsChange(Math.max(0, temporaryHitPoints - Math.min(temporaryHitPoints, expiringTemporaryHitPoints)));
    const ancestralWeaponVanishing = effects.some(({ id, roundsRemaining }) => id === ancestralWeaponReleasedId && roundsRemaining <= 1);
    onEffectsChange(effects.flatMap((effect) => {
      if (ancestralWeaponVanishing && effect.id === ancestralWeaponEffectId) return [];
      if (effect.id === giantBaiterEffectId) return changeGiantBaiter([effect], advanceGiantBaiter);
      if (isScarredCondition(effect)) return advanceScarredCondition(effect);
      if (effect.sharptoothBleed) return [{ ...effect, sharptoothBleed: { target: effect.sharptoothBleed.target } }];
      if (effect.drunkenRage) return changeDrunkenRage([effect], (state) => tickDrunkenRage(state, 1));
      if (effect.hagsEye) return advanceHagsEye(effect);
      if (effect.hoarfrost) return [advanceHoarfrost(effect, 1)];
      if (effect.deathCurse) return [advanceDeathCurse(effect)];
      if (effect.weatherControl) return advanceWeatherControl(effect, 1);
      if (effect.naturalDisaster) return advanceNaturalDisaster(effect);
      if (isSpiritPact(effect)) return advanceSpiritPact(effect, 1);
      if (isCovenantEffect(effect)) return advanceCovenantEffect(effect, 1);
      if (isEmpathicTreatment(effect)) return [advanceEmpathicTreatment(effect, 1)];
      if (breathControl?.breathingUnneeded && effect.id === breathControl?.breath?.id) return [effect];
      if (effect.untilEnded || effect.daysRemaining || effect.id === shaitanStyleId || effect.id === spiritAnimalChargeId || brineFormPaused(effect.id)) return [effect];
      if (effect.id === windStepAirborneId && windStepSustainRounds <= 1) return [];
      if (effect.startsAfterRounds) return [{ ...effect, startsAfterRounds: effect.startsAfterRounds - 1 }];
      if (effect.id.startsWith(magicalExpertiseStudyPrefix)) return [effect];
      if (effect.roundsRemaining > 1) {
        const { fortuneSpent, ...next } = effect;
        return [{ ...next, roundsRemaining: effect.roundsRemaining - 1 }];
      }
      const resumed = effect.id.startsWith(brineDragonPrefix) ? resumeBrineSurfaceTime(effect) : undefined;
      return resumed ? [resumed] : [];
    }));
    onAdvanceRound?.();
  };
  const healingEffectId = (rule: RecurringHealingRule) => `archetype-healing-${rule.id}`;
  const toggleRecurringHealing = (rule: RecurringHealingRule) => {
    const id = healingEffectId(rule);
    if (effects.some((effect) => effect.id === id)) {
      onEffectsChange(effects.filter((effect) => effect.id !== id));
      return;
    }
    onEffectsChange([...effects, {
      id,
      name: `${rule.source}: ${rule.label}`,
      target: "self",
      bonus: rule.value,
      fastHealing: rule.kind === "fastHealing" ? rule.value : undefined,
      regeneration: rule.kind === "regeneration" ? rule.value : undefined,
      description: `${rule.kind === "fastHealing" ? "Fast healing" : "Regeneration"} ${rule.value}${rule.condition ? ` ${rule.condition}` : ""}`,
      roundsRemaining: 999,
    }]);
  };
  const useWindStep = (feet: number, supported: boolean) => {
    onEffectsChange((current) => {
      const retained = current.filter(({ id }) => id !== windStepAirborneId);
      return supported ? retained : [...retained, {
        id: windStepAirborneId, name: "Wind Step airborne", target: "self", bonus: 0,
        roundsRemaining: Math.max(1, windStepSustainRounds), description: "Airborne until you land or lose support.",
      }];
    });
    recordRoll({ label: "Wind Step movement", formula: "Move action", rolls: [], total: feet,
      verdict: `Move ${feet} ft. through the air. ${supported ? "You reach a solid, level surface." : "You end this move airborne."}` });
  };
  const spendWindStepKi = (effect: "sustain" | "distance") => {
    if (!windStep?.ki?.remaining || swiftMaintenanceSpent) return;
    windStep.ki.spend(1);
    setSwiftMaintenanceSpent(true);
    const sustain = effect === "sustain";
    const effectId = sustain ? windStepSustainId : windStepDistanceId;
    onEffectsChange((current) => [
      ...current.filter(({ id }) => id !== effectId).map((active) =>
        sustain && active.id === windStepAirborneId ? { ...active, roundsRemaining: 10 } : active),
      { id: effectId, name: sustain ? "Swift Ki · Sustained Wind Step" : "Swift Ki · Wind Step distance", target: "self",
        bonus: sustain ? 0 : 20, roundsRemaining: sustain ? 10 : 1,
        description: sustain ? "Stay aloft between turns." : "+20 ft. Wind Step movement." },
    ]);
  };
  const spendMonkKi = (id: typeof monkKiDodgeId | typeof monkKiSpeedId) => {
    if (!monkKiActions?.ki.remaining || swiftMaintenanceSpent || (id === monkKiSpeedId && !monkKiActions.canIncreaseSpeed)) return;
    monkKiActions.ki.spend(1);
    setSwiftMaintenanceSpent(true);
    const dodge = id === monkKiDodgeId;
    onEffectsChange((current) => [...current.filter((effect) => effect.id !== id), {
      id, name: dodge ? "Ki dodge" : "Ki speed", target: "self", bonus: dodge ? 4 : 20, roundsRemaining: 1,
      description: dodge ? "+4 dodge bonus to AC and CMD." : "+20 ft. land speed before armor and load adjustments.",
    }]);
  };
  const prepareManeuverFocus = (id: typeof reliableManeuverId | typeof meditativeManeuverId) => {
    if (!masterFocus || swiftMaintenanceSpent) return;
    const reliable = id === reliableManeuverId;
    if (reliable && !masterFocus.ki?.remaining) return;
    if (!reliable && masterFocus.wisdomModifier === undefined) return;
    if (reliable) masterFocus.ki?.spend(1);
    setSwiftMaintenanceSpent(true);
    const bonus = reliable ? 0 : masterFocus.wisdomModifier ?? 0;
    onEffectsChange((current) => [...current.filter((effect) => effect.id !== id), {
      id, name: reliable ? "Reliable Maneuver" : "Meditative Maneuver", target: "self", bonus, roundsRemaining: 1,
      description: reliable ? "Roll twice for your next combat maneuver and keep the higher die."
        : `Add your Wisdom modifier (${bonus >= 0 ? "+" : "−"}${Math.abs(bonus)}) to your next combat maneuver.`,
    }]);
  };
  const rollManeuverCheck = (modifier: number, useFocus = true) => {
    const focus = useFocus ? activeManeuverFocus : undefined;
    const adjusted = modifier + (focus?.bonus ?? 0);
    const reliable = focus?.id === reliableManeuverId;
    const first = reliable ? rollD20Check(adjusted) : rollFortunateCheck(adjusted);
    const second = reliable ? rollD20Check(adjusted) : undefined;
    const result = second && second.natural > first.natural ? second : first;
    const rolls = second ? [first.natural, second.natural] : first.rolls;
    const formula = `${rolls.length > 1 ? "Best of 2d20" : "1d20"} ${adjusted < 0 ? "−" : "+"} ${Math.abs(adjusted)}${focus ? ` · ${focus.name}` : ""}${!second && rolls.length > 1 ? " · Fortune" : ""}`;
    if (focus) {
      setSwiftMaintenanceSpent(true);
      onEffectsChange((current) => current.filter(({ id }) => id !== focus.id));
    }
    return { result, rolls, formula };
  };
  const takeDamage = (incoming = adjustment, fromAttack = damageFromAttack, bypassPhysicalDr = false, type = damageType, nonlethal = false) => {
    let amount = !incorporeal || incorporealDamageSource === "full" ? incoming
      : incorporealDamageSource === "corporeal-magic" ? Math.floor(incoming / 2) : 0;
    if (incorporeal && amount < incoming) recordRoll({
      label: "Incorporeal defense", formula: `${incoming} incoming damage`, rolls: [], total: amount,
      verdict: amount ? `${amount} damage before other defenses.` : "The damage does not affect you.",
    });
    if (incorporeal && amount === 0 && incoming > 0) return;
    if (studentOfStone?.fortification && fromAttack && fortificationExtra > 0) {
      const check = rollDice(1, 100);
      const negated = check.total <= studentOfStone.fortification;
      const extra = Math.min(amount, fortificationExtra);
      if (negated) amount -= extra;
      recordRoll({ label: "Body of Stone fortification", formula: `1d100 · ${studentOfStone.fortification}%`, rolls: check.rolls, total: check.total,
        verdict: negated ? `Fortification negates ${extra} extra damage.` : "The extra damage applies." });
      setFortificationExtra(0);
    }
    const physicalDamage = type === "physical" || isWeaponDamageType(type);
    const trackedEnergy = type !== "physical" && type !== "other" && !isWeaponDamageType(type) ? type : undefined;
    const resistance = trackedEnergy ? energyResistances?.[trackedEnergy] ?? 0 : 0;
    const immune = trackedEnergy && energyImmunities.includes(trackedEnergy);
    const damage = immune || (ironBodyActive && type === "electricity") ? 0
      : ironBodyActive && (type === "fire" || type === "acid") ? Math.floor(amount / 2)
        : Math.max(0, amount - resistance);
    const vulnerableDamage = trackedEnergy && energyVulnerabilities.includes(trackedEnergy) ? Math.floor(damage * 1.5) : damage;
    const applicableDr = Math.max(nonlethal ? 2 * invulnerabilityReduction : 0,
      fromAttack ? Math.max(currentDamageReduction, wardDamageReduction) : ordinaryDamageReduction);
    if (fromAttack && wardApplies) onEffectsChange((current) => consumeStoneWard(current, selfStoneWardId));
    const reducedDamage = Math.max(0, vulnerableDamage - (bypassPhysicalDr || damageBypassesDamageReduction || !physicalDamage ? 0 : applicableDr));
    const remainingDamage = applyHitPointDamage(reducedDamage, {
      fromAttack,
      nonlethal,
      precision: resilientBody ? incomingPrecision : 0,
      suppressesRegeneration: damageBypassesRegeneration,
    });
    if (type === "fire" && remainingDamage > 0) onFireDamage?.();
    setDamageBypassesRegeneration(false);
    setIncomingPrecision(0);
  };
  const applyHitPointDamage = (damage: number, { fromAttack = false, nonlethal = false, precision = 0, suppressesRegeneration = false } = {}) => {
    const sourcedAbsorption = Math.min(sourcedTemporaryHp?.points ?? 0, damage);
    if (sourcedAbsorption > 0) sourcedTemporaryHp?.spend(sourcedAbsorption);
    const absorbed = Math.min(temporaryHitPoints, damage - sourcedAbsorption);
    const losesLastTemporaryHitPoint = temporaryHitPoints > 0 && absorbed >= temporaryHitPoints;
    const expiringEffects = losesLastTemporaryHitPoint
      ? effects.filter((effect) => effect.expiresWhenTemporaryHitPointsLost)
      : [];
    onTemporaryHitPointsChange(temporaryHitPoints - absorbed);
    const remainingDamage = damage - sourcedAbsorption - absorbed;
    // Regeneration heals HP on the next eligible round; it does not convert the hit.
    if (currentRegeneration > 0 && suppressesRegeneration && damage > 0) {
      onRegenerationSuppressionChange?.((current) => ({ ...current, nextRound: true }));
    }
    const convertedDamage = nonlethal ? remainingDamage : Math.min(remainingDamage, precision);
    const { nonlethalAdded, lethalOverflow } = splitNonlethalDamage({
      incoming: convertedDamage, existing: nonlethalDamage, maximumHp: maximumHitPoints,
      regenerating: regenerationWorking,
    });
    const lethalDamage = remainingDamage - convertedDamage + lethalOverflow;
    if (nonlethalAdded) onNonlethalDamageChange(Math.min(9999, nonlethalDamage + nonlethalAdded), "damage");
    if (lethalDamage) onCurrentHitPointsChange(Math.max(-9999, currentHitPoints - lethalDamage), "damage");
    if (expiringEffects.length) {
      if (fromAttack) expiringEffects.filter((effect) => effect.retaliationDamage).forEach((effect) => recordRoll({
        label: `${effect.name} retaliation`,
        formula: `${effect.retaliationDamage} ${effect.retaliationDamageType ?? "damage"} to the attacker`,
        rolls: [],
        total: effect.retaliationDamage ?? 0,
        verdict: "The attack removed the barrier's last temporary hit point, triggering retaliation.",
      }));
      onEffectsChange((current) => current.filter((effect) => !expiringEffects.some((expired) => expired.id === effect.id)));
    }
    return remainingDamage;
  };
  const takeBleedDamage = () => {
    if (!scarificationLimit || !validBleedAmount) return;
    const reduced = Math.min(bleedAmount, scarificationRemaining);
    if (reduced) onEffectsChange((current) => [...current.filter(({ id }) => id !== scarificationReductionId), {
      id: scarificationReductionId, name: "Scarification bleed reduction", target: "self",
      description: "Tracks bleed damage already ignored this round.", bonus: scarificationSpent + reduced, roundsRemaining: 1,
    }]);
    const damage = bleedAmount - reduced;
    if (damage) applyHitPointDamage(damage);
    recordRoll({ label: "Scarification bleed damage", formula: `${bleedAmount} bleed − ${reduced} ignored`, rolls: [],
      total: damage, verdict: `${damage} bleed damage before temporary HP.` });
  };
  const ignoreBleedEffect = () => {
    if (scarredRagerLevel < 15 || ignoredBleedEffect) return;
    onEffectsChange((current) => [...current, {
      id: scarificationIgnoreId, name: "Scarification bleed effect ignored", target: "self",
      description: "One bleed effect has been ignored this round.", bonus: 0, roundsRemaining: 1,
    }]);
    recordRoll({ label: "Scarification", formula: "One bleed effect this round", rolls: [], total: 0, verdict: "Bleed effect ignored for this round." });
  };
  const heal = () => onCurrentHitPointsChange(Math.min(maximumHitPoints, currentHitPoints + adjustment), "healing");
  const magicalHealingBonus = oneShotEffects("healingReceived").reduce((total, effect) => total + effect.bonus, 0);
  const applyMagicalHealing = (baseAmount: number) => {
    const amount = baseAmount + magicalHealingBonus;
    const nextHitPoints = Math.min(maximumHitPoints, currentHitPoints + amount);
    onCurrentHitPointsChange(nextHitPoints, "healing");
    onNonlethalDamageChange(Math.max(0, nonlethalDamage - amount));
    consumeOneShotEffects("healingReceived");
    return { hitPoints: Math.max(0, nextHitPoints - currentHitPoints), nonlethal: Math.min(nonlethalDamage, amount) };
  };
  const useHealingKi = (cost: 1 | 2, recipient?: string) => {
    if (unconsciousFromNonlethal || !healingKi || healingKi.ki.remaining < cost || swiftMaintenanceSpent || (cost === 2 && !healingKi.enhanced)) return;
    healingKi.ki.spend(cost);
    setSwiftMaintenanceSpent(true);
    const sides = cost === 2 ? 8 : 4;
    const modifier = cost === 2 ? healingKi.monkLevel : Math.floor(healingKi.monkLevel / 2);
    const healing = rollDice(1, sides, modifier);
    const applied = recipient === undefined ? applyMagicalHealing(healing.total) : undefined;
    recordRoll({ label: "Healing Ki", formula: `1d${sides} + ${modifier} · ${cost} ki · swift action`,
      rolls: healing.rolls, total: healing.total,
      verdict: applied ? `You recover ${applied.hitPoints} HP and remove ${applied.nonlethal} nonlethal damage.`
        : `${recipient} can recover up to ${healing.total} HP and remove the same amount of nonlethal damage.`,
    });
  };
  const grantHoneBodyWard = (kind: HoneBodyWard, recipient?: string) => {
    if (!honeBody || honeBody.ki.remaining < 1 || swiftMaintenanceSpent || (kind === "poison" && !honeBody.greater)) return;
    honeBody.ki.spend(1);
    setSwiftMaintenanceSpent(true);
    const wardId = honeBodyWardIds[kind];
    const id = recipient ? `${wardId}-${recipient.toLowerCase()}`.slice(0, 80) : wardId;
    const immunity = kind === "disease" ? "all diseases" : "poison";
    const effect: ActiveEffect = {
      id, name: kind === "disease" ? "Hone Body disease immunity" : "Greater Hone Body poison immunity",
      target: recipient ? "allies" : "self", bonus: 0, roundsRemaining: 1, daysRemaining: 1,
      description: recipient ? `${recipient} gains immunity to ${immunity}.` : `You gain immunity to ${immunity}.`,
    };
    onEffectsChange((current) => [...current.filter((existing) => existing.id !== id), effect]);
  };
  const useHoneSoul = (recipient: string, targetEffects: HoneSoulEffect[], limit: number) => {
    if (!honeSoul || dispelUsedThisRound || honeSoul.ki.remaining < 1 || !targetEffects.length) return [];
    honeSoul.ki.spend(1);
    setDispelUsedThisRound(true);
    const result = targetEffects.every(({ automatic }) => automatic) ? undefined : rollDice(1, 20, honeSoul.monkLevel);
    const ordered = [...targetEffects].sort((a, b) => b.spellLevel - a.spellLevel || b.casterLevel - a.casterLevel);
    const dispelled: number[] = [];
    const verdicts = ordered.map(({ id, name, casterLevel, curseDc, automatic }) => {
      if (dispelled.length >= limit) return `${name} remains (dispel limit reached)`;
      if (automatic) {
        dispelled.push(id);
        return `${name} dispelled (automatic success)`;
      }
      const dc = curseDc ?? 11 + casterLevel;
      if ((result?.total ?? 0) < dc) return `${name} resists (DC ${dc})`;
      dispelled.push(id);
      return `${name} dispelled (DC ${dc})`;
    });
    recordRoll({ label: "Hone Soul", formula: result ? `1d20 + ${honeSoul.monkLevel} · 1 ki · standard action` : "Automatic success · 1 ki · standard action",
      rolls: result?.rolls ?? [], total: result?.total ?? 0, verdict: `${recipient} — ${verdicts.join(" · ")}.`,
    });
    return dispelled;
  };
  const applyWholenessOfBody = (recipient?: WholenessRecipient) => {
    if (unconsciousFromNonlethal || !wholenessOfBody) return;
    const { monkLevel, spirit, dc, ki } = wholenessOfBody;
    const willBonus = recipient?.willBonus;
    const cost = willBonus === undefined ? 2 : 3;
    if (ki.remaining < cost) return;
    ki.spend(cost);
    const title = spirit ? "Wholeness of Body and Spirit" : "Wholeness of Body";
    const removesNonlethal = Math.min(monkLevel, recipient?.nonlethalDamage ?? nonlethalDamage);
    const restoresHp = spirit ? 0 : Math.min(monkLevel, Math.max(0, maximumHitPoints - currentHitPoints));
    if (!recipient) {
      if (restoresHp) onCurrentHitPointsChange(currentHitPoints + restoresHp, "healing");
      if (removesNonlethal) onNonlethalDamageChange(nonlethalDamage - removesNonlethal);
    }
    recordRoll({ label: title, formula: `${cost} ki · standard action`, rolls: [], total: spirit ? removesNonlethal : restoresHp,
      verdict: spirit ? `${recipient?.name ?? "You"} healed ${removesNonlethal} nonlethal damage.`
        : `Healed ${restoresHp} HP and ${removesNonlethal} nonlethal damage.` });
    if (!recipient || willBonus === undefined) return;
    const result = rollD20Check(willBonus);
    const saved = result.natural === 20 || (result.natural !== 1 && result.total >= dc);
    recordRoll({ label: "Pact of life Will save", formula: `1d20 ${willBonus < 0 ? "−" : "+"} ${Math.abs(willBonus)} · DC ${dc}`,
      rolls: result.rolls, total: result.total, outcome: result.outcome,
      verdict: saved ? `${recipient.name} succeeds and resists the pact.`
        : `${recipient.name} cannot directly attack you or your allies within 60 feet for ${monkLevel} days.` });
    if (!saved) {
      const id = `pact-of-life-${recipient.name.toLowerCase().slice(0, 60)}`;
      onEffectsChange((current) => [...current.filter((effect) => effect.id !== id), {
        id, name: `Pact of life · ${recipient.name}`, target: "enemy", bonus: 0, roundsRemaining: 1, daysRemaining: monkLevel,
        description: `${recipient.name} cannot directly attack you or your allies within 60 feet.`,
      }]);
    }
  };
  const breachTenetOfLife = () => {
    if (!tenetOfLife) return;
    const lostKi = Math.min(tenetOfLife.kiLoss, tenetOfLife.ki?.remaining ?? 0);
    if (lostKi) tenetOfLife.ki?.spend(lostKi);
    onEffectsChange((current) => [...current.filter(({ id }) => id !== tenetOfLifeEffectId), {
      id: tenetOfLifeEffectId, name: "Tenet of Life · Shaken", target: "self", bonus: -2, roundsRemaining: 600,
      description: "−2 on attack rolls, saving throws, skill checks and ability checks for 1 hour.",
    }]);
    recordRoll({ label: "Tenet of Life breach", formula: "Half monk level in ki, up to points remaining", rolls: [], total: lostKi,
      verdict: `Shaken for 1 hour. Lost ${lostKi} ki.` });
  };
  const recordGrappleDamage = (attack: EquipmentAttack, label: string, nonlethal = false, doubleDamage = false, damageReduction = 0) => {
    const wrastlin = maneuvers?.grappleAdjustments?.damage ?? 0;
    const bonus = attack.damageBonus + wrastlin;
    const result = /^\d+$/.test(attack.damage)
      ? { modifier: bonus, rolls: [], total: Number(attack.damage) + bonus }
      : rollDiceExpression(attack.damage, bonus);
    const modifier = result.modifier;
    const insight = attack.reckoning ? result.rolls.length : 0;
    const total = result.total + insight;
    const damage = Math.max(0, Math.max(1, total) * (doubleDamage ? 2 : 1) - damageReduction - effectiveHardness(selectedTargetHardness));
    recordRoll({
      label,
      formula: `${attack.damage}${modifier ? ` ${modifier >= 0 ? "+" : "−"} ${Math.abs(modifier)}` : ""} · ${attack.name}${doubleDamage ? " · Pinning Knockout ×2" : ""}${damageReduction ? ` · DR ${damageReduction}` : ""}`,
      rolls: result.rolls,
      total: damage,
      verdict: [insight ? `Reckoning +${insight} insight` : "", wrastlin ? `Wrastlin’ +${wrastlin} damage` : "",
        selectedTargetHardness ? `Hardness ${effectiveHardness(selectedTargetHardness)} after Hard Hitter` : "",
        nonlethal || attack.nonlethal || total < 1 ? "Nonlethal damage" : ""].filter(Boolean).join(" · ") || undefined,
    });
    return damage;
  };
  const markDisorientingGrapple = () => onEffectsChange((current) => current.some(({ id }) => id === deepwaterHoldId)
    ? current : [...current, {
      id: deepwaterHoldId, name: "Disorienting Grapple", target: "enemy", bonus: -2,
      roundsRemaining: 1, untilEnded: true, description: "The grappled opponent is sickened.",
    }]);
  const applyDeepwaterGrapple = () => {
    if (!deepwaterGrapple) return;
    markDisorientingGrapple();
    if (deepwaterGrapple.constricts) {
      const unarmed = activeAttacks.find(({ id }) => id === "unarmed-strike");
      if (unarmed) recordGrappleDamage({ ...unarmed, nonlethal: false }, "Crushing Grapple constrict damage");
    }
  };
  const addTrackedCondition = (name: string, description: string, rounds: number, {
    target = "enemy", id = `${name.toLowerCase().replaceAll(" ", "-")}-${Date.now()}-${rollSequence.current}`, heldOpponent, startsAfterRounds,
  }: { target?: "enemy" | "self"; id?: string; heldOpponent?: boolean; startsAfterRounds?: number } = {}) => {
    onEffectsChange((current) => {
      const previous = current.find((effect) => heldOpponent ? effect.heldOpponent : effect.id === id);
      return [...current.filter((effect) => effect !== previous), {
        id: previous?.id ?? id, name, target, bonus: 0, description, heldOpponent, startsAfterRounds,
        roundsRemaining: Math.max(rounds, previous?.roundsRemaining ?? 0),
      }];
    });
  };
  const transformGuardianFeline = (id: string) => {
    if (!guardianFeline || guardianFeline.form || guardianFeline.cannotTransform || felineStandardUsed || guardianFeline.ki.remaining < 2) return;
    const form = felineFormsAtLevel(guardianFeline.level).find((candidate) => candidate.id === id);
    if (!form) return;
    guardianFeline.ki.spend(2);
    setFelineStandardUsed(true);
    onEffectsChange((current) => [...current.filter(({ id }) => !id.startsWith(guardianFelinePrefix)), {
      id: guardianFelinePrefix + form.id, name: "Guardian Feline (" + form.name + ")", target: "self",
      bonus: 0, roundsRemaining: guardianFelineRounds, description: "Beast Shape " + (guardianFeline.level >= 9 ? "III" : "II"),
    }]);
  };
  const endGuardianFeline = () => {
    if (!guardianFeline?.form || guardianFeline.cannotTransform || felineStandardUsed) return;
    setFelineStandardUsed(true);
    setNaturalRiderHits([]);
    onEffectsChange((current) => current.filter(({ id }) => !id.startsWith(guardianFelinePrefix)));
  };
  const useDefensiveAid = (input: DefensiveAidInput) => {
    if (!defensiveAid?.allowedArmor || !defensiveAid.canReact || defensiveAid.remaining < 1
      || defensiveMasteryDamage || swiftReservedForNextRound || (!input.offTurn && swiftMaintenanceSpent)) return;
    defensiveAid.spend();
    if (input.offTurn) setNextSwiftReason("Defensive Aid");
    else setSwiftMaintenanceSpent(true);
    const attack = input.kind === "attack";
    const modifier = input.modifier + (attack ? 0 : 4);
    const target = attack ? input.armorClass + 4 : input.dc;
    const roll = rollD20Check(modifier);
    const success = resolveAttackRoll(roll, target).hit;
    const damage = !attack && success && defensiveAid.mastery ? input.damageOnSuccess : 0;
    if (damage > 0) setDefensiveMasteryDamage({ ally: input.ally, damage });
    recordRoll({
      label: attack ? "Defensive Aid attack" : "Defensive Aid Reflex save",
      formula: `1d20 ${modifier >= 0 ? "+" : "-"} ${Math.abs(modifier)} vs. ${attack ? "AC" : "DC"} ${target}`,
      rolls: roll.rolls, total: roll.total, outcome: roll.outcome,
      verdict: attack
        ? `The attack ${success ? "hits" : "misses"} ${input.ally}. Defensive Aid added +4 circumstance to AC.`
        : `${input.ally} ${success ? "succeeds" : "fails"}. Defensive Aid added +4 circumstance to Reflex.${damage ? ` Damage on success: ${damage}.` : ""}`,
    });
  };
  const resolveDefensiveMastery = (negate: boolean) => {
    if (!defensiveAid?.mastery || !defensiveMasteryDamage) return;
    if (negate) {
      if (!defensiveAid.ki?.remaining) return;
      defensiveAid.ki.spend(1);
    }
    const { ally, damage } = defensiveMasteryDamage;
    recordRoll({
      label: "Defensive Mastery", formula: negate ? "1 ki point · no action" : "Damage on successful save",
      rolls: [], total: negate ? 0 : damage,
      verdict: negate ? `Defensive Mastery negates ${damage} damage to ${ally}.` : `${ally} takes ${damage} damage.`,
    });
    setDefensiveMasteryDamage(undefined);
  };
  const useCalmingStrike = (input: CalmingStrikeInput) => {
    if (!calmingStrike || calmingStrike.remaining < 1 || swiftReservedForNextRound || (!input.offTurn && swiftMaintenanceSpent)) return;
    calmingStrike.spend();
    if (input.offTurn) setNextSwiftReason("Calming Strike");
    else setSwiftMaintenanceSpent(true);
    const haunt = input.kind === "haunt";
    const dc = haunt ? 10 + input.challenge : calmingStrike.dc;
    const modifier = haunt ? calmingStrike.touchModifier + meleeManeuverBonus : input.will;
    const result = rollD20Check(modifier);
    const calmed = haunt ? resolveAttackRoll(result, dc).hit
      : result.natural === 1 || (result.natural !== 20 && result.total < dc);
    const rounds = haunt ? input.rounds : 10;
    recordRoll({ label: haunt ? "Calming Strike touch attack" : "Calming Strike Will save",
      formula: `1d20 ${modifier >= 0 ? "+" : "−"} ${Math.abs(modifier)} · immediate action`,
      rolls: result.rolls, total: result.total, outcome: result.outcome,
      verdict: calmed ? `${input.name} is calmed for ${rounds} round${rounds === 1 ? "" : "s"}.`
        : haunt ? `Miss against touch AC ${dc}.` : `${input.name} succeeds against DC ${dc}.`,
    });
    if (calmed) {
      const effectId = haunt ? calmingHauntEffectPrefix : "soul-shepherd-undead-";
      addTrackedCondition(`Calming Strike · ${input.name}`,
        "The target can defend itself and must suspend hostile and destructive actions. Aggression against it or damage ends the effect.", rounds,
        { id: `${effectId}${input.name.toLowerCase()}`.slice(0, 80) });
    }
  };
  const useSpiritSense = () => {
    if (!spiritSense || spiritSense.ki.remaining < 1 || swiftMaintenanceSpent) return;
    spiritSense.ki.spend(1);
    setSwiftMaintenanceSpent(true);
    addTrackedCondition("Spirit Sense", "Locate and distinguish living things and undead within 30 ft. as with blindsight.", spiritSense.rounds,
      { target: "self", id: spiritSenseEffectId });
  };
  const useSoulJudgment = ({ prisoner, rating, boost, ownSpell }: SoulJudgmentInput) => {
    if (!soulJudgment || dispelUsedThisRound || soulJudgment.ki.remaining < (boost ? 2 : 1)) return;
    soulJudgment.ki.spend(boost ? 2 : 1);
    setDispelUsedThisRound(true);
    const fateBonus = oneShotEffects("casterLevelChecks").reduce((total, effect) => total + effect.bonus, 0);
    const modifier = soulJudgment.monkLevel + (boost ? 4 : 0) + fateBonus;
    const dc = 11 + rating;
    const result = ownSpell ? undefined : rollDice(1, 20, modifier);
    const freed = ownSpell || (result?.total ?? 0) >= dc;
    recordRoll({ label: "Yamaraj's Judgment",
      formula: ownSpell ? "Automatic success · 1 ki · standard action"
        : `1d20 + ${soulJudgment.monkLevel}${boost ? " + 4" : ""}${fateBonus ? ` + ${fateBonus} fate` : ""} · ${boost ? 2 : 1} ki · standard action`,
      rolls: result?.rolls ?? [], total: result?.total ?? 0,
      verdict: freed ? `${prisoner} is freed${ownSpell ? " automatically" : ` (DC ${dc})`}.`
        : `${prisoner} remains imprisoned (DC ${dc}).`,
    });
    if (result) consumeOneShotEffects("casterLevelChecks");
  };
  const unlinkWhirlingHold = (targetDead = false) => {
    if (whirlingHoldActive) onEffectsChange((current) => current.flatMap((effect) =>
      effect.heldOpponent ? targetDead ? [] : [{ ...effect, heldOpponent: undefined }] : [effect]));
  };
  const endJointLock = (targetDead = false) => {
    if (!jointLockFatigueRounds) return;
    onJointLockChange?.(undefined);
    if (targetDead) return;
    const description = `The target is fatigued for ${jointLockFatigueRounds} rounds.`;
    addTrackedCondition("Joint Lock fatigue", "The target is fatigued.", jointLockFatigueRounds);
    recordRoll({ label: "Joint Lock ended", formula: "Grapple ended", rolls: [], total: jointLockFatigueRounds, verdict: description });
  };
  const releaseGrapple = (targetDead = false) => {
    if (targetDead && deepwaterGrapple) onEffectsChange((current) => current.filter(({ id }) => id !== deepwaterHoldId));
    endJointLock(targetDead);
    unlinkWhirlingHold(targetDead);
    setCounterThrowStatus((current) => current === "follow-up" ? "spent" : current);
    setGrabReady(false);
    setGrappleStartedThisRound(false);
    setRapidGrapplerReady(false);
    setHazardEscapePending(false);
    setStunningPinReady(false);
    setNeckbreakerReady(false);
    onGrabHoldChange?.(undefined);
    onGrappleConditionChange?.("none");
  };
  const restoreBrokenWood = (item: { id?: string; name: string }) => {
    if (!treetop?.ki.remaining) return;
    treetop.ki.spend(1);
    const id = item.id ? woodAffinityItemPrefix + item.id : `treetop-wood-other-${item.name.toLowerCase()}`.slice(0, 80);
    addTrackedCondition(`Wood Affinity · ${item.name}`, "Treat this wooden object as intact until the effect expires.", 10, { id, target: "self" });
  };
  const activateStoneProtection = (protection: StoneBypass | "tremorsense") => {
    if (!studentOfStone?.ki?.remaining || swiftMaintenanceSpent) return;
    const reduction = protection === "chaotic" ? studentOfStone.chaoticDr : protection === "magic" && studentOfStone.bones ? 2 : 0;
    const sense = protection === "tremorsense" ? studentOfStone.tremorsense : 0;
    if (!reduction && !sense) return;
    studentOfStone.ki.spend(1);
    setSwiftMaintenanceSpent(true);
    const id = sense ? soulOfStoneId : protection === "magic" ? bonesOfStoneMagicId : bonesOfStoneChaoticId;
    const effect: ActiveEffect = sense
      ? { id, name: "Soul of Stone", target: "self", bonus: 0, roundsRemaining: 1, description: `Sense ground contact within ${sense} ft.` }
      : { id, name: "Bones of Stone", target: "damageReduction", bonus: reduction, roundsRemaining: 1, description: `DR ${reduction}/${protection}` };
    onEffectsChange((current) => [...current.filter((item) => item.id !== id), effect]);
  };
  const confirmIncomingStoneCritical = (modifier: number, dc: number) => {
    const check = rollD20Check(modifier);
    const confirmed = resolveAttackRoll(check, dc).hit;
    recordRoll({ label: "Hard as Stone confirmation", formula: `1d20 ${modifier >= 0 ? "+" : "−"} ${Math.abs(modifier)} · AC ${dc}`,
      rolls: check.rolls, total: check.total, outcome: check.outcome,
      verdict: confirmed ? "The opponent confirms the critical." : "The attack remains an ordinary hit." });
  };
  const enterShaitanStyle = () => {
    if (!shaitan?.style || shaitanStyleActive || swiftMaintenanceSpent) return;
    setSwiftMaintenanceSpent(true);
    addTrackedCondition("Shaitan Style", "Acid Elemental Fist rolls add your Wisdom bonus and deal acid damage on a miss.",
      1, { id: shaitanStyleId, target: "self" });
  };
  const endShaitanStyle = () => onEffectsChange((current) => current.filter(({ id }) => id !== shaitanStyleId));
  const shaitanReflex = (target: ShaitanTarget, dc: number, ability: string) => {
    const save = rollD20Check(target.reflex);
    const success = save.natural === 20 || (save.natural !== 1 && save.total >= dc);
    const verdict = success ? `${target.name} succeeds against DC ${dc}.` : `${target.name} is staggered for 1 round (DC ${dc}).`;
    recordRoll({ label: `${ability} Reflex save`, formula: `1d20 ${target.reflex >= 0 ? "+" : "−"} ${Math.abs(target.reflex)}`,
      rolls: save.rolls, total: save.total, outcome: save.outcome, verdict });
    if (!success) addTrackedCondition(`${ability} staggered · ${target.name}`, `${target.name} is staggered.`, 1,
      { id: `shaitan-staggered-${target.name.toLowerCase()}`.slice(0, 80) });
    return success;
  };
  const useShaitanEarthblast = (targets: ShaitanTarget[]) => {
    const strike = activeAttacks.find(({ id }) => id === "unarmed-strike");
    if (!shaitan?.earthblast || !shaitanStyleActive || !elementalFist || elementalFist.remaining < 2
      || earthblastUsed || grappleCondition === "pinned" || !strike || !targets.length) return;
    elementalFist.spend(2);
    setEarthblastUsed(true);
    const unarmed = rollDiceExpression(strike.damage, strike.damageBonus);
    const acid = rollDice(1, 6, shaitan.wisdomBonus);
    const total = Math.max(1, unarmed.total) + acid.total;
    const outcomes = targets.map((target) => {
      const saved = shaitanReflex(target, shaitan.dc, "Shaitan Earthblast");
      const damage = Math.max(0, (saved ? Math.floor(total / 2) : total) - target.resistance);
      return `${target.name} takes ${damage} acid damage${saved ? "" : " and is staggered"}.`;
    });
    recordRoll({ label: "Shaitan Earthblast", formula: `Unarmed strike + 1d6 + ${shaitan.wisdomBonus} acid · standard action`,
      rolls: [...unarmed.rolls, ...acid.rolls], total, verdict: outcomes.join(" ") });
  };
  const startWoodLunge = () => {
    if (!canStartWoodLunge || !treetop?.ki.remaining) return;
    treetop.ki.spend(1);
    onEffectsChange((current) => [...current,
      { id: woodLungePenaltyId, name: "Wood Affinity Lunge AC penalty", target: "armorClass", bonus: -2, roundsRemaining: 1,
        description: "−2 AC until your next turn." },
      { id: woodLungeReachId, name: "Wood Affinity Lunge reach", target: "self", bonus: 0, roundsRemaining: 1,
        description: "+5 ft. reach with wooden and wood-hafted melee weapons until the end of your turn." },
    ]);
  };
  const activateTreetopFreedom = () => {
    if (!treetop?.canUseFreedom || !treetop.ki.remaining || swiftMaintenanceSpent) return;
    treetop.ki.spend(1);
    setSwiftMaintenanceSpent(true);
    addTrackedCondition("Treetop Freedom of Movement", "Move and attack normally through magical restraints and underwater. Attempts to grapple you fail, and your grapple or pin escape checks succeed.", 1,
      { id: treetopFreedomEffectId, target: "self" });
  };
  const escapeWithFreedom = (escapeArtist = false) => {
    recordRoll({ label: escapeArtist ? "Escape Artist check" : "Grapple escape", formula: "Freedom of Movement",
      rolls: [], total: 0, verdict: "You automatically escape the grapple or pin." });
    releaseGrapple();
  };
  const rollManeuver = ({ id, name, modifier, targetDefense, weapon, grappleAction, escapeArtist, takeControl, damageWeapon, nonlethalGrappleDamage, strangleDice, targetFortitude, pinningKnockout, pinningRend, grabKiCost, grabWithOneLimb, grappleBlockedByFreedom, maintenanceTiming, hazardousLanding, chokeholdConstitution, savageSlamSolidLanding, jointLockPainImmune, counterThrowSlam, overheadFlipFortitude, savageLeapMove, savageLeapFearImmune, slamDamageReduction, whirlingHoldImmune, flurryManeuver, hurricanePunch: hurricaneManeuver, masterAction, sunderHardness, whirlwindTargets, dirtyTrick }: ManeuverRollInput) => {
    if (hatefulAttackRestriction && grappleAction !== "escape") return;
    if (spiralingChargeSpent || conditionActionRestriction) return;
    const standardManeuver = !counterThrowSlam && !flurryManeuver && !hurricaneManeuver && grappleAction !== "counter-throw"
      && maintenanceTiming !== "swift" && maintenanceTiming !== "move";
    if (((drunkenDrinkSpent || constructHidingActivationSpent) && standardManeuver) || (moveActionSpent && maintenanceTiming === "move")) return;
    if (spiralingCharge || ((drunkenRage || constructHiding) && standardManeuver)) setChargeTurnUsed(true);
    if (grappleAction === "escape" && treetopFreedomActive) {
      escapeWithFreedom(escapeArtist);
      return;
    }
    const usesFinisher = grappleAction === "sleeper-hold" || grappleAction === "neckbreaker";
    const sleeperHold = grappleAction === "sleeper-hold" ? maneuvers?.sleeperHold : undefined;
    const neckbreaker = grappleAction === "neckbreaker" ? maneuvers?.neckbreaker : undefined;
    const finisher = sleeperHold ?? neckbreaker;
    if (usesFinisher && (!finisher || grappleCondition !== "pinning" || (sleeperHold?.remaining ?? 1) < 1 || targetFortitude === undefined)) return;
    const usingCounterThrow = grappleAction === "counter-throw";
    if (usingCounterThrow && (!maneuvers?.counterThrow || counterThrowStatus !== "readied" || grappleCondition !== "none" || grabHold)) return;
    if (counterThrowSlam) {
      if (!maneuvers?.counterThrow || counterThrowStatus !== "follow-up"
        || (counterThrowSlam === "own-turn" ? swiftMaintenanceSpent : swiftReservedForNextRound)) return;
      if (counterThrowSlam === "own-turn") setSwiftMaintenanceSpent(true);
      else setNextSwiftReason("Savage Slam");
    }
    if (maintenanceTiming === "swift") {
      if (!rapidGrapplerReady || swiftMaintenanceSpent) return;
      setRapidGrapplerReady(false);
      setSwiftMaintenanceSpent(true);
    }
    const usingGrab = grappleAction === "grab";
    const usingChokehold = grappleAction === "chokehold";
    const usingSavageSlam = grappleAction === "savage-slam";
    const usingJointLock = grappleAction === "joint-lock";
    const usingWhirlingHold = grappleAction === "whirling-hold";
    const whirlingRounds = usingWhirlingHold && !whirlingHoldImmune ? maneuvers?.whirlingHoldRounds ?? 0 : 0;
    const maintaining = grappleAction && !["start", "grab", "escape", "savage-slam", "counter-throw"].includes(grappleAction);
    const endsHoldOnFailure = maintaining && (chokehold || jointLockFatigueRounds || whirlingHoldActive);
    if (usingGrab) {
      if (!grabReady || !grabKiCost || !maneuvers?.tetoriGrab || maneuvers.tetoriGrab.remaining < grabKiCost) return;
      maneuvers.tetoriGrab.spend(grabKiCost);
    }
    setGrabReady(false);
    setDramaticSlamReady(false);
    setCounterThrowStatus((current) => current === "available" ? current : "spent");
    setNeckbreakerReady(false);
    setHazardEscapePending(false);
    sleeperHold?.spend();
    if (grappleBlockedByFreedom) {
      if (endsHoldOnFailure) releaseGrapple();
      recordRoll({ label: `${name} maneuver`, formula: "Automatic failure", rolls: [], total: 0,
        verdict: `The opponent’s Freedom of Movement prevents this grapple.${usingCounterThrow ? " The triggering attack proceeds." : ""}` });
      return;
    }
    if (whirlwindTargets?.length && !masterFlurry?.whirlwind?.remaining) return;
    if (constructHiding?.active && (grappleAction !== "escape" || takeControl)) constructHiding.onEnd();
    if (treetop?.canLunge && !escapeArtist) treetop.onAttack();
    const { result, rolls, formula } = rollManeuverCheck(modifier + useSpeakerRollBonus(escapeArtist ? "skill" : "attack"), !escapeArtist);
    if (whirlwindTargets?.length) {
      masterFlurry?.whirlwind?.spend();
      const maximumTripSize = maneuvers?.trip?.largestTarget ?? "colossal";
      const results = whirlwindTargets.map((target) => {
        const targetName = target.name.trim();
        const tooLarge = id === "trip" && creatureSizes.indexOf(target.size) > creatureSizes.indexOf(maximumTripSize);
        if (target.immune || tooLarge) return { success: false, description: `${targetName} is ${tooLarge ? "too large to trip" : "immune"}.` };
        const cmd = target.cmd + (id === "trip" ? 2 * Math.max(0, target.legs - 2) : 0);
        const { success, consequence } = resolveCombatManeuver(result, cmd, id, {
          armed: Boolean(weapon && weapon.id !== "unarmed-strike"),
          greaterDirtyTrick: maneuvers?.featIds.has("greater-dirty-trick"),
        });
        const itemDamage = success && id === "sunder" && weapon
          ? Math.max(0, Math.max(1, rollDiceExpression(weapon.damage, weapon.damageBonus).total) - effectiveHardness(target.hardness)) : undefined;
        const outcome = itemDamage !== undefined ? `${itemDamage} item damage after hardness.` : consequence;
        const opportunities = success && id === "trip" && maneuvers?.featIds.has("greater-trip") ? " The target provokes attacks of opportunity." : "";
        return { success, description: `${targetName} ${success ? "is affected" : "resists"} (CMD ${cmd}).${outcome ? " " + outcome : ""}${opportunities}` };
      });
      if (id === "grapple" && results.some(({ success }) => success)) onGrappleConditionChange?.("grappled");
      recordRoll({ label: `Whirlwind ${name} maneuver`, formula: `${formula} · 1 check · full-round action`, rolls, total: result.total,
        outcome: result.outcome, verdict: results.map(({ description }) => description).join(" ") });
      return;
    }
    const { success, consequence, dirtyTrick: trickResult } = resolveCombatManeuver(result, targetDefense, id, {
      grappleAction: usesFinisher || usingSavageSlam || usingJointLock || usingWhirlingHold ? "maintain" : usingGrab || usingCounterThrow ? "start" : usingChokehold ? "pin" : grappleAction,
      escapeArtist,
      takeControl,
      armed: Boolean(weapon && weapon.id !== "unarmed-strike"),
      greaterDirtyTrick: maneuvers?.featIds.has("greater-dirty-trick"),
      hurricanePunch: hurricaneManeuver,
    });
    let grappleResult = success && id === "trip" && maneuvers?.featIds.has("greater-trip")
      ? `${consequence} The target provokes attacks of opportunity.` : consequence;
    if (dirtyTrick && trickResult) {
      const { target, conditions } = dirtyTrick;
      const { rounds, removal } = trickResult;
      const updated = conditions.map((condition): ActiveEffect => ({
        id: `dirty-trick:${condition}:${target.toLowerCase()}`,
        name: `Dirty trick · ${target} · ${condition}`,
        target: "enemy",
        bonus: 0,
        roundsRemaining: rounds,
        description: `Remove with a ${removal} action.`,
      }));
      onEffectsChange((current) => [
        ...current.filter((effect) => !updated.some(({ id }) => id === effect.id)),
        ...updated.map((effect) => current.find(({ id, roundsRemaining }) =>
          id === effect.id && roundsRemaining >= effect.roundsRemaining) ?? effect),
      ]);
      grappleResult = `${target} gains ${conditions.join(", ")} for ${rounds} round${rounds === 1 ? "" : "s"}. Each condition takes a separate ${removal} action to remove.`;
    }
    if (success && hurricaneManeuver && maneuvers?.featIds.has("greater-bull-rush")) {
      grappleResult = `${consequence} The target’s movement provokes attacks of opportunity from your allies.`;
    }
    if (usingCounterThrow) {
      grappleResult = success ? "You grapple the attacker and negate the triggering attack." : "The triggering attack proceeds.";
    } else if (success && usingSavageSlam) {
      const margin = result.total - targetDefense;
      const range = (maneuvers?.savageTossLevel ?? 0) >= 4 && margin >= 5 ? 5 + 5 * Math.floor(margin / 5) : 5;
      grappleResult = `You release the grapple. The target falls prone in an open square ${range === 5 ? "adjacent to you" : `up to ${range} ft. away`}.`;
      if (savageLeapMove && maneuvers) {
        grappleResult = `Move up to ${Math.floor(maneuvers.landSpeed / 2)} ft. with the target before releasing. You provoke attacks of opportunity from this movement. ${grappleResult}`;
      }
    } else if (success && usingChokehold) {
      grappleResult = chokeholdConstitution === undefined ? "The target is pinned and immune to chokehold effects."
        : "The target is pinned in a chokehold and cannot breathe or speak.";
    } else if (success && usingJointLock) {
      grappleResult = jointLockPainImmune ? "The hold continues. The target is immune to Joint Lock’s pain effect."
        : "The target is sickened while you maintain the grapple.";
    } else if (success && usingWhirlingHold) {
      grappleResult = `The hold continues. Place the target in an adjacent square.${whirlingRounds > 0
        ? ` The target is sickened for ${whirlingRounds} round${whirlingRounds === 1 ? "" : "s"}.` : ""}`;
    } else if (success && usingGrab && grabWithOneLimb) {
      grappleResult = "The target is grappled. You hold it with one limb.";
    } else if (success && grappleAction === "move" && maneuvers) {
      grappleResult = `The hold continues. Move up to ${Math.floor(maneuvers.landSpeed / 2)} ft. and place the opponent adjacent to you.${hazardousLanding ? " The opponent gets a free escape attempt with a +4 bonus." : ""}`;
    }
    recordRoll({
      label: `${name}${escapeArtist ? " check" : " maneuver"}`,
      formula: `${formula}${weapon ? " · " + weapon.name : ""}${counterThrowSlam ? " · immediate action" : hurricaneManeuver ? " · swift action" : maintenanceTiming && maintenanceTiming !== "standard" ? ` · ${maintenanceTiming} action` : ""}${flurryManeuver ? ` · Flurry strike ${flurryManeuver.strike}` : ""}${masterAction ? ` · ${masterAction.label}` : ""}`,
      rolls,
      total: result.total,
      outcome: escapeArtist ? undefined : result.outcome,
      verdict: `${success ? "Success" : "Failure"} against CMD ${targetDefense}${grappleResult ? " · " + grappleResult : ""}`,
    });
    const itemHardness = flurryManeuver?.hardness ?? masterAction?.hardness ?? sunderHardness;
    if (success && id === "sunder" && itemHardness !== undefined && weapon) {
      const damage = rollDiceExpression(weapon.damage, weapon.damageBonus);
      recordRoll({
        label: flurryManeuver ? "Flurry sunder damage" : masterAction ? "Maneuver Master sunder damage" : "Sunder damage",
        formula: `${weapon.damage} · ${weapon.name} · hardness ${effectiveHardness(itemHardness)}`,
        rolls: damage.rolls,
        total: Math.max(0, Math.max(1, damage.total) - effectiveHardness(itemHardness)),
        verdict: "Damage to the targeted item.",
      });
    }
    if (!success && endsHoldOnFailure) releaseGrapple();
    if (success && grappleAction) {
      if (grappleAction !== "escape" || takeControl) applyDeepwaterGrapple();
      if (usingSavageSlam) {
        const unarmedStrike = activeAttacks.find(({ id }) => id === "unarmed-strike");
        const damage = savageSlamSolidLanding && unarmedStrike ? recordGrappleDamage(unarmedStrike, "Savage Slam damage", false, false, slamDamageReduction) : 0;
        if (maneuvers?.featIds.has("savage-leap") && damage > 0 && !savageLeapFearImmune) {
          addTrackedCondition("Savage Leap shaken", "The target is shaken.", 1);
        }
        if (savageLeapMove && !ignoresFlatFooted) {
          addTrackedCondition("Savage Leap flat-footed", "You are flat-footed until your next turn.", 1, { target: "self", id: savageLeapFlatFootedId });
        }
        if (overheadFlipFortitude !== undefined && maneuvers) {
          const dc = 10 + (maneuvers.baseAttackBonus ?? 0);
          const save = rollD20Check(overheadFlipFortitude);
          const saved = save.natural === 20 || (save.natural !== 1 && save.total >= dc);
          recordRoll({
            label: "Overhead Flip Fortitude save",
            formula: `1d20 ${overheadFlipFortitude < 0 ? "−" : "+"} ${Math.abs(overheadFlipFortitude)}`,
            rolls: save.rolls, total: save.total, outcome: save.outcome,
            verdict: saved ? `Success against DC ${dc}` : `Failure against DC ${dc} · The target is staggered for 1 round.`,
          });
          if (!saved) addTrackedCondition("Overhead Flip staggered", "The target is staggered.", 1);
        }
        releaseGrapple();
        if (maneuvers?.featIds.has("dramatic-slam") && !counterThrowSlam && !swiftMaintenanceSpent) setDramaticSlamReady(true);
        return;
      }
      if (grappleAction !== "escape" && !finisher) setNeckbreakerReady(true);
      if (usingGrab || usingCounterThrow || grappleAction === "start" || takeControl) setGrappleStartedThisRound(true);
      if (usingJointLock && !jointLockPainImmune && maneuvers?.jointLockLevel) onJointLockChange?.(maneuvers.jointLockLevel);
      if (whirlingRounds > 0) addTrackedCondition("Whirling Hold sickened", "The target is sickened.", whirlingRounds, { heldOpponent: true });
      if (grappleAction === "move" && hazardousLanding) setHazardEscapePending(true);
      if (maintenanceTiming === "move" && maneuvers?.featIds.has("rapid-grappler") && !swiftMaintenanceSpent) setRapidGrapplerReady(true);
      if (finisher && targetFortitude !== undefined) {
        const save = rollD20Check(targetFortitude);
        const saved = save.natural === 20 || (save.natural !== 1 && save.total >= finisher.dc);
        const duration = sleeperHold && !saved ? rollDice(1, 6).total : 0;
        const verdict = saved ? `Success against DC ${finisher.dc}${neckbreaker ? " · The target takes grapple damage." : ""}`
          : `Failure against DC ${finisher.dc} · ${neckbreaker ? "The target dies."
            : `Unconscious for ${duration} round${duration === 1 ? "" : "s"}. The target can retry the save each turn as a full-round action.`}`;
        recordRoll({
          label: `${name} Fortitude save`,
          formula: `1d20 ${targetFortitude < 0 ? "−" : "+"} ${Math.abs(targetFortitude)}`,
          rolls: save.rolls, total: save.total, outcome: save.outcome,
          verdict,
        });
        if (sleeperHold) return;
        if (!saved) {
          releaseGrapple(true);
          return;
        }
      }
      if (usingGrab) {
        endJointLock();
        unlinkWhirlingHold();
        setStunningPinReady(false);
        setRapidGrapplerReady(false);
        onGrabHoldChange?.(grabWithOneLimb ? "one-limb" : "normal");
        onGrappleConditionChange?.(grabWithOneLimb ? "none" : "grappled");
      } else if (grappleAction === "escape") {
        endJointLock();
        unlinkWhirlingHold();
        setStunningPinReady(false);
        setRapidGrapplerReady(false);
        onGrabHoldChange?.(undefined);
        onGrappleConditionChange?.(takeControl ? "grappled" : "none");
      } else if (grappleAction === "start" || usingCounterThrow) {
        endJointLock();
        unlinkWhirlingHold();
        setStunningPinReady(false);
        setRapidGrapplerReady(false);
        onGrabHoldChange?.(undefined);
        onGrappleConditionChange?.("grappled");
        if (usingCounterThrow) setCounterThrowStatus("follow-up");
      } else if (grappleAction === "pin" || usingChokehold) {
        setStunningPinReady(grappleCondition === "grappled" || grappleCondition === "pinning" || Boolean(grabHold));
        onGrappleConditionChange?.("pinning");
        if (usingChokehold && chokeholdConstitution !== undefined) {
          onChokeholdChange?.({ constitution: chokeholdConstitution, breathRemaining: 2 * chokeholdConstitution, checkDc: 10 });
        }
      } else if (!neckbreaker && !(maintaining && chokehold)) {
        setStunningPinReady(false);
        onGrappleConditionChange?.(grabAvoidsGrappledCondition(grabHold) ? "none" : "grappled");
      }

      if (damageWeapon) {
        recordGrappleDamage(damageWeapon, neckbreaker ? "Neckbreaker damage" : "Grapple damage", nonlethalGrappleDamage, pinningKnockout);
        if (pinningRend) {
          const bleed = rollDiceExpression(damageWeapon.damage);
          recordRoll({ label: "Pinning Rend bleed", formula: damageWeapon.damage, rolls: bleed.rolls,
            total: bleed.total, verdict: "Bleed damage at the start of the target’s turn." });
        }
      }
      if (strangleDice) {
        const damage = rollDice(strangleDice, 6);
        const wrastlin = maneuvers?.grappleAdjustments?.damage ?? 0;
        recordRoll({ label: "Strangle damage", formula: `${strangleDice}d6 precision${wrastlin ? ` + ${wrastlin} Wrastlin’` : ""}`, rolls: damage.rolls,
          total: damage.total + wrastlin, verdict: nonlethalGrappleDamage ? "Nonlethal damage" : undefined });
      }
      if (grappleAction !== "escape" || takeControl) {
        if (plantGrabActive) recordPlantConstrict();
        else if (symbiosisConstrict) recordGrappleDamage(symbiosisConstrict, "Symbiosis constrict damage");
        else if (maneuvers?.grappleAdjustments?.constrict) {
          const unarmedStrike = activeAttacks.find(({ id }) => id === "unarmed-strike");
          if (unarmedStrike) recordGrappleDamage(unarmedStrike, "Tetori constrict damage");
        }
      }
    }
  };
  const rollAttack = (attack: EquipmentAttack, options: AttackOptions = {}) => {
    const { felineCharge, flurryStrike, defenseReaction, spiralingChargeDistance } = options;
    const charging = felineCharge || spiralingChargeDistance !== undefined;
    const reactiveAttack = defenseReaction || options.counterMissChance !== undefined;
    if (concealedRewind || conditionActionRestriction || hatefulAttackRestriction
      || (lockjawHolding && attack.id === lockjaw?.attackId) || improperThrowDistance(attack)
      || ((spiralingChargeSpent || drunkenDrinkSpent || constructHidingActivationSpent) && !reactiveAttack) || (!charging && outOfMeleeReach(attack))) return;
    if ((spiralingCharge || drunkenRage || constructHiding) && !reactiveAttack) setChargeTurnUsed(true);
    if (constructHiding?.active) constructHiding.onEnd();
    if (drunkenRage?.raging && drunkenSwing && drunkenSwing.bonus > 0 && attack.range === undefined) {
      if (!attack.broken) {
        const critical = drunkenSwingCritical(attack.critical, drunkenSwing.bonus,
          attack.criticalMinimumBeforeExpansion, drunkenSwing.drunkenSwingDoubled);
        attack = { ...attack, critical };
        options = { ...options, drunkenSwingProfile: critical };
      }
      onEffectsChange((current) => current.map((effect) => effect.id === drunkenSwingId ? {
        ...effect, bonus: 0, description: "Drunken Swing was used this turn.",
      } : effect));
    }
    if (ghostwalkActive) onEffectsChange((current) => current.filter(({ id }) => id !== ghostwalkEffectId));
    if (treetop?.canLunge) treetop.onAttack();
    const fistEnergy = attack.id === "unarmed-strike" && preparedElementalFist && elementalFist
      && !elementalFist.spentThisRound && elementalFist.remaining > 0
      ? elementalFist.acidOnly ? "acid" : preparedElementalFist.energy : undefined;
    if (fistEnergy) {
      elementalFist?.spend(1);
      setPreparedElementalFist(undefined);
    }
    setDramaticSlamReady(false);
    setCounterThrowStatus((current) => current === "available" ? current : "spent");
    setNeckbreakerReady(false);
    const rangePenalty = attack.id.startsWith(improvisedWeaponPrefix) && attack.range
      ? 2 * Math.max(0, Math.ceil(targetDistance / attack.range) - 1) : 0;
    const attackModifier = attack.attack - rangePenalty + favoredEnemyBonus + (flurryStrike?.attackAdjustment ?? 0) + (charging ? 2 : 0)
      + (ghostwalkActive && !opponentSeesGhostwalk ? 2 : 0) + useSpeakerRollBonus("attack", attack.insightAttackBonus);
    const resolve = (result: ReturnType<typeof rollD20Check>) => resolveRolledAttack(attack, options, attackModifier, result, fistEnergy);
    if (fortuneReady) return resolve(rollFortunateCheck(attackModifier));
    if (!defenseReaction && concealRewindRoll(`${attack.name} attack`, attackModifier, resolve)) return;
    return resolve(rollD20Check(attackModifier));
  };
  const resolveRolledAttack = (attack: EquipmentAttack, { counterMissChance, stunningAttempt, palmAttempt, flurryStrike,
    defenseReaction, opportunityLabel, felineCharge, fullAttackNumber, spiralingChargeDistance, drunkenSwingProfile }: AttackOptions, attackModifier: number,
    result: ReturnType<typeof rollD20Check>, fistEnergy: FistEnergy | undefined) => {
    const flatFootedAc = Number(improvisedFlatFootedAc);
    const applyCatchOffGuard = improvised?.catchOffGuard && improvisedUnarmedTarget && attack.range === undefined
      && attack.id.startsWith(improvisedWeaponPrefix) && Number.isSafeInteger(flatFootedAc) && flatFootedAc >= 1 && flatFootedAc <= 999;
    const attackTargetAc = applyCatchOffGuard ? Math.max(1, targetArmorClass + flatFootedAc - baseTargetArmorClass) : targetArmorClass;
    const resolution = resolveAttackRoll(result, attackTargetAc, attack.critical);
    const vision = attackConcealment(attack, spiralingChargeDistance);
    const missChance = Math.max(vision.missChance, counterMissChance ?? 0);
    const firstConcealmentRoll = resolution.hit && missChance ? rollDice(1, 100).total : undefined;
    const rerolledConcealment = firstConcealmentRoll !== undefined && firstConcealmentRoll <= missChance
      && vision.reroll && vision.missChance >= (counterMissChance ?? 0);
    const concealment = rerolledConcealment ? rollDice(1, 100).total : firstConcealmentRoll;
    const concealmentMiss = concealment !== undefined && concealment <= missChance;
    const hit = resolution.hit && !concealmentMiss;
    const criticalThreat = hit && resolution.criticalThreat;
    const ghostTouch = attack.id === "unarmed-strike" && ghostTouchGrappleDc !== undefined;
    const incorporealHit = ghostTouch && incorporealOpponent && hit;
    setGrabReady(Boolean(maneuvers?.tetoriGrab && attack.id === "unarmed-strike" && hit && !incorporealHit));
    const automatic = criticalThreat && attack.automaticallyConfirmsCriticals;
    const verdict = concealmentMiss ? `Miss from concealment (rolled ${concealment} against ${missChance}%)` : automatic
      ? `Critical confirmed automatically (×${resolution.criticalMultiplier} damage) against AC ${attackTargetAc}`
      : criticalThreat
        ? `Critical threat against AC ${attackTargetAc}`
        : `${hit ? "Hit" : "Miss"} against AC ${attackTargetAc}`;
    recordRoll({
      label: fullAttackNumber ? `Full attack ${fullAttackNumber} · ${attack.name} attack`
        : spiralingChargeDistance !== undefined ? `Spiraling Charge · ${attack.name} attack`
        : flurryStrike ? `Flurry attack ${flurryStrike.number} · ${attack.name}`
        : palmAttempt ? `${palmAttempt.name} attack`
        : stunningAttempt ? `${stunningAttemptName(stunningAttempt)} attack`
          : defenseReaction ? opportunityLabel ?? "Maneuver Defense opportunity attack"
            : counterMissChance === undefined ? `${attack.name} attack` : "Counter-Grapple attack",
      formula: [
        `${result.rolls.length > 1 ? "Best of 2d20 (Fortune)" : "1d20"} ${attackModifier >= 0 ? "+" : "−"} ${Math.abs(attackModifier)}`,
        counterMissChance === undefined ? undefined : attack.name,
        defenseReaction ? attack.name : undefined,
        verdict,
        favoredEnemyBonus ? `Favored enemy +${favoredEnemyBonus}` : undefined,
        applyCatchOffGuard ? "Catch Off-Guard" : undefined,
        titanHunting && attack.range === undefined ? "Big Game Hunter +1" : undefined,
        packTactics && attack.range === undefined ? "Pack Tactics +4" : undefined,
        flurryStrike && stunningAttempt ? stunningAttemptName(stunningAttempt) : undefined,
        flurryStrike ? palmAttempt?.name : undefined,
        fistEnergy ? `Elemental Fist (${fistEnergy})` : undefined,
        attack.nonlethal ? "Nonlethal attack" : undefined,
        drunkenSwingProfile ? `Drunken Swing (${drunkenSwingProfile})` : undefined,
        felineCharge ? "Pounce (+2 charge)" : undefined,
        spiralingChargeDistance !== undefined ? "Spiraling Charge (+2 charge)" : undefined,
        rerolledConcealment ? `Blind-Fight reroll ${firstConcealmentRoll} → ${concealment} against ${missChance}%` : undefined,
        firstConcealmentRoll !== undefined && !rerolledConcealment && !concealmentMiss
          ? `Concealment passed (${firstConcealmentRoll} against ${missChance}%)` : undefined,
      ].filter(Boolean).join(" · "),
      rolls: result.rolls,
      total: result.total,
      outcome: result.outcome,
      verdict,
    });
    if (fistEnergy) {
      const withStyle = shaitanStyleActive && fistEnergy === "acid";
      const wisdomBonus = withStyle ? shaitan?.wisdomBonus ?? 0 : 0;
      const elementalDamage = hit || withStyle ? rollDice(1, 6, wisdomBonus) : undefined;
      const target = fistEnergy === "acid" ? preparedElementalFist?.target : undefined;
      const damage = Math.max(0, (elementalDamage?.total ?? 0) - (target?.resistance ?? 0));
      recordRoll({ label: "Elemental Fist damage", formula: elementalDamage ? `1d6${wisdomBonus ? ` + ${wisdomBonus}` : ""} ${fistEnergy}` : "Miss",
        rolls: elementalDamage?.rolls ?? [], total: damage,
        verdict: elementalDamage ? `${target?.name ?? "The target"} takes ${damage} extra ${fistEnergy} damage${withStyle && !hit ? " despite the miss" : ""}.`
          : "The missed attack expends one attempt." });
      if (target && damage > 0 && shaitan?.skin) shaitanReflex(target, shaitan.dc, "Shaitan Skin");
    }
    if (attack.range === undefined) setSuccessfulMeleeAttackIds((current) => hit ? [...new Set([...current, attack.id])] : current.filter((id) => id !== attack.id));

    let confirmed = Boolean(automatic);
    if (criticalThreat && !automatic) {
      const confirmationModifier = attackModifier + (attack.criticalConfirmationBonus ?? 0);
      const confirmationRoll = rollD20Check(confirmationModifier);
      confirmed = confirmCriticalThreat(resolution, confirmationRoll).confirmed;
      const confirmationVerdict = confirmed
        ? `Critical confirmed (×${resolution.criticalMultiplier} damage) against AC ${attackTargetAc}`
        : `Critical not confirmed; attack remains a hit against AC ${attackTargetAc}`;
      recordRoll({
        label: `${attack.name} critical confirmation`,
        formula: `1d20 ${confirmationModifier >= 0 ? "+" : "−"} ${Math.abs(confirmationModifier)} · ${confirmationVerdict}`,
        rolls: confirmationRoll.rolls,
        total: confirmationRoll.total,
        outcome: confirmationRoll.outcome,
        verdict: confirmationVerdict,
      });
    }
    if (confirmed && executionApplies) {
      const check = rollDice(1, 100);
      confirmed = check.total > 50;
      recordRoll({
        label: "Elemental Execution critical check",
        formula: "1d100 · 50% chance to negate the critical",
        rolls: check.rolls,
        total: check.total,
        verdict: confirmed ? "The confirmed critical applies." : "The critical is negated. Roll normal weapon damage.",
      });
    }
    if (hit) {
      if ((guardianFeline?.form || plantGrabActive || lockjaw?.attackId === attack.id
        || (symbiosisCombatSize && attack.id.startsWith(symbiosisAttackPrefix))) && attack.naturalRider) setNaturalRiderHits((current) =>
        current.includes(attack.id) ? current : [...current, attack.id]);
      const multiplier = confirmed ? resolution.criticalMultiplier : 1;
      const strikeDamage = softstrikeDamage || attack.physicalDamageType
        ? { damage: attack.damage, nonlethal: attack.nonlethal, physicalDamageType: attack.physicalDamageType } : undefined;
      setPendingDamage((current) => ({ ...current, [attack.id]: [
        ...(current[attack.id] ?? []),
        { multiplier, favoredEnemyBonus, reckoning: attack.reckoning, stunningAttempt, palmAttempt, flurryStrike, strikeDamage, lifeGivingTarget: selectedLifeGivingTarget,
          elementalExecution: executionApplies, concealmentAllowsPrecision: vision.allowsPrecision, targetHardness: selectedTargetHardness,
          sharptoothBleed: sharptoothBleed && canTargetBleed && bleedTarget.trim()
            ? { target: bleedTarget.trim(), damage: sharptoothBleed } : undefined },
      ] }));
      if (attack.id === "unarmed-strike" && selectedLifeGivingTarget &&
        (selectedLifeGivingTarget.kind === "undead" || lifeGivingBlows?.constructs)) setLifeGivingHit(selectedLifeGivingTarget);
      if (hurricanePunch && hurricaneTargetKey && attack.id === "unarmed-strike") setHurricaneHits((current) => {
        const hits = current.get(hurricaneTargetKey) ?? 0;
        return hits >= 2 ? current : new Map(current).set(hurricaneTargetKey, hits + 1);
      });
    }
    if (incorporealHit && ghostTouchGrappleDc !== undefined) {
      const save = rollD20Check(opponentReflex);
      const saved = save.natural === 20 || (save.natural !== 1 && save.total >= ghostTouchGrappleDc);
      recordRoll({
        label: "Inescapable Grasp Reflex save",
        formula: `1d20 ${opponentReflex < 0 ? "−" : "+"} ${Math.abs(opponentReflex)}`,
        rolls: save.rolls,
        total: save.total,
        outcome: save.outcome,
        verdict: `${saved ? "Success" : "Failure"} against DC ${ghostTouchGrappleDc}${saved ? "" : " · The incorporeal opponent becomes grappled."}`,
      });
    }
    return hit;
  };
  const maneuverForm = guardianFeline?.form && !guardianFeline.cannotTransform
    ? { size: guardianFeline.form.size, title: "Feline" }
    : plantFormCombat?.constrict && currentHitPoints > nonlethalDamage ? { size: plantFormCombat.size, title: "Plant" } : undefined;
  const formRiders = maneuverForm || symbiosisCombatSize || lockjaw ? activeAttacks.filter(({ id, naturalRider }) => naturalRiderHits.includes(id)
    && (naturalRider === "trip" || (naturalRider === "grab" && grappleCondition === "none" && !grabHold))) : [];
  const canFelineMoveAttack = Boolean(guardianFeline?.form && !guardianFeline.cannotTransform && !conditionActionRestriction
    && !felineStandardUsed && !grabHold && grappleCondition === "none" && (maneuvers?.landSpeed ?? 0) > 0);
  const canFelineCharge = Boolean(canFelineMoveAttack && !conditionFullRoundRestriction && !conditionPreventsCharge && guardianFeline?.form?.pounce);
  const canFelineRake = Boolean(guardianFeline?.form?.rake && !guardianFeline.cannotTransform && !conditionActionRestriction && !felineRakeUsed
    && !grappleStartedThisRound && targetDistance <= guardianFeline.form.reach && (grabHold || grappleCondition === "pinning"));
  const useFelinePounce = (distance: number) => {
    const form = guardianFeline?.form;
    if (!form || !maneuvers || !canFelineCharge || distance < 10 || distance > maneuvers.landSpeed * 2) return;
    setFelineStandardUsed(true);
    setFelineRakeUsed(true);
    setTargetDistance(form.reach);
    onEffectsChange((current) => [...current.filter(({ id }) => id !== "guardian-feline-charge-ac"), {
      id: "guardian-feline-charge-ac", name: "Pounce charge penalty", target: "armorClass", bonus: -2,
      roundsRemaining: 1, description: "Charge applies -2 AC until your next turn.",
    }]);
    for (const attack of activeAttacks.filter(({ naturalReach, id }) => naturalReach !== undefined && id !== "unarmed-strike")) {
      rollAttack(attack, { felineCharge: true });
    }
  };
  const useFelineRake = () => {
    if (!canFelineRake) return;
    setFelineRakeUsed(true);
    for (const attack of activeAttacks.filter(({ rake }) => rake)) rollAttack(attack);
  };
  const resolveFormRider = (weapon: EquipmentAttack, size: CreatureSize, cmd: number, oneLimb: boolean) => {
    const lockjawBite = lockjaw?.attackId === weapon.id ? lockjaw : undefined;
    const form = lockjawBite ? { size: lockjawBite.size, title: "Lockjaw" }
      : weapon.id.startsWith(symbiosisAttackPrefix) && symbiosisCombatSize
        ? { size: symbiosisCombatSize, title: "Symbiosis" } : maneuverForm;
    if (!form || !maneuvers || conditionActionRestriction || !formRiders.some(({ id }) => id === weapon.id)) return;
    const grab = weapon.naturalRider === "grab";
    if (creatureSizes.indexOf(size) - creatureSizes.indexOf(form.size) > (grab ? lockjawBite?.maximumSizeIncrease ?? 0 : 1)) return;
    const maneuver = grab ? "grapple" : "trip";
    const improvedLockjaw = grab && lockjawBite?.improved;
    const singleLimb = grab && oneLimb && !improvedLockjaw;
    const modifier = maneuvers.bonus + (weapon.maneuverModifier ?? maneuvers.attackModifier) + meleeManeuverBonus
      + maneuverFeatBonus(maneuvers.featIds, maneuver, "improved") + maneuverFeatBonus(maneuvers.featIds, maneuver, "greater")
      + (maneuvers.maneuverTraining.get(maneuver) ?? 0) + (grab ? 4 : 0) - (singleLimb ? 20 : 0);
    const roll = rollD20Check(modifier);
    const { success } = resolveCombatManeuver(roll, cmd, maneuver);
    setNaturalRiderHits((current) => current.filter((id) => id !== weapon.id));
    if (success && grab) {
      setGrappleStartedThisRound(true);
      onGrabHoldChange?.(improvedLockjaw ? "lockjaw" : singleLimb ? "one-limb" : "normal");
      onGrappleConditionChange?.(improvedLockjaw || singleLimb ? "none" : "grappled");
    }
    recordRoll({ label: `${form.title} ${grab ? "grab" : "trip"}`, formula: `1d20 ${modifier >= 0 ? "+" : "-"} ${Math.abs(modifier)} vs. CMD ${cmd}`,
      rolls: roll.rolls, total: roll.total, outcome: roll.outcome,
      verdict: success ? (grab ? "The opponent is grappled." : "The opponent falls prone.")
        : grab ? "Grab fails." : "Trip fails. You remain standing.",
    });
    if (success && grab) applyDeepwaterGrapple();
    if (success && grab && form.title === "Plant") recordPlantConstrict();
    if (success && grab && form.title === "Symbiosis" && symbiosisConstrict)
      recordGrappleDamage(symbiosisConstrict, "Symbiosis constrict damage");
  };
  const resolveTrample = (targets: TrampleTarget[], dc: number, profile: { size: CreatureSize; strength: number; damage: string }, onSpend: () => void) => {
    if (targets.some(({ size }) => creatureSizes.indexOf(size) >= creatureSizes.indexOf(profile.size))) return;
    onSpend();
    const damage = rollDiceExpression(profile.damage, Math.floor(profile.strength * 1.5));
    const total = Math.max(1, damage.total);
    for (const target of targets) {
      const save = target.opportunity ? undefined : rollD20Check(Number(target.reflex));
      const saved = save && resolveAttackRoll(save, dc).hit;
      const result = saved ? Math.floor(total / 2) : total;
      const name = target.name.trim();
      recordRoll({ label: `Trample damage to ${name}`, formula: `${profile.damage} and 1.5 × Strength modifier`,
        rolls: damage.rolls, total: result, verdict: target.opportunity
          ? `${name} takes ${result} damage and can roll an attack of opportunity at -4.`
          : `${name} takes ${result} damage after ${saved ? "succeeding" : "failing"} against DC ${dc}.`,
      });
      if (save) recordRoll({ label: `Trample Reflex save for ${name}`,
        formula: `1d20 ${save.modifier >= 0 ? "+" : "-"} ${Math.abs(save.modifier)} vs. DC ${dc}`,
        rolls: save.rolls, total: save.total, outcome: save.outcome,
      });
    }
  };
  const resolveIncomingManeuver = ({ id, name, modifier, defense }: IncomingManeuver, damage: number) => {
    const adjusted = modifier - damage;
    const result = rollD20Check(adjusted);
    const { success, consequence } = resolveCombatManeuver(result, defense, id);
    if (success && id === "grapple") onGrappleConditionChange?.("grappled");
    const outcome = id === "trip" && consequence
      ? success ? "You are knocked prone." : "The opponent falls prone."
      : consequence;
    recordRoll({ label: `Incoming ${name.toLowerCase()} maneuver`,
      formula: `1d20 ${adjusted < 0 ? "−" : "+"} ${Math.abs(adjusted)}${damage ? ` · ${damage} damage penalty` : ""}`,
      rolls: result.rolls, total: result.total, outcome: result.outcome,
      verdict: `${success ? "Success" : "Failure"} against your CMD ${defense}.${outcome ? " " + outcome : ""}`,
    });
    setIncomingManeuver(undefined);
  };
  const runManeuverDefense = (input: IncomingManeuver, attack?: EquipmentAttack) => {
    if (!maneuvers?.maneuverDefense || incomingManeuver) return;
    if (!attack) {
      resolveIncomingManeuver(input, 0);
      return;
    }
    if (opportunityAttacksSpent >= maneuvers.maneuverDefense.attacksPerRound || inGrapple || grappleCondition === "pinned") return;
    spendOpportunityAttack();
    if (rollAttack(attack, { defenseReaction: true })) setIncomingManeuver(input);
    else resolveIncomingManeuver(input, 0);
  };
  const rollWarBeastAttack = (baseModifier: number) => {
    const modifier = baseModifier + packTactics + (madDogCombat?.strengthModifier ?? 0);
    const result = rollD20Check(modifier);
    const hit = resolveAttackRoll(result, targetArmorClass).hit;
    recordRoll({ label: "War Beast melee attack", formula: `1d20 ${modifier >= 0 ? "+" : "−"} ${Math.abs(modifier)}${packTactics ? " · Pack Tactics +4" : ""}`,
      rolls: result.rolls, total: result.total, outcome: result.outcome, verdict: `${hit ? "Hit" : "Miss"} against AC ${targetArmorClass}.` });
  };
  const commandFerociousFetch = ({ cmd, cmb, speed, used, approach, after }: FerociousFetchInput) => {
    if (!madDogCombat || madDogCombat.level < 5 || swiftMaintenanceSpent) return;
    setSwiftMaintenanceSpent(true);
    const modifier = cmb + 2 + packTactics + madDogCombat.strengthModifier;
    const roll = rollD20Check(modifier);
    const { success } = resolveCombatManeuver(roll, cmd, "drag");
    const availableMovement = speed - used - approach;
    const dragged = success ? Math.min(availableMovement, 5 + 5 * Math.max(0, Math.floor((roll.total - cmd) / 5))) : 0;
    const afterMovement = Math.min(after, availableMovement - dragged);
    const remaining = availableMovement - dragged - afterMovement;
    const summary = `${success ? `War Beast drags the target ${dragged} ft.` : "The drag fails."} ${remaining} ft. of movement remaining this turn.`;
    recordRoll({ label: "Ferocious Fetch", formula: `1d20 ${modifier >= 0 ? "+" : "−"} ${Math.abs(modifier)} vs. CMD ${cmd} · Improved Drag +2`,
      rolls: roll.rolls, total: roll.total, outcome: roll.outcome, verdict: summary });
    onEffectsChange((current) => [...current.filter(({ id }) => id !== ferociousFetchEffectId), {
      id: ferociousFetchEffectId, name: "Ferocious Fetch", target: "allies",
      bonus: 0, roundsRemaining: 1, description: summary,
    }]);
    if (success && madDogCombat.level >= 14) setWarBeastManeuver("Drag");
  };
  const fullAttackWeapons = (monkFlurry || masterFlurry) ? [] : activeAttacks.filter(({ id }) => isManufacturedMeleeWeapon(id));
  const unarmedFullAttack = maneuvers?.dirtyFighter?.speedy && !monkFlurry && !masterFlurry
    ? activeAttacks.find(({ id }) => id === "unarmed-strike") : undefined;
  if (unarmedFullAttack) fullAttackWeapons.push(unarmedFullAttack);
  const fullAttackWeapon = fullAttackTurn && fullAttackTurn.weaponId
    ? fullAttackWeapons.find(({ id }) => id === fullAttackTurn.weaponId)
    : fullAttackWeapons.find(({ id }) => id === fullAttackWeaponId) ?? fullAttackWeapons[0];
  const speedWeapon = Boolean(fullAttackWeapon && speedWeaponIds.includes(fullAttackWeapon.id));
  const fullAttackStrikes = singleWeaponFullAttack(maneuvers?.baseAttackBonus ?? 0, {
    hasted: Boolean(hasteAttackEffect), speedWeapon, pathfindersPast: pathfindersPastAttack,
  });
  const unconsciousFromNonlethal = isUnconsciousFromNonlethal(currentHitPoints, nonlethalDamage);
  const primaryAttackBlocked = (attack: EquipmentAttack) => Boolean(concealedRewind || conditionActionRestriction || hatefulAttackRestriction) || unconsciousFromNonlethal || grappleCondition === "pinned"
    || spiralingChargeSpent || drunkenDrinkSpent || constructHidingActivationSpent || plantTrampleUsed
    || (lockjawHolding && attack.id === lockjaw?.attackId) || improperThrowDistance(attack)
    || (inGrapple && attack.requiresTwoHands) || outOfMeleeReach(attack);
  const fullRoundHpRestriction = conditionFullRoundRestriction
    ?? (ragingDrunkMoveSpent ? "Drinking used your move action this turn." : undefined)
    ?? (giantBaiterMoveSpent ? "Giant Baiter used your move action this turn." : undefined)
    ?? (underfootEffect ? "Underfoot used your move action this turn." : undefined)
    ?? (constructHidingActivationSpent ? "Hide from Constructs used your standard action this turn." : undefined)
    ?? (currentHitPoints > nonlethalDamage ? undefined
    : currentHitPoints < 0 ? "You cannot take a full-round action below 0 HP."
      : nonlethalDamage > currentHitPoints ? "You are unconscious from nonlethal damage and cannot take a full-round action."
        : currentHitPoints === 0 ? "You are disabled at 0 HP and cannot take a full-round action."
          : "You are staggered from nonlethal damage and cannot take a full-round action.");
  const chargeRestriction = conditionActionRestriction ?? hatefulAttackRestriction
    ?? (chargeTurnUsed || spiralingChargeSpent || fullAttackTurn || plantTrampleUsed ? "You already attacked this round."
      : concealedRewind || unconsciousFromNonlethal || grappleCondition !== "none" || grabHold || conditionPreventsCharge
        ? "Your current condition prevents charging." : undefined);
  const spiralingChargeWeapons = spiralingCharge ? activeAttacks.filter(({ range, rake }) => range === undefined && !rake) : [];
  const charge = (input: SpiralingChargeAttack) => {
    if (!spiralingCharge || chargeRestriction || !maneuvers) return;
    if (input.kind === "weapon") {
      const weapon = spiralingChargeWeapons.find(({ id }) => id === input.weaponId);
      if (!weapon) return;
      rollAttack(weapon, { spiralingChargeDistance: input.distance });
    } else {
      const bonus = maneuvers.bonus + maneuvers.attackModifier + meleeManeuverBonus
        + maneuverFeatBonus(maneuvers.featIds, "bull-rush", "improved") + maneuverFeatBonus(maneuvers.featIds, "bull-rush", "greater")
        + (maneuvers.maneuverTraining.get("bull-rush") ?? 0) + (maneuvers.impactBullRushBonus ?? 0)
        + Number(Boolean(maneuvers.strengthOfStone))
        + (input.grounded && maneuvers.ancestryTraitIds.has("dwarf-relentless") ? 2 : 0);
      rollManeuver({ id: "bull-rush", name: "Spiraling Charge bull rush", modifier: bonus + input.situational + 2,
        targetDefense: input.targetDefense, masterAction: { label: "+2 charge" } });
    }
    setTargetDistance(input.distance);
    setFullAttackTurn({ weaponId: "", strikeIds: [], committed: true, ended: true });
    onEffectsChange((current) => [...current.filter(({ id }) => id !== spiralingChargePenaltyId), {
      id: spiralingChargePenaltyId, name: "Spiraling Charge penalty", target: "armorClass", bonus: -2,
      roundsRemaining: 1, description: "−2 AC until the start of your next turn.",
    }]);
  };
  const fullAttackAllowed = Boolean(fullAttackWeapon && !primaryAttackBlocked(fullAttackWeapon)
    && !fullRoundHpRestriction && !fullAttackTurn?.ended);
  const speedyAttack = maneuvers?.dirtyFighter?.speedy && !fullAttackTurn?.ended && !concealedRewind
    && !plantTrampleUsed && !inGrapple && grappleCondition !== "pinned"
    ? fullAttackStrikes.find(({ id }) => !fullAttackTurn?.strikeIds.includes(id) && (id === "base" || fullAttackAllowed))
    : undefined;
  const recordFullAttackStrike = (weaponId: string, strike: SingleWeaponStrike, committed: boolean, ended = false) => {
    setFullAttackTurn((current) => ({
      weaponId, strikeIds: [...(current?.strikeIds ?? []), strike.id], committed: committed || current?.committed, ended,
    }));
  };
  const canPlantTrample = Boolean(plantFormCombat?.trample && plantFormCombat.canMove && !concealedRewind
    && !plantAttackUsed && !plantTrampleUsed && !fullRoundHpRestriction && !fullAttackTurn?.committed && grappleCondition === "none" && !grabHold);
  const rollOrdinaryAttack = (attack: EquipmentAttack) => {
    if (fullAttackTurn?.committed || primaryAttackBlocked(attack)) return;
    if (plantFormCombat) setPlantAttackUsed(true);
    rollAttack(attack);
    if (!fullAttackWeapons.length) return;
    // The first ordinary attack can become the first strike of a full attack.
    // Extra ad-hoc rolls are still permitted, but cannot seed a second sequence.
    if (!fullAttackTurn && fullAttackWeapons.some(({ id }) => id === attack.id)) setFullAttackTurn({ weaponId: attack.id, strikeIds: ["base"] });
    else setFullAttackTurn((current) => ({ weaponId: current?.weaponId ?? "", strikeIds: current?.strikeIds ?? [], ended: true }));
  };
  const rollFullAttackStrike = (strike: SingleWeaponStrike, number: number) => {
    if (!fullAttackWeapon || !fullAttackAllowed || fullAttackStrikes.length < 2) return;
    rollAttack({ ...fullAttackWeapon, attack: fullAttackWeapon.attack + strike.offset }, { fullAttackNumber: number });
    recordFullAttackStrike(fullAttackWeapon.id, strike, number > 1);
  };

  const rollDamage = (attack: EquipmentAttack) => {
    const pending = pendingDamage[attack.id] ?? [];
    const { damage, nonlethal, physicalDamageType } = pending[0]?.strikeDamage ?? attack;
    const lifeGivingTarget = pending.length ? pending[0].lifeGivingTarget : selectedLifeGivingTarget;
    const match = damage.match(/^(\d+)d(\d+)$/i);
    const fixedDamage = /^\d+$/.test(damage) ? Number(damage) : undefined;
    if (!match && fixedDamage === undefined) return;
    const appliesTrumpCard = attack.range === undefined && successfulMeleeAttackIds.includes(attack.id);
    const flurryStrike = pending[0]?.flurryStrike;
    const favoredDamage = pending.length ? pending[0].favoredEnemyBonus ?? 0 : favoredEnemyBonus;
    const modifier = attack.damageBonus + favoredDamage + (flurryStrike?.damageAdjustment ?? 0)
      + (appliesTrumpCard ? oneShotEffects("meleeDamageRolls").reduce((total, effect) => total + effect.bonus, 0) : 0);
    const multiplier = pending[0]?.multiplier ?? 1;
    const baseDamageRolls = Array.from({ length: multiplier }, () => match
      ? rollDice(Number(match[1]), Number(match[2]), modifier)
      : { rolls: [], total: (fixedDamage ?? 0) + modifier });
    const executionHit = pending.length ? pending[0].elementalExecution === true : executionApplies;
    const allowsPrecision = pending[0]?.concealmentAllowsPrecision ?? attackConcealment(attack).allowsPrecision;
    const precision = precisionDamageRules.filter((rule) =>
      allowsPrecision && (!executionHit || /^sneak attack\b/i.test(rule.label)) && enabledPrecisionDamageIds.includes(rule.id) &&
      (rule.attackMode === "any" || (rule.attackMode === "ranged") === (attack.range !== undefined)) &&
      (!rule.maximumRange || targetDistance <= rule.maximumRange),
    );
    const pressuringDice = executionHit || !allowsPrecision ? 0 : flurryStrike?.pressuringStrikesDice ?? 0;
    const precisionDice = precision.reduce((total, rule) => total + rule.dice, pressuringDice);
    const precisionResult = precisionDice ? rollDice(precisionDice, 6, 0) : { rolls: [], total: 0 };
    const precisionDamage = executionHit ? Math.floor(precisionResult.total / 2) : precisionResult.total;
    const reckoning = pending.length ? pending[0].reckoning : attack.reckoning;
    const reckoningBonus = reckoning
      ? baseDamageRolls.reduce((sum, roll) => sum + roll.rolls.length, precisionResult.rolls.length) : 0;
    const total = baseDamageRolls.reduce((sum, roll) => sum + roll.total, precisionDamage + reckoningBonus);
    const immuneToNonlethal = (nonlethal || total < 1) && lifeGivingTarget && !lifeGivingEffect(lifeGivingTarget);
    const rawHardness = pending[0]?.targetHardness ?? selectedTargetHardness;
    const remainingHardness = effectiveHardness(rawHardness);
    const bleed = immuneToNonlethal ? undefined : pending[0]?.sharptoothBleed;
    if (bleed) onEffectsChange((current) => applySharptoothBleed(current, bleed.target, bleed.damage));
    const damageNotes = [
      flurryStrike ? `Flurry strike ${flurryStrike.number}` : "",
      pressuringDice ? `Pressuring Strikes +${pressuringDice}d6` : "",
      multiplier > 1 ? `Critical damage ×${multiplier}` : "",
      favoredDamage ? `Favored enemy +${favoredDamage} damage` : "",
      reckoningBonus ? `Reckoning +${reckoningBonus} insight` : "",
      precision.map((rule) => rule.label).join(" + "),
      executionHit && precisionDice > 0 ? `Elemental Execution halves sneak attack damage to ${precisionDamage}` : "",
      physicalDamageType ? `${physicalDamageType} damage` : "",
      bleed ? `Blood in the Water inflicts ${bleed.damage} bleed on ${bleed.target}.` : "",
      rawHardness ? `Hardness ${remainingHardness} after Hard Hitter` : "",
      total < 1 ? "1 nonlethal damage" : nonlethal ? "Nonlethal damage" : "",
      immuneToNonlethal ? `${lifeGivingTarget.name} is immune to nonlethal damage` : "",
    ].filter(Boolean).join(" · ");
    const damageFormula = `${damage}${modifier ? ` ${modifier >= 0 ? "+" : "−"} ${Math.abs(modifier)}` : ""}`;
    const baseFormula = multiplier > 1 ? `(${damageFormula}) ×${multiplier}` : damageFormula;
    recordRoll({
      label: `${attack.name} damage`,
      formula: `${baseFormula}${precisionDice ? ` + ${precisionDice}d6 precision${executionHit ? " (halved)" : ""}` : ""}${reckoningBonus ? ` + ${reckoningBonus} insight` : ""}`,
      rolls: [...baseDamageRolls.flatMap(({ rolls }) => rolls), ...precisionResult.rolls],
      total: immuneToNonlethal ? 0 : Math.max(0, Math.max(1, total) - remainingHardness),
      verdict: damageNotes || undefined,
    });
    const stunningAttempt = immuneToNonlethal ? undefined : pending[0]?.stunningAttempt;
    if (stunningAttempt) setPendingStunningSaves((current) => [...current, stunningAttempt]);
    const palmAttempt = immuneToNonlethal ? undefined : pending[0]?.palmAttempt;
    if (palmAttempt?.sequence === palmSequence.current) {
      if (palmAttempt.immune) {
        recordRoll({ label: `${palmAttempt.name} mark`, formula: "Target immunity", rolls: [], total: 0,
          verdict: `${palmAttempt.mark.targetName} is immune to ${palmAttempt.name}.` });
      } else setPendingPalmMark(palmAttempt.mark);
    }
    if (pending.length) setPendingDamage((current) => {
      const remaining = current[attack.id]?.slice(1) ?? [];
      if (remaining.length) return { ...current, [attack.id]: remaining };
      const next = { ...current };
      delete next[attack.id];
      return next;
    });
    if (appliesTrumpCard) {
      setSuccessfulMeleeAttackIds((current) => current.filter((id) => id !== attack.id));
      consumeOneShotEffects("meleeDamageRolls");
    }
  };
  const declarePalm = (): PalmAttempt | undefined => {
    if (!quiveringPalm || !canDeclarePalm) return;
    quiveringPalm.declare();
    setPendingPalmMark(undefined);
    return {
      name: quiveringPalm.name, mark: { targetName: palmTarget.trim(), daysRemaining: quiveringPalm.monkLevel },
      immune: palmImmune, sequence: ++palmSequence.current,
    };
  };
  const resolvePalm = () => {
    if (!quiveringPalm?.mark) return;
    const { mark, dc, name, outcome, monkLevel } = quiveringPalm;
    const save = rollD20Check(palmFortitude);
    const saved = save.natural === 20 || (save.natural !== 1 && save.total >= dc);
    const unconscious = outcome === "unconscious" || (outcome === "choice" && !lethalPalm);
    const consequence = unconscious ? `${mark.targetName} is unconscious for ${monkLevel} minutes.` : `${mark.targetName} dies.`;
    recordRoll({ label: `${name} Fortitude save`,
      formula: `1d20 ${palmFortitude < 0 ? "−" : "+"} ${Math.abs(palmFortitude)} · free action`,
      rolls: save.rolls, total: save.total, outcome: save.outcome,
      verdict: saved ? `Success against DC ${dc} · ${mark.targetName} resists the vibrations.`
        : `Failure against DC ${dc} · ${consequence}`,
    });
    if (!saved && unconscious) addTrackedCondition(`${name} unconscious`, `${mark.targetName} is unconscious.`, monkLevel * 10);
    quiveringPalm.setMark(undefined);
  };
  const escapeArtist = skills.find(({ id }) => id === "Escape Artist");
  const acrobatics = skills.find(({ id }) => id === "Acrobatics");
  const acrobaticsMovementModifier = (acrobatics?.modifier ?? 0) + timedSkillBonus("Acrobatics")
    + oneShotEffects("skillChecks").reduce((total, effect) => total + effect.bonus, 0);
  const intimidate = skills.find(({ id }) => id === "Intimidate");
  const dramaticSlamModifier = intimidate ? intimidate.modifier + timedSkillBonus(intimidate.id)
    + oneShotEffects("skillChecks").reduce((total, effect) => total + effect.bonus, 0) : undefined;
  const rollDramaticSlam = (targets: DramaticSlamTarget[]) => {
    if (!dramaticSlamReady || swiftMaintenanceSpent || dramaticSlamModifier === undefined) return;
    setDramaticSlamReady(false);
    setSwiftMaintenanceSpent(true);
    const result = rollD20Check(dramaticSlamModifier);
    const outcomes = targets.map(({ id, name, dc, immune }) => {
      if (immune) return `${name} is immune.`;
      if (result.total < dc) return `${name} resists against DC ${dc}.`;
      const rounds = 1 + Math.floor((result.total - dc) / 5);
      addTrackedCondition(`Dramatic Slam · ${name}`, "The foe is shaken.", rounds, { id: `dramatic-slam-${id}-${name.toLowerCase()}` });
      return `${name} is shaken for ${rounds} round${rounds === 1 ? "" : "s"} against DC ${dc}.`;
    });
    recordRoll({ label: "Dramatic Slam Intimidate", formula: `1d20 ${dramaticSlamModifier < 0 ? "−" : "+"} ${Math.abs(dramaticSlamModifier)} · swift action`,
      rolls: result.rolls, total: result.total, verdict: outcomes.join(" ") });
    consumeOneShotEffects("skillChecks");
  };
  const escapeArtistEffects = effects.filter((effect) => effect.target === "skillChecks"
    && (!effect.skillIds?.length || effect.skillIds.includes("Escape Artist")));
  const escapeArtistBonus = escapeArtistEffects.reduce((total, effect) => total + effect.bonus, 0);
  const rollCheck = (check: CheckRoll, kind: "standard" | "skill" = "standard", useCatsLuck = false,
    describe?: (roll: ReturnType<typeof rollD20Check>) => string) => {
    if (concealedRewind || (useCatsLuck && (!catsLuck || catsLuck.used || check.id !== "reflex"))) return;
    const isSave = ["fortitude", "reflex", "will"].includes(check.id) || check.id.startsWith("conditional-save-");
    const useFortune = fortuneReady && !check.automaticNatural20 && !useCatsLuck
      && (isSave || kind === "skill" || check.id === "initiative" || abilityNames.some((ability) => ability === check.id));
    const chooseInitiative = check.automaticNatural20 || useFortune ? undefined : check.temporalCelerity;
    if (chooseInitiative && initiativeChoices) return;
    const oneShotTarget: ActiveEffectTarget | undefined = kind === "skill" ? "skillChecks" : isSave ? "savingThrows"
      : check.id === "caster-level" ? "casterLevelChecks" : check.id === "initiative" ? "initiative" : undefined;
    const baseModifier = check.modifier + (kind === "skill" ? timedSkillBonus(check.id) : 0);
    const modifier = baseModifier + (oneShotTarget && oneShotTarget !== "initiative"
      ? oneShotEffects(oneShotTarget).reduce((total, effect) => total + effect.bonus, 0) : 0)
      + useSpeakerRollBonus(kind === "skill" ? "skill" : isSave ? "save" : "other");
    if (chooseInitiative) {
      setInitiativeChoices({ modifier, rolls: Array.from({ length: chooseInitiative.rolls }, () => rollD20Check(modifier)) });
      consumeOneShotEffects("initiative");
      return;
    }
    const finish = (result: ReturnType<typeof rollD20Check>) => {
      const second = useCatsLuck ? rollD20Check(modifier) : undefined;
      if (useCatsLuck) catsLuck?.spend();
      const best = second && second.natural > result.natural ? second : result;
      const rolls = second ? [result.natural, second.natural] : result.rolls;
      const die = check.automaticNatural20 ? "Natural 20" : rolls.length > 1 ? "2d20, keep the higher" : "1d20";
      const knowledge = knowledgeOfAges && kind === "skill" && check.id.startsWith("Knowledge (")
        ? { round: combatRound, modifier: baseModifier } : undefined;
      recordRoll({ label: check.name, formula: `${die} ${modifier >= 0 ? "+" : "−"} ${Math.abs(modifier)}`, rolls, total: best.total, outcome: best.outcome,
        verdict: [second ? "Cat's Luck" : check.description, useFortune ? "Fortune" : undefined, describe?.(best)].filter(Boolean).join(" · ") || undefined, knowledge });
      if (oneShotTarget) consumeOneShotEffects(oneShotTarget);
    };
    if (useFortune) return finish(rollFortunateCheck(modifier));
    if (!check.automaticNatural20 && !useCatsLuck && concealRewindRoll(check.name, modifier, finish)) return;
    finish(rollD20Check(modifier, check.automaticNatural20 ? () => 19 / 20 : undefined));
  };
  const dazzlingDisplaySpentId = "dazzling-display-full-round-spent";
  const dazzlingRestriction = fullRoundRestriction ?? actionRestriction
    ?? (concealedRewind ? "Resolve Rewind Time first." : undefined)
    ?? (effects.some(({ id }) => id === dazzlingDisplaySpentId) ? "Dazzling Display was used this round." : undefined);
  const rollDazzlingDisplay = (targets: DramaticSlamTarget[]) => {
    if (!dazzlingDisplaySize || dazzlingRestriction || !intimidate) return;
    const label = "Dazzling Display";
    const seen = new Set<string>();
    onEffectsChange((current) => [...current, {
      id: dazzlingDisplaySpentId, name: "Dazzling Display full-round action spent", target: "self",
      roundsRemaining: 1, bonus: 0, description: "Dazzling Display was used this round.",
    }]);
    rollCheck({ ...intimidate, name: label + " Intimidate" }, "skill", false, (roll) => {
      const updates: ActiveEffect[] = [];
      const outcomes = [];
      for (const { name, dc, immune, sizeAdjustment = 0 } of targets) {
        const key = name.toLowerCase();
        if (seen.has(key)) continue;
        seen.add(key);
        if (immune) {
          outcomes.push(`${name} is immune.`);
          continue;
        }
        const retryId = dazzlingRetryPrefix + key;
        const previousAttempts = effects.find(({ id }) => id === retryId)?.bonus ?? 0;
        const targetDc = dc + previousAttempts * 5;
        updates.push({ id: retryId, name: `Demoralize attempts · ${name}`, target: "enemy",
          roundsRemaining: 600, bonus: previousAttempts + 1, description: "Each previous attempt within one hour raises this foe’s Intimidate DC by 5." });
        const margin = roll.total + sizeAdjustment - targetDc;
        if (margin < 0) {
          outcomes.push(`${name} resists against DC ${targetDc}.`);
          continue;
        }
        const effectId = "dazzling-display-shaken-" + key;
        const rounds = Math.max(1 + Math.floor(margin / 5), effects.find(({ id }) => id === effectId)?.roundsRemaining ?? 0);
        updates.push({ id: effectId, name: `Dazzling Display · ${name}`, target: "enemy", roundsRemaining: rounds, bonus: 0,
          description: "Shaken. −2 to attacks, saving throws, skill checks, and ability checks." });
        outcomes.push(`${name} is shaken for ${rounds} round${rounds === 1 ? "" : "s"} against DC ${targetDc}.`);
      }
      onEffectsChange((current) => [...current.filter(({ id }) => !updates.some((entry) => entry.id === id)), ...updates]);
      return outcomes.join(" ");
    });
  };
  const keepInitiative = (index: number) => {
    const chosen = initiativeChoices?.rolls[index];
    if (!initiativeChoices || !chosen) return;
    const { modifier, rolls } = initiativeChoices;
    recordRoll({ label: "Initiative", formula: `${rolls.length}d20 ${modifier >= 0 ? "+" : "−"} ${Math.abs(modifier)}`,
      rolls: rolls.map(({ natural }) => natural), total: chosen.total, outcome: chosen.outcome,
      verdict: `Temporal Celerity · Kept ${chosen.natural}` });
    setInitiativeChoices(undefined);
  };
  const freshKnowledgeRolls = knowledgeOfAges ? rollHistory.filter(({ knowledge }) =>
    knowledge && combatRound - knowledge.round <= roundsPerMinute) : [];
  const selectedKnowledgeRoll = freshKnowledgeRolls.find(({ id }) => id === knowledgeRollId) ?? freshKnowledgeRolls[0];
  const remainingKnowledgeRetries = knowledgeOfAges
    ? Math.max(0, (knowledgeOfAges.resource.maximum ?? 0) - knowledgeOfAges.resource.used) : 0;
  const rollKnowledgeRetry = () => {
    if (!selectedKnowledgeRoll?.knowledge || !knowledgeOfAges || !remainingKnowledgeRetries) return;
    const { insight, resource } = knowledgeOfAges;
    const modifier = selectedKnowledgeRoll.knowledge.modifier + insight + useSpeakerRollBonus("skill", insight);
    const result = rollD20Check(modifier);
    resource.onUsedChange(resource.used + 1);
    recordRoll({ label: `${selectedKnowledgeRoll.label} retry`, formula: `1d20 ${modifier >= 0 ? "+" : "−"} ${Math.abs(modifier)}`,
      rolls: result.rolls, total: result.total, outcome: result.outcome, verdict: `Knowledge of the Ages · +${insight} insight` });
  };
  const reflexDamageDc = Number(incomingReflexDc);
  const validReflexDamageDc = Number.isInteger(reflexDamageDc) && reflexDamageDc >= 1 && reflexDamageDc <= 999;
  const resolveReflexDamage = () => {
    if (!evasion || !validReflexDamageDc) return;
    const useLuck = Boolean(catsLuck && !catsLuck.used && useCatsLuckForDamage);
    rollCheck({ id: "reflex", name: "Reflex save against damage", modifier: evasion.reflex },
      "standard", useLuck, (roll) => {
        const success = resolveAttackRoll(roll, reflexDamageDc).hit;
        const evaded = success && evasion.canEvade;
        const improved = !success && evasion.canEvade && evasion.improved;
        const damage = evaded ? 0 : success || improved ? Math.floor(adjustment / 2) : adjustment;
        if (damage) takeDamage(damage, false, true, damageType, nonlethalHit);
        return `${success ? "Success" : "Failure"} against DC ${reflexDamageDc}. ${evaded
          ? "Evasion avoids all damage." : `${improved ? "Improved Evasion halves the damage. " : ""}${damage} damage before other reductions.`}`;
      });
    if (useLuck) setUseCatsLuckForDamage(false);
  };
  const disableDevice = skills.find(({ id }) => id === "Disable Device");
  const useTrapSaboteur = (input: SaboteurCheck) => {
    if (!trapSaboteur || !disableDevice?.ranks || bypassedTrap) return;
    const toolsBonus = input.tools === "masterwork" ? 2 : input.tools === "improvised" ? -2 : 0;
    const modifier = disableDevice.modifier + trapSaboteur.trapfindingBonus + toolsBonus + timedSkillBonus(disableDevice.id)
      + oneShotEffects("skillChecks").reduce((total, effect) => total + effect.bonus, 0);
    const target = input.dc + (input.kind === "lock" && input.tools === "improvised" ? 10 : 0)
      + (input.kind === "trap" && input.coverTampering ? 5 : 0);
    const roll = rollD20Check(modifier);
    const margin = roll.total - target;
    consumeOneShotEffects("skillChecks");
    const adjustedRounds = input.kind === "trap" && input.roundsDice ? Math.max(1, Math.floor(rollDice(input.roundsDice, 4).total / 2)) : 1;
    const timing = input.kind === "lock" ? "standard action" : `${adjustedRounds} round${adjustedRounds === 1 ? "" : "s"}`;
    const bypass = input.kind === "trap" && input.bypass;
    if (bypass && margin >= 10) setBypassedTrap(input.name);
    recordRoll({ label: input.kind === "lock" ? "Open lock" : "Trap Saboteur",
      formula: `1d20 ${modifier >= 0 ? "+" : "-"} ${Math.abs(modifier)} vs. DC ${target} · ${timing}`,
      rolls: roll.rolls, total: roll.total, verdict: input.kind === "lock"
        ? `${input.name} ${margin >= 0 ? "opens" : "stays locked"}.`
        : margin <= -5 ? `${input.name} is triggered.`
          : margin < 0 ? `The attempt fails. You can try ${input.name} again.`
            : bypass ? margin >= 10 ? `${input.name} was bypassed without disarming it.`
              : `${input.name} remains armed. Bypassing requires beating the DC by 10.`
              : `${input.name} is disarmed.`,
    });
  };
  const suppressTrapTrigger = (rounds: number) => {
    if (!trapSaboteur || !bypassedTrap || !Number.isInteger(rounds) || rounds < 1 || rounds > 10) return;
    const id = trapSaboteurPrefix + bypassedTrap.toLowerCase();
    const name = "Suppressed trap: " + bypassedTrap;
    const effect: ActiveEffect = {
      id, name, target: "area", bonus: 0, roundsRemaining: rounds,
      description: "Its trigger is temporarily suppressed",
    };
    onEffectsChange((current) => [...current.filter((item) => item.id !== id), effect].slice(-20));
    setBypassedTrap(undefined);
  };
  const takeSkillCheck = (check: CheckRoll, rule: SkillCheckRule) => {
    const modifier = check.modifier + oneShotEffects("skillChecks").reduce((total, effect) => total + effect.bonus, 0);
    recordRoll({
      label: `${check.name} — ${rule.label}`,
      formula: `Take ${rule.result} ${modifier >= 0 ? "+" : "−"} ${Math.abs(modifier)} · ${rule.source}`,
      rolls: [rule.result],
      total: rule.result + modifier,
      verdict: [rule.condition, rule.allowsStress ? "Usable while distracted or endangered." : ""].filter(Boolean).join(" "),
    });
    consumeOneShotEffects("skillChecks");
  };
  const rollCustom = () => {
    if (concealedRewind) return;
    const singleD20 = customCount === 1 && customSides === 20;
    const modifier = customModifier + (singleD20 ? useSpeakerRollBonus("other") : 0);
    const finish = (result: { rolls: number[]; total: number }) => recordRoll({ label: "Custom roll",
      formula: `${customCount}d${customSides}${modifier ? ` ${modifier >= 0 ? "+" : "−"} ${Math.abs(modifier)}` : ""}`,
      rolls: result.rolls, total: result.total });
    if (singleD20 && concealRewindRoll("Custom roll", modifier, finish)) return;
    finish(rollDice(customCount, customSides, modifier));
  };
  const rollMagicItemCraftingCheck = () => {
    const skill = skills.find((item) => item.id === craftingSkillId);
    if (!skill || !craftingSpellSchool) return;
    const opposition = craftingOppositionSchools.some((school) => school.id === craftingSpellSchool);
    const penalty = opposition ? -4 : 0;
    const modifier = skill.modifier + penalty;
    const dc = 5 + craftedItemCasterLevel;
    const result = rollD20Check(modifier);
    const success = result.total >= dc;
    const schoolName = magicSchools.find((school) => school.id === craftingSpellSchool)?.name ?? craftingSpellSchool;
    recordRoll({
      label: `${schoolName} magic-item crafting check`,
      formula: `1d20 ${modifier >= 0 ? "+" : "−"} ${Math.abs(modifier)}${opposition ? ` (${skill.modifier >= 0 ? "+" : "−"}${Math.abs(skill.modifier)} skill − 4 opposition school)` : ""} · ${success ? "success" : "failure"} against DC ${dc}`,
      rolls: result.rolls,
      total: result.total,
      outcome: result.outcome,
      verdict: success ? `Crafting check succeeds against DC ${dc}.` : `Crafting check fails against DC ${dc}.`,
    });
  };
  const resolveEffectCheck = (effect: ActiveEffect) => {
    if (!effect.d20Check) return;
    const targetDc = Math.max(1, Math.min(999, effectCheckDcs[effect.id] ?? effect.d20Check.targetDc));
    const result = rollD20Check(effect.d20Check.modifier);
    const success = result.total >= targetDc;
    recordRoll({ label: effect.d20Check.label, formula: `1d20 ${effect.d20Check.modifier >= 0 ? "+" : "−"} ${Math.abs(effect.d20Check.modifier)} · ${success ? "success" : "failure"} against DC ${targetDc}`, rolls: result.rolls, total: result.total, outcome: result.outcome, verdict: success ? `Dispel check succeeds${effect.d20Check.maximumSpellLevel ? ` against eligible spells of level ${effect.d20Check.maximumSpellLevel} or lower` : ""}.` : "Dispel check fails." });
    onEffectsChange(effects.filter((item) => item.id !== effect.id));
  };
  const addEffect = () => {
    if (!name.trim()) return;
    onEffectsChange([...effects, { id: globalThis.crypto?.randomUUID?.() ?? `effect-${Date.now()}`, name: name.trim(), target, bonus, roundsRemaining: rounds }]);
    setName("");
  };

  return <section className="active-play" aria-labelledby="active-play-heading">
    <div className="active-play-heading">
      <div><p className="eyebrow">ACTIVE PLAY</p><h3 id="active-play-heading">Hit points and temporary effects</h3></div>
      <div className="round-controls"><strong aria-label={`Combat round ${combatRound}`}>Round {combatRound}</strong><button type="button" disabled={Boolean(concealedRewind) || breathCheckNeeded} onClick={advanceRound}>Next round</button><button type="button" className="secondary-button" disabled={Boolean(concealedRewind)} onClick={() => { setCombatRound(1); setRollHistory((current) => current.map(({ knowledge, ...roll }) => roll)); resetRoundActions(); }}>Reset rounds</button></div>
      {conditionFullRoundRestriction && <p role="status">{conditionFullRoundRestriction}</p>}
      {planarForm && <p>Current plane: {planarForm}{planarForm === "Ethereal" ? " · move in any direction at half speed" : ""}</p>}
      {nextSwiftReason ? <p className="hint">Your next turn’s swift action is spent on the immediate {nextSwiftReason}.</p>
        : swiftMaintenanceSpent ? <p className="hint">Swift action used this turn.</p> : null}
    </div>
    {deathReleaseActive && <p className="death-release-action-lock" role="status">Death&apos;s Release is active. This spirit can only cast legal spells; other Actions controls are locked until it ends.</p>}
    <fieldset className="active-play-body" aria-label="Active play controls" disabled={deathReleaseActive}>
    {breathControl && <BreathTracker {...breathControl} onCheck={(dc) => {
      const { constitutionModifier, label } = breathControl;
      const result = rollD20Check(constitutionModifier);
      const success = result.total >= dc;
      recordRoll({ label: `${label} Constitution check`, formula: `1d20 ${constitutionModifier < 0 ? "−" : "+"} ${Math.abs(constitutionModifier)} · DC ${dc}`,
        rolls: result.rolls, total: result.total, verdict: success ? `Success against DC ${dc}` : `Failure against DC ${dc}. The character begins to suffocate.` });
      breathControl.onCheckResult(dc, success);
    }} />}
    {seaReaver && <SeaReaverTerrain landSpeed={seaReaver.landSpeed} sureFooted={seaReaver.sureFooted} />}
    {fearsomeDefender && <FearsomeDefender {...fearsomeDefender} />}
    {burnRiderMovement && <BurnRiderMovementControls {...burnRiderMovement}
      canAct={!unconsciousFromNonlethal && !actionRestriction}
      swiftUsed={swiftMaintenanceSpent} nextSwiftReserved={swiftReservedForNextRound}
      onDance={({ mounted, onOwnTurn, distance, fireDamage, escaped }) => {
        if (onOwnTurn) setSwiftMaintenanceSpent(true);
        else setNextSwiftReason("Cinder Dance");
        if (fireDamage > 0) takeDamage(fireDamage, false, true, "fire");
        const description = mounted ? "You and your mount are staggered until the end of your next turn."
          : "You are staggered until the end of your next turn.";
        onEffectsChange((current) => [...current.filter(({ id }) => id !== cinderDanceStaggeredId), {
          id: cinderDanceStaggeredId, name: "Cinder Dance", description, target: "self",
          bonus: 0, roundsRemaining: 2,
        }]);
        recordRoll({ label: "Cinder Dance", formula: "Immediate action after a successful Reflex save",
          rolls: [], total: distance, verdict: `${mounted ? "Your mount moves" : "You move"} ${distance} ft. ${escaped
            ? "You avoid the fire damage." : `${fireDamage} fire damage before defenses.`} ${description}` });
      }} />}
    {scarredRagerLevel >= 2 && <ScarredTolerance level={scarredRagerLevel} effects={toleranceEffects} immuneConditions={immuneConditions}
      rollBlocked={Boolean(concealedRewind)}
      onRecord={(name, rounds, save) => onEffectsChange((current) => [...current, makeScarredCondition(current, name, rounds, save)])}
      onRetry={(effect) => {
        const save = effect.scarredToleranceSave;
        const check = checks.find(({ id }) => id === save?.kind);
        if (!save?.ready || !check) return;
        rollCheck({
          ...check, name: "Tolerance save against " + effect.name, modifier: check.modifier + save.modifier,
        }, "standard", false, (roll) => {
          const success = resolveAttackRoll(roll, save.dc).hit;
          onEffectsChange((current) => current.flatMap((entry) => entry.id !== effect.id ? [entry]
            : success ? [] : [{ ...entry, scarredToleranceSave: undefined }]));
          return "DC " + save.dc + (success ? " · Condition removed." : " · Condition remains.");
        });
      }}
      onRemove={(id) => onEffectsChange((current) => current.filter((effect) => effect.id !== id))}
    />}
    {jungleHomeGround && <JungleHomeGround {...jungleHomeGround}
      onRollReflex={(bonus) => rollCheck({
        id: "jungle-cover-reflex", name: "Reflex save with cover", modifier: jungleHomeGround.reflexModifier + bonus,
      })}
      onRollConcealment={(chance) => {
        const roll = rollDice(1, 100);
        recordRoll({ label: "Incoming concealment", formula: "1d100 · " + chance + "% miss chance",
          rolls: roll.rolls, total: roll.total, verdict: roll.total <= chance ? "The attack misses because of concealment."
            : "The attack gets through concealment.",
        });
      }}
    />}
    {tightTunnels && <TightTunnels {...tightTunnels}
      moveBlocked={Boolean(conditionActionRestriction || concealedRewind || unconsciousFromNonlethal)}
      runBlocked={Boolean(fullRoundHpRestriction)} />}
    {brutishSwamper && <BrutishSwamper {...brutishSwamper}
      attitudeChanged={effects.some(({ id }) => id === stubbornAttitudeId)}
      onCheck={({ skill, modifier, dc, changesAttitude }) => {
        const adjusted = modifier - brutishSwamper.stubbornPenalty;
        const roll = rollD20Check(adjusted);
        const success = roll.total >= dc;
        const spent = changesAttitude && effects.some(({ id }) => id === stubbornAttitudeId);
        if (success && changesAttitude && !spent) {
          onEffectsChange((current) => current.some(({ id }) => id === stubbornAttitudeId) ? current : [...current, {
            id: stubbornAttitudeId, name: "Stubborn attitude change", target: "self", bonus: 0, roundsRemaining: 1, daysRemaining: 1,
            description: "The character has already changed attitude one step in this 24-hour period.",
          }]);
        }
        recordRoll({ label: `Stubborn ${skill} check`,
          formula: `1d20 ${modifier >= 0 ? "+" : "−"} ${Math.abs(modifier)} − ${brutishSwamper.stubbornPenalty} · DC ${dc}`,
          rolls: roll.rolls, total: roll.total, outcome: roll.outcome,
          verdict: !success ? `Failure against DC ${dc}.`
            : spent ? "The 24-hour attitude change has already been used."
              : changesAttitude ? "Success. Change the character’s attitude one step." : `Success against DC ${dc}.`,
        });
      }}
    />}
    {fortune && <label className="attack-damage-toggle"><input type="checkbox" checked={fortuneArmed}
      disabled={Boolean(fortune.fortuneSpent) || Boolean(concealedRewind)} onChange={(event) => setFortuneReady(event.target.checked)} />
      {fortune.fortuneSpent ? "Fortune used this round" : "Use Fortune on the next eligible roll"}</label>}
    {planarForm && <label className="attack-damage-toggle"><input type="checkbox" checked={materialOpponent}
      onChange={(event) => setMaterialOpponent(event.target.checked)} /> Current opponent is on the Material Plane</label>}
    <div className="hit-point-controls">
      <label>Current HP<input aria-label="Current HP" type="number" min="-9999" max="9999" step="1"
        value={hitPointEntry ?? currentHitPoints} onBlur={() => setHitPointEntry(undefined)} onChange={(event) => {
          // A blank number input can be an incomplete minus sign, not 0 HP.
          const { value, valueAsNumber } = event.currentTarget;
          if (Number.isSafeInteger(valueAsNumber)) {
            setHitPointEntry(undefined);
            onCurrentHitPointsChange(Math.max(-9999, Math.min(9999, valueAsNumber)), "manual");
          } else {
            setHitPointEntry(value);
          }
        }} /></label>
      <p>of <strong>{maximumHitPoints}</strong> maximum</p>
      {sourcedTemporaryHp && <p>{sourcedTemporaryHp.name} <output aria-label={sourcedTemporaryHp.name}>{sourcedTemporaryHp.points}</output></p>}
      <label>Temporary HP<input aria-label="Temporary HP" type="number" min="0" max="9999" value={temporaryHitPoints} onChange={event => onTemporaryHitPointsChange(Math.max(0, Math.min(9999, Number(event.target.value) || 0)))} /></label>
      <label>Nonlethal damage<input aria-label="Nonlethal damage" type="number" min="0" max="9999" value={nonlethalDamage} onChange={event => onNonlethalDamageChange(Math.max(0, Math.min(9999, Number(event.target.value) || 0)), "damage")} /></label>
      <button type="button" onClick={() => { onCurrentHitPointsChange(maximumHitPoints, "healing"); onTemporaryHitPointsChange(0); if (sourcedTemporaryHp) sourcedTemporaryHp.spend(sourcedTemporaryHp.points); onNonlethalDamageChange(0); }}>Heal to full</button>
    </div>
    {!suffocationPhase && currentHitPoints === 0 && stabilization?.ferocity && <p className="hint" role="status">Ferocity keeps you conscious and staggered at 0 HP.</p>}
    {!suffocationPhase && currentHitPoints < 0 && (stabilization?.ferocity && currentHitPoints > -stabilization.constitution
      ? <p className="hint" role="status">Ferocity keeps you conscious and staggered. Lose 1 HP each round until healed or at the death threshold.</p>
      : regenerationWorking
      ? <p className="hint" role="status">Below 0 HP. Unconscious under the normal rules; active regeneration prevents death.</p>
      : !stabilization || stabilization.diehard
        ? <p className="hint" role="status">Below 0 HP. Apply your character’s stabilization and death rules separately{stabilization?.diehard ? " (Diehard)" : ""}.</p>
      : currentHitPoints <= -stabilization.constitution
        ? <p className="hint" role="status">Below 0 HP. At or past the normal death threshold ({-stabilization.constitution} HP).</p>
        : stabilization.stable
          ? <p className="hint" role="status">Below 0 HP. Stable. No in-combat stabilization check needed.</p>
          : <div className="effect-form" role="group" aria-label="Stabilization">
            <p className="hint">Below 0 HP. If dying, make a DC 10 Constitution check on your turn. The penalty is {-currentHitPoints}.</p>
            <label className="attack-damage-toggle"><input type="checkbox" checked={continuousStabilizationDamage}
              onChange={event => setContinuousStabilizationDamage(event.target.checked)} />Taking continuous damage</label>
            <button type="button" onClick={rollStabilization}>{continuousStabilizationDamage ? "Apply automatic stabilization failure" : "Roll to stabilize"}</button>
            <button type="button" onClick={stabilization.onRecordStable}>Record stabilization from aid</button>
            <p className="hint">Record aid only after successful first aid or a Stabilize spell.</p>
          </div>)}
    {(unconsciousFromNonlethal || (currentHitPoints > 0 && nonlethalDamage === currentHitPoints)) && <p className="nonlethal-warning" role="alert">
      {unconsciousFromNonlethal ? "Nonlethal damage exceeds current HP: unconscious." : "Nonlethal damage equals current HP: staggered."}
    </p>}
    <div className="quick-hp-controls">
      <label>Amount<input aria-label="Hit point adjustment" type="number" min="1" max="9999" value={adjustment} onChange={(event) => setAdjustment(Math.max(1, Math.min(9999, Number(event.target.value) || 1)))} /></label>
      {resilientBody && <label>Incoming precision damage<input aria-label="Incoming precision damage" type="number" min="0" max={adjustment}
        value={Math.min(adjustment, incomingPrecision)} onChange={(event) => {
          setIncomingPrecision(Math.max(0, Math.min(adjustment, Math.trunc(Number(event.target.value)) || 0)));
        }} /><small>Resilient Body converts surviving precision damage to nonlethal. Above maximum HP, excess nonlethal becomes lethal unless regeneration is working.</small></label>}
      {Boolean(studentOfStone?.fortification) && damageFromAttack && <label>Extra damage from critical or sneak attack
        <input type="number" min={0} max={adjustment} value={Math.min(adjustment, fortificationExtra)}
          onChange={(event) => setFortificationExtra(Math.min(adjustment, Math.max(0, Math.trunc(Number(event.target.value)) || 0)))} />
      </label>}
      <button type="button" className="damage-button" onClick={() => takeDamage(adjustment, damageFromAttack, false, damageType, nonlethalHit)}>Take {adjustment} damage</button>
      {evasion && <>
        <label>Incoming Reflex DC<input type="number" min={1} max={999} value={incomingReflexDc}
          onChange={(event) => setIncomingReflexDc(event.target.value)} /></label>
        {catsLuck && !catsLuck.used && <label className="attack-damage-toggle">
          <input type="checkbox" checked={useCatsLuckForDamage} onChange={(event) => setUseCatsLuckForDamage(event.target.checked)} />
          Use Cat's Luck on this save
        </label>}
        <button type="button" disabled={!validReflexDamageDc} onClick={resolveReflexDamage}>Resolve Reflex half-damage</button>
        {!evasion.canEvade && <small>Evasion requires light armor or no armor and the ability to act.</small>}
      </>}
      <button type="button" onClick={heal}>Heal {adjustment} HP</button>
      <button type="button" onClick={() => applyMagicalHealing(adjustment)}>Receive magical healing ({adjustment}{magicalHealingBonus ? ` + ${magicalHealingBonus} fate` : ""})</button>
      <small>Damage reduction and energy resistance apply before temporary HP.{previewDr > 0 ? ` Current DR: ${previewDr}.` : ""}
        {currentRegeneration > 0 && " Regeneration restores HP on eligible rounds; it does not convert damage to nonlethal. Mark qualifying damage below to suppress it next round."}
      </small>
      <label className="attack-damage-toggle"><input aria-label="Damage came from an attack" type="checkbox" checked={damageFromAttack} onChange={event => setDamageFromAttack(event.target.checked)} />Damage came from an attack</label>
      {incorporeal && <label>Damage source while incorporeal
        <select value={incorporealDamageSource} onChange={(event) => setIncorporealDamageSource(event.target.value)}>
          <option value="nonmagical">Nonmagical attack or falling damage</option>
          <option value="corporeal-magic">Corporeal magical attack</option>
          <option value="full">Incorporeal, ghost touch, force, channel energy, or other applicable damage</option>
        </select>
      </label>}
      {invulnerabilityReduction > 0 && <label className="attack-damage-toggle">
        <input type="checkbox" checked={incomingNonlethal} onChange={(event) => setIncomingNonlethal(event.currentTarget.checked)} />
        Incoming damage is nonlethal
      </label>}
      {jungleDamageReduction > 0 && <label className="attack-damage-toggle">
        <input type="checkbox" checked={damageFromSwarm} onChange={(event) => setDamageFromSwarm(event.currentTarget.checked)} />
        Damage came from a creature with the swarm subtype
      </label>}
      {stoneWard && damageFromAttack && <label className="attack-damage-toggle">
        <input type="checkbox" checked={incomingMelee} onChange={(event) => setIncomingMelee(event.target.checked)} /> Incoming attack is melee
      </label>}
      {hasTypedDamage && <label>Incoming damage type
        <select value={damageType} onChange={(event) => setIncomingDamageType(event.target.value as IncomingDamageType)}>
          <option value="physical">Physical</option>
          {weaponDamageReduction && incomingWeaponDamageTypes.map((type) => <option value={type} key={type}>{type[0].toUpperCase() + type.slice(1)}</option>)}
          <option value="acid">Acid</option><option value="fire">Fire</option><option value="cold">Cold</option><option value="electricity">Electricity</option><option value="sonic">Sonic</option>
          <option value="other">Other energy or damage that bypasses DR</option>
        </select>
      </label>}
      {ironBodyActive && <p className="hint">{ironBodySource} prevents drinking and playing wind instruments. You weigh ten times as much and sink in water. {ironBodySource === "Cabochon Form" ? "You are vulnerable to effects that harm crystalline creatures, including Shatter." : "You are vulnerable to special attacks against iron golems."}</p>}
      {previewDr > 0 && <label className="attack-damage-toggle"><input aria-label="Damage bypasses damage reduction" type="checkbox" checked={damageBypassesDamageReduction} onChange={event => setDamageBypassesDamageReduction(event.target.checked)} />Damage bypasses damage reduction</label>}
      {([["magic", magicBypassDr], ["chaotic", chaoticBypassDr], ["adamantine", Math.max(adamantineBypassDr, wardApplies && damageFromAttack ? stoneWardDr : 0)]] as const).filter(([, value]) => value > 0)
        .map(([bypass]) => <label key={bypass} className="attack-damage-toggle"><input type="checkbox" checked={damageReductionBypass[bypass]}
          onChange={(event) => setDamageReductionBypass((current) => ({ ...current, [bypass]: event.target.checked }))} /> Incoming attack is {bypass === "magic" ? "magical" : bypass}</label>)}
      {currentRegeneration > 0 && <label className="attack-damage-toggle"><input type="checkbox" checked={damageBypassesRegeneration} onChange={event => setDamageBypassesRegeneration(event.target.checked)} />
        {perfectBastionActive ? "Damage is not from the active Bastion of Good target" : "This damage suppresses regeneration"}
      </label>}
    </div>
    {scarificationLimit > 0 && <fieldset className="precision-damage-controls">
      <legend>Scarification</legend>
      <p>Bleed damage you can ignore this round <output aria-label="Bleed reduction remaining">{scarificationRemaining}</output> of {scarificationLimit}</p>
      <label>Incoming bleed damage
        <input type="number" min={1} max={9999} step={1} value={incomingBleed}
          onChange={(event) => setIncomingBleed(event.currentTarget.value)} />
      </label>
      <button type="button" className="damage-button" disabled={!validBleedAmount} onClick={takeBleedDamage}>Apply bleed damage</button>
      {scarredRagerLevel >= 15 && <button type="button" disabled={ignoredBleedEffect} onClick={ignoreBleedEffect}>
        {ignoredBleedEffect ? "Bleed effect ignored this round" : "Ignore one bleed effect this round"}
      </button>}
    </fieldset>}
    {onFireDamage && effects.some(({ id }) => id === giveMeFireRoundId) && <p role="status">Give Me Fire restored a round of Rage this round.</p>}
    {currentRegeneration > 0 && regenerationSuppression?.currentRound && <p className="hint" role="status">Regeneration is suppressed this round.</p>}
    {currentRegeneration > 0 && regenerationSuppression?.nextRound && <p className="hint" role="status">Regeneration will be suppressed next round.</p>}
    {roundHealingResult && <p role="status">{roundHealingResult}</p>}
    {monkKiActions && <fieldset className="precision-damage-controls">
      <legend>Monk ki actions</legend>
      <p>{monkKiActions.ki.remaining} ki available</p>
      <button type="button" disabled={swiftMaintenanceSpent || monkKiActions.ki.remaining < 1}
        onClick={() => spendMonkKi(monkKiDodgeId)}>Spend 1 ki for +4 dodge AC (swift)</button>
      {monkKiActions.canIncreaseSpeed && <button type="button" disabled={swiftMaintenanceSpent || monkKiActions.ki.remaining < 1}
        onClick={() => spendMonkKi(monkKiSpeedId)}>Spend 1 ki for +20 ft. land speed (swift)</button>}
    </fieldset>}
    {windStep && <WindStepControls distance={windStep.distance + windStepDistanceBonus}
      airborne={windStepAirborne} sustainedRounds={windStepSustainRounds} kiRemaining={windStep.ki?.remaining ?? 0}
      swiftUsed={swiftMaintenanceSpent} blocked={windStep.movementBlocked || inGrapple || lockjawHolding || grappleCondition === "pinned"}
      windSpeed={windSpeed} onWindChange={setWindSpeed} onMove={useWindStep} onSpendKi={spendWindStepKi}
      onLand={() => onEffectsChange((current) => current.filter(({ id }) => id !== windStepAirborneId))} />}
    {tenetOfLife && <fieldset className="precision-damage-controls">
      <legend>Tenet of Life</legend>
      <p>Record a breach if you killed a helpless or unconscious living foe, or stood by while the killing occurred.</p>
      <button type="button" onClick={breachTenetOfLife}>Record Tenet of Life breach</button>
    </fieldset>}
    {wholenessOfBody && <WholenessOfBodyControls
      spirit={wholenessOfBody.spirit} kiRemaining={wholenessOfBody.ki.remaining}
      monkLevel={wholenessOfBody.monkLevel} dc={wholenessOfBody.dc}
      selfCanHeal={nonlethalDamage > 0 || (!wholenessOfBody.spirit && currentHitPoints < maximumHitPoints)}
      unconsciousFromNonlethal={unconsciousFromNonlethal} onHeal={applyWholenessOfBody} />}
    {healingKi && <HealingKiControls monkLevel={healingKi.monkLevel} enhanced={healingKi.enhanced}
      remaining={healingKi.ki.remaining} swiftUsed={swiftMaintenanceSpent}
      unconsciousFromNonlethal={unconsciousFromNonlethal} onHeal={useHealingKi} />}
    {honeBody && <HoneBodyControls greater={honeBody.greater} remaining={honeBody.ki.remaining}
      hasAbilityDamage={honeBody.hasAbilityDamage} wounded={currentHitPoints < maximumHitPoints}
      swiftUsed={swiftMaintenanceSpent} onAbilityDamageChange={honeBody.onAbilityDamageChange} onWard={grantHoneBodyWard} />}
    {honeSoul && <HoneSoulControls monkLevel={honeSoul.monkLevel} remaining={honeSoul.ki.remaining}
      used={dispelUsedThisRound} onDispel={useHoneSoul} />}
    {guardianFeline && <GuardianFelineControls level={guardianFeline.level} form={guardianFeline.form} ki={guardianFeline.ki.remaining}
      spentStandard={felineStandardUsed} cannotTransform={guardianFeline.cannotTransform}
      onTransform={transformGuardianFeline} onRevert={endGuardianFeline} />}
    {defensiveAid && <DefensiveAidControls remaining={defensiveAid.remaining} allowedArmor={defensiveAid.allowedArmor}
      canReact={defensiveAid.canReact} swiftUsed={swiftMaintenanceSpent} nextSwiftReserved={swiftReservedForNextRound}
      mastery={defensiveAid.mastery} pendingDamage={defensiveMasteryDamage} canSpendKi={Boolean(defensiveAid.ki?.remaining)}
      onAid={useDefensiveAid} onNegate={() => resolveDefensiveMastery(true)} onKeepDamage={() => resolveDefensiveMastery(false)} />}
    {calmingStrike && <CalmingStrikeControls level={calmingStrike.level} dc={calmingStrike.dc}
      remaining={calmingStrike.remaining} swiftUsed={swiftMaintenanceSpent} nextSwiftReserved={swiftReservedForNextRound}
      onCalm={useCalmingStrike} />}
    {spiritSense && <button type="button" disabled={swiftMaintenanceSpent || spiritSense.ki.remaining < 1} onClick={useSpiritSense}>
      Activate Spirit Sense for {spiritSense.rounds} {spiritSense.rounds === 1 ? "round" : "rounds"} (1 ki, swift)
    </button>}
    {soulJudgment && <SoulJudgmentControls remaining={soulJudgment.ki.remaining} used={dispelUsedThisRound} onJudge={useSoulJudgment} />}
    {studentOfStone && <>
      <StoneConfirmationControls armorClass={studentOfStone.armorClass} onConfirm={confirmIncomingStoneCritical} />
      {studentOfStone.grounded && <label className="attack-damage-toggle"><input type="checkbox" checked={studentOfStone.grounded.checked}
        onChange={(event) => studentOfStone.grounded?.onChange(event.target.checked)} /> You and your opponent are touching the ground</label>}
      {studentOfStone.bones && studentOfStone.ki && <fieldset className="precision-damage-controls">
        <legend>Student of Stone ki</legend>
        <button type="button" disabled={swiftMaintenanceSpent || studentOfStone.ki.remaining < 1} onClick={() => activateStoneProtection("magic")}>
          Gain DR 2/magic (1 ki, swift)
        </button>
        {studentOfStone.chaoticDr > 0 && <button type="button" disabled={swiftMaintenanceSpent || studentOfStone.ki.remaining < 1}
          onClick={() => activateStoneProtection("chaotic")}>Gain DR {studentOfStone.chaoticDr}/chaotic (1 ki, swift)</button>}
        {studentOfStone.tremorsense > 0 && <button type="button" disabled={swiftMaintenanceSpent || studentOfStone.ki.remaining < 1}
          onClick={() => activateStoneProtection("tremorsense")}>Gain tremorsense {studentOfStone.tremorsense} ft. (1 ki, swift)</button>}
      </fieldset>}
    </>}
    {shaitan?.style && (shaitanStyleActive
      ? <button type="button" className="secondary-button" onClick={endShaitanStyle}>End Shaitan Style</button>
      : <button type="button" disabled={swiftMaintenanceSpent} onClick={enterShaitanStyle}>Enter Shaitan Style (swift)</button>)}
    {elementalFist && <ElementalFistControls acidOnly={elementalFist.acidOnly} canStagger={Boolean(shaitan?.skin)} prepared={preparedElementalFist}
      remaining={elementalFist.remaining} spentThisRound={elementalFist.spentThisRound}
      onPrepare={setPreparedElementalFist} onCancel={() => setPreparedElementalFist(undefined)} />}
    {shaitan?.earthblast && shaitanStyleActive && elementalFist && <EarthblastControls dc={shaitan.dc}
      remaining={elementalFist.remaining} blocked={earthblastUsed || grappleCondition === "pinned"} onBlast={useShaitanEarthblast} />}
    {treetop && <WoodAffinityControls brokenItems={treetop.brokenItems} remaining={treetop.ki.remaining}
      canLunge={canStartWoodLunge} lunging={woodLungeActive} onRestore={restoreBrokenWood}
      onLunge={treetop.canLunge ? startWoodLunge : undefined}
      onEndLunge={() => onEffectsChange((current) => current.filter(({ id }) => id !== woodLungeReachId))} />}
    {treetop?.canUseFreedom && <button type="button" disabled={swiftMaintenanceSpent || treetop.ki.remaining < 1} onClick={activateTreetopFreedom}>
      Activate Treetop Freedom of Movement (1 ki, swift)
    </button>}
    {(onAdvanceDailyUses || constructHiding?.active || effects.some((effect) => effect.id === giantBaiterEffectId || effect.daysRemaining || effect.blight || effect.hoarfrost || effect.hagsEye || effect.weatherControl || isCovenAid(effect) || isVainGlamour(effect) || isSpiritPact(effect) || isShelteredSoul(effect) || effect.id === witchHutId || effect.id === eternalSlumberDoseId || conduitSurgeEffect(effect) || isCovenantEffect(effect) || isFrostfoot(effect) || isJinxTrackingEffect(effect) || isStoneSpiritEffect(effect) || isAshiftahBattleEffect(effect) || isBreathSiphonEffect(effect) || effect.id === soulWalkerEffectId || effect.id === hagCronyEffectId || isPatronInvocation(effect) || isRaptureTimer(effect))) && <button type="button" className="secondary-button"
      onClick={() => {
        onAdvanceDailyUses?.();
        if (constructHiding?.active) constructHiding.onEnd();
        onEffectsChange((current) => current.flatMap((effect) => {
          if (effect.id === giantBaiterEffectId) return [];
          if (effect.id.startsWith(ritualHexFatiguePrefix) || effect.id.startsWith(primalBlessingEffectPrefix) || isHerbalSuppression(effect) || conduitSurgeEffect(effect) || isFrostfoot(effect) || isJinxTrackingEffect(effect) || isStoneSpiritEffect(effect) || isAshiftahBattleEffect(effect) || isDimensionalContact(effect) || effect.id === coralImmovabilityEffectId || isBeckoningChill(effect) || isMistShroud(effect) || isWaterSightDailyEffect(effect) || isBreathSiphonEffect(effect) || effect.id === symbiosisFlightId || effect.id === soulWalkerEffectId || effect.id === hagCronyEffectId || effect.id === sunderHopeEffectId || isPatronInvocation(effect) || effect.id === invokePatronActionId) return [];
          if (effect.hagsEye || effect.naturalDisaster || isCovenAid(effect) || isVainGlamour(effect) || isShelteredSoul(effect)
            || isUnnervedBeasts(effect) || effect.id === feralSpeechId || effect.id === shadowboundBlindId || effect.id === witchHutId || effect.id === eternalSlumberDoseId) return [];
          if (effect.hoarfrost) return [advanceHoarfrost(effect, 14400)];
          if (effect.weatherControl) return advanceWeatherControl(effect, 14400);
          if (isSpiritPact(effect)) return advanceSpiritPact(effect, 14400);
          if (isCovenantEffect(effect)) return advanceCovenantEffect(effect, 14400);
          if (effect.blight) return [{ ...effect, blight: { ...effect.blight, days: Math.min(99999, effect.blight.days + 1) } }];
          if (isRaptureTimer(effect)) return effect.roundsRemaining > 14400 ? [{ ...effect, roundsRemaining: effect.roundsRemaining - 14400 }] : [];
          if (!effect.daysRemaining) return [effect];
          return effect.daysRemaining > 1 ? [{ ...effect, daysRemaining: effect.daysRemaining - 1 }] : [];
        }));
      }}>Advance day for active effects</button>}
    {recurringHealing.length > 0 && <section className="recurring-healing" aria-labelledby="recurring-healing-heading">
      <div><h4 id="recurring-healing-heading">Recurring healing</h4><p>Activate conditional abilities when their requirement is currently true. Fast healing and regeneration restore HP when you advance the round. Qualifying damage stops regeneration on the following round.</p></div>
      <ul>{recurringHealing.map((rule) => {
        const active = !rule.condition || effects.some((effect) => effect.id === healingEffectId(rule));
        return <li key={rule.id}><div><strong>{rule.kind === "fastHealing" ? "Fast healing" : "Regeneration"} {rule.value}</strong><span>{rule.source} · {rule.condition ?? "Always active"}</span></div>{rule.condition && <button type="button" aria-pressed={active} onClick={() => toggleRecurringHealing(rule)}>{active ? `Deactivate ${rule.label}` : `Activate ${rule.label}`}</button>}</li>;
      })}</ul>
    </section>}
    {onGrappleConditionChange && <fieldset className="precision-damage-controls">
      <legend>Grapple condition</legend>
      <label>Current grapple condition<select value={grappleCondition} onChange={(event) => {
        const condition = event.target.value as GrappleCondition;
        if (treetopFreedomActive && (condition === "grappled" || condition === "pinned")) return;
        endJointLock();
        unlinkWhirlingHold();
        setDramaticSlamReady(false);
        setCounterThrowStatus((current) => current === "available" ? current : "spent");
        setGrabReady(false);
        setGrappleStartedThisRound(false);
        setRapidGrapplerReady(false);
        setHazardEscapePending(false);
        setStunningPinReady(false);
        setNeckbreakerReady(false);
        onGrabHoldChange?.(undefined);
        onGrappleConditionChange(condition);
      }}>
        <option value="none">None</option>
        <option value="grappled" disabled={treetopFreedomActive && grappleCondition !== "grappled"}>Grappled</option>
        <option value="pinning">Holding an opponent pinned</option>
        <option value="pinned" disabled={treetopFreedomActive && grappleCondition !== "pinned"}>Pinned</option>
      </select></label>
      {inGrapple && <p className="hint">Grappling restricts movement{grappleDexterityPenalty ? ` and reduces Dexterity by ${grappleDexterityPenalty}` : ""}.</p>}
      {deepwaterGrapple && !deepwaterGrappleEnded && (deepwaterHold ? <>
        <label className="attack-damage-toggle">
          <input type="checkbox" checked={deepwaterHold.bonus === 0} onChange={(event) => {
            const immune = event.currentTarget.checked;
            onEffectsChange((current) => current.map((effect) => effect.id === deepwaterHoldId ? {
              ...effect, bonus: immune ? 0 : -2,
              description: immune ? "The opponent is immune to sickened." : "The grappled opponent is sickened.",
            } : effect));
          }} /> Held opponent is immune to sickened
        </label>
        <button type="button" onClick={() => releaseGrapple()}>Release Disorienting Grapple</button>
      </> : <button type="button" onClick={markDisorientingGrapple}>Mark opponent held by Disorienting Grapple</button>)}
      {deepwaterGrapple && effects.flatMap((effect) => effect.id.startsWith(deepwaterReleasePrefix) && effect.d20Check ? [
        <DisorientingGrappleCheck key={effect.id} dc={effect.d20Check.targetDc} onResolve={(modifier) => {
          const dc = effect.d20Check?.targetDc ?? 1;
          const result = rollD20Check(modifier);
          const success = result.total >= dc;
          recordRoll({ label: "Disorienting Grapple Acrobatics", formula: `1d20 ${modifier < 0 ? "−" : "+"} ${Math.abs(modifier)} · DC ${dc}`,
            total: result.total, rolls: result.rolls,
            verdict: success ? `Success against DC ${dc}` : `Failure against DC ${dc}. The opponent falls prone.` });
          onEffectsChange((current) => current.flatMap((item) => item.id !== effect.id ? [item] : success ? [] : [{
            ...item, name: "Disorienting Grapple prone", description: "The released opponent is prone until they stand.",
            d20Check: undefined,
          }]));
        }} />,
      ] : [])}
      {grabHold && <>
        <p className="hint">{lockjawHolding ? "Holding an opponent with Improved Lockjaw. You cannot move or use your mouth except to grapple."
          : grabHold === "one-limb" ? "Holding an opponent with one limb." : "Holding an opponent with Grab."}</p>
        <button type="button" className="secondary-button" onClick={() => releaseGrapple()}>Release Grab hold</button>
      </>}
      {grappleCondition === "pinned" && <p className="hint">Escape the pin under Combat maneuvers. The pin restricts movement and prevents weapon attacks.</p>}
      {treetopFreedomActive && <p className="hint">Freedom of Movement prevents new grapples against you.</p>}
      {treetopFreedomActive && (grappleCondition === "grappled" || grappleCondition === "pinned") &&
        <button type="button" onClick={() => escapeWithFreedom()}>Escape grapple or pin automatically</button>}
    </fieldset>}
    {chokehold && onChokeholdChange && <ChokeholdControls
      hold={chokehold} onChange={onChokeholdChange} onRoll={recordRoll} onRelease={releaseGrapple}
    />}
    {jointLockFatigueRounds && <fieldset className="precision-damage-controls">
      <legend>Active Joint Lock</legend>
      <p>The opponent is sickened while you maintain the grapple.</p>
      {!chokehold && <button type="button" className="secondary-button" onClick={() => releaseGrapple()}>Release Joint Lock grapple</button>}
    </fieldset>}
    <section className="combat-attacks" aria-labelledby="combat-attacks-heading">
      {ghostwalkActive && <div>
        <label><input type="checkbox" checked={opponentSeesGhostwalk} onChange={(event) => setOpponentSeesGhostwalk(event.target.checked)} /> The opponent can see you during Ghostwalk</label>
        {!opponentSeesGhostwalk && <small>Ghostwalk adds +2 to the attack. Use the opponent’s AC without Dexterity if it loses that bonus against an invisible attacker.</small>}
      </div>}
      {eyeTargets.length > 0 && <div>
        <label>Evil Eye target for attacks<select value={eyeTarget?.key ?? ""} onChange={(event) => setEvilEyeTargetKey(event.target.value)}>
          <option value="">No Evil Eye penalty</option>
          {eyeTargets.map(({ key, name, penalty }) => <option key={key} value={key}>{name} ({penalty} AC)</option>)}
        </select></label>
      </div>}
      {underfootPosition && <div>
        <label><input type="checkbox" checked={attackGiantUnderfoot} onChange={(event) => setAttackGiantUnderfoot(event.currentTarget.checked)} />
          Attacking {underfootPosition.name} while in its space
        </label>
        <p>{underfootPosition.name} is flat-footed against your attacks from inside its space.</p>
      </div>}
      {(eyeTarget || ignoredWaterCover > 0 || underfootTarget) && <output aria-label="Effective target Armor Class">AC {targetArmorClass}</output>}
      <div className="combat-attacks-heading"><div><h4 id="combat-attacks-heading">Equipped attacks</h4><p>Attack values include abilities, enhancement bonuses, and supported feat modifiers.</p></div><label>Target AC<input aria-label="Target Armor Class" type="number" min="1" max="999" value={baseTargetArmorClass} onChange={event => setTargetArmorClass(Math.max(1, Math.min(999, Number(event.target.value) || 1)))} /></label></div>
      {numerianLiberator && <label>Weapon target hardness<input type="number" min="0" max="999" step="1" value={targetHardness}
        onChange={(event) => setTargetHardness(Math.max(0, Math.min(999, Math.trunc(Number(event.currentTarget.value)) || 0)))} />
        <small>Hard Hitter bypasses up to {numerianLiberator.hardnessBypass} hardness.</small>
      </label>}
      {seaReaver && <label>Water cover included in target AC
        <select value={waterCoverBonus} onChange={(event) => setWaterCoverBonus(Number(event.currentTarget.value))}>
          <option value="0">None</option>
          <option value="4">+4 cover from partial immersion</option>
          <option value="8">+8 improved cover from partial immersion</option>
        </select>
      </label>}
      {favoredEnemies.length > 0 && <label>Favored enemy target<select value={favoredEnemyBonus ? favoredEnemyId : ""} onChange={(event) => {
        setFavoredEnemyId(event.currentTarget.value);
        setFavoredEnemySkill(false);
        setTargetBlocksFavoredEnemy(false);
      }}>
        <option value="">Other creature</option>
        {favoredEnemies.map(({ id, name, bonus }) => <option key={id} value={id}>{name} (+{bonus})</option>)}
      </select></label>}
      {barbarianRage && <BarbarianRageTracker {...barbarianRage} enemy={favoredEnemy} />}
      {(sharptoothBleed > 0 || ongoingBleed.length > 0) && <fieldset>
        <legend>Blood in the Water</legend>
        {sharptoothBleed > 0 && <>
          <p>Raging attacks inflict {sharptoothBleed} bleed on eligible targets.</p>
          <label>Bleed target<input value={bleedTarget} maxLength={50} onChange={(event) => {
            setBleedTarget(event.currentTarget.value);
            setCanTargetBleed(false);
          }} /></label>
          <label><input type="checkbox" checked={canTargetBleed} disabled={!bleedTarget.trim()}
            onChange={(event) => setCanTargetBleed(event.currentTarget.checked)} />
            The target is living and can bleed
          </label>
        </>}
        {ongoingBleed.map(({ effect, bleed }) => <div key={effect.id}>
            <p>{bleed.target} takes <output aria-label={`${bleed.target} bleed per turn`}>{effect.bonus}</output> bleed at the start of its turn.</p>
            <button type="button" disabled={bleed.ticked === true} onClick={() => {
              recordRoll({ label: `${bleed.target} bleed damage`, formula: "Blood in the Water", rolls: [], total: effect.bonus });
              onEffectsChange((current) => current.map((entry) => entry.id === effect.id
                ? { ...entry, sharptoothBleed: { ...bleed, ticked: true } } : entry));
            }}>Record bleed for {bleed.target}</button>
            <button type="button" title="After magical healing or a successful DC 15 Heal check"
              onClick={() => onEffectsChange((current) => current.filter(({ id }) => id !== effect.id))}>Stop {bleed.target} bleeding</button>
          </div>)}
      </fieldset>}
      {giantUnderfoot && maneuvers && <GiantUnderfoot size={giantUnderfoot.size}
        unavailable={!giantUnderfoot.raging ? "Start Rage to use Underfoot."
          : conditionActionRestriction || (unconsciousFromNonlethal || concealedRewind || grappleCondition !== "none"
            ? "You cannot enter the giant’s space now."
            : moveActionSpent || fullAttackTurn?.committed ? "Your move action is spent." : undefined)}
        onEnter={(name, cmd, armorClass) => {
          const modifier = maneuvers.bonus + maneuvers.attackModifier + meleeManeuverBonus + useSpeakerRollBonus("attack");
          const { result, rolls, formula } = rollManeuverCheck(modifier);
          const { success: entered } = resolveCombatManeuver(result, cmd, "underfoot");
          setAttackGiantUnderfoot(true);
          onEffectsChange((current) => [...current, {
            id: giantUnderfootId, name: "Underfoot move action", target: "self", bonus: 0, roundsRemaining: 1,
            description: "You spent a move action attempting to enter a giant’s space.",
            ...(entered ? { giantUnderfoot: { name, armorClass } } : {}),
          }]);
          recordRoll({ label: "Underfoot against " + name, formula: formula + " · CMD " + cmd, rolls,
            total: result.total, outcome: result.outcome, verdict: entered ? "You enter the giant’s space until the end of this turn."
              : "You stay outside the giant’s space.",
          });
        }}
      />}
      {giantBaiter && (() => {
        const { level, constitution, raging, armorClass, canDodge } = giantBaiter;
        const action = level >= 15 ? "free" : level >= 9 ? "swift" : "move";
        const limit = Math.max(0, Math.min(40, level >= 18 ? 3 + constitution : level >= 12 ? 3 : level >= 6 ? 2 : 1));
        const dc = 10 + Math.floor(level / 2) + constitution;
        const duration = Math.max(0, constitution);
        const unavailable = !raging ? "Start Rage to use Giant Baiter."
          : conditionActionRestriction || (unconsciousFromNonlethal || concealedRewind ? "You cannot act now." : undefined)
            || (action === "move" && (moveActionSpent || fullAttackTurn?.committed)
              ? "Your move action is spent." : action === "swift" && swiftMaintenanceSpent ? "Your swift action is spent." : undefined);
        return <GiantBaiter dc={dc} limit={limit} bonus={canDodge ? Math.min(6, Math.floor(level / 3)) : 0}
          action={action} armorClass={armorClass} state={giantBaiterState} unavailable={unavailable}
          onAttempt={(name, giant, modifier) => {
            const key = name.toLowerCase();
            const check = rollD20Check(modifier + (giant ? 0 : 4));
            const saved = resolveAttackRoll(check, dc).hit;
            onEffectsChange((current) => changeGiantBaiter(current, (state) => ({
              ...state,
              ...(action !== "free" ? { action } : {}),
              ...(saved ? { immune: [...state.immune, key].slice(-100) } : duration && limit ? {
                targets: [...state.targets, { name, giant, rounds: duration }].slice(-limit),
              } : {}),
            })));
            recordRoll({ label: name + " Giant Baiter save", formula: (giant ? "Will" : "Will (+4 for non-giant)") + " · DC " + dc,
              rolls: check.rolls, total: check.total, outcome: check.outcome, verdict: saved ? "Immune for 24 hours."
                : duration && limit ? "The target focuses its attacks on you." : "No rounds of compulsion remain.",
            });
          }}
          onRelease={(name) => onEffectsChange((current) => changeGiantBaiter(current, (state) => ({
            ...state, targets: state.targets.filter((entry) => entry.name !== name),
          })))}
        />;
      })()}
      {constructHiding && <HideFromConstructs {...constructHiding}
        canStart={constructHiding.canStart && !conditionActionRestriction && !concealedRewind
          && !constructHidingActivationSpent && !chargeTurnUsed && !fullAttackTurn && !plantTrampleUsed}
        onCheck={(name, intelligent, modifier) => {
          const dc = constructHiding.dc;
          const roll = intelligent ? rollD20Check(modifier) : undefined;
          const detects = roll ? resolveAttackRoll(roll, dc).hit : false;
          onEffectsChange((current) => current.map((effect) => {
            if (effect.id !== hideFromConstructsId) return effect;
            const checks = effect.constructDetection ?? [];
            if (checks.some((check) => check.name.toLowerCase() === name.toLowerCase())) return effect;
            return { ...effect, constructDetection: [...checks, { name, detects }] };
          }));
          if (roll) recordRoll({ label: `${name} detection save`, formula: `Will · DC ${dc}`, rolls: roll.rolls,
            total: roll.total, outcome: roll.outcome, verdict: detects ? "The construct detects you." : "You remain hidden from this construct.",
          });
        }}
      />}
      {ragingDrunk && <RagingDrunk {...ragingDrunk} disabled={Boolean(moveActionSpent || conditionActionRestriction
        || unconsciousFromNonlethal || concealedRewind || grappleCondition === "pinned" || fullAttackTurn?.committed || plantTrampleUsed)} />}
      {drunkenRage && <DrunkenRage {...drunkenRage}
        canAct={!conditionActionRestriction && !unconsciousFromNonlethal && !concealedRewind}
        canDrink={!conditionActionRestriction && !unconsciousFromNonlethal && !concealedRewind && grappleCondition !== "pinned"
          && !drunkenDrinkSpent && !chargeTurnUsed && !fullAttackTurn && !plantTrampleUsed}
        canUseSpeed={drunkenRage.canUseSpeed && !drunkenSpeedActive}
        swingPrepared={drunkenSwing?.bonus ?? 0}
        swingDoubled={drunkenSwing?.drunkenSwingDoubled === true}
        canSwing={!swiftMaintenanceSpent}
        onSwing={(cost, doubled) => {
          onEffectsChange((current) => [...changeDrunkenRage(current, (state) => ({
            ...state, points: state.points.slice(cost),
          })), {
            id: drunkenSwingId, name: "Drunken Swing", target: "self", bonus: cost, roundsRemaining: 1,
            description: "Expand the critical threat range of the next melee attack this round.",
            ...(doubled ? { drunkenSwingDoubled: true } : {}),
          }]);
          setSwiftMaintenanceSpent(true);
        }}
        onDrink={() => {
          onEffectsChange((current) => [...changeDrunkenRage(current, (state) => ({
            ...state, points: [...state.points, drunkenRageDuration],
          })), {
            id: drunkenDrinkId, name: "Drank for Drunken Rage", target: "self", bonus: 0, roundsRemaining: 1,
            description: "Used a standard action without provoking attacks of opportunity.",
          }]);
        }}
        onSpend={(benefit) => {
          const speed: ActiveEffect = {
            id: drunkenSpeedId, name: "Drunken Rage speed", target: "landSpeed", bonus: 20, roundsRemaining: 1,
          };
          onEffectsChange((current) => {
            const updated = changeDrunkenRage(current, (state) => ({
              points: state.points.slice(1),
              reserve: benefit === "rage" ? [...state.reserve, drunkenRageDuration] : state.reserve,
            }));
            return benefit === "speed" ? [...updated, speed] : updated;
          });
        }}
        onTimePass={(rounds) => onEffectsChange((current) => changeDrunkenRage(current, (state) => tickDrunkenRage(state, rounds)))}
      />}
      {barbarianRage?.rage && favoredEnemies.length > 0 && <fieldset>
        <legend>Fight a favored enemy</legend>
        <label className="attack-damage-toggle">
          <input type="checkbox" checked={awareOfFavoredEnemy} onChange={(event) => setAwareOfFavoredEnemy(event.currentTarget.checked)} />
          You are aware of a favored enemy nearby
        </label>
        {awareOfFavoredEnemy && !favoredEnemy && <label className="attack-damage-toggle">
          <input type="checkbox" checked={targetBlocksFavoredEnemy} onChange={(event) => setTargetBlocksFavoredEnemy(event.currentTarget.checked)} />
          This target blocks the way to the favored enemy
        </label>}
        {hatefulAttackRestriction && <p className="hint">{hatefulAttackRestriction}</p>}
        {mustCheckHatefulWill && hatefulWillOutcome === undefined && <button type="button" disabled={Boolean(concealedRewind)} onClick={() => {
          const will = checks.find(({ id }) => id === "will");
          if (!will) return;
          rollCheck({ ...will, name: "Hateful Rage Will save" }, "standard", false, ({ natural, total }) => {
            const success = natural === 20 || (natural !== 1 && total >= 20);
            barbarianRage.onWillOutcome(success);
            return success ? "Success against DC 20. You can attack another creature this round."
              : "Failure against DC 20. Attack the favored enemy or move closer to it.";
          });
        }}>Roll Hateful Rage Will save</button>}
      </fieldset>}
      {barbarianRage?.rage && barbarianRage.hasAmplifiedByHate && favoredEnemy && <AmplifiedByHate enemyBonus={favoredEnemyBonus}
        onSave={(dc, modifier) => {
          const result = rollD20Check(modifier);
          const success = resolveAttackRoll(result, dc).hit;
          recordRoll({ label: "Amplified by Hate target save",
            formula: `1d20 ${modifier < 0 ? "−" : "+"} ${Math.abs(modifier)} · DC ${dc} · ${favoredEnemy.name}`,
            rolls: result.rolls, total: result.total, outcome: result.outcome, verdict: `${success ? "Success" : "Failure"} against DC ${dc}` });
        }} />}
      {trapSenseArmorClass !== undefined && <p>AC against trap attacks <output aria-label="AC against trap attacks">{trapSenseArmorClass}</output></p>}
      {spiralingCharge && <SpiralingCharge movements={spiralingCharge} standardOnly={Boolean(fullRoundHpRestriction)}
        weapons={spiralingChargeWeapons.map((weapon) => ({
          id: weapon.id, name: weapon.name, minimumReach: weapon.meleeReach ?? 5, maximumReach: meleeReach(weapon),
        }))} restriction={chargeRestriction} onCharge={charge} />}
      {guardianFeline?.form && maneuvers && <FormCombatControls title="Feline" form={guardianFeline.form}
        landSpeed={maneuvers.landSpeed} canCharge={canFelineCharge} canRake={canFelineRake}
        riders={formRiders.filter(({ id }) => id !== lockjaw?.attackId && !id.startsWith(symbiosisAttackPrefix))} onPounce={useFelinePounce} onRake={useFelineRake} onRider={resolveFormRider} />}
      {plantFormCombat?.constrict && maneuvers && <FormCombatControls title="Plant" form={plantFormCombat}
        riders={formRiders.filter(({ id }) => id !== lockjaw?.attackId && !id.startsWith(symbiosisAttackPrefix))} onRider={resolveFormRider} />}
      {lockjaw && maneuvers && <FormCombatControls title="Lockjaw" form={lockjaw}
        maximumGrabSizeIncrease={lockjaw.maximumSizeIncrease} allowOneLimb={!lockjaw.improved}
        riders={formRiders.filter(({ id }) => id === lockjaw.attackId)} onRider={resolveFormRider} />}
      {symbiosisCombatSize && maneuvers && <FormCombatControls title="Symbiosis" form={{ size: symbiosisCombatSize }}
        riders={formRiders.filter(({ id }) => id.startsWith(symbiosisAttackPrefix))} onRider={resolveFormRider} />}
      {guardianFeline?.form?.trample && <TrampleControls title="Feline trample" size={guardianFeline.form.size}
        dc={guardianFeline.trampleDc} blocked={!canFelineMoveAttack || Boolean(conditionFullRoundRestriction)} onTrample={(targets, dc) => {
          const form = guardianFeline.form;
          if (form?.trample && canFelineMoveAttack && !conditionFullRoundRestriction) resolveTrample(targets, dc,
            { size: form.size, strength: guardianFeline.strength, damage: form.trample }, () => setFelineStandardUsed(true));
        }} />}
      {plantFormCombat?.trample && <TrampleControls title="Plant trample" size={plantFormCombat.size}
        dc={plantFormCombat.trample.dc} blocked={!canPlantTrample} onTrample={(targets, dc) => {
          if (canPlantTrample && plantFormCombat.trample) resolveTrample(targets, dc,
            { size: plantFormCombat.size, strength: plantFormCombat.strength, damage: plantFormCombat.trample.damage }, () => setPlantTrampleUsed(true));
        }} />}
      {softstrikeDamage && <label className="attack-damage-toggle">
        <input type="checkbox" checked={softstrikeNonlethal} onChange={(event) => setSoftstrikeNonlethal(event.target.checked)} />
        Use Feather Touch for nonlethal attacks
      </label>}
      {hurricanePunch && maneuvers && <HurricanePunchControls target={hurricaneTarget}
        hits={hurricaneHits.get(hurricaneTargetKey) ?? 0} largestTarget={hurricanePunch.largestTarget}
        modifier={maneuvers.bonus + maneuvers.attackModifier + meleeManeuverBonus
          + maneuverFeatBonus(maneuvers.featIds, "bull-rush", "improved") + maneuverFeatBonus(maneuvers.featIds, "bull-rush", "greater")
          + (maneuvers.maneuverTraining.get("bull-rush") ?? 0) + impactBullRushBonus}
        swiftUsed={swiftMaintenanceSpent} blocked={inGrapple || grappleCondition === "pinned"}
        avoidsOpportunityAttack={hurricanePunch.avoidsOpportunityAttack} onTargetChange={setHurricaneTarget}
        onPunch={(modifier, targetDefense) => {
          setSwiftMaintenanceSpent(true);
          rollManeuver({ id: "bull-rush", name: `Hurricane Punch against ${hurricaneTarget.trim()}`, modifier, targetDefense,
            hurricanePunch: { extraDistance: hurricanePunch.extraDistance, followLimit: Math.floor(maneuvers.landSpeed / 2) },
          });
        }} />}
      {lifeGivingBlows && <fieldset className="precision-damage-controls">
        <legend>Life-Giving Blows</legend>
        <label>Life-Giving Blows target type<select value={lifeGivingTarget.kind} onChange={(event) => {
          setLifeGivingTarget({ ...lifeGivingTarget, kind: event.target.value as LifeGivingTarget["kind"] });
        }}>
          <option value="other">Other or already vulnerable</option><option value="undead">Undead</option><option value="construct">Construct</option>
        </select></label>
        {lifeGivingTarget.kind !== "other" && <label>Life-Giving Blows target name<input maxLength={60}
          value={lifeGivingTarget.name} onChange={(event) => setLifeGivingTarget({ ...lifeGivingTarget, name: event.target.value })} /></label>}
        {lifeGivingTarget.kind === "construct" && !lifeGivingBlows.constructs && <p>Life-Giving Blows affects constructs from monk level 10.</p>}
        {lifeGivingHit && <button type="button" disabled={!lifeGivingBlows.ki?.remaining || lifeGivingBlows.rounds < 1} onClick={() => {
          if (!lifeGivingBlows.ki?.remaining || lifeGivingBlows.rounds < 1) return;
          lifeGivingBlows.ki.spend(1);
          const id = lifeGivingBlowsEffectId(lifeGivingHit);
          const previous = lifeGivingEffect(lifeGivingHit);
          onEffectsChange((current) => [...current.filter((effect) => effect.id !== id && effect.id !== previous?.id), {
            id, name: `Life-Giving Blows · ${lifeGivingHit.name}`, target: "enemy", bonus: 0,
            roundsRemaining: lifeGivingBlows.rounds, description: `${lifeGivingHit.name} loses immunity to nonlethal damage.`,
          }]);
          setLifeGivingHit(undefined);
        }}>Spend 1 ki on Life-Giving Blows against {lifeGivingHit.name} (free)</button>}
        {selectedLifeGivingTarget && currentLifeGivingEffect && <LifeGivingBlowsDamage key={currentLifeGivingEffect.id}
          target={selectedLifeGivingTarget.name} rounds={currentLifeGivingEffect.roundsRemaining} onDestroy={(nonlethal) => {
            recordRoll({ label: "Life-Giving Blows destruction", formula: "Nonlethal damage exceeds current hit points",
              rolls: [], total: nonlethal, verdict: `${selectedLifeGivingTarget.name} is destroyed.` });
            onEffectsChange((current) => current.filter(({ id }) => id !== currentLifeGivingEffect.id));
            setLifeGivingHit(undefined);
          }} />}
      </fieldset>}
      {quiveringPalm && <fieldset className="precision-damage-controls">
        <legend>{quiveringPalm.name}</legend>
        <p>Daily uses {quiveringPalm.used ? 0 : 1} / 1 · Fortitude DC {quiveringPalm.dc}</p>
        {!quiveringPalm.used && <>
          <label>{quiveringPalm.name} target name<input maxLength={60} value={palmTarget} onChange={(event) => setPalmTarget(event.target.value)} /></label>
          <label className="attack-damage-toggle"><input type="checkbox" checked={palmImmune} onChange={(event) => setPalmImmune(event.target.checked)} />
            {quiveringPalm.name} target is immune to critical hits</label>
        </>}
        {pendingPalmMark && <>
          <p>Confirm the mark if the blow dealt damage to {pendingPalmMark.targetName}.</p>
          <button type="button" onClick={() => {
            quiveringPalm.setMark(pendingPalmMark);
            setPendingPalmMark(undefined);
          }}>Confirm {quiveringPalm.name} mark</button>
          <button type="button" className="secondary-button" onClick={() => setPendingPalmMark(undefined)}>Skip {quiveringPalm.name} mark if no damage</button>
        </>}
        {quiveringPalm.mark && <>
          <p>Marked target {quiveringPalm.mark.targetName} · {quiveringPalm.mark.daysRemaining} day{quiveringPalm.mark.daysRemaining === 1 ? "" : "s"} remaining</p>
          <label>Marked target Fortitude bonus<input type="number" min="-99" max="99" step="1" value={palmFortitude}
            onChange={(event) => setPalmFortitude(Math.max(-99, Math.min(99, Math.trunc(Number(event.target.value)) || 0)))} /></label>
          {quiveringPalm.outcome === "choice" && <label>Disabling Palm outcome<select value={lethalPalm ? "lethal" : "unconscious"}
            onChange={(event) => setLethalPalm(event.target.value === "lethal")}>
            <option value="unconscious">Knock unconscious</option><option value="lethal">Kill on a failed save</option>
          </select></label>}
          <button type="button" onClick={resolvePalm}>Trigger {quiveringPalm.name} (free)</button>
          <button type="button" className="secondary-button" onClick={() => quiveringPalm.setMark(undefined)}>Remove {quiveringPalm.name} mark</button>
        </>}
        <button type="button" className="secondary-button" disabled={!quiveringPalm.used && !quiveringPalm.mark} onClick={() => {
          palmSequence.current += 1;
          setPendingPalmMark(undefined);
          onEffectsChange((current) => current.filter(({ id }) =>
            !id.startsWith("disabling-palm-unconscious-") && !id.startsWith("incapacitating-palm-unconscious-")));
          quiveringPalm.advanceDay();
        }}>Advance {quiveringPalm.name} day</button>
      </fieldset>}
      {(stunningFist || pendingStunningSaves.length > 0) && <fieldset className="precision-damage-controls">
        <legend>Stunning Fist</legend>
        {stunningFist && <>
          <p>Uses remaining {stunningFist.remaining} / {stunningFist.maximum} · Fortitude DC {stunningFist.dc}{stunningFist.spentThisRound ? " · Used this round" : ""}</p>
          {availableStunningConditions.length > 1 && <label>Stunning Fist condition
            <select value={stunningEffect.condition} onChange={(event) => setStunningCondition(event.target.value)}>
              {availableStunningConditions.map(({ condition }) => <option key={condition}>{condition}</option>)}
            </select>
          </label>}
          <label>Stunning Fist target Fortitude bonus<input type="number" min="-99" max="99" step="1" value={stunningFortitude}
            onChange={(event) => setStunningFortitude(Math.max(-99, Math.min(99, Math.trunc(Number(event.target.value)) || 0)))} /></label>
          <label className="attack-damage-toggle"><input type="checkbox" checked={stunningImmune} onChange={(event) => setStunningImmune(event.target.checked)} />
            Target is immune to the selected Stunning Fist condition</label>
          {stunningFist.debilitatingBlows && stunningEffect.condition === "Stunned" && <fieldset className="precision-damage-controls">
            <legend>Debilitating Blows</legend>
            <p className="hint">A stunned target becomes entangled{stunningFist.debilitatingBlows.exhausts ? " and exhausted" : ""} for 1 round after the stun ends.</p>
            <label className="attack-damage-toggle"><input type="checkbox" checked={targetImmuneToEntangled} onChange={(event) => setTargetImmuneToEntangled(event.target.checked)} />
              Target is immune to being entangled</label>
            {stunningFist.debilitatingBlows.exhausts && <label className="attack-damage-toggle"><input type="checkbox" checked={targetImmuneToExhausted} onChange={(event) => setTargetImmuneToExhausted(event.target.checked)} />
              Target is immune to being exhausted</label>}
            {stunningFist.debilitatingBlows.extension && <label className="attack-damage-toggle"><input type="checkbox"
              checked={extendDebilitatingBlows && stunningFist.debilitatingBlows.extension.available} disabled={!stunningFist.debilitatingBlows.extension.available}
              onChange={(event) => setExtendDebilitatingBlows(event.target.checked)} />
              Spend 1 ki on the unarmed attack for {stunningFist.debilitatingBlows.extension.rounds} rounds of Debilitating Blows</label>}
          </fieldset>}
          {stunningFist.canPin && <button type="button" disabled={!canUseStunningFist || !stunningPinReady || grappleCondition !== "pinning" || swiftMaintenanceSpent}
            onClick={() => {
              const attempt = startStunningFist({ viaPin: true });
              if (!attempt) return;
              setStunningPinReady(false);
              setSwiftMaintenanceSpent(true);
              resolveStunningFist(attempt, "Stunning Pin");
            }}>Use Stunning Pin (swift)</button>}
          {stunningFist.canPin && <p className="hint">A successful pin this round unlocks Stunning Pin.</p>}
          {stunningFist.canNeckbreaker && <fieldset className="precision-damage-controls">
            <legend>Neckbreaker feat</legend>
            <p className="hint">After a successful grapple check, use one Stunning Fist attempt against a pinned or helpless target your size or smaller. The unarmed attack takes a −5 penalty.</p>
            <label className="attack-damage-toggle"><input type="checkbox" checked={neckbreakerLarger} onChange={(event) => setNeckbreakerLarger(event.target.checked)} />
              Neckbreaker target is larger than you</label>
            {grappleCondition !== "pinning" && <label className="attack-damage-toggle">
              <input type="checkbox" checked={neckbreakerHelpless} onChange={(event) => setNeckbreakerHelpless(event.target.checked)} />Neckbreaker target is helpless</label>}
            <label className="attack-damage-toggle"><input type="checkbox" checked={neckbreakerTarget.immune}
              onChange={(event) => setNeckbreakerTarget({ ...neckbreakerTarget, immune: event.target.checked })} />
              Neckbreaker target has no distinct head and neck or is immune to critical hits</label>
            <label>Neckbreaker target ability
              <select value={neckbreakerTarget.ability} onChange={(event) => setNeckbreakerTarget({
                ...neckbreakerTarget, ability: event.target.value === "Dexterity" ? "Dexterity" : "Strength",
              })}><option>Strength</option><option>Dexterity</option></select>
            </label>
            <label>Neckbreaker target current {neckbreakerTarget.ability} score
              <input type="number" min="0" max="99" step="1" value={neckbreakerTarget.score} onChange={(event) => setNeckbreakerTarget({
                ...neckbreakerTarget, score: Math.max(0, Math.min(99, Math.trunc(Number(event.target.value)) || 0)),
              })} />
            </label>
          </fieldset>}
          <button type="button" className="secondary-button" disabled={stunningFist.remaining === stunningFist.maximum} onClick={stunningFist.refresh}>Refresh Stunning Fist uses</button>
        </>}
        {pendingStunningSaves.length > 0 && <>
          <p>Resolve the next {stunningAttemptName(pendingStunningSaves[0])} hit if the attack dealt damage to the target.</p>
          <button type="button" onClick={() => {
            resolveStunningFist(pendingStunningSaves[0]);
            setPendingStunningSaves((current) => current.slice(1));
          }}>Roll {stunningAttemptName(pendingStunningSaves[0])} Fortitude save</button>
          <button type="button" className="secondary-button" onClick={() => setPendingStunningSaves((current) => current.slice(1))}>Skip save if no damage</button>
        </>}
      </fieldset>}
      {ghostTouchGrappleDc !== undefined && <fieldset className="precision-damage-controls">
        <legend>Inescapable Grasp ghost touch</legend>
        <label className="attack-damage-toggle"><input type="checkbox" checked={incorporealOpponent} onChange={(event) => {
          setIncorporealOpponent(event.target.checked);
          setGrabReady(false);
        }} />Target is incorporeal</label>
        {incorporealOpponent && <>
          <label>Incorporeal opponent Reflex bonus<input type="number" min="-99" max="99" step="1" value={opponentReflex}
            onChange={(event) => setOpponentReflex(Math.max(-99, Math.min(99, Math.trunc(Number(event.target.value)) || 0)))} /></label>
          <p className="hint">Unarmed hits deal full damage and grapple the target on a failed Reflex save against DC {ghostTouchGrappleDc}.</p>
        </>}
      </fieldset>}
      {precisionDamageRules.length === 0 && (improvised?.held || enlargedReach || titanMauler?.reachReduction || (madDogCombat?.level ?? 0) >= 14 || treetop?.canLunge
        || guardianFeline?.form || plantFormCombat || attackVision?.trueSeeingRange) && targetDistanceControl}
      {madDogCombat && <MadDogCombatControls name={madDogCombat.name} level={madDogCombat.level} rageStrength={madDogCombat.strengthModifier}
        rageSpeedBonus={madDogCombat.speedBonus} flanking={warBeastFlanking} onFlankingChange={setWarBeastFlanking}
        canAct={!conditionActionRestriction && !unconsciousFromNonlethal && grappleCondition !== "pinned" && !concealedRewind}
        canFetch={!swiftMaintenanceSpent} fetchResult={ferociousFetch?.description}
        onWarBeastAttack={rollWarBeastAttack} onFetch={commandFerociousFetch}
        opportunityRemaining={Math.max(0, madDogCombat.attacksPerRound - opportunityAttacksSpent)}
        availableAttacks={madDogCombat.canReact ? activeAttacks.filter((attack) => attack.range === undefined
          && targetDistance <= meleeReach(attack) && (!attack.meleeReach || targetDistance >= attack.meleeReach)
          && !primaryAttackBlocked(attack)) : []}
        triggered={warBeastManeuver} onTrigger={setWarBeastManeuver}
        onOpportunityAttack={(attack) => {
          if (!warBeastManeuver || opportunityAttacksSpent >= madDogCombat.attacksPerRound) return;
          spendOpportunityAttack();
          setWarBeastManeuver(undefined);
          rollAttack(attack, { defenseReaction: true, opportunityLabel: "Throat Cutter opportunity attack" });
        }} />}
      {titanMauler && <TitanMaulerControls rules={titanMauler} targetSize={titanTargetSize} inMelee={titanInMelee}
        hunting={titanHunting} activeEvade={evadeReachActive} distance={targetDistance}
        canEvade={!swiftMaintenanceSpent && !conditionActionRestriction && !unconsciousFromNonlethal}
        onSizeChange={setTitanTargetSize} onMeleeChange={setTitanInMelee}
        onEvade={(targetName, creatureReach) => {
          onEffectsChange((current) => [...current.filter(({ id }) => id !== evadeReachEffectId), {
            id: evadeReachEffectId, name: targetName, description: "Reduced reach against the Titan Mauler this turn.",
            roundsRemaining: 1, bonus: titanMauler.reachReduction, target: "enemy", creatureReach,
          }]);
          setSwiftMaintenanceSpent(true);
        }} />}
      {improvised && <ImprovisedWeaponControls held={improvised.held} canPickUp={improvised.canPickUp}
        blocked={Boolean(conditionActionRestriction || unconsciousFromNonlethal || grappleCondition === "pinned")}
        onReady={(objectName, weapon, pickedUp) => {
          const id = improvisedWeaponPrefix + (globalThis.crypto?.randomUUID?.() ?? Date.now());
          onEffectsChange((current) => [...current.filter((effect) => !effect.id.startsWith(improvisedWeaponPrefix)), {
            id, name: objectName, target: "self", bonus: 0, roundsRemaining: 1, untilEnded: true,
            description: "An object readied for use as an improvised weapon.", improvisedWeapon: weapon,
          }]);
          if (pickedUp) recordRoll({ label: "Impromptu Armament", formula: "Free action", rolls: [], total: 0,
            verdict: `Picked up ${objectName}.` });
        }}
        onRelease={() => onEffectsChange((current) => current.filter((effect) => !effect.id.startsWith(improvisedWeaponPrefix)))} />}
      {improvised?.held && improvised.catchOffGuard && <div className="effect-form">
        <label><input type="checkbox" checked={improvisedUnarmedTarget}
          onChange={(event) => setImprovisedUnarmedTarget(event.currentTarget.checked)} />Improvised melee target is unarmed</label>
        {improvisedUnarmedTarget && <label>Flat-footed Armor Class
          <input type="number" min={1} max={999} step={1} value={improvisedFlatFootedAc}
            onChange={(event) => setImprovisedFlatFootedAc(event.currentTarget.value)} />
        </label>}
      </div>}
      {blinded && <p className="hint">While blinded, treat opponents as having total concealment.</p>}
      {trackConcealment && !blinded && <label>Target concealment
        <select value={targetConcealment} onChange={(event) => setTargetConcealment(event.target.value as AttackConcealment)}>
          <option value="none">None</option>
          <option value="partial">Concealment (20%)</option>
          <option value="total">Total concealment (50%)</option>
        </select>
      </label>}
      {seaReaver?.eyesOfTheStorm && !blinded && targetConcealment === "partial" && <label className="attack-damage-toggle">
        <input type="checkbox" checked={weatherConcealment} onChange={(event) => setWeatherConcealment(event.currentTarget.checked)} />
        Only weather conceals this target
      </label>}
      {attackVision?.fogSight && !blinded && targetConcealment !== "none" && <label className="attack-damage-toggle">
        <input type="checkbox" checked={fogConcealment} onChange={(event) => setFogConcealment(event.target.checked)} />
        Only fog or mist conceals the target and there is enough light to see
      </label>}
      {attackVision?.cinderSight && !blinded && targetConcealment !== "none" && <label className="attack-damage-toggle">
        <input type="checkbox" checked={cinderConcealment} onChange={(event) => setCinderConcealment(event.currentTarget.checked)} />
        Only fire, fog, or smoke conceals the target and there is enough light to see
      </label>}
      {attackVision?.trueSeeingRange && !blinded && targetConcealment !== "none" && <label className="attack-damage-toggle">
        <input type="checkbox" checked={visualConcealment} onChange={(event) => setVisualConcealment(event.target.checked)} />
        Concealment comes from darkness, invisibility, blur, displacement, or an illusion
      </label>}
      {precisionDamageRules.length > 0 && <fieldset className="precision-damage-controls">
        <legend>Precision damage</legend>
        {elementalExecution && <label>Elemental Execution target
          <select value={effectiveExecutionTarget}
            onChange={(event) => setExecutionTarget(event.target.value as typeof executionTarget)}>
            <option value="ordinary">Ordinary target</option>
            <option value="elemental">Creature with the elemental subtype</option>
            {elementalExecution.allowsImmuneOutsiders && <option value="immune-outsider">Outsider immune to critical hits and sneak attack</option>}
          </select>
        </label>}
        {targetDistanceControl}
        <div>{precisionDamageRules.map((rule) => <label key={rule.id}><input type="checkbox" aria-label={`Apply ${rule.label} from ${rule.source}`} checked={enabledPrecisionDamageIds.includes(rule.id)} onChange={event => setEnabledPrecisionDamageIds((current) => event.target.checked ? [...new Set([...current, rule.id])] : current.filter((id) => id !== rule.id))} /><span><strong>{rule.label} +{rule.dice}d6</strong><small>{rule.source} · {rule.condition}{rule.maximumRange ? ` · within ${rule.maximumRange} ft.` : ""}{rule.attackMode === "ranged" ? " · ranged attacks only" : ""}</small></span></label>)}</div>
        <p className="hint">Select a rule only when its listed condition is true. Eligible dice are added automatically to weapon damage rolls.</p>
      </fieldset>}
      {unconsciousFromNonlethal && activeAttacks.length > 0 && <p className="hint">You are unconscious from nonlethal damage and cannot start a weapon attack.</p>}
      {activeAttacks.length === 0 ? <p className="hint">Equip a weapon in Inventory to add it here.</p> : <div>{activeAttacks.map((attack) => {
        const requiresTwoHands = inGrapple && attack.requiresTwoHands;
        const blocked = grappleCondition === "pinned" || requiresTwoHands;
        const attackBlocked = primaryAttackBlocked(attack);
        const nextDamage = pendingDamage[attack.id]?.[0];
        if (attack.rake && !nextDamage) return null;
        return <article key={attack.id}>
          <div><strong>{attack.name}</strong><span>Attack {attack.attack >= 0 ? "+" : ""}{attack.attack} · Damage {attack.damage}{attack.damageBonus ? ` ${attack.damageBonus >= 0 ? "+" : ""}${attack.damageBonus}` : ""}{attack.damageType ? ` ${attack.damageType}` : ""}</span><small>Critical {attack.critical}{attack.range ? ` · Range ${attack.range} ft.` : ""}{attack.nonproficiencyPenalty ? ` · Weapon nonproficiency ${attack.nonproficiencyPenalty}` : ""}{nextDamage && nextDamage.multiplier > 1 ? ` · Next damage ×${nextDamage.multiplier}` : ""}{nextDamage?.stunningAttempt && ` · ${stunningAttemptName(nextDamage.stunningAttempt)} hit`}{nextDamage?.palmAttempt?.sequence === palmSequence.current && ` · ${nextDamage.palmAttempt.name} hit`}</small>
            {requiresTwoHands && <small>Requires two hands.</small>}
            {attack.jotungrip && <small>Jotungrip uses this weapon one-handed with a −2 attack penalty.</small>}
            {attack.weaponSizeDelta && <small>Oversized weapon{attack.gripPenalty ? ` · −${attack.gripPenalty} attack penalty` : ""}</small>}
            {improperThrowDistance(attack) && <small>Target is beyond the improvised throw's maximum range.</small>}
            {attack.naturalRider && <small>{attack.naturalRider === "grab" ? "Can attempt grab after a hit." : "Can attempt trip after a hit."}</small>}
            {(enlargedReach || treetop?.canLunge || guardianFeline?.form || attack.naturalReach !== undefined) && attack.range === undefined && <small>
              {attack.meleeReach ? `${enlargedReach ? enlargedReach + 5 : attack.meleeReach}–` : ""}{meleeReach(attack)} ft. melee reach{woodLungeActive && attack.wooden ? " with Wood Affinity" : ""}
            </small>}
            {attack.selectableDamageTypes && <label>{attack.name} damage type<select value={attack.physicalDamageType}
              onChange={(event) => {
                const damageType = event.target.value;
                setWeaponDamageTypes((current) => ({ ...current, [attack.id]: damageType }));
              }}>
              {attack.selectableDamageTypes.map((damageType) => <option key={damageType} value={damageType}>{damageType}</option>)}
            </select></label>}
            {inGrapple && attack.oneHandedFiringPenalty !== undefined && <small>Fire one-handed only if already loaded{attack.oneHandedFiringPenalty ? ` (${attack.oneHandedFiringPenalty} attack)` : ""}.</small>}
            {grabReady && attack.id === "unarmed-strike" && <small>Grab available under Combat maneuvers.</small>}
            {(attack.ghostTouch || (ghostTouchGrappleDc !== undefined && attack.id === "unarmed-strike")) && <small>Ghost touch</small>}
          </div>
          <div className="attack-roll-actions">
            {!attack.rake && <button type="button" onClick={() => rollOrdinaryAttack(attack)} disabled={attackBlocked || fullAttackTurn?.committed}>Roll {attack.name} attack</button>}
            <button type="button" className="secondary-button" onClick={() => rollDamage(attack)} disabled={blocked}>Roll {attack.name} damage</button>
            {quiveringPalm && attack.id === "unarmed-strike" && <button type="button" disabled={attackBlocked || quiveringPalm.used || !palmTarget.trim()}
              onClick={() => {
                if (attackBlocked) return;
                const palmAttempt = declarePalm();
                if (palmAttempt) rollAttack(attack, { palmAttempt });
              }}>Roll {quiveringPalm.name} attack</button>}
            {stunningFist && (attack.id === "unarmed-strike" || (softstrikeDamage && attack.nonlethal)) && <button type="button" disabled={attackBlocked || !canUseStunningFist}
              onClick={() => {
                if (attackBlocked) return;
                const attempt = startStunningFist();
                if (attempt) rollAttack(attack, { stunningAttempt: attempt });
              }}>{attack.id === "unarmed-strike" ? "Roll Stunning Fist attack" : `Roll Stunning Fist with ${attack.name}`}</button>}
            {stunningFist?.canNeckbreaker && attack.id === "unarmed-strike" && <button type="button" disabled={attackBlocked || !canTryNeckbreaker}
              onClick={() => {
                if (attackBlocked) return;
                const attempt = startStunningFist({ neckbreaker: neckbreakerTarget });
                if (attempt) rollAttack({ ...attack, attack: attack.attack - 5 }, { stunningAttempt: attempt });
              }}>Roll Neckbreaker attack</button>}
          </div>
        </article>;
      })}</div>}
      {fullAttackWeapon && maneuvers && <SingleWeaponFullAttack
        weapon={fullAttackWeapon} weapons={fullAttackWeapons} strikes={fullAttackStrikes}
        rolled={fullAttackTurn?.strikeIds ?? []} speedWeapon={speedWeapon}
        canUse={fullAttackAllowed} locked={Boolean(fullAttackTurn)} ended={Boolean(fullAttackTurn?.ended)}
        onWeapon={setFullAttackWeaponId}
        onSpeedWeapon={(enabled) => setSpeedWeaponIds((current) => enabled
          ? [...new Set([...current, fullAttackWeapon.id])] : current.filter((id) => id !== fullAttackWeapon.id))}
        onStrike={rollFullAttackStrike}
        onEnd={() => setFullAttackTurn((current) => current && { ...current, ended: true })}
      />}
    </section>
    {monkFlurry && <FlurryControls turn={flurryTurn}
      flurry={{ ...monkFlurry, restriction: grappleCondition === "pinned" ? "Pinned creatures cannot flurry."
        : monkFlurry.restriction ?? fullRoundHpRestriction }}
      attacks={activeAttacks.filter((attack) => (!inGrapple || !attack.requiresTwoHands) && !outOfMeleeReach(attack))}
      maneuvers={maneuvers}
      swiftUsed={swiftMaintenanceSpent}
      hasted={Boolean(hasteAttackEffect)}
      stunningFist={stunningFist ? { available: canUseStunningFist, usesKi: useDebilitatingKi, withNonlethalWeapon: Boolean(softstrikeDamage) } : undefined}
      palm={quiveringPalm ? { name: quiveringPalm.name, available: canDeclarePalm } : undefined}
      onUseKi={() => {
        monkFlurry.ki?.spend(1);
        setSwiftMaintenanceSpent(true);
      }}
      onStrike={(attack, flurryStrike, declarations) => rollAttack(attack, {
        flurryStrike,
        stunningAttempt: declarations.stunningFist ? startStunningFist() : undefined,
        palmAttempt: declarations.palm ? declarePalm() : undefined,
      })}
      onManeuver={rollManeuver}
    />}
    {counterGrapple && <CounterGrappleControls
      level={counterGrapple.level}
      remaining={Math.max(0, counterGrapple.attacksPerRound - opportunityAttacksSpent)}
      combatReflexes={counterGrapple.combatReflexes}
      attacks={activeAttacks.filter(({ range, requiresTwoHands }) => range === undefined && (!inGrapple || !requiresTwoHands))}
      pinned={grappleCondition === "pinned"}
      selfFlatFooted={Boolean(maneuvers?.selfFlatFooted)}
      targetArmorClass={targetArmorClass}
      onAttack={(attack, missChance) => {
        spendOpportunityAttack();
        rollAttack(attack, { counterMissChance: missChance });
      }}
    />}
    {masterFocus && <ManeuverMasterFocusControls reliableAvailable={Boolean(masterFocus.ki?.remaining)}
      wisdomModifier={masterFocus.wisdomModifier} swiftUsed={swiftMaintenanceSpent}
      pending={activeManeuverFocus} onPrepare={prepareManeuverFocus} />}
    {incomingManeuver && <IncomingManeuverDamage maneuver={incomingManeuver} onResolve={resolveIncomingManeuver} />}
    {maneuvers && <CombatManeuverControls
      masterFlurry={masterFlurry && { ...masterFlurry, restriction: masterFlurry.restriction ?? fullRoundHpRestriction }}
      turn={flurryTurn} hasteAttack={Boolean(hasteAttackEffect)} fullRoundHpRestriction={fullRoundHpRestriction}
      unconsciousFromNonlethal={unconsciousFromNonlethal}
      conditionRestriction={conditionActionRestriction}
      targetAttackRestriction={hatefulAttackRestriction ?? (spiralingChargeSpent ? "You already charged this round." : undefined)}
      standardTrickBlocked={Boolean(maneuvers.dirtyFighter?.speedy && fullAttackTurn)}
      speedyTrick={speedyAttack ? {
        number: (fullAttackTurn?.strikeIds.length ?? 0) + 1,
        offset: speedyAttack.offset,
        onRoll: (input) => {
          rollManeuver(input);
          recordFullAttackStrike(fullAttackWeapon?.id ?? "", speedyAttack, true, !fullAttackWeapon);
        },
      } : undefined}
      defenseReaction={maneuvers.maneuverDefense ? {
        remaining: Math.max(0, maneuvers.maneuverDefense.attacksPerRound - opportunityAttacksSpent),
        pending: Boolean(incomingManeuver), onIncoming: runManeuverDefense,
      } : undefined}
      stats={{ ...maneuvers, attackModifier: maneuvers.attackModifier + meleeManeuverBonus, impactBullRushBonus }}
      attacks={activeAttacks}
      grabReady={grabReady}
      grappleStartedThisRound={grappleStartedThisRound}
      rapidGrapplerReady={rapidGrapplerReady && !swiftMaintenanceSpent}
      hazardEscapePending={hazardEscapePending}
      chokeholdActive={Boolean(chokehold)}
      jointLockActive={Boolean(jointLockFatigueRounds)}
      whirlingHoldActive={whirlingHoldActive}
      counterThrow={maneuvers.counterThrow ? {
        status: counterThrowStatus,
        swiftActionSpent: swiftMaintenanceSpent,
        nextSwiftReserved: swiftReservedForNextRound,
        ready: () => setCounterThrowStatus("readied"),
        cancel: () => setCounterThrowStatus("spent"),
      } : undefined}
      onDeclineHazardEscape={() => setHazardEscapePending(false)}
      escapeArtistModifier={escapeArtist ? escapeArtist.modifier + escapeArtistBonus : undefined}
      onOpponentEscape={({ modifier, defense, escapeArtist, automatic }) => {
        setHazardEscapePending(false);
        const adjustedModifier = modifier + (deepwaterHold?.bonus ?? 0);
        const roll = automatic ? undefined : rollD20Check(adjustedModifier);
        const success = automatic || Boolean(roll && (escapeArtist ? roll.total >= defense
          : roll.natural === 20 || (roll.natural !== 1 && roll.total >= defense)));
        recordRoll({
          label: escapeArtist ? "Opponent Escape Artist" : "Opponent grapple escape",
          formula: automatic ? "Freedom of Movement" : `1d20 ${adjustedModifier < 0 ? "−" : "+"} ${Math.abs(adjustedModifier)}`,
          rolls: roll?.rolls ?? [],
          total: roll?.total ?? 0,
          outcome: escapeArtist ? undefined : roll?.outcome,
          verdict: automatic ? "The opponent automatically escapes." : `${success ? "Success" : "Failure"} against CMD ${defense}${success ? " · The opponent escapes." : ""}`,
        });
        if (success) releaseGrapple();
      }}
      onRoll={(input) => {
        if (unconsciousFromNonlethal) return;
        rollManeuver(input);
        if (input.dirtyTrick && maneuvers.dirtyFighter?.speedy) {
          setFullAttackTurn({ weaponId: "", strikeIds: [], committed: true, ended: true });
        }
        if (input.escapeArtist && !(input.grappleAction === "escape" && treetopFreedomActive)) {
          const used = new Set(escapeArtistEffects.filter((effect) => effect.consumeOnUse).map(({ id }) => id));
          if (used.size) onEffectsChange((current) => current.filter(({ id }) => !used.has(id)));
        }
      }}
    />}
    {dramaticSlamReady && !swiftMaintenanceSpent && dramaticSlamModifier !== undefined && <DramaticSlamControls
      modifier={dramaticSlamModifier} onRoll={rollDramaticSlam}
    />}
    {dazzlingDisplaySize && dramaticSlamModifier !== undefined && <DramaticSlamControls dazzlingSize={dazzlingDisplaySize}
      modifier={dramaticSlamModifier} restriction={dazzlingRestriction} onRoll={rollDazzlingDisplay}
    />}
    <section className="combat-roller" aria-labelledby="combat-roller-heading">
      <div><p className="eyebrow">DICE</p><h4 id="combat-roller-heading">Checks and custom rolls</h4><p>Modifiers include your current character statistics and active effects.</p></div>
      {numerianLiberator && numerianLiberator.disruptorBonus > 0 && <DefensiveCasting
        classBonus={numerianLiberator.disruptorBonus} disruptiveRage={numerianLiberator.disruptiveRage}
        onCheck={(modifier, dc) => {
          const roll = rollD20Check(modifier);
          recordRoll({ label: "Opponent defensive casting", formula: `1d20 ${modifier < 0 ? "−" : "+"} ${Math.abs(modifier)} · DC ${dc}`,
            rolls: roll.rolls, total: roll.total, outcome: roll.outcome,
            verdict: roll.total >= dc ? `Cast successfully against DC ${dc}.` : `Failed concentration against DC ${dc}.`,
          });
        }}
      />}
      <div className="quick-rolls">{checks.map(check => <button type="button" key={check.id} title={check.description} aria-label={`${check.name.replace(/ save$/i, "")} roll, modifier ${check.modifier >= 0 ? "+" : ""}${check.modifier}`} disabled={Boolean(concealedRewind || (check.temporalCelerity && initiativeChoiceCount && initiativeChoices))} onClick={() => rollCheck(check)}>Roll {check.name} <span>{check.modifier >= 0 ? "+" : ""}{check.modifier}</span></button>)}</div>
      {(rewindTime || concealedRewind) && <fieldset className="quick-rolls">
        <legend>Rewind Time</legend>
        <p>{rewindRemaining} of {rewindTime?.maximum ?? 0} daily rerolls remaining · Immediate action</p>
        {concealedRewind ? <>
          <output aria-label="Concealed roll">{concealedRewind.label} is concealed.</output>
          <button type="button" onClick={() => revealRewindRoll(false)}>Keep and reveal roll</button>
          <button type="button" disabled={!rewindRemaining} onClick={() => revealRewindRoll(true)}>Rewind and reveal new roll</button>
        </> : <>
          <p>Conceal an attack, ordinary check, saving throw, or single custom d20 before seeing the outcome.</p>
          <button type="button" disabled={!rewindRemaining} onClick={() => setRewindArmed(!rewindArmed)}>
            {rewindArmed ? "Stop concealing rolls" : "Conceal next d20 roll"}
          </button>
        </>}
      </fieldset>}
      {temporalCelerity?.surpriseRound && <p className="hint">Temporal Celerity lets you act in the surprise round. If you did not notice the ambush, act last in that round.</p>}
      {initiativeChoiceCount && initiativeChoices && <fieldset className="quick-rolls">
        <legend>Choose an initiative result</legend>
        {initiativeChoices.rolls.map(({ natural, total }, index) => <button type="button" key={index}
          onClick={() => keepInitiative(index)}>Keep roll {index + 1} ({natural} on d20, total {total})</button>)}
      </fieldset>}
      {catsLuck && checks.some(({ id }) => id === "reflex") && <div className="quick-rolls">
        <button type="button" disabled={catsLuck.used} onClick={() => {
          const reflex = checks.find(({ id }) => id === "reflex");
          if (reflex) rollCheck(reflex, "standard", true);
        }}>Roll Reflex with Cat's Luck</button>
        <span role="status">{catsLuck.used ? "Cat's Luck spent for today" : "1 Cat's Luck use available"}</span>
        {catsLuck.used && <button type="button" className="secondary-button" onClick={catsLuck.refresh}>Refresh Cat's Luck</button>}
      </div>}
      {knowledgeOfAges && <fieldset className="quick-rolls">
        <legend>Knowledge of the Ages</legend>
        <p>{remainingKnowledgeRetries} of {knowledgeOfAges.resource.maximum} retries remaining · +{knowledgeOfAges.insight} insight</p>
        {selectedKnowledgeRoll ? <>
          <label>Knowledge check to retry<select value={selectedKnowledgeRoll.id} onChange={(event) => setKnowledgeRollId(event.target.value)}>
            {freshKnowledgeRolls.map(({ id, label, total, knowledge }) =>
              <option key={id} value={id}>{label} · {total} · round {knowledge?.round}</option>)}
          </select></label>
          <button type="button" disabled={!remainingKnowledgeRetries} onClick={rollKnowledgeRetry}>Retry Knowledge check</button>
        </> : <p>Roll a Knowledge skill check to make it available for one minute.</p>}
      </fieldset>}
      {phantomPresence && <PhantomPresenceControls />}
      {trapSaboteur && <TrapSaboteurControls trained={Boolean(disableDevice?.ranks)} hasTools={trapSaboteur.hasTools}
        canDisableMagicalTraps={trapSaboteur.trapfindingBonus > 0} pendingTrap={bypassedTrap}
        onRoll={useTrapSaboteur} onSuppress={suppressTrapTrigger} onLeaveActive={() => setBypassedTrap(undefined)} />}
      {activeAbilityChecks && <div className="skill-roll">
        <label>Ability check<select value={selectedAbility} onChange={(event) => setSelectedAbility(event.target.value as AbilityName)}>
          {abilityNames.map((id) => <option key={id} value={id}>{abilityName(id)}</option>)}
        </select></label>
        <button type="button" onClick={() => rollCheck({
          id: selectedAbility, name: `${abilityName(selectedAbility)} ability check`,
          modifier: activeAbilityChecks.abilityModifiers[selectedAbility] + activeAbilityChecks.modifier,
        })}>Roll ability check</button>
      </div>}
      <div className="skill-roll">
        <label>Skill<select aria-label="Skill to roll" value={selectedSkill} onChange={(event) => {
          setSelectedSkill(event.currentTarget.value);
          setFavoredEnemySkill(false);
        }}>{skills.map(skill => <option key={skill.id} value={skill.id}>{skill.name} ({skill.modifier >= 0 ? "+" : ""}{skill.modifier})</option>)}</select></label>
        {favoredEnemySkillEligible && <label className="attack-damage-toggle">
          <input type="checkbox" checked={favoredEnemySkill} onChange={(event) => setFavoredEnemySkill(event.currentTarget.checked)} />
          Skill check concerns the selected favored enemy (+{favoredEnemyBonus})
        </label>}
        {sensoryPerception && <label>Perception context<select value={perceptionMode} onChange={(event) => setPerceptionMode(event.target.value)}>
          <option value="general">General</option>
          <option value="sight">Relies on sight</option>
          <option value="sound">Relies on hearing</option>
          <option value="opposed">Opposed check</option>
        </select></label>}
        {usesWeatherPerception && <label>Weather penalty to Perception
          <input type="number" min="0" max="99" step="1" value={weatherPerceptionPenalty} onChange={(event) =>
            setWeatherPerceptionPenalty(Math.max(0, Math.min(99, Math.trunc(Number(event.currentTarget.value)) || 0)))} />
          <small>Eyes of the Storm reduces the penalty to {Math.floor(weatherPerceptionPenalty / 2)}.</small>
        </label>}
        {rageSkillBlocked && <p className="hint">Rage prevents this skill check.</p>}
        <button type="button" disabled={!selectedSkill || Boolean(concealedRewind || suffocationPhase) || rageSkillBlocked} onClick={() => {
          const skill = skills.find((item) => item.id === selectedSkill);
          if (!skill) return;
          if (sensoryPerception && ((perceptionMode === "sight" && blinded) || (perceptionMode === "sound" && conditionSenses?.deafened))) {
            recordRoll({ label: "Perception check", formula: "Automatic failure", rolls: [], total: 0,
              verdict: perceptionMode === "sight" ? "This check requires sight." : "This check requires hearing." });
            return;
          }
          const opposedPenalty = sensoryPerception && perceptionMode === "opposed" ? -4 * (Number(blinded) + Number(Boolean(conditionSenses?.deafened))) : 0;
          rollCheck({ ...skill, modifier: skill.modifier + opposedPenalty
            - (usesWeatherPerception ? Math.floor(weatherPerceptionPenalty / 2) : 0)
            + (favoredEnemySkillEligible && favoredEnemySkill ? favoredEnemyBonus : 0) }, "skill");
        }}>Roll selected skill</button>
      </div>
      {blinded && acrobatics && <div className="skill-roll">
        <p>Moving faster than half speed while blinded requires a DC 10 Acrobatics check.</p>
        <button type="button" disabled={!conditionSenses?.canMove || Boolean(concealedRewind)} onClick={() => rollCheck({
          ...acrobatics, name: "Blinded movement Acrobatics",
        }, "skill", false, (result) => result.total >= 10 ? "Success against DC 10. Move faster than half speed." : "Failure against DC 10. You fall prone.")}>Check faster movement while blinded</button>
      </div>}
      {movementAcrobatics && acrobatics && <AcrobaticsMovement {...movementAcrobatics} ranks={acrobatics.ranks ?? 0}
        modifier={acrobaticsMovementModifier} onRoll={({ dc, throughSpace, action }) => {
          const result = rollD20Check(acrobaticsMovementModifier);
          const succeeded = result.total >= dc;
          recordRoll({ label: "Movement Acrobatics",
            formula: `1d20 ${acrobaticsMovementModifier < 0 ? "−" : "+"} ${Math.abs(acrobaticsMovementModifier)} · DC ${dc} · ${action} action`,
            rolls: result.rolls, total: result.total,
            verdict: succeeded ? "Pass without provoking an attack of opportunity."
              : throughSpace ? "Movement through the enemy’s space fails and provokes an attack of opportunity. The action is spent."
                : "Movement provokes an attack of opportunity.",
          });
          consumeOneShotEffects("skillChecks");
        }} />}
      {conditionalSkillModifiers.map(({ sharedCheck, bonus, condition }) => {
        if (!sharedCheck) return null;
        const skill = skills.find((check) => check.id === sharedCheck.skill);
        if (!skill) return null;
        return <SharedSkillCheck key={sharedCheck.id} rule={sharedCheck} bonus={bonus} condition={condition}
          onRollSelf={() => rollCheck({ ...skill, name: `${skill.name} — ${sharedCheck.label}`, modifier: skill.modifier + bonus }, "skill")}
          onRollRecipient={(name, modifier) => rollCheck({ id: sharedCheck.skill, name: `${name} ${sharedCheck.skill} — ${sharedCheck.label}`, modifier: modifier + bonus })}
        />;
      })}
      {selfSkillChecks.length > 0 && <div className="skill-check-rules">
        {selfSkillChecks.map(({ selfCheck, bonus, condition }) => {
          const skill = skills.find((check) => check.id === selectedSkill);
          if (!selfCheck || !skill) return null;
          return <article key={selfCheck.id}>
            <div><strong>{selfCheck.label}</strong><span>{condition}</span></div>
            <button type="button" disabled={selfCheck.trainedOnly && !skill.ranks}
              title={selfCheck.trainedOnly && !skill.ranks ? `Requires at least 1 rank in ${skill.name}` : undefined}
              onClick={() => rollCheck({ ...skill, name: `${skill.name} — ${selfCheck.label}`, modifier: skill.modifier + bonus }, "skill")}>
              Roll with {bonus >= 0 ? "+" : "−"}{Math.abs(bonus)}
            </button>
          </article>;
        })}
      </div>}
      {selectedSkill && skillCheckRules.some((rule) => rule.skills.includes(selectedSkill)) && <div className="skill-check-rules" aria-label="Skill check options">
        {skillCheckRules.filter((rule) => rule.skills.includes(selectedSkill)).map((rule) => {
          const skill = skills.find((item) => item.id === selectedSkill);
          const trained = !rule.trainedOnly || (skill?.ranks ?? 0) > 0;
          return <article key={`${rule.id}-${rule.result}`}><div><strong>{rule.label}</strong><span>{rule.source}{rule.condition ? ` · ${rule.condition}` : ""}{rule.trainedOnly ? " · requires at least 1 rank" : ""}{rule.allowsStress ? " · works while distracted or endangered" : ""}</span></div><button type="button" disabled={!skill || !trained} onClick={() => skill && trained && takeSkillCheck(skill, rule)}>Take {rule.result}</button></article>;
        })}
      </div>}
      <div className="custom-roll">
        <label>Dice<input aria-label="Custom dice count" type="number" min="1" max="100" value={customCount} onChange={event => setCustomCount(Math.max(1, Math.min(100, Number(event.target.value) || 1)))} /></label>
        <label>Sides<select aria-label="Custom die sides" value={customSides} onChange={event => setCustomSides(Number(event.target.value))}>{[4,6,8,10,12,20,100].map(sides => <option key={sides} value={sides}>d{sides}</option>)}</select></label>
        <label>Modifier<input aria-label="Custom roll modifier" type="number" min="-999" max="999" value={customModifier} onChange={event => setCustomModifier(Math.max(-999, Math.min(999, Number(event.target.value) || 0)))} /></label>
        <button type="button" disabled={Boolean(concealedRewind)} onClick={rollCustom}>Roll custom dice</button>
      </div>
      {craftingOppositionSchools.length > 0 && <section className="magic-item-crafting" aria-labelledby="magic-item-crafting-heading">
        <div><h5 id="magic-item-crafting-heading">Opposition-school item crafting</h5><p>The required −4 penalty is applied automatically when a prerequisite spell belongs to an opposition school.</p></div>
        <label>Crafting skill<select aria-label="Magic-item crafting skill" value={craftingSkillId} onChange={event => setCraftingSkillId(event.target.value)}>{skills.map(skill => <option key={skill.id} value={skill.id}>{skill.name} ({skill.modifier >= 0 ? "+" : ""}{skill.modifier})</option>)}</select></label>
        <label>Prerequisite spell school<select aria-label="Magic-item prerequisite spell school" value={craftingSpellSchool} onChange={event => setCraftingSpellSchool(event.target.value)}><option value="">Choose a school</option>{magicSchools.map(school => <option key={school.id} value={school.id}>{school.name}{craftingOppositionSchools.some(opposition => opposition.id === school.id) ? " — opposition" : ""}</option>)}</select></label>
        <label>Item caster level<input aria-label="Crafted item caster level" type="number" min="1" max="999" value={craftedItemCasterLevel} onChange={event => setCraftedItemCasterLevel(Math.max(1, Math.min(999, Number(event.target.value) || 1)))} /></label>
        <div className="crafting-resolution"><strong>DC {5 + craftedItemCasterLevel}</strong><span>{craftingSpellSchool && craftingOppositionSchools.some(school => school.id === craftingSpellSchool) ? "−4 opposition-school penalty" : "No opposition-school penalty"}</span><button type="button" disabled={!craftingSkillId || !craftingSpellSchool} onClick={rollMagicItemCraftingCheck}>Roll crafting check</button></div>
      </section>}
    </section>
    <section className="roll-history" aria-labelledby="roll-history-heading">
      <div><h4 id="roll-history-heading">Roll history</h4>{rollHistory.length > 0 && <button type="button" className="secondary-button" onClick={() => { setRollHistory([]); setPendingDamage({}); setPendingStunningSaves([]); setPendingPalmMark(undefined); }}>Clear rolls</button>}</div>
      {rollHistory.length === 0 ? <p className="hint">Your latest 20 rolls will appear here.</p> : <ol aria-live="polite">{rollHistory.map(roll => <li key={roll.id}><div><strong>{roll.label}</strong><span>{roll.formula} · dice [{roll.rolls.join(", ")}]{roll.outcome === "natural-20" ? " · natural 20" : roll.outcome === "natural-1" ? " · natural 1" : ""}</span>{roll.verdict && <small>{roll.verdict}</small>}</div><output aria-label={`${roll.label} total`}>{roll.total}</output></li>)}</ol>}
    </section>
    <div className="effect-form">
      <label>Haste remaining rounds<input type="number" min="1" max="999" step="1" value={hasteRounds}
        onChange={(event) => setHasteRounds(Math.max(1, Math.min(999, Math.trunc(Number(event.target.value)) || 1)))} /></label>
      <button type="button" onClick={applyHaste}>{hasteAttackEffect ? "Refresh Haste" : "Apply Haste"}</button>
    </div>
    <ReceiveResistEnergy onReceive={(effect) => onEffectsChange((current) => [...current, effect].slice(-20))} />
    <div className="effect-form">
      <label>Effect name<input value={name} maxLength={80} placeholder="Bless" onChange={event => setName(event.target.value)} /></label>
      <label>Affects<select value={target} onChange={event => setTarget(event.target.value as ActiveEffectTarget)}>{targets.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
      <label>Modifier<input type="number" min="-20" max="20" value={bonus} onChange={event => setBonus(Math.max(-20, Math.min(20, Number(event.target.value) || 0)))} /></label>
      <label>Rounds<input type="number" min="1" max="999" value={rounds} onChange={event => setRounds(Math.max(1, Math.min(999, Number(event.target.value) || 1)))} /></label>
      <button type="button" onClick={addEffect} disabled={!name.trim()}>Add effect</button>
    </div>
    {Object.keys(currentResistEnergy).length > 0 && <div>
      <div className="effect-form resist-energy-clock">
        <label>Minutes elapsed for Resist Energy only
          <input type="number" min="1" max="10000" step="1" placeholder="20" value={resistEnergyMinutes}
            onChange={(event) => setResistEnergyMinutes(event.currentTarget.value)} />
        </label>
        <button type="button" disabled={!canDeductResistEnergy} onClick={() => {
          onEffectsChange((current) => deductResistEnergyMinutes(current, minutesToDeduct));
          setResistEnergyMinutes("");
        }}>Deduct from Resist Energy</button>
      </div>
      <p className="hint">Enter whole minutes. Other effects and the combat round are unchanged.</p>
    </div>}
    {otherActiveEffects.length > 0 ? <ul className="active-effect-list">{otherActiveEffects.map(effect => <li key={effect.id}>
      <div><strong>{effect.name}</strong><span>{effect.description ?? `${effect.bonus >= 0 ? "+" : ""}${effect.bonus} ${effectTargetName(effect.target)}`} · {effect.id.startsWith(magicalExpertiseStudyPrefix) ? "Expertise study" : effect.id === spiritAnimalChargeId ? "Until delivered or another spell is cast" : effect.untilEnded || effect.id === shaitanStyleId ? "Until ended" : effect.daysRemaining
        ? `${effect.daysRemaining} day${effect.daysRemaining === 1 ? "" : "s"}`
        : brineFormPaused(effect.id) ? "Underwater" : `${effect.roundsRemaining} round${effect.roundsRemaining === 1 ? "" : "s"}`}
        {effect.resistEnergy && effect.roundsRemaining > 0 ? ` (${resistEnergyTimeLabel(effect.roundsRemaining)})` : ""}
        {effect.resistEnergy && effect.resistEnergy.value < (currentResistEnergy[effect.resistEnergy.energy] ?? 0)
          ? " · Overlapped by another Resist Energy cast" : ""}
        {effect.startsAfterRounds ? ` · Starts in ${effect.startsAfterRounds} round${effect.startsAfterRounds === 1 ? "" : "s"}` : ""}</span></div>
      {effect.id.startsWith(calmingHauntEffectPrefix) && effect.roundsRemaining > 1 && <button type="button" className="secondary-button"
        onClick={() => onEffectsChange((current) => current.map((item) => item.id === effect.id ? { ...item, roundsRemaining: 1 } : item))}>
        End concentration on {effect.name}
      </button>}
      {effect.d20Check && !isHeldBreathEffect(effect.id) && !effect.id.startsWith(deepwaterReleasePrefix) && <div className="effect-check"><label>Target DC<input aria-label={`${effect.name} target DC`} type="number" min="1" max="999" value={effectCheckDcs[effect.id] ?? effect.d20Check.targetDc} onChange={(event) => setEffectCheckDcs((current) => ({ ...current, [effect.id]: Math.max(1, Math.min(999, Number(event.target.value) || 1)) }))} /></label><button type="button" onClick={() => resolveEffectCheck(effect)}>Roll {effect.d20Check.label}</button></div>}
      {effect.id === spiritAnimalChargeId && <button type="button" onClick={() => onEffectsChange((current) => current.filter(({ id }) => id !== spiritAnimalChargeId))}>Deliver held spell</button>}
      {!effect.id.startsWith(guardianFelinePrefix) && !isBarbarianRageId(effect.id) && effect.id !== drunkenSwingId && effect.id !== drunkenDrinkId && effect.id !== ragingDrunkMoveId && effect.id !== hideFromConstructsActionId && <button type="button"
        aria-label={effect.id.startsWith(trapSaboteurPrefix) ? `End ${effect.name} (free action)` : `Remove ${effect.name}`}
        onClick={() => onEffectsChange(effects.filter(item => item.id !== effect.id))}>
        {effect.id.startsWith(trapSaboteurPrefix) ? "End suppression (free)" : "Remove"}
      </button>}
    </li>)}</ul> : <p className="hint">No temporary effects are active.</p>}
    </fieldset>
  </section>;
}
