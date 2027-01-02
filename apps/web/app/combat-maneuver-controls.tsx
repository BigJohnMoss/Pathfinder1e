import { useState } from "react";
import type { EquipmentAttack } from "./equipment-panel";
import type { GrabHold, GrappleCondition } from "../../../packages/types/src/index.js";
import { creatureSizes, grabAvoidsGrappledCondition } from "../../../packages/engine/src/index.js";
import { TripTargetControls, useTripTarget, type TripSize } from "./trip-target-controls";
import { ManeuverDefenseControls, newWhirlwindTarget, WhirlwindTargets, type IncomingManeuver, type WhirlwindTarget } from "./maneuver-master-controls";
import { SidestepDefense } from "./sidestep-defense";

const maneuvers = [
  { id: "bull-rush", name: "Bull rush" },
  { id: "dirty-trick", name: "Dirty trick" },
  { id: "disarm", name: "Disarm", usesWeapon: true },
  { id: "drag", name: "Drag" },
  { id: "grapple", name: "Grapple" },
  { id: "overrun", name: "Overrun" },
  { id: "reposition", name: "Reposition" },
  { id: "steal", name: "Steal" },
  { id: "sunder", name: "Sunder", usesWeapon: true },
  { id: "trip", name: "Trip", usesWeapon: true },
];

const grappleActions = [
  { id: "start", name: "Start a grapple" },
  { id: "grab", name: "Grab after an unarmed hit" },
  { id: "maintain", name: "Maintain the hold" },
  { id: "move", name: "Maintain and move" },
  { id: "damage", name: "Maintain and deal damage" },
  { id: "pin", name: "Maintain and pin" },
  { id: "joint-lock", name: "Joint Lock" },
  { id: "whirling-hold", name: "Whirling Hold" },
  { id: "savage-slam", name: "Savage Slam" },
  { id: "counter-throw", name: "Counter-Throw" },
  { id: "chokehold", name: "Chokehold" },
  { id: "sleeper-hold", name: "Sleeper Hold" },
  { id: "neckbreaker", name: "Neckbreaker" },
  { id: "escape", name: "Escape the grapple" },
] as const;

type GrappleAction = typeof grappleActions[number]["id"];
type MaintenanceTiming = "standard" | "move" | "swift";
const dirtyTrickConditions = ["blinded", "dazzled", "deafened", "entangled", "shaken", "sickened"] as const;
type DirtyTrickCondition = typeof dirtyTrickConditions[number];

export type ManeuverRollInput = {
  id: string;
  name: string;
  modifier: number;
  targetDefense: number;
  weapon?: EquipmentAttack;
  grappleAction?: GrappleAction;
  escapeArtist?: boolean;
  takeControl?: boolean;
  damageWeapon?: EquipmentAttack;
  nonlethalGrappleDamage?: boolean;
  strangleDice?: number;
  targetFortitude?: number;
  pinningKnockout?: boolean;
  pinningRend?: boolean;
  grabKiCost?: number;
  grabWithOneLimb?: boolean;
  grappleBlockedByFreedom?: boolean;
  maintenanceTiming?: MaintenanceTiming;
  hazardousLanding?: boolean;
  chokeholdConstitution?: number;
  savageSlamSolidLanding?: boolean;
  jointLockPainImmune?: boolean;
  counterThrowSlam?: "own-turn" | "outside-turn";
  overheadFlipFortitude?: number;
  savageLeapMove?: boolean;
  savageLeapFearImmune?: boolean;
  slamDamageReduction?: number;
  whirlingHoldImmune?: boolean;
  flurryManeuver?: { strike: number; hardness: number };
  hurricanePunch?: { extraDistance: number; followLimit: number };
  masterAction?: { label: string; hardness?: number };
  sunderHardness?: number;
  whirlwindTargets?: WhirlwindTarget[];
  dirtyTrick?: { target: string; conditions: DirtyTrickCondition[] };
};

export type ManeuverStats = {
  bonus: number;
  defense: number;
  flatFootedDefense?: number;
  grappleCondition: GrappleCondition;
  landSpeed: number;
  grabHold?: GrabHold;
  deniesDodge: boolean;
  grappleCheckPenaltyExemption: number;
  attackModifier: number;
  impactBullRushBonus?: number;
  trainingByWeapon: ReadonlyMap<string, { defense: number }>;
  maneuverTraining: ReadonlyMap<string, number>;
  strengthOfStone?: boolean;
  stoneStability?: boolean;
  coralImmovability?: number;
  steadGait?: number;
  hardnessBypass?: number;
  grappleAdjustments?: { check: number; defense: number; damage?: number; escape: number; constrict?: boolean; strangleDice?: number };
  sleeperHold?: { dc: number; remaining: number; spend: () => void };
  neckbreaker?: { dc: number; action: "standard" | "move" };
  tetoriGrab?: { remaining: number; spend: (points: number) => void };
  inescapableGrasp?: boolean;
  savageTossLevel?: number;
  jointLockLevel?: number;
  counterThrow?: boolean;
  baseAttackBonus?: number;
  selfFlatFooted?: boolean;
  whirlingHoldRounds?: number;
  trip?: TripSize;
  toppleGiant?: boolean;
  maneuverDefense?: { attacksPerRound: number };
  sidestep?: SidestepDefense;
  dirtyFighter?: { conditionLimit: number; speedy: boolean };
  challengedManeuverBonus?: number;
  featIds: ReadonlySet<string>;
  ancestryTraitIds: ReadonlySet<string>;
};

const signed = (value: number) => value < 0 ? `−${Math.abs(value)}` : `+${value}`;
const boundedInteger = (value: string, minimum: number, maximum: number) =>
  Math.max(minimum, Math.min(maximum, Math.trunc(Number(value)) || 0));
type ManeuverAction = "single" | "flurry-bonus" | "flurry-replacement" | "sweeping" | "whirlwind";
export type ManeuverMasterFlurry = {
  level: number; babAdjustment: number; sweeping?: boolean; restriction?: string;
  whirlwind?: { remaining: number; spend: () => void };
};
const requiresMovement = (id: string) => id === "drag" || id === "overrun";

export const maneuverFeatBonus = (featIds: ReadonlySet<string>, maneuverId: string, rank: "improved" | "greater") =>
  featIds.has(`${rank}-${maneuverId}`) ? 2 : 0;
export const maneuverUnarmedDisarmPenalty = (maneuverId: string, weapon?: EquipmentAttack) =>
  maneuverId === "disarm" && (!weapon || weapon.id === "unarmed-strike") ? 4 : 0;

export function CombatManeuverControls({ stats, attacks, escapeArtistModifier, grabReady = false, grappleStartedThisRound = false, rapidGrapplerReady = false, hazardEscapePending = false, chokeholdActive = false, jointLockActive = false, whirlingHoldActive = false, counterThrow, masterFlurry, fullRoundHpRestriction, unconsciousFromNonlethal = false, conditionRestriction, targetAttackRestriction, turn = 0, hasteAttack = false, defenseReaction, speedyTrick, standardTrickBlocked = false, onRoll, onOpponentEscape, onDeclineHazardEscape }: {
  stats: ManeuverStats;
  attacks: EquipmentAttack[];
  escapeArtistModifier?: number;
  grabReady?: boolean;
  grappleStartedThisRound?: boolean;
  rapidGrapplerReady?: boolean;
  hazardEscapePending?: boolean;
  chokeholdActive?: boolean;
  jointLockActive?: boolean;
  whirlingHoldActive?: boolean;
  masterFlurry?: ManeuverMasterFlurry;
  fullRoundHpRestriction?: string;
  unconsciousFromNonlethal?: boolean;
  conditionRestriction?: string;
  targetAttackRestriction?: string;
  turn?: number;
  hasteAttack?: boolean;
  speedyTrick?: { number: number; offset: number; onRoll: (input: ManeuverRollInput) => void };
  standardTrickBlocked?: boolean;
  defenseReaction?: { remaining: number; pending: boolean; onIncoming: (input: IncomingManeuver, attack?: EquipmentAttack) => void };
  counterThrow?: {
    status: "available" | "readied" | "follow-up" | "spent";
    swiftActionSpent: boolean;
    nextSwiftReserved: boolean;
    ready: () => void;
    cancel: () => void;
  };
  onRoll: (input: ManeuverRollInput) => void;
  onOpponentEscape: (input: { modifier: number; defense: number; escapeArtist: boolean; automatic: boolean }) => void;
  onDeclineHazardEscape: () => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const [action, setAction] = useState<ManeuverAction>("single");
  const [flurrySequence, setFlurrySequence] = useState({ turn, bonus: 0, replacement: 0 });
  const [sweepSequence, setSweepSequence] = useState({ turn, checks: 0, firstManeuver: "" });
  const [sweepTwoTargets, setSweepTwoTargets] = useState(false);
  const [sweepTargets, setSweepTargets] = useState(["", ""]);
  const [sweepAdjacent, setSweepAdjacent] = useState(false);
  const [whirlwindTurn, setWhirlwindTurn] = useState(-1);
  const [whirlwindTargets, setWhirlwindTargets] = useState<WhirlwindTarget[]>(() => [newWhirlwindTarget()]);
  const [itemHardness, setItemHardness] = useState(0);
  const [maneuverId, setManeuverId] = useState("trip");
  const [weaponId, setWeaponId] = useState("unarmed-strike");
  const [selectedGrappleAction, setGrappleAction] = useState<GrappleAction>("start");
  const [handsOccupied, setHandsOccupied] = useState(false);
  const [subsequentRound, setSubsequentRound] = useState(true);
  const [selectedMaintenanceTiming, setMaintenanceTiming] = useState<MaintenanceTiming>("standard");
  const [useEscapeArtist, setUseEscapeArtist] = useState(false);
  const [reverseGrapple, setReverseGrapple] = useState(false);
  const [grappleDamageWeaponId, setGrappleDamageWeaponId] = useState("unarmed-strike");
  const [opponentSlowsOrImmobilizes, setOpponentSlowsOrImmobilizes] = useState(false);
  const [nonlethalGrappleDamage, setNonlethalGrappleDamage] = useState(false);
  const [applyStrangle, setApplyStrangle] = useState(true);
  const [grounded, setGrounded] = useState(true);
  const [grappleMovesDefender, setGrappleMovesDefender] = useState(false);
  const [opponentType, setOpponentType] = useState("other");
  const [flatFooted, setFlatFooted] = useState(false);
  const [targetDefense, setTargetDefense] = useState(10);
  const [situational, setSituational] = useState(0);
  const [challengeTarget, setChallengeTarget] = useState(false);
  const [dirtyTrickTarget, setDirtyTrickTarget] = useState("Opponent");
  const [selectedTrickConditions, setSelectedTrickConditions] = useState<(DirtyTrickCondition | "")[]>(["dazzled", "", ""]);
  const [opponentFreedomOfMovement, setOpponentFreedomOfMovement] = useState(false);
  const [opponentEscapeArtist, setOpponentEscapeArtist] = useState(false);
  const [opponentEscapeModifier, setOpponentEscapeModifier] = useState(0);
  const [opponentMagicBonus, setOpponentMagicBonus] = useState(0);
  const [hazardousLanding, setHazardousLanding] = useState(false);
  const [targetFortitude, setTargetFortitude] = useState("");
  const [immuneToFinisher, setImmuneToFinisher] = useState({ "sleeper-hold": false, neckbreaker: false });
  const [immuneToCriticalHits, setImmuneToCriticalHits] = useState(false);
  const [grabLargerTarget, setGrabLargerTarget] = useState(false);
  const [grabWithOneLimb, setGrabWithOneLimb] = useState(false);
  const [chokeholdOversized, setChokeholdOversized] = useState(false);
  const [chokeholdImmune, setChokeholdImmune] = useState(false);
  const [chokeholdConstitution, setChokeholdConstitution] = useState(10);
  const [slamIntoHazard, setSlamIntoHazard] = useState(false);
  const [slamSolidLanding, setSlamSolidLanding] = useState(true);
  const [targetLacksLimb, setTargetLacksLimb] = useState(false);
  const [jointLockPainImmune, setJointLockPainImmune] = useState(false);
  const [counterThrowOwnTurn, setCounterThrowOwnTurn] = useState(false);
  const [counterThrowFlatFooted, setCounterThrowFlatFooted] = useState(false);
  const [overheadFlipImmune, setOverheadFlipImmune] = useState(false);
  const [overheadFlipFortitude, setOverheadFlipFortitude] = useState(0);
  const [leapMove, setLeapMove] = useState(false);
  const [leapFearImmune, setLeapFearImmune] = useState(false);
  const [slamDamageReduction, setSlamDamageReduction] = useState(0);
  const [whirlingHoldImmune, setWhirlingHoldImmune] = useState(false);
  const pinned = stats.grappleCondition === "pinned";
  const inGrapple = stats.grappleCondition === "grappled" || (stats.grappleCondition === "pinning" && !grabAvoidsGrappledCondition(stats.grabHold));
  const maneuver = maneuvers.find(({ id }) => id === (pinned ? "grapple" : maneuverId)) ?? maneuvers[0];
  const whirlwind = Boolean(masterFlurry?.whirlwind && action === "whirlwind");
  const ordinaryTrip = maneuver.id === "trip" ? stats.trip : undefined;
  const canToppleGiant = Boolean(ordinaryTrip && stats.toppleGiant && !whirlwind);
  const usesToppleGiant = canToppleGiant && opponentType === "giant";
  const trip = ordinaryTrip && usesToppleGiant ? {
    ...ordinaryTrip,
    largestTarget: creatureSizes[Math.min(creatureSizes.length - 1, Math.max(
      creatureSizes.indexOf(ordinaryTrip.largestTarget), creatureSizes.indexOf(ordinaryTrip.effectiveSize) + 2,
    ))],
  } : ordinaryTrip;
  const tripTarget = useTripTarget(trip?.largestTarget);
  const availableGrappleActions = grappleActions.filter(({ id }) =>
    (id !== "sleeper-hold" || stats.sleeperHold) && (id !== "neckbreaker" || stats.neckbreaker) && (id !== "grab" || stats.tetoriGrab)
    && (id !== "chokehold" || stats.featIds.has("chokehold")) && (id !== "savage-slam" || stats.featIds.has("savage-slam"))
    && (id !== "joint-lock" || stats.jointLockLevel) && (id !== "counter-throw" || stats.counterThrow)
    && (id !== "whirling-hold" || stats.featIds.has("whirling-hold")));
  const grappleAction = pinned ? "escape" : whirlwind ? "start" : availableGrappleActions.some(({ id }) => id === selectedGrappleAction)
    ? selectedGrappleAction : "start";
  const grappling = maneuver.id === "grapple";
  const canRollOpponentEscape = grappling && !pinned && (inGrapple || Boolean(stats.grabHold));
  const escaping = grappling && grappleAction === "escape";
  const usingGrab = grappling && grappleAction === "grab";
  const usingChokehold = grappling && grappleAction === "chokehold";
  const usingCounterThrow = grappling && grappleAction === "counter-throw";
  const immediateSlam = usingCounterThrow && counterThrow?.status === "follow-up";
  const usingSavageSlam = grappling && (grappleAction === "savage-slam" || immediateSlam);
  const usingJointLock = grappling && grappleAction === "joint-lock";
  const usingWhirlingHold = grappling && grappleAction === "whirling-hold";
  const canJointLock = (inGrapple || Boolean(stats.grabHold)) && !targetLacksLimb && !jointLockActive;
  const controlsHold = inGrapple || Boolean(stats.grabHold);
  const opponentSickened = jointLockActive || whirlingHoldActive;
  const canSlam = controlsHold && (immediateSlam ? !(counterThrowOwnTurn ? counterThrow.swiftActionSpent : counterThrow.nextSwiftReserved) && !counterThrowFlatFooted && !stats.selfFlatFooted
    : subsequentRound && !grappleStartedThisRound);
  const hasOverheadFlip = usingSavageSlam && stats.featIds.has("overhead-flip");
  const hasSavageLeap = usingSavageSlam && stats.featIds.has("savage-leap");
  const slamHazardDefense = usingSavageSlam && slamIntoHazard && (stats.savageTossLevel ?? 0) < 8 ? 4 : 0;
  const canChokehold = (inGrapple || Boolean(stats.grabHold)) && !chokeholdOversized && !chokeholdActive;
  const movingGrapple = grappling && grappleAction === "move";
  const grappleMoveDistance = Math.floor(stats.landSpeed / 2);
  const grabKiCost = usingGrab ? (grabLargerTarget ? 2 : 1) : 0;
  const canGrab = grabReady && (stats.tetoriGrab?.remaining ?? 0) >= grabKiCost;
  const maintaining = grappling && grappleAction !== "start" && !usingGrab && !escaping && !usingCounterThrow;
  const finisherId = grappling && (grappleAction === "sleeper-hold" || grappleAction === "neckbreaker") ? grappleAction : undefined;
  const sleeperHold = finisherId === "sleeper-hold" ? stats.sleeperHold : undefined;
  const neckbreaker = finisherId === "neckbreaker" ? stats.neckbreaker : undefined;
  const finisher = sleeperHold ?? neckbreaker;
  const fortitude = Number(targetFortitude);
  const validFortitude = targetFortitude.trim() !== "" && Number.isInteger(fortitude) && Math.abs(fortitude) <= 99;
  const canUseFinisher = Boolean(finisherId && stats.grappleCondition === "pinning" && (sleeperHold?.remaining ?? 1) > 0
    && validFortitude && !immuneToFinisher[finisherId]);
  const escapeArtist = escaping && useEscapeArtist && escapeArtistModifier !== undefined;
  const canReverseGrapple = escaping && !pinned && !escapeArtist;
  const startingGrapple = grappling && (grappleAction === "start" || (usingCounterThrow && !immediateSlam));
  const grappleModifier = maintaining && subsequentRound ? 5 : startingGrapple && handsOccupied ? -4 : 0;
  const grabMaintenance = maintaining && stats.grabHold;
  const grabModifier = usingGrab || grabMaintenance ? 4 : 0;
  const oneLimbPenalty = (usingGrab && grabWithOneLimb) || grabMaintenance === "one-limb" ? 20 : 0;
  const meleeWeapons = attacks.filter(({ range, requiresTwoHands }) => range === undefined && (!inGrapple || !requiresTwoHands));
  const damageWeapons = meleeWeapons.filter(({ requiresTwoHands }) => !requiresTwoHands);
  const damageWeapon = grappling && (grappleAction === "damage" || neckbreaker)
    ? damageWeapons.find(({ id }) => id === grappleDamageWeaponId) ?? damageWeapons.find(({ id }) => id === "unarmed-strike")
    : undefined;
  const damagingPinnedTarget = Boolean(damageWeapon && grappleAction === "damage" && stats.grappleCondition === "pinning");
  const pinningKnockout = damagingPinnedTarget && nonlethalGrappleDamage && stats.featIds.has("pinning-knockout");
  const pinningRend = damagingPinnedTarget && stats.featIds.has("pinning-rend");
  const strangleDice = grappling && (grappleAction === "damage" || grappleAction === "pin" || neckbreaker) ? stats.grappleAdjustments?.strangleDice ?? 0 : 0;
  const weapon = maneuver.usesWeapon
    ? meleeWeapons.find(({ id }) => id === weaponId) ?? meleeWeapons.find(({ id }) => id === "unarmed-strike")
    : undefined;
  const unarmedDisarmPenalty = maneuverUnarmedDisarmPenalty(maneuver.id, weapon);
  const defenseFeatBonus = (id: string) => maneuverFeatBonus(stats.featIds, id, "improved");
  const improvedBonus = defenseFeatBonus(maneuver.id);
  const greaterBonus = maneuverFeatBonus(stats.featIds, maneuver.id, "greater");
  const canChooseMaintenanceTiming = maintaining && !finisher && !usingSavageSlam && greaterBonus > 0;
  const hasRapidGrappler = stats.featIds.has("rapid-grappler");
  const maintenanceTiming = canChooseMaintenanceTiming
    ? selectedMaintenanceTiming === "swift" && !hasRapidGrappler ? "standard" : selectedMaintenanceTiming
    : undefined;
  const swiftMaintenance = maintenanceTiming === "swift";
  const maneuverTraining = stats.maneuverTraining.get(maneuver.id) ?? 0;
  const stoneBonus = stats.strengthOfStone && (maneuver.id === "bull-rush" || maneuver.id === "trip") ? 1 : 0;
  const impactBonus = maneuver.id === "bull-rush" ? stats.impactBullRushBonus ?? 0 : 0;
  const stability = stats.ancestryTraitIds.has("dwarf-stability") && ["bull-rush", "drag", "trip"].includes(maneuver.id);
  const relentless = stats.ancestryTraitIds.has("dwarf-relentless") && ["bull-rush", "overrun"].includes(maneuver.id);
  const defensiveTraining = stats.ancestryTraitIds.has("dwarf-defensive-training");
  const deepWarrior = stats.ancestryTraitIds.has("dwarf-deep-warrior");
  const againstAberration = deepWarrior && opponentType === "aberration";
  const opponentDodgeBonus = defensiveTraining && opponentType === "giant" ? 4 : againstAberration ? 2 : 0;
  const shamanStability = stats.stoneStability && ["bull-rush", "trip"].includes(maneuver.id);
  const stabilityBonus = grounded ? 4 * (Number(stability) + Number(Boolean(shamanStability))) : 0;
  const racialCheckBonus = (relentless && grounded ? 2 : 0) + (grappling && !escaping && againstAberration ? 2 : 0);
  const flatFootedDefense = flatFooted ? stats.flatFootedDefense : undefined;
  const defense = flatFootedDefense ?? stats.defense + (stats.deniesDodge ? 0 : opponentDodgeBonus);
  const grappleCheckBonus = grappling ? (stats.grappleAdjustments?.check ?? 0) + stats.grappleCheckPenaltyExemption : 0;
  const grappleDefenseBonus = grappling ? stats.grappleAdjustments?.defense ?? 0 : 0;
  const steadGaitBonus = opponentSlowsOrImmobilizes ? stats.steadGait ?? 0 : 0;
  const immovabilityApplies = ["bull-rush", "drag", "overrun", "reposition"].includes(maneuver.id) || (grappling && grappleMovesDefender);
  const immovabilityBonus = immovabilityApplies ? stats.coralImmovability ?? 0 : 0;
  const maneuverDefense = defense + improvedBonus + stabilityBonus + stoneBonus + maneuverTraining + grappleDefenseBonus + (trip?.sizeBonus ?? 0) + immovabilityBonus + steadGaitBonus;
  const opponentEscapesAutomatically = opponentFreedomOfMovement && !stats.inescapableGrasp;
  const grappleEscapeBonus = escaping ? stats.grappleAdjustments?.escape ?? 0 : 0;
  const flurryBonus = Boolean(masterFlurry && action === "flurry-bonus");
  const flurryReplacement = Boolean(masterFlurry && action === "flurry-replacement");
  const flurryActive = flurryBonus || flurryReplacement;
  const sweeping = Boolean(masterFlurry?.sweeping && action === "sweeping");
  const flurry = flurrySequence.turn === turn ? flurrySequence : { turn, bonus: 0, replacement: 0 };
  const sweep = sweepSequence.turn === turn ? sweepSequence : { turn, checks: 0, firstManeuver: "" };
  const bonusSlots = (masterFlurry?.level ?? 0) >= 15 ? 3 : (masterFlurry?.level ?? 0) >= 8 ? 2 : 1;
  const replacementSlots = Math.max(1, Math.ceil((stats.baseAttackBonus ?? 0) / 5)) + (hasteAttack ? 1 : 0);
  const canReplaceStrike = maneuver.usesWeapon || stats.featIds.has(`quick-${maneuver.id}`);
  const flurryRestriction = !flurryActive ? undefined
    : masterFlurry?.restriction ?? (pinned ? "A pinned character cannot take a full-attack action."
      : sweep.checks > 0 || whirlwindTurn === turn ? "You already started another maneuver action this turn."
        : usingCounterThrow || usingGrab || swiftMaintenance || escapeArtist ? "This action uses a different trigger or timing."
        : flurryBonus && flurry.bonus >= bonusSlots ? "All bonus maneuvers have been used this round."
          : flurryReplacement && !canReplaceStrike ? "Choose a maneuver that can replace a melee attack."
            : flurryReplacement && flurry.replacement >= replacementSlots ? "All replacement attacks have been used this round." : undefined);
  const flurryAdjustment = flurryBonus ? (masterFlurry?.babAdjustment ?? 0) + ([-2, -5, -9][flurry.bonus] ?? 0)
    : flurryReplacement ? -2 - 5 * Math.max(0, flurry.replacement - (hasteAttack ? 1 : 0)) : 0;
  const sweepingTarget = sweepTargets[sweepTwoTargets && sweep.checks === 1 ? 1 : 0].trim();
  const sweepingRestriction = sweeping ? [
    pinned && "A pinned character cannot use Sweeping Maneuver.",
    (flurry.bonus > 0 || flurry.replacement > 0) && "You started a full attack this turn.",
    whirlwindTurn === turn && "You used Whirlwind Maneuver this turn.",
    sweep.checks >= 2 && "Both Sweeping Maneuver checks have been used this turn.",
    (requiresMovement(maneuver.id) || movingGrapple) && "Choose a maneuver that keeps you in your square.",
    (usingCounterThrow || usingGrab || escaping || (canChooseMaintenanceTiming && maintenanceTiming !== "standard")) && "This action uses a different trigger or timing.",
    (!sweepTargets[0].trim() || (sweepTwoTargets && (!sweepTargets[1].trim() || sweepTargets[0].trim().toLowerCase() === sweepTargets[1].trim().toLowerCase()))) &&
      "Name each target before rolling.",
    sweepTwoTargets && !sweepAdjacent && "Confirm both targets are adjacent.",
    sweep.checks === 1 && (sweepTwoTargets ? maneuver.id !== sweep.firstManeuver : maneuver.id === sweep.firstManeuver) &&
      (sweepTwoTargets ? "Use the same maneuver against the second target." : "Choose a different maneuver against this target."),
  ].find((message): message is string => typeof message === "string") : undefined;
  const names = whirlwindTargets.map(({ name }) => name.trim().toLowerCase());
  const whirlwindRestriction = whirlwind ? [
    pinned && "A pinned character cannot use Whirlwind Maneuver.",
    fullRoundHpRestriction,
    (whirlwindTurn === turn || flurry.bonus > 0 || flurry.replacement > 0 || sweep.checks > 0) && "You already started a maneuver action this turn.",
    !masterFlurry?.whirlwind?.remaining && "The daily use of Whirlwind Maneuver is spent.",
    requiresMovement(maneuver.id) && "Choose a maneuver that keeps you in your square.",
    (names.some((name) => !name) || new Set(names).size !== names.length) && "Give every threatened opponent a distinct name.",
  ].find((message): message is string => typeof message === "string") : undefined;
  const unconsciousRestriction = unconsciousFromNonlethal ? "You are unconscious from nonlethal damage and cannot start a combat maneuver." : undefined;
  const lockjawRestriction = stats.grabHold === "lockjaw" && (movingGrapple || requiresMovement(maneuver.id))
    ? "Release Lockjaw before using a maneuver that moves you." : undefined;
  const actionRestriction = unconsciousRestriction || conditionRestriction || (!escaping && targetAttackRestriction)
    || lockjawRestriction || flurryRestriction || sweepingRestriction || whirlwindRestriction;
  const challengeBonus = maneuver.id === "bull-rush" || maneuver.id === "overrun" ? stats.challengedManeuverBonus ?? 0 : 0;
  const dirtyFighter = maneuver.id === "dirty-trick" && action === "single" ? stats.dirtyFighter : undefined;
  const trickConditions = selectedTrickConditions.slice(0, dirtyFighter?.conditionLimit ?? 0);
  const dirtyTrick = dirtyFighter && {
    target: dirtyTrickTarget.trim(),
    conditions: trickConditions.filter((condition): condition is DirtyTrickCondition => condition !== ""),
  };
  const trickRestriction = dirtyTrick && !dirtyTrick.target ? "Name the dirty trick target before rolling." : undefined;
  const modifier = escapeArtist ? escapeArtistModifier + situational + grappleEscapeBonus
    : stats.bonus + (weapon?.maneuverModifier ?? stats.attackModifier)
      + situational + stoneBonus + impactBonus + (challengeTarget ? challengeBonus : 0)
      + (escaping ? 0 : improvedBonus + greaterBonus + maneuverTraining) - unarmedDisarmPenalty + (trip?.sizeBonus ?? 0)
      + grappleModifier + grabModifier - oneLimbPenalty + racialCheckBonus + grappleCheckBonus + grappleEscapeBonus
      + (usingCounterThrow && !immediateSlam ? 2 : 0) - (neckbreaker || usingChokehold ? 5 : 0) - (swiftMaintenance ? 5 : 0) + flurryAdjustment;
  const finisherName = sleeperHold ? "Sleeper Hold" : neckbreaker ? "Neckbreaker"
    : usingChokehold ? "Chokehold" : usingSavageSlam ? "Savage Slam" : usingJointLock ? "Joint Lock"
      : usingCounterThrow ? "Counter-Throw" : usingWhirlingHold ? "Whirling Hold" : undefined;
  const rollName = finisherName ?? (usingGrab ? "Tetori Grab" : escapeArtist ? "Escape Artist grapple escape" : escaping ? "Grapple escape"
    : maintaining ? "Grapple maintenance" : maneuver.name);
  const buttonName = immediateSlam ? "Roll immediate Savage Slam" : finisherName ? `Roll ${finisherName}` : usingGrab ? "Roll Tetori Grab" : escapeArtist ? "Roll Escape Artist" : escaping ? "Roll grapple escape"
    : maintaining ? "Roll grapple maintenance" : "Roll " + maneuver.name.toLowerCase();
  const weaponDefenses = attacks.flatMap((attack) => {
    if (attack.id === "unarmed-strike") return [];
    const training = stats.trainingByWeapon.get(attack.id)?.defense ?? 0;
    return training || attack.cannotBeDisarmed ? [{
      id: attack.id,
      name: attack.name,
      disarmDefense: defense + training + defenseFeatBonus("disarm") + (stats.maneuverTraining.get("disarm") ?? 0),
      sunderDefense: defense + training + defenseFeatBonus("sunder") + (stats.maneuverTraining.get("sunder") ?? 0),
      cannotBeDisarmed: attack.cannotBeDisarmed,
    }] : [];
  });

  return <details className="maneuver-controls" onToggle={(event) => setExpanded(event.currentTarget.open)}>
    <summary>Combat maneuvers</summary>
    {expanded && <>
      {unconsciousRestriction && <p className="hint">{unconsciousRestriction}</p>}
      <div className="custom-roll maneuver-fields">
        {masterFlurry && <label>Maneuver action<select value={action} onChange={(event) => setAction(event.target.value as ManeuverAction)}>
          <option value="single">Single maneuver</option>
          <option value="flurry-bonus">Flurry of Maneuvers (bonus)</option>
          <option value="flurry-replacement">Flurry of Maneuvers (replace an attack)</option>
          {masterFlurry.sweeping && <option value="sweeping">Sweeping Maneuver (standard)</option>}
          {masterFlurry.whirlwind && <option value="whirlwind">Whirlwind Maneuver (full-round)</option>}
        </select></label>}
        {flurryActive && <p>{flurryRestriction ?? (flurryBonus ? `Bonus maneuver ${flurry.bonus + 1} of ${bonusSlots} within a full attack.`
          : `Replacement attack ${flurry.replacement + 1} of ${replacementSlots} within a full attack.`)}</p>}
        {sweeping && <>
          <label>Sweeping Maneuver targets<select value={sweepTwoTargets ? "two" : "one"} disabled={sweep.checks > 0}
            onChange={(event) => setSweepTwoTargets(event.target.value === "two")}>
            <option value="one">Two different maneuvers against one target</option>
            <option value="two">One maneuver against two adjacent targets</option>
          </select></label>
          {sweepTargets.slice(0, sweepTwoTargets ? 2 : 1).map((name, index) =>
            <label key={index}>Sweeping target {index + 1} name<input maxLength={60} value={name} disabled={sweep.checks > 0}
              onChange={(event) => {
                const nextName = event.target.value;
                setSweepTargets((current) => current.map((value, row) => row === index ? nextName : value));
              }} /></label>)}
          {sweepTwoTargets && <label className="attack-damage-toggle">
            <input type="checkbox" checked={sweepAdjacent} disabled={sweep.checks > 0}
              onChange={(event) => setSweepAdjacent(event.target.checked)} /> Both targets are adjacent to you
          </label>}
          <p>{sweepingRestriction ?? `Sweeping Maneuver check ${sweep.checks + 1} of 2 against ${sweepingTarget}.`}</p>
        </>}
        {whirlwind && <p>{whirlwindRestriction ?? `${masterFlurry?.whirlwind?.remaining ?? 0} / 1 daily use remaining.`}</p>}
        <label>Maneuver<select disabled={pinned} value={maneuver.id} onChange={(event) => {
          setManeuverId(event.currentTarget.value);
          setChallengeTarget(false);
        }}>
          {maneuvers.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
        </select></label>
        {maneuver.usesWeapon && <label>Maneuver weapon<select value={weapon?.id ?? ""} onChange={(event) => setWeaponId(event.target.value)}>
          {meleeWeapons.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
        </select></label>}
        {damageWeapon && <label>Grapple damage weapon<select value={damageWeapon.id} onChange={(event) => setGrappleDamageWeaponId(event.target.value)}>
          {damageWeapons.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
        </select></label>}
        {grappling && !whirlwind && <label>Grapple action<select disabled={pinned} value={grappleAction} onChange={(event) => {
          const selected = grappleActions.find(({ id }) => id === event.target.value);
          if (selected) setGrappleAction(selected.id);
        }}>
          {availableGrappleActions.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
        </select></label>}
        {(defensiveTraining || deepWarrior || canToppleGiant) && <label>Opponent type<select value={opponentType} onChange={(event) => setOpponentType(event.target.value)}>
          <option value="other">Other</option>
          {(defensiveTraining || canToppleGiant) && <option value="giant">Giant subtype</option>}
          {deepWarrior && <option value="aberration">Aberration</option>}
        </select></label>}
        {whirlwind ? <WhirlwindTargets targets={whirlwindTargets} trip={maneuver.id === "trip"} sunder={maneuver.id === "sunder"}
          onChange={setWhirlwindTargets} /> : <>
          <label>Opponent CMD<input type="number" min="1" max="999" value={targetDefense}
            onChange={(event) => setTargetDefense(boundedInteger(event.target.value, 1, 999))} /></label>
          {trip && <TripTargetControls prefix="Trip" trip={trip} target={tripTarget} />}
          {usesToppleGiant && <p>Topple Giant prevents provoking an attack of opportunity for this trip.</p>}
        </>}
        {dirtyFighter && <>
          <label>Dirty trick target<input value={dirtyTrickTarget} maxLength={40}
            onChange={(event) => setDirtyTrickTarget(event.currentTarget.value)} /></label>
          {trickConditions.map((condition, index) => <label key={index}>Dirty trick condition {index + 1}
            <select value={condition} onChange={(event) => {
              const next = dirtyTrickConditions.find((option) => option === event.currentTarget.value) ?? "";
              setSelectedTrickConditions((current) => current.map((value, slot) => slot === index ? next
                : next && next === value ? "" : value));
            }}>
              {index > 0 && <option value="">None</option>}
              {dirtyTrickConditions.map((option) => <option key={option} value={option}
                disabled={option !== condition && trickConditions.includes(option)}>{option}</option>)}
            </select>
          </label>)}
        </>}
        {(flurryActive || sweeping || Boolean(stats.hardnessBypass)) && maneuver.id === "sunder" && <label>Maneuver target item hardness<input type="number" min="0" max="999" value={itemHardness}
          onChange={(event) => setItemHardness(boundedInteger(event.target.value, 0, 999))} /></label>}
        <label>{escapeArtist ? "Situational skill modifier" : "Situational CMB modifier"}<input type="number" min="-99" max="99" value={situational}
          onChange={(event) => setSituational(boundedInteger(event.target.value, -99, 99))} /></label>
        {challengeBonus > 0 && <label className="attack-damage-toggle">
          <input type="checkbox" checked={challengeTarget} onChange={(event) => setChallengeTarget(event.currentTarget.checked)} />
          Target is challenged (+{challengeBonus} CMB)
        </label>}
        {finisher && <label>Opponent Fortitude bonus<input type="number" step="1" min="-99" max="99"
          value={targetFortitude} onChange={(event) => setTargetFortitude(event.target.value)} /></label>}
        {canChooseMaintenanceTiming && <label>Maintenance action<select value={maintenanceTiming} onChange={(event) => setMaintenanceTiming(event.target.value as MaintenanceTiming)}>
          <option value="standard">Standard</option><option value="move">Move</option>
          {hasRapidGrappler && <option value="swift" disabled={!rapidGrapplerReady && !swiftMaintenance}>Swift (Rapid Grappler)</option>}
        </select></label>}
        {usingCounterThrow && counterThrow?.status === "available" ? <button type="button" disabled={controlsHold || Boolean(actionRestriction)} onClick={counterThrow.ready}>Ready Counter-Throw</button>
          : <button type="button" disabled={Boolean(finisher && !canUseFinisher) || (usingGrab && !canGrab)
          || (usingChokehold && !canChokehold) || (usingSavageSlam && !canSlam) || (usingJointLock && !canJointLock)
          || (usingWhirlingHold && !controlsHold)
          || Boolean(trip && !whirlwind && !tripTarget.legal)
          || (usingCounterThrow && !immediateSlam && (counterThrow?.status !== "readied" || controlsHold))
          || (swiftMaintenance && !rapidGrapplerReady) || Boolean(actionRestriction || trickRestriction)
          || Boolean(dirtyTrick && standardTrickBlocked)} onClick={() => {
          if (actionRestriction || trickRestriction || (dirtyTrick && standardTrickBlocked)) return;
          if (challengeTarget) setChallengeTarget(false);
          if (flurryBonus) setFlurrySequence({ ...flurry, bonus: flurry.bonus + 1 });
          if (flurryReplacement) setFlurrySequence({ ...flurry, replacement: flurry.replacement + 1 });
          if (sweeping) setSweepSequence({ turn, checks: sweep.checks + 1, firstManeuver: sweep.firstManeuver || maneuver.id });
          if (whirlwind) setWhirlwindTurn(turn);
          onRoll({
          id: maneuver.id, name: rollName, modifier, targetDefense: targetDefense + slamHazardDefense + (trip ? tripTarget.legAdjustment : 0), weapon,
          grappleAction: immediateSlam ? "savage-slam" : grappling ? grappleAction : undefined, escapeArtist,
          takeControl: escaping ? canReverseGrapple && reverseGrapple : undefined,
          damageWeapon, nonlethalGrappleDamage: Boolean(damageWeapon && nonlethalGrappleDamage),
          strangleDice: applyStrangle ? strangleDice : 0,
          targetFortitude: finisher ? fortitude : undefined,
          pinningKnockout: pinningKnockout && !immuneToCriticalHits,
          pinningRend: pinningRend && !immuneToCriticalHits,
          grabKiCost: usingGrab ? grabKiCost : undefined,
          grabWithOneLimb: usingGrab && grabWithOneLimb,
          grappleBlockedByFreedom: grappling && !escaping && !whirlwind && opponentEscapesAutomatically,
          maintenanceTiming,
          hazardousLanding: movingGrapple && grappleMoveDistance > 0 && hazardousLanding,
          chokeholdConstitution: usingChokehold && !chokeholdImmune ? chokeholdConstitution : undefined,
          savageSlamSolidLanding: usingSavageSlam ? slamSolidLanding : undefined,
          jointLockPainImmune: usingJointLock ? jointLockPainImmune : undefined,
          counterThrowSlam: immediateSlam ? counterThrowOwnTurn ? "own-turn" : "outside-turn" : undefined,
          overheadFlipFortitude: hasOverheadFlip && !overheadFlipImmune ? overheadFlipFortitude : undefined,
          savageLeapMove: hasSavageLeap && leapMove && grappleMoveDistance > 0,
          savageLeapFearImmune: hasSavageLeap && leapFearImmune,
          slamDamageReduction: hasSavageLeap ? slamDamageReduction : undefined,
          whirlingHoldImmune: usingWhirlingHold ? whirlingHoldImmune : undefined,
          whirlwindTargets: whirlwind ? whirlwindTargets : undefined,
          dirtyTrick,
          sunderHardness: stats.hardnessBypass && maneuver.id === "sunder" ? itemHardness : undefined,
          masterAction: flurryActive || sweeping ? {
            label: sweeping ? `Sweeping Maneuver ${sweep.checks + 1} · ${sweepingTarget} · standard action`
              : flurryBonus ? `Flurry bonus maneuver ${flurry.bonus + 1}` : `Flurry replacement attack ${flurry.replacement + 1}`,
            ...(maneuver.id === "sunder" ? { hardness: itemHardness } : {}),
          } : undefined,
        }); }}>{whirlwind ? `Roll Whirlwind ${maneuver.name.toLowerCase()}` : buttonName} ({signed(modifier)})</button>}
        {dirtyTrick && speedyTrick && <button type="button" disabled={Boolean(actionRestriction || trickRestriction)}
          onClick={() => speedyTrick.onRoll({
            id: maneuver.id, name: rollName, modifier: modifier + speedyTrick.offset, targetDefense, dirtyTrick,
            masterAction: { label: `Speedy Tricks · attack ${speedyTrick.number}` },
          })}>
          Replace attack {speedyTrick.number} with Speedy Tricks ({signed(modifier + speedyTrick.offset)})
        </button>}
      </div>
      {trickRestriction && <p className="hint">{trickRestriction}</p>}
      {startingGrapple && <label className="attack-damage-toggle">
        <input type="checkbox" checked={handsOccupied} onChange={(event) => setHandsOccupied(event.target.checked)} />
        Humanoid without two free hands (−4)
      </label>}
      {grappling && !whirlwind && (!escaping || canRollOpponentEscape) && <>
        <label className="attack-damage-toggle"><input type="checkbox" checked={opponentFreedomOfMovement}
          onChange={(event) => setOpponentFreedomOfMovement(event.target.checked)} />Opponent has Freedom of Movement</label>
        {opponentFreedomOfMovement && <p className="hint">{stats.inescapableGrasp ? "Inescapable Grasp suppresses the opponent’s Freedom of Movement." : "Grapple checks against this opponent automatically fail."}</p>}
      </>}
      {usingGrab && <>
        <label className="attack-damage-toggle">
          <input type="checkbox" checked={grabLargerTarget} onChange={(event) => setGrabLargerTarget(event.target.checked)} />
          Target is larger than you
        </label>
        <label className="attack-damage-toggle">
          <input type="checkbox" checked={grabWithOneLimb} onChange={(event) => setGrabWithOneLimb(event.target.checked)} />
          Hold with one limb (−20 CMB)
        </label>
        <p className="hint">After an unarmed hit, spend {grabKiCost} ki to attempt Grab as a free action with +4 CMB.
          {" "}{stats.tetoriGrab?.remaining ?? 0} ki remaining.</p>
      </>}
      {usingChokehold && <>
        <p className="hint">Requires an existing grapple and takes a −5 CMB penalty. Maintain the grapple to continue an active chokehold.</p>
        <label className="attack-damage-toggle"><input type="checkbox" checked={chokeholdOversized} onChange={(event) => setChokeholdOversized(event.target.checked)} />
          Target is more than one size category larger than you</label>
        <label className="attack-damage-toggle"><input type="checkbox" checked={chokeholdImmune} onChange={(event) => setChokeholdImmune(event.target.checked)} />
          Target does not breathe or is immune to bleed damage or critical hits</label>
        {!chokeholdImmune && <label>Chokehold target Constitution<input type="number" min="1" max="99" step="1" value={chokeholdConstitution}
          onChange={(event) => setChokeholdConstitution(boundedInteger(event.target.value, 1, 99))} /></label>}
      </>}
      {usingSavageSlam && <>
        <p className="hint">{immediateSlam ? "Immediate action after the successful Counter-Throw." : "Standard action. Begin your turn holding the opponent."} A successful slam releases the hold and knocks the opponent prone.</p>
        {immediateSlam && <>
          <label className="attack-damage-toggle"><input type="checkbox" checked={counterThrowOwnTurn} onChange={(event) => setCounterThrowOwnTurn(event.target.checked)} />
            Still your turn</label>
          <label className="attack-damage-toggle"><input type="checkbox" checked={counterThrowFlatFooted || Boolean(stats.selfFlatFooted)} disabled={stats.selfFlatFooted} onChange={(event) => setCounterThrowFlatFooted(event.target.checked)} />
            You are flat-footed</label>
          <button type="button" className="secondary-button" onClick={counterThrow.cancel}>Keep grapple without slamming</button>
        </>}
        <label className="attack-damage-toggle"><input type="checkbox" checked={slamIntoHazard} onChange={(event) => setSlamIntoHazard(event.target.checked)} />
          Slam the opponent into a hazard</label>
        {slamIntoHazard && <p className="hint">{slamHazardDefense ? `Hazardous landing increases the opponent’s CMD to ${targetDefense + slamHazardDefense}.` : "Savage Toss removes the hazard bonus to CMD."}</p>}
        <label className="attack-damage-toggle"><input type="checkbox" checked={slamSolidLanding} onChange={(event) => setSlamSolidLanding(event.target.checked)} />
          Opponent lands on a solid surface</label>
        {hasSavageLeap && <>
          <label className="attack-damage-toggle"><input type="checkbox" checked={leapMove && grappleMoveDistance > 0} disabled={grappleMoveDistance === 0} onChange={(event) => setLeapMove(event.target.checked)} />
            Move up to {grappleMoveDistance} ft. with Savage Leap before releasing</label>
          {slamSolidLanding && <label>Savage Slam target damage reduction<input type="number" min="0" max="999" step="1" value={slamDamageReduction}
            onChange={(event) => setSlamDamageReduction(boundedInteger(event.target.value, 0, 999))} /></label>}
          {slamSolidLanding && <label className="attack-damage-toggle"><input type="checkbox" checked={leapFearImmune} onChange={(event) => setLeapFearImmune(event.target.checked)} />
            Savage Leap target is immune to fear</label>}
        </>}
        {hasOverheadFlip && <>
          <label className="attack-damage-toggle"><input type="checkbox" checked={overheadFlipImmune} onChange={(event) => setOverheadFlipImmune(event.target.checked)} />
            Overhead Flip target is an ooze, incorporeal, or immune to critical hits</label>
          {!overheadFlipImmune && <label>Overhead Flip target Fortitude bonus<input type="number" min="-99" max="99" step="1" value={overheadFlipFortitude}
            onChange={(event) => setOverheadFlipFortitude(boundedInteger(event.target.value, -99, 99))} /></label>}
        </>}
      </>}
      {usingCounterThrow && !immediateSlam && counterThrow && <p className="hint">
        {counterThrow.status === "readied" ? "When an opponent tries to attack you, roll against its CMD. A successful counter negates that attack." : counterThrow.status === "spent"
          ? "Counter-Throw has resolved for this round." : "Ready as a standard action. The triggered grapple check gains +2."}
        {counterThrow.status === "readied" && <button type="button" className="secondary-button" onClick={counterThrow.cancel}>Cancel Counter-Throw</button>}
      </p>}
      {usingJointLock && <>
        <p className="hint">Maintain the grapple to keep the target sickened. When the hold ends, the target becomes fatigued for {stats.jointLockLevel} rounds.</p>
        <label className="attack-damage-toggle"><input type="checkbox" checked={targetLacksLimb} onChange={(event) => setTargetLacksLimb(event.target.checked)} />
          Target lacks a limb you can lock</label>
        <label className="attack-damage-toggle"><input type="checkbox" checked={jointLockPainImmune} onChange={(event) => setJointLockPainImmune(event.target.checked)} />
          Target is immune to pain effects</label>
      </>}
      {usingWhirlingHold && <>
        <p className="hint">Maintain the grapple and place the target in an adjacent square. The sickened duration is {stats.whirlingHoldRounds ?? 0} round{stats.whirlingHoldRounds === 1 ? "" : "s"}.</p>
        <label className="attack-damage-toggle"><input type="checkbox" checked={whirlingHoldImmune} onChange={(event) => setWhirlingHoldImmune(event.target.checked)} />
          Whirling Hold target is immune to being sickened</label>
      </>}
      {maintaining && <label className="attack-damage-toggle">
        <input type="checkbox" checked={subsequentRound} onChange={(event) => setSubsequentRound(event.target.checked)} />
        Hold continues from an earlier round (+5)
      </label>}
      {movingGrapple && <>
        <p className="hint">A successful check moves both creatures up to {grappleMoveDistance} ft. using your land speed.</p>
        {grappleMoveDistance > 0 && <label className="attack-damage-toggle">
          <input type="checkbox" checked={hazardousLanding} onChange={(event) => setHazardousLanding(event.target.checked)} />
          Move the opponent into a hazard
        </label>}
      </>}
      {damageWeapon && <label className="attack-damage-toggle">
        <input type="checkbox" checked={nonlethalGrappleDamage} onChange={(event) => setNonlethalGrappleDamage(event.target.checked)} />
        Deal nonlethal grapple damage
      </label>}
      {(pinningKnockout || pinningRend) && <>
        <label className="attack-damage-toggle">
          <input type="checkbox" checked={immuneToCriticalHits} onChange={(event) => setImmuneToCriticalHits(event.target.checked)} />
          Target is immune to critical hits
        </label>
        <p className="hint">
          {pinningKnockout && "Pinning Knockout doubles nonlethal weapon damage. "}
          {pinningRend && "Pinning Rend adds bleed based on the weapon’s damage dice."}
        </p>
      </>}
      {strangleDice > 0 && <label className="attack-damage-toggle">
        <input type="checkbox" checked={applyStrangle} onChange={(event) => setApplyStrangle(event.target.checked)} />
        Apply Strangle precision damage (+{strangleDice}d6)
      </label>}
      {finisherId && finisher && <>
        <label className="attack-damage-toggle">
          <input type="checkbox" checked={immuneToFinisher[finisherId]} onChange={(event) => {
            const checked = event.target.checked;
            setImmuneToFinisher((current) => ({ ...current, [finisherId]: checked }));
          }} />
          Target is immune to {finisherName}
        </label>
        <p className="hint">Requires a pinned opponent. Fortitude DC {finisher.dc}.
          {sleeperHold && ` ${sleeperHold.remaining} daily ${sleeperHold.remaining === 1 ? "use" : "uses"} remaining. A target is immune if it can go without breathing or is immune to critical hits or nonlethal damage.`}
          {neckbreaker && ` Uses a ${neckbreaker.action} action and takes a −5 CMB penalty. A target immune to critical hits is immune to Neckbreaker.`}
        </p>
      </>}
      {escaping && escapeArtistModifier !== undefined && <label className="attack-damage-toggle">
        <input type="checkbox" checked={useEscapeArtist} onChange={(event) => setUseEscapeArtist(event.target.checked)} />
        Use Escape Artist
      </label>}
      {canReverseGrapple && <label className="attack-damage-toggle">
        <input type="checkbox" checked={reverseGrapple} onChange={(event) => setReverseGrapple(event.target.checked)} />
        Take control of the grapple on success
      </label>}
      {(stability || shamanStability || relentless) && <label className="attack-damage-toggle">
        <input type="checkbox" checked={grounded} onChange={(event) => setGrounded(event.target.checked)} />
        {relentless ? "Both creatures stand on the ground" : "You stand on the ground"}
      </label>}
      {grappling && Boolean(stats.coralImmovability) && <label className="attack-damage-toggle">
        <input type="checkbox" checked={grappleMovesDefender} onChange={(event) => setGrappleMovesDefender(event.target.checked)} /> The incoming grapple would move you
      </label>}
      {stats.flatFootedDefense !== undefined && <label className="attack-damage-toggle">
        <input type="checkbox" checked={flatFooted} onChange={(event) => setFlatFooted(event.target.checked)} />
        Use flat-footed CMD
      </label>}
      {Boolean(stats.steadGait) && <label className="attack-damage-toggle">
        <input type="checkbox" checked={opponentSlowsOrImmobilizes} onChange={(event) => setOpponentSlowsOrImmobilizes(event.currentTarget.checked)} />
        Incoming effect would slow or immobilize you
      </label>}
      <p className="hint">Your CMD against {maneuver.name.toLowerCase()} is {maneuverDefense}.
        {steadGaitBonus > 0 && ` Stead Gait adds +${steadGaitBonus} CMD.`}
        {stability && grounded && " Stability adds +4 CMD."}
        {shamanStability && grounded && " Stone Stability adds +4 CMD."}
        {immovabilityBonus > 0 && ` Immovability adds +${immovabilityBonus} CMD.`}
        {stoneBonus > 0 && " Strength of Stone adds +1 to the check and CMD."}
        {relentless && grounded && " Relentless adds +2 CMB."}
        {grappling && !escaping && againstAberration && " Deep Warrior adds +2 CMB."}
        {escaping && " Escaping a grapple does not provoke an attack of opportunity."}
        {!escaping && !maintaining && !usingGrab && improvedBonus > 0 && " Your Improved feat prevents the usual attack of opportunity."}
        {stats.maneuverDefense && improvedBonus > 0 && ` An opponent attempting ${maneuver.name.toLowerCase()} against you provokes an attack of opportunity, even with its own Improved feat.`}
        {maintaining && !finisher && (greaterBonus ? " Greater Grapple lets you maintain as a move action." : " Maintaining normally takes a standard action.")}
        {canChooseMaintenanceTiming && hasRapidGrappler && (rapidGrapplerReady
          ? " Rapid Grappler’s swift check is available at −5 CMB."
          : " Rapid Grappler requires a successful move-action check this round and an unused swift action.")}
        {grappling && Boolean(stats.grappleAdjustments?.damage) && " Wrastlin’ adds +2 to damage rolled on a successful grapple check."}
        {grappling && !escaping && stats.grappleAdjustments?.constrict && " Constrict deals unarmed strike damage on success."}
        {grabMaintenance && ` Grab adds +4 CMB to maintain this hold${grabMaintenance === "one-limb" ? " with the −20 one-limb penalty" : ""}.`}
        {unarmedDisarmPenalty > 0 && " Unarmed disarm takes a −4 penalty."}
      </p>
      {stats.sidestep && !escaping && !maintaining && !usingGrab && !improvedBonus &&
        <SidestepDefense defense={stats.sidestep} />}
      {stats.maneuverDefense && defenseReaction && improvedBonus > 0 && !pinned && action === "single" &&
        <ManeuverDefenseControls maneuver={maneuver} defense={maneuverDefense} attacks={meleeWeapons}
          opportunities={defenseReaction.remaining} pending={defenseReaction.pending}
          canReact={!inGrapple && (!(flatFooted || stats.deniesDodge) || stats.featIds.has("combat-reflexes"))}
          onIncoming={defenseReaction.onIncoming} />}
      {canRollOpponentEscape && <fieldset className="precision-damage-controls">
        <legend>Opponent escapes your hold</legend>
        <div className="custom-roll maneuver-fields">
          <label>Opponent escape method<select value={opponentEscapeArtist ? "skill" : "cmb"} onChange={(event) => setOpponentEscapeArtist(event.target.value === "skill")}>
            <option value="cmb">Combat maneuver</option><option value="skill">Escape Artist</option>
          </select></label>
          <label>Opponent escape modifier before magic{opponentSickened ? " and sickness" : ""}<input type="number" min="-99" max="99" value={opponentEscapeModifier}
            onChange={(event) => setOpponentEscapeModifier(boundedInteger(event.target.value, -99, 99))} /></label>
          <label>Opponent magical escape bonus<input type="number" min="0" max="99" value={opponentMagicBonus}
            onChange={(event) => setOpponentMagicBonus(boundedInteger(event.target.value, 0, 99))} /></label>
          <button type="button" onClick={() => onOpponentEscape({
            modifier: opponentEscapeModifier + (stats.inescapableGrasp ? 0 : opponentMagicBonus)
              + (hazardEscapePending ? 4 : 0) - (opponentSickened ? 2 : 0),
            defense: maneuverDefense,
            escapeArtist: opponentEscapeArtist,
            automatic: opponentEscapesAutomatically,
          })}>{opponentEscapesAutomatically ? "Resolve automatic escape" : hazardEscapePending ? "Roll free hazard escape (+4)" : "Roll opponent escape"}</button>
          {hazardEscapePending && <button type="button" className="secondary-button" onClick={onDeclineHazardEscape}>Decline free escape</button>}
        </div>
        {stats.inescapableGrasp && <p className="hint">Inescapable Grasp suppresses the opponent’s magical escape bonus.</p>}
      </fieldset>}
      {weaponDefenses.length > 0 && <ul className="maneuver-weapon-defenses" aria-label="Equipped weapon defenses">
        {weaponDefenses.map((weapon) => <li key={weapon.id}>
          <strong>{weapon.name}</strong> · {weapon.cannotBeDisarmed ? "Immune to disarm" : `Disarm CMD ${weapon.disarmDefense}`} · Sunder CMD {weapon.sunderDefense}
        </li>)}
      </ul>}
    </>}
  </details>;
}
