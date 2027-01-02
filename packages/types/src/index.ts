export type Progression = "full" | "three-quarters" | "half";
export type SaveProgression = "good" | "poor";
export type FeatureType =
  | "core"
  | "selectable"
  | "scaling"
  | "bonus-feat"
  | "capstone"
  | "spellcasting";
export type AbilityName =
  | "strength"
  | "dexterity"
  | "constitution"
  | "intelligence"
  | "wisdom"
  | "charisma";
export type AbilityScores = Record<AbilityName, number>;
export type Alignment =
  | "lawful-good" | "neutral-good" | "chaotic-good"
  | "lawful-neutral" | "neutral" | "chaotic-neutral"
  | "lawful-evil" | "neutral-evil" | "chaotic-evil";
export type SpellDescriptor =
  | "acid"
  | "air"
  | "chaotic"
  | "cold"
  | "curse"
  | "darkness"
  | "death"
  | "disease"
  | "earth"
  | "electricity"
  | "emotion"
  | "evil"
  | "fear"
  | "fire"
  | "force"
  | "good"
  | "language-dependent"
  | "lawful"
  | "light"
  | "meditative"
  | "mind-affecting"
  | "pain"
  | "poison"
  | "ruse"
  | "shadow"
  | "sonic"
  | "water";
export interface CharacterClassLevel {
  classId: string;
  level: number;
}

export interface CharacterDraftV1 {
  version: 1;
  exportedAt?: string;
  name: string;
  classId: string;
  classLevels: CharacterClassLevel[];
  archetypeId: string;
  archetypeIdsByClass: Record<string, string>;
  archetypeStacksByClass?: Record<string, string[]>;
  prestigeSpellcastingTargets: Record<string, string[]>;
  ancestryId: string;
  alignment: Alignment;
  worshippedDeityId?: string;
  selectedAlternateRacialTraitIds: string[];
  selectedRacialTraitChoices?: Record<string, string>;
  level: number;
  humanAbility: AbilityName;
  baseAbilities: AbilityScores;
  pointBuyBudget: 10 | 15 | 20 | 25;
  abilityBoosts: AbilityName[];
  favoredClassHitPoints: number;
  favoredClassSkillRanks: number;
  favoredClassAlternateBonuses: Record<string, number>;
  selectedFeatIds: string[];
  selectedTraitIds: string[];
  selectedTraitChoices: Record<string, string>;
  selectedFeatChoices: Record<string, string>;
  skillRanks: Record<string, number>;
  selectedOptions: Record<string, string>;
  signatureSpellHighestClassLevel?: number | null;
  signatureSpellExchangeCredits?: number;
  preparedSpells: string[];
  preparedSpellsByClass: Record<string, string[]>;
  knownPreparedSpellsByClass?: Record<string, string[]>;
  spellSlotUses: Record<string, number>;
  spellSlotUsesByClass: Record<string, Record<string, number>>;
  shamanSpiritMagicUses?: Record<number, number>;
  classResourceUsesByClass?: Record<string, Record<string, number>>;
  companions?: Record<string, {
    kind: "animal" | "mount" | "familiar" | "eidolon" | "drake" | "phantom";
    optionId: string;
    name: string;
    currentHitPoints: number | null;
    skillRanks: Record<string, number>;
    featIds: string[];
  }>;
  eidolon?: { size: "Small" | "Medium"; evolutionIds: string[] };
  arcaneReservoir: number | null;
  bardicPerformanceUsed: number;
  wildShapeUsed: number;
  stunningFistUsed?: number;
  elementalFistUsed?: number;
  catsLuckUsed?: boolean;
  racialSpellLikeUses?: Record<string, number>;
  quiveringPalmUsed?: boolean;
  quiveringPalmMark?: QuiveringPalmMark;
  currentHitPoints: number | null;
  stabilizedBelowZero?: true;
  patronInvocationHitPoints?: number;
  barbarianRageHitPoints?: number;
  regenerationSuppression?: { currentRound?: true; nextRound?: true };
  temporaryHitPoints: number;
  nonlethalDamage?: number;
  spindleRecovery?: SpindleRecovery;
  hasAbilityDamage?: boolean;
  grappleCondition?: Exclude<GrappleCondition, "none">;
  grabHold?: GrabHold;
  chokehold?: Chokehold;
  jointLockFatigueRounds?: number;
  activeEffects: ActiveEffect[];
  inventory: Array<{
    itemId: string;
    quantity: number;
    equipped: boolean;
    enhancementBonus?: number;
    strengthRating?: number;
    jotungrip?: true;
    weaponSizeDelta?: 1 | 2;
    broken?: boolean;
    absorptionExpended?: number[];
    iounSkillTraining?: Array<IounSkillTraining | null>;
    storedIounSpells?: StoredIounSpell[][];
  }>;
  coins: { cp: number; sp: number; gp: number; pp: number };
}

export type CharacterDraft = CharacterDraftV1;
export type IounSkillTraining = { skill: string; wornForDay?: true };
export type StoredIounSpell = { spellId: string; classId: string; slotLevel: number };
export type SpindleRecovery = {
  damage: number;
  nonlethal: number;
  elapsedRounds: number;
  regrowing?: Array<{ name: string; roundsRemaining: number }>;
  lastRegrowth?: string[];
};
export type GrappleCondition = "none" | "grappled" | "pinning" | "pinned";
export type GrabHold = "normal" | "one-limb" | "lockjaw";
export type QuiveringPalmMark = { targetName: string; daysRemaining: number };
export type Chokehold = {
  constitution: number;
  breathRemaining: number;
  checkDc: number;
  suffocation?: "unconscious" | "dying";
};
export type ActiveEffectTarget =
  | "initiative" | "armorClass" | "fortitude" | "reflex" | "will"
  | "attackRolls" | "meleeAttackRolls" | "damageRolls" | "weaponDamageRolls" | "damageReduction" | "spellResistance"
  | "casterLevel" | "spellSaveDc" | "exploitEffectiveLevel"
  | "casterLevelChecks" | "savingThrows" | "savingThrowsAgainstCharmAndFear" | "savingThrowsAgainstParalysisAndSleep"
  | "meleeDamageRolls" | "healingReceived" | "skillChecks" | "performanceChecks" | "performanceSaveDc"
  | "landSpeed" | "concealment"
  | "strength" | "dexterity" | "constitution" | "intelligence" | "wisdom" | "charisma"
  | "allies" | "self" | "area" | "enemy";
export type EnergyType = "acid" | "cold" | "electricity" | "fire" | "sonic";

export type BlightEffect =
  | { kind: "creature"; dc: number; days: number; lastSaveDay: number; constitutionDamage: number }
  | { kind: "land"; dc: number; days: number; radius: number };

export type ControlledRageAllocation = Pick<AbilityScores, "strength" | "dexterity" | "constitution">;

export type BarbarianRage = {
  roundsSpent: number;
  extraRounds: number;
  defeated: string[];
  canAttackOtherTargets?: boolean;
  roused?: true;
  sympathetic?: true;
  brutePaidDaily?: true;
  bruteDrinks?: number;
  flameRunnerSpent?: true;
  titanic?: true;
  ferociousBeast?: { companionId: string; adjacent: boolean };
  tacticianFeats?: string[];
  controlledAllocation?: ControlledRageAllocation;
};
export type DrunkenRageState = { points: number[]; reserve: number[] };
export type DeepwaterSuffocation = "unconscious" | "dying" | "dead";
export type DeepwaterBreath = { phase?: DeepwaterSuffocation; checked?: true; unconsciousCheck?: true };

export type GiantBaiterState = {
  targets: Array<{ name: string; rounds: number; giant: boolean }>;
  immune: string[];
  action?: "move" | "swift";
};

export type ScarredToleranceSave = {
  kind: "fortitude" | "reflex" | "will";
  dc: number;
  modifier: number;
  ready?: true;
};

export type ImprovisedWeapon = {
  damage: string;
  handling: "light" | "one-handed" | "two-handed";
  damageType: "bludgeoning" | "piercing" | "slashing";
};

export interface ActiveEffect {
  id: string;
  name: string;
  target: ActiveEffectTarget;
  bonus: number;
  roundsRemaining: number;
  untilEnded?: boolean;
  barbarianRage?: BarbarianRage;
  drunkenRage?: DrunkenRageState;
  drunkenSwingDoubled?: true;
  deepwaterBreath?: DeepwaterBreath;
  sharptoothBleed?: { target: string; ticked?: true };
  constructDetection?: Array<{ name: string; detects: boolean }>;
  giantBaiter?: GiantBaiterState;
  giantUnderfoot?: { name: string; armorClass: number };
  scarredToleranceSave?: ScarredToleranceSave;
  improvisedWeapon?: ImprovisedWeapon;
  creatureReach?: number;
  fortuneSpent?: true;
  agonyDc?: number;
  empathicTreatment?: { kind: "poison" | "disease"; affliction: string; careRemaining: number };
  covenantHealthHp?: number;
  covenantResumeRounds?: number;
  witchJinx?: { school: string; spellLevel: number };
  witchPolymorph?: {
    form: string;
    size: "tiny" | "small" | "medium" | "large";
    baseSpeed: number;
    lostMind: boolean;
    shapechanger: boolean;
    linkBlocked: boolean;
    capabilities: string[];
    traits: string[];
    naturalAttacks: string;
    mentality: string;
    order?: string;
  };
  spiritPact?: { remainingRounds: number; task: string; payment: string };
  ashiftahFog?: { nearEdge: number; targets: string };
  nonviolenceExceptions?: string[];
  witchHut?: { size: "tiny" | "small" | "medium" | "large" | "huge"; mode: "idle" | "guard" | "hide" | "move"; hardness: number; hp: number; maximumHp: number; dc: number };
  waxenImage?: { dc: number; uses: number };
  nightmaresDc?: number;
  vileCurseDc?: number;
  reincarnationPending?: { hitDice: number; constitution: number; spells: number; rolls: number[] };
  hagsEye?: { location: string; pathFeet: number; moved: boolean; concentrating: boolean };
  summonedHitPoints?: number;
  eternalSlumberDc?: number;
  direProphecyForce?: number;
  hoarfrost?: { dc: number; constitution: number; constitutionDamage: number; elapsedRounds: number };
  deathCurse?: { dc: number; level: number; stage: 1 | 2 | 3 };
  disguiseDc?: number;
  weatherControl?: { season: string; current: string; pending: string; ceremony: number; delay: number };
  naturalDisaster?: { dc: number; round: number; maintained: boolean; sharedDamage?: number; results: Array<{ name: string; description: string }> };
  hagboundForm?: {
    name: string;
    size: "small" | "medium";
    speed: number;
    darkvision: boolean;
    darkvisionRange?: number;
    lowLight: boolean;
    scent: boolean;
    swim: boolean;
    swimSpeed?: number;
  };
  blight?: BlightEffect;
  silkstring?: { escapeDc: number; hitPoints: number };
  resistEnergy?: { energy: EnergyType; value: number };
  daysRemaining?: number;
  startsAfterRounds?: number;
  description?: string;
  fastHealing?: number;
  regeneration?: number;
  weaponIds?: string[];
  grantedFeatIds?: string[];
  weaponEnhancementBonus?: boolean;
  skillIds?: string[];
  damageType?: string;
  temporaryHitPointsGranted?: number;
  consumeOnUse?: boolean;
  expiresWhenTemporaryHitPointsLost?: boolean;
  retaliationDamage?: number;
  retaliationDamageType?: string;
  deathRelease?: boolean;
  heldOpponent?: boolean;
  d20Check?: { label: string; modifier: number; targetDc: number; maximumSpellLevel?: number };
}

export interface SourceRef {
  title: string;
  page?: number | null;
  url: string;
}
export interface ClassFeatureOccurrence {
  id: string;
  name: string;
  level: number;
  type: FeatureType;
  summary: string;
  description?: string;
  progressionKey?: string | null;
  scaling?: string | null;
  uses?: string | null;
  choiceRequired?: boolean;
  choiceCount?: {
    base: number;
    abilityModifier?: AbilityName;
    minimum?: number;
    maximum?: number;
  };
  optionGroupId?: string | null;
  optionChoiceIds?: string[];
  optionChoiceIdsByAlignment?: Partial<Record<Alignment, string[]>>;
  blockedByOptionId?: string;
  channelEnergyDiceAdvancementOptionIds?: string[];
  channelEnergyPolarityOptionIds?: { positive: string; negative: string };
  favoredTerrainBaseBonus?: number;
  favoredTerrainAdvancementOptionGroupId?: string;
  effectiveLevelClassIds?: string[];
  minimumEffectiveLevel?: number;
  companionRoster?: {
    label: string;
    budgetBase?: number;
    levelMultiplier?: number;
    levelAdjustment?: number;
    minimumBudget?: number;
    lockAllocatedLevels?: boolean;
  };
  grantsAllOptions?: boolean;
  featChoiceIds?: string[];
  featChoiceTypes?: string[];
  featChoiceAllTypes?: string[];
  featChoicePrerequisiteIds?: string[];
  ignoreFeatPrerequisites?: boolean;
  featChoiceBabUsesClassLevel?: boolean;
  grantedFeatId?: string;
  grantedFeatIds?: string[];
  deedRules?: Array<{
    id: string;
    name: string;
    minimumLevel: number;
    kind: "active" | "passive";
    summary: string;
    condition?: string;
    resourceId?: string;
    minimumResource?: number;
    cost?: number;
    actionIds?: string[];
    grantedFeatIds?: string[];
  }>;
  performanceRules?: Array<{
    id: string;
    name: string;
    minimumLevel: number;
    kind: "active" | "passive";
    summary: string;
    condition?: string;
    resourceId?: string;
    cost?: number;
    actionIds?: string[];
  }>;
  teamworkFeatSharing?: {
    featType: string;
    target: "animal-companion" | "eidolon" | "aide-de-camp" | "summoned-animals" | "vermin-companion";
    targetLabel: string;
    ignorePrerequisites: boolean;
    summary: string;
  };
  source?: SourceRef;
  requiredOptionId?: string;
  requiredOptionMessage?: string;
  requiredSpellLevel?: number;
  maximumSpellLevel?: number;
  spellChoiceClassId?: string;
  spellChoiceLevelIncrease?: number;
  schoolSpellChoice?: { school: string; preferredClassId: string; otherListsBelowMaximum: number };
  resourceActions?: Array<{
    id: string;
    label: string;
    spellLikeAbility?: { spellId: string; spellName: string; cadence: "at-will" | "day" | "week" | "month"; kind?: "spell-like" | "spell-equivalent" };
    resourceId?: string;
    cost?: number;
    minimumResourceRemaining?: number;
    costPerSelectedFeat?: boolean;
    variableCost?: {
      label: string;
      minimum: number;
      maximum?: number;
      maximumLevelDivisor?: number;
      maximumByLevel?: Array<{ level: number; maximum: number }>;
      multiplier?: number;
    };
    costs?: Array<{ resourceId: string; cost: number }>;
    changes?: Array<{ resourceId: string; usedDelta: number }>;
    variableRecovery?: {
      resourceId: string;
      label: string;
      minimum?: number;
      maximum?: number;
      levelDivisor?: number;
    };
    randomOutcomes?: Array<{
      label: string;
      summary: string;
      effect?: { target: ActiveEffectTarget; bonus: number; classLevelBonus?: boolean };
    }>;
    randomOutcomeTarget?: {
      label: string;
      defaultValue: string;
      selfModeId: string;
      allyModeId: string;
      enemyModeId: string;
      enemySaveModifier: "fortitude" | "reflex" | "will";
    };
    modeLabel?: string;
    textInputLabel?: string;
    modes?: Array<{ id: string; label: string; summary?: string; minimumLevel?: number; maximumLevel?: number; defaultRounds?: number; featCount?: number; variableFeatCount?: boolean; actionType?: "free" | "full-round" | "immediate" | "move" | "standard" | "swift" | "1-minute" | "10-minute" | "1-hour" | "24-hour" | "1-week"; requiredOptionId?: string; activeEffects?: Array<{ target: ActiveEffectTarget; bonus: number; bonusByLevel?: Array<{ level: number; bonus: number }>; label: string; description: string; fastHealing?: number; skillIds?: string[] }> }>;
    featSelection?: {
      label: string;
      featType: string;
      source?: "known" | "catalogue";
      additionalFeatIds?: string[];
      countByLevel: Array<{ level: number; count: number }>;
      minimumCount?: number;
    };
    actionTypeByLevel?: Array<{ level: number; actionType: "free" | "full-round" | "immediate" | "move" | "standard" | "swift" | "1-minute" | "10-minute" | "1-hour" | "24-hour" | "1-week" }>;
    recipientLabel?: string;
    recipients?: Array<{ id: string; label: string }>;
    companionRosterFeatureId?: string;
    confirmations?: Array<{ id: string; label: string; requiredForActivation?: boolean }>;
    numericInputEffect?: {
      label: string;
      minimum: number;
      maximum: number;
      divisor?: number;
      maximumClassLevel?: boolean;
      name: string;
      target: ActiveEffectTarget;
      operation: "bonus" | "penalty";
      description: string;
      rounds: number;
    };
    classId?: string;
    minimumLevel?: number;
    maximumLevel?: number;
    maximumActiveEffects?: {
      name: string;
      base?: number;
      levelDivisor?: number;
      abilityModifier?: AbilityName;
      minimum?: number;
      maximum?: number;
    };
    advancementOptionId?: string;
    requiredOptionId?: string;
    blockedByOptionIds?: string[];
    requiredActiveEffectName?: string;
    blockedByActiveEffectName?: string;
    blockedByActiveEffectNames?: string[];
    removeActiveEffectName?: string;
    targetHitDiceRequirement?: { label: string; levelDivisor: number };
    targetCountByLevel?: Array<{ level: number; count: number }>;
    temporaryHitPointsByLevel?: Array<{ level: number; amount: number }>;
    temporaryHitPointsDurationRounds?: number;
    temporaryHitPointsDurationRoundsByLevel?: Array<{ level: number; rounds: number }>;
    savingThrow?: {
      label: string;
      ability?: AbilityName;
      abilityOptions?: AbilityName[];
      base?: number;
      levelDivisor?: number;
      classId?: string;
      levelAdjustment?: number;
      fixedDcByLevel?: Array<{ level: number; dc: number }>;
    };
    actorSavingThrow?: {
      modifier: "fortitude" | "reflex" | "will";
      failureName: string;
      failureDescription: string;
      repeatedFailureName?: string;
      repeatedFailureDescription?: string;
      blockedByActiveEffectName?: string;
    };
    conditionEffectsByUseCount?: Array<{
      name: string;
      effects: Array<{
        target: ActiveEffectTarget;
        bonus: number;
        description: string;
      }>;
    }>;
    rerollAction?: {
      kind: "d20" | "damage" | "lower-d20" | "higher-d20";
      label: string;
      saveModifier?: "fortitude" | "reflex" | "will";
      conditionalModifiers?: Array<{ confirmationId: string; modifier: number }>;
    };
    incomingAttackDefense?: { armorClassBonus: number; bonusType?: "insight" };
    fixedD20Result?: { label: string; result: 10 | 20; resultByLevel?: Array<{ level: number; result: 10 | 20 }> };
    chosenDieResult?: { freeD20AtLevel: number; abilityModifier: AbilityName };
    diceRoll?: {
      label: string;
      diceCountByLevel: Array<{ level: number; count: number }>;
      dieSidesByLevel: Array<{ level: number; sides: number }>;
      trainedSkill?: string;
      targetDcByMode?: Record<string, number>;
      healsSelf?: boolean;
      takeHighest?: boolean;
      bonusDiceByMode?: Array<{ modeId: string; count: number; sides: number }>;
      appliedEffect?: {
        name: string;
        target: ActiveEffectTarget;
        operation: "bonus" | "penalty";
        description: string;
        rounds?: number;
        consumeOnUse?: boolean;
        replaceExisting?: boolean;
      };
      diceCountBonusOptionIds?: string[];
      abilityModifier?: AbilityName;
      modifierInputLabel?: string;
      targetDcInputLabel?: string;
      targetDcInputOffset?: number;
      addsClassLevel?: boolean;
      outcomesByMargin?: Array<{ minimumMargin: number; label: string }>;
      outcomesByTotal?: Array<{
        minimumTotal: number;
        maximumTotal?: number;
        label: string;
        summary?: string;
        effectsByMode?: Array<{
          modeId: string;
          name: string;
          target: ActiveEffectTarget;
          bonus: number;
          description: string;
          rounds: number;
        }>;
      }>;
      failureLabel?: string;
      flatModifierByLevel?: Array<{ level: number; modifier: number }>;
      resultDivisorByMode?: Array<{ modeId: string; divisor: number }>;
      modeEffects?: Array<{
        modeId: string;
        kind: "healing" | "damage";
        targetSave?: {
          modifier: "fortitude" | "reflex" | "will";
          outcome: "half" | "negates";
        };
        riders?: Array<{
          name: string;
          description: string;
          targetHitDice?: { comparison: "at-most" | "greater-than"; levelAdjustment: number };
          duration:
            | { kind: "fixed-rounds"; rounds: number }
            | { kind: "dice-rounds"; count: number; sides: number }
            | { kind: "fixed-then-dice-rounds"; fixedRounds: number; count: number; sides: number };
        }>;
      }>;
    };
    combatRoll?: {
      attack?: { kind: "ranged-touch" | "melee-touch" | "ranged" | "melee"; label: string; abilityModifier?: AbilityName };
      attackCountFromVariableCost?: boolean;
      attackCountByLevel?: Array<{ level: number; count: number }>;
      iterativeAttackPenalty?: number;
      abilityModifierOnceModeIds?: string[];
      damage: {
        type: string;
        diceCountByLevel: Array<{ level: number; count: number }>;
        dieSidesByLevel: Array<{ level: number; sides: number }>;
        abilityModifier?: AbilityName;
        flatModifierByLevel?: Array<{ level: number; modifier: number }>;
        usesSelectedModeAsDamageType?: boolean;
      };
      rangeByLevel: Array<{ level: number; range: string }>;
      targetSave?: {
        modifier: "fortitude" | "reflex" | "will";
        outcome: "half-damage" | "negates-riders" | "half-and-negates-riders";
        requiredConfirmationId?: string;
        conditionalModifiers?: Array<{ confirmationId: string; label: string; modifier: number }>;
      };
      confirmations?: Array<{ id: string; label: string; requiredForActivation?: boolean }>;
      riders?: Array<{
        name: string;
        description: string;
        minimumLevel?: number;
        requiredConfirmationId?: string;
        maximumTargetHitDiceDivisor?: number;
        duration:
          | { kind: "fixed-rounds"; rounds: number }
          | { kind: "dice-rounds"; count: number; sides: number }
          | { kind: "decaying-dice"; divisor: number; sides: number }
          | { kind: "level-minutes" }
          | { kind: "until-ended" };
      }>;
      secondaryDamage?: {
        label: string;
        divisor: number;
        saveModifier: "fortitude" | "reflex" | "will";
      };
    };
    targetEffectRoll?: {
      modifier: "fortitude" | "reflex" | "will" | "none";
      rangeByLevel?: Array<{ level: number; range: string }>;
      effectsByLevel: Array<{
        level: number;
        name: string;
        description: string;
        activeEffects?: Array<{
          target: ActiveEffectTarget;
          bonus: number;
          label: string;
          description: string;
        }>;
        duration:
          | { kind: "fixed-rounds"; rounds: number }
          | { kind: "dice-rounds"; count: number; sides: number; fixedBonus?: number; multiplier?: number }
          | { kind: "level-rounds" }
          | { kind: "level-minutes"; multiplier?: number }
          | { kind: "level-hours"; multiplier?: number }
          | { kind: "until-ended" };
      }>;
      successEffect?: { name: string; description: string; rounds: number };
      failureEffect?: { name: string; description: string; rounds: number };
      targetHitDiceUpgrade?: { levelDivisor: number; name: string; description: string };
      bypassesImmunitiesAtLevel?: number;
    };
    activeEffect?: {
      name: string;
      targets: ActiveEffectTarget[];
      bonus: number;
      bonusFromVariableCost?: boolean;
      bonusFromVariableCostDivisor?: number;
      bonusAbilityModifier?: AbilityName;
      minimumBonus?: number;
      maximumBonusClassLevel?: boolean;
      bonusByLevel?: Array<{ level: number; bonus: number }>;
      description?: string;
      improvedAtLevel?: number;
      improvedBonus?: number;
      defaultRounds?: number;
      defaultRoundsByLevel?: Array<{ level: number; rounds: number }>;
      durationAbilityModifier?: AbilityName;
      durationAbilityModifierMultiplier?: number;
      minimumDurationRounds?: number;
      durationFromVariableCost?: boolean;
      durationFromVariableCostMultiplier?: number;
      durationDice?: { count: number; sides: number };
      rangeByLevel?: Array<{ level: number; feet: number }>;
      fixedRounds?: boolean;
      upgrades?: Array<{
        requiredOptionId: string;
        name: string;
        bonus: number;
        description: string;
      }>;
      weaponSelectionFeatureId?: string;
      selectEquippedWeapon?: boolean;
      includeUnarmedStrike?: boolean;
      usesWeaponEnhancementRules?: boolean;
      usesSelectedModeAsDamageType?: boolean;
      applyToAllTargets?: boolean;
      replaceExisting?: boolean;
      consumeOnUse?: boolean;
      grantedFeatIds?: string[];
      skillOptions?: string[];
      additionalEffectsByLevel?: Array<{
        minimumLevel: number;
        name: string;
        target: ActiveEffectTarget;
        bonus: number;
        bonusByLevel?: Array<{ level: number; bonus: number }>;
        description: string;
      }>;
    };
    labelsByUseCount?: string[];
    summary?: string;
  }>;
  numericCalculations?: Array<{
    id: string;
    label: string;
    inputLabel: string;
    inputMinimum: number;
    inputMaximum: number;
    inputDefault?: number;
    outputLabel: string;
    baseByLevel: Array<{ level: number; value: number }>;
    inputMultiplierByLevel?: Array<{ level: number; multiplier: number }>;
    outputDivisor?: number;
    classId?: string;
    maximumClassLevel?: boolean;
    summary?: string;
  }>;
  progressionProfiles?: Array<{
    id: string;
    label: string;
    classId: string;
    advancementOptionId?: string;
    requiredOptionId?: string;
    usesOwnerSavingThrows?: boolean;
    columns: Array<{ id: string; label: string }>;
    steps: Array<{ level: number; values: Record<string, string | number> }>;
    summary?: string;
  }>;
  spellAutomation?: {
    sharePersonalRange?: {
      school: string;
      resourceId: string;
      cost: number;
      range: string;
      willingOnly?: boolean;
      improvedAtLevel?: number;
      improvedRange?: string;
    };
    extendDuration?: {
      school: string;
    };
    preparedKeywordConversion?: {
      label: string;
      keyword?: string;
      spellIds?: string[];
      requiresTargetPrepared?: boolean;
      blockedByActiveEffectName?: string;
      restriction?: string;
    };
    preparedOptionSpellConversion?: {
      label: string;
      spellIdsByOption: Record<string, string[]>;
    };
    preparedArmamentConversion?: {
      label: string;
      spells: Array<{
        spellId: string;
        baseSpellLevel: number;
        baseEnhancementBonus?: number;
        maximumEnhancementBonus?: number;
        properties: Array<{
          id: string;
          label: string;
          priceModifier: number;
          description: string;
          incompatibleWith?: string[];
          requires?: string[];
        }>;
      }>;
    };
    fastHealingAura?: {
      label: string;
      resourceId: string;
      cost: number;
      minimumSpellLevel: number;
      range: string;
      healingDivisor: number;
      durationAbility: AbilityName;
      minimumRounds?: number;
    };
    descriptorReservoirBoost?: {
      label: string;
      resourceId: string;
      cost: number;
      descriptors: SpellDescriptor[];
      casterLevelBonusByLevel: Array<{ level: number; bonus: number }>;
      saveDcBonusByLevel: Array<{ level: number; bonus: number }>;
    };
  };
}
export interface CharacterClass {
  id: string;
  name: string;
  classType: string;
  hitDie: 6 | 8 | 10 | 12;
  babProgression: Progression;
  saves: {
    fortitude: SaveProgression;
    reflex: SaveProgression;
    will: SaveProgression;
  };
  maximumLevel?: number;
  baseAttackBonusByLevel?: number[];
  savesByLevel?: Array<{ fortitude: number; reflex: number; will: number }>;
  requirements?: string[];
  spellcastingAdvancement?: {
    tradition: "arcane" | "divine" | "any";
    levels: number[];
    targetCount?: number;
    targetTraditions?: Array<"arcane" | "divine">;
  };
  skillRanksPerLevel: number;
  classSkills: string[];
  optionClassSkillExclusions?: string[];
  source: SourceRef;
  features: ClassFeatureOccurrence[];
  spellListAdditions?: Record<string, number>;
  spellListExclusions?: string[];
  spellListClassId?: string;
  bonusSpellAdditions?: Record<string, number>;
  spellGrants?: ArchetypeSpellGrant[];
  bonusSpellReplacementClassLevels?: number[];
  spellModifierAdjustments?: ArchetypeSpellModifierAdjustment[];
  wildEmpathyAdjustments?: ArchetypeWildEmpathyAdjustment[];
  precisionDamageAdjustments?: PrecisionDamageAdjustment[];
  spellSlotAdjustmentPerLevel?: number;
  spellSlotAdjustmentMinimumSpellLevel?: number;
  spellcastingAbilityScoreBonus?: number;
  preparedSpellAdjustmentPerLevel?: number;
  spellsKnownAdjustmentPerLevel?: number;
  recentSpellLevelsKnownCount?: number;
  recentSpellLevelsKnownDivisor?: number;
  companionGrants?: ArchetypeCompanionGrant[];
  companionProgressionAdjustments?: CompanionProgressionAdjustment[];
  unarmedDamageProgressions?: Array<{
    sourceFeatureId?: string;
    classId: string;
    minimumLevel?: number;
    levelAdjustment?: number;
    requiredActiveEffectName?: string;
    grantsImprovedUnarmedStrike?: boolean;
  }>;
  wildShapeLevelAdjustment?: number;
  wildShapeUseAdjustments?: Array<{ level: number; delta: number }>;
  druidNatureBondOptionIds?: string[];
  druidAnimalCompanionIds?: string[];
  druidDomainIds?: string[];
  rangerCombatStyleIds?: string[];
  mountedCompanionOnly?: boolean;
  classSkillAdditions?: string[];
  classSkillRemovals?: string[];
  proficiencyAdjustments?: ProficiencyAdjustment[];
  weaponUseAdjustments?: Array<{
    sourceFeatureId?: string;
    label: string;
    use: "flurry-of-blows";
    operation: "add" | "remove";
    proficiencies: string[];
    condition?: string;
  }>;
  arcaneSpellFailure?: ArcaneSpellFailureRules;
  optionGroupAugmentations?: OptionGroupAugmentation[];
  fixedOptionGrants?: FixedOptionGrant[];
  spellcasting?: {
    ability: "intelligence" | "wisdom" | "charisma";
    tradition?: "arcane" | "divine" | "psychic" | "alchemy";
    castingType: "prepared" | "spontaneous";
    slotsByLevel: number[][];
    preparedByLevel?: number[][];
    knownByLevel?: number[][];
    spellLevelUnlocks?: number[];
    preparesFromSlots?: boolean;
    arcaneSpellFailure?: ArcaneSpellFailureRules;
  };
}
export interface CharacterArchetype {
  id: string;
  name: string;
  classId: string;
  summary: string;
  replacesText?: string;
  nestedReplacements?: string[];
  requirements?: Prerequisite[];
  manualRequirements?: string[];
  singleClassOnly?: boolean;
  mechanicalCoverage?: "full" | "partial" | "descriptive";
  mechanicalNotes?: string[];
  replacements: Array<{
    featureIds?: string[];
    progressionKeys?: string[];
    features: ClassFeatureOccurrence[];
  }>;
  featureOverrides?: Array<{ featureId: string; summary: string; optionChoiceIds?: string[] }>;
  modifiedFeatureIds?: string[];
  optionClassSkillExclusions?: string[];
  spellListAdditions?: Record<string, number>;
  spellListExclusions?: string[];
  spellDescriptorExclusions?: SpellDescriptor[];
  spellListClassId?: string;
  bonusSpellAdditions?: Record<string, number>;
  spellGrants?: ArchetypeSpellGrant[];
  bonusSpellReplacementClassLevels?: number[];
  spellModifierAdjustments?: ArchetypeSpellModifierAdjustment[];
  wildEmpathyAdjustments?: ArchetypeWildEmpathyAdjustment[];
  precisionDamageAdjustments?: PrecisionDamageAdjustment[];
  spellSlotAdjustmentPerLevel?: number;
  spellSlotAdjustmentMinimumSpellLevel?: number;
  preparedSpellAdjustmentPerLevel?: number;
  spellsKnownAdjustmentPerLevel?: number;
  recentSpellLevelsKnownCount?: number;
  recentSpellLevelsKnownDivisor?: number;
  companionGrants?: ArchetypeCompanionGrant[];
  companionProgressionAdjustments?: CompanionProgressionAdjustment[];
  unarmedDamageProgressions?: Array<{
    sourceFeatureId?: string;
    classId: string;
    minimumLevel?: number;
    levelAdjustment?: number;
    requiredActiveEffectName?: string;
    grantsImprovedUnarmedStrike?: boolean;
  }>;
  removesSpellcasting?: boolean;
  removesBardicPerformance?: boolean;
  spellcastingAbility?: "intelligence" | "wisdom" | "charisma";
  spellcastingAbilityScoreBonus?: number;
  spellcastingProgressionClassId?: string;
  spellcastingMinimumLevel?: number;
  featPrerequisiteBabUsesClassLevel?: boolean;
  wildShapeLevelAdjustment?: number;
  wildShapeUseAdjustments?: Array<{ level: number; delta: number }>;
  druidNatureBondOptionIds?: string[];
  druidAnimalCompanionIds?: string[];
  druidDomainIds?: string[];
  rangerCombatStyleIds?: string[];
  mountedCompanionOnly?: boolean;
  classSkillAdditions?: string[];
  classSkillRemovals?: string[];
  babProgression?: Progression;
  saveProgressionOverrides?: Partial<Record<"fortitude" | "reflex" | "will", SaveProgression>>;
  saveAbilityOverrides?: Partial<Record<"fortitude" | "reflex" | "will", AbilityName>>;
  skillRanksPerLevel?: number;
  hitDie?: 6 | 8 | 10 | 12;
  proficiencyAdjustments?: ProficiencyAdjustment[];
  proficiencyChoices?: Array<{
    sourceFeatureId?: string;
    category: "weapon" | "armor" | "shield";
    operation: "add" | "remove" | "replace";
    featureId: string;
    choiceKey: string;
    weaponOptionGroupId?: string;
    condition?: string;
  }>;
  weaponUseAdjustments?: Array<{
    sourceFeatureId?: string;
    label: string;
    use: "flurry-of-blows";
    operation: "add" | "remove";
    proficiencies: string[];
    condition?: string;
  }>;
  arcaneSpellFailure?: ArcaneSpellFailureRules;
  resourceAdjustments?: Array<{
    resourceId: string;
    bonusUseOptionIds?: string[];
    label: string;
    unit: string;
    operation?: "add" | "replace";
    minimumLevel?: number;
    base: number;
    perInterval?: number;
    interval?: number;
    levelDivisor?: number;
    levelMultiplier?: number;
    abilityModifier?: "strength" | "dexterity" | "constitution" | "intelligence" | "wisdom" | "charisma";
    abilityMultiplier?: number;
    signedAbilityModifier?: boolean;
    minimum?: number;
    maximum?: number;
    maximumByLevel?: Array<{ level: number; maximum: number }>;
    baseByLevel?: Array<{ level: number; base: number }>;
    atWillAtLevel?: number;
    effectiveLevelClassIds?: string[];
    advancementOptionId?: string;
    requiredOptionId?: string;
    refreshCadence?: "hour" | "day" | "week" | "month";
    hidden?: boolean;
    dedicatedAction?: boolean;
  }>;
  conditionalModifiers?: Array<{
    sourceFeatureId?: string;
    label: string;
    condition: string;
    minimumLevel?: number;
    maximumLevel?: number;
    base: number;
    perInterval?: number;
    interval?: number;
    levelDivisor?: number;
    levelMultiplier?: number;
    minimum?: number;
    maximum?: number;
    abilityModifier?: AbilityName;
    requiredOptionId?: string;
    bonusByLevel?: Array<{ level: number; bonus: number }>;
  }>;
  saveBonusAdjustments?: Array<{
    sourceFeatureId?: string;
    label: string;
    saveTargets: Array<"fortitude" | "reflex" | "will">;
    base: number;
    minimumLevel?: number;
    maximumLevel?: number;
    abilityModifier?: AbilityName;
    condition?: string;
  }>;
  abilityScoreAdjustments?: Array<{
    sourceFeatureId?: string;
    label: string;
    ability: AbilityName;
    minimumLevel?: number;
    maximumLevel?: number;
    base: number;
    minimum?: number;
    maximum?: number;
    bonusType?: "alchemical" | "circumstance" | "competence" | "enhancement" | "inherent" | "insight" | "morale" | "profane" | "racial" | "sacred" | "size" | "trait" | "untyped";
    bonusByLevel?: Array<{ level: number; bonus: number }>;
    condition?: string;
  }>;
  skillBonusAdjustments?: Array<{
    sourceFeatureId?: string;
    skill: string;
    minimumLevel?: number;
    maximumLevel?: number;
    base: number;
    perInterval?: number;
    interval?: number;
    levelDivisor?: number;
    levelMultiplier?: number;
    minimum?: number;
    maximum?: number;
    abilityModifier?: AbilityName;
    bonusByLevel?: Array<{ level: number; bonus: number }>;
    condition?: string;
    checkLabel?: string;
    trainedOnly?: boolean;
    sharedCheck?: { label: string; recipient: string };
  }>;
  skillAbilityOverrides?: Array<{
    sourceFeatureId?: string;
    skill: string;
    ability: AbilityName;
    replacesAbility?: AbilityName;
    minimumLevel?: number;
    maximumLevel?: number;
    condition?: string;
  }>;
  landSpeedAdjustments?: Array<{
    sourceFeatureId?: string;
    minimumLevel?: number;
    maximumLevel?: number;
    bonus: number;
    bonusType?: "enhancement" | "insight" | "racial" | "untyped";
    bonusByLevel?: Array<{ level: number; bonus: number }>;
    condition?: string;
    timing: "beforeReduction" | "afterReduction";
    armorCategories?: Array<"none" | "light" | "medium" | "heavy">;
    prohibitedLoads?: Array<"light" | "medium" | "heavy" | "overloaded">;
    capAtBaseSpeed?: boolean;
    label: string;
  }>;
  skillCheckRules?: Array<{
    sourceFeatureId?: string;
    label: string;
    minimumLevel?: number;
    maximumLevel?: number;
    skills: string[];
    result: 10 | 20;
    allowsStress?: boolean;
    trainedOnly?: boolean;
    condition?: string;
    partialFeature?: boolean;
  }>;
  defenseAdjustments?: Array<{
    sourceFeatureId?: string;
    kind: "damageReduction" | "energyResistance" | "spellResistance" | "immunity" | "evasion" | "improvedEvasion" | "uncannyDodge" | "improvedUncannyDodge" | "fortification" | "concealment" | "missChance" | "fastHealing" | "regeneration";
    label: string;
    minimumLevel?: number;
    maximumLevel?: number;
    base: number;
    levelMultiplier?: number;
    usesCharacterLevel?: boolean;
    bonusByLevel?: Array<{ level: number; bonus: number }>;
    qualifier: string;
    requiredOptionId?: string;
    condition?: string;
    partialFeature?: boolean;
  }>;
  optionGroupAugmentations?: OptionGroupAugmentation[];
  fixedOptionGrants?: FixedOptionGrant[];
  prohibitedOptionIds?: string[];
  prohibitedCompanionKinds?: Array<"animal" | "mount" | "familiar" | "eidolon" | "drake" | "phantom">;
  source: SourceRef;
}
export interface PrecisionDamageAdjustment {
  sourceFeatureId: string;
  label: string;
  dieSides: 6;
  diceByLevel: Array<{ level: number; dice: number }>;
  condition: string;
  attackMode: "any" | "melee" | "ranged";
  weaponType?: "firearm";
  maximumRange?: number;
  maximumRangeByLevel?: Array<{ level: number; range: number }>;
  stacksAsRogueLevel?: boolean;
  partialFeature?: boolean;
}

export interface ArchetypeSpellGrant {
  spellId: string;
  spellLevel: number;
  minimumClassLevel: number;
  mode: "list" | "known";
  sourceFeatureId?: string;
  requiredActiveEffectName?: string;
  requiredOptionId?: string;
}
export type SpellModifierSummary = {
  casterLevel: number;
  saveDc: number;
  concentration: number;
  sources: string[];
  conditionalSaveDcs?: { bonus: number; condition: string }[];
};

export interface ArchetypeSpellModifierAdjustment {
  sourceFeatureId?: string;
  label: string;
  target: "casterLevel" | "saveDc" | "concentration";
  conditional?: boolean;
  minimumLevel?: number;
  maximumLevel?: number;
  base: number;
  bonusByLevel?: Array<{ level: number; bonus: number }>;
  spellIds?: string[];
  schools?: string[];
  descriptors?: string[];
  condition?: string;
  requiredOptionId?: string;
}
export interface ArchetypeWildEmpathyAdjustment {
  stackWildEmpathyLevels?: boolean;
  sourceFeatureId?: string;
  label: string;
  classId?: string;
  checkName?: string;
  minimumLevel?: number;
  maximumLevel?: number;
  targets?: string;
  bonus?: number;
  action?: string;
  condition?: string;
  ability?: AbilityName;
  skill?: string;
}
export interface OptionGroupAugmentation {
  targetGroupId: string;
  sourceGroupId: string;
  optionChoiceIds?: string[];
  minimumFeatureLevel?: number;
  matchOptionLevel?: boolean;
  respectOptionMinimumLevel?: boolean;
}
export interface FixedOptionGrant {
  sourceFeatureId: string;
  optionGroupId: string;
  optionId: string;
  minimumLevel: number;
  label: string;
}
export interface ProficiencyAdjustment {
  sourceFeatureId?: string;
  category: "weapon" | "armor" | "shield";
  operation: "add" | "remove" | "replace";
  proficiencies: string[];
  minimumLevel?: number;
  condition?: string;
}
export interface ArcaneSpellFailureRules {
  applies: boolean;
  ignoredArmorCategories?: Array<{
    category: "light" | "medium" | "heavy";
    minimumLevel: number;
  }>;
  ignoreShieldsAtLevel?: number;
  sourceFeatureIds?: string[];
  fullyAutomatedFeatureIds?: string[];
}
export interface ArchetypeCompanionGrant {
  id: string;
  kind: "animal" | "mount" | "familiar" | "eidolon" | "drake" | "phantom";
  label: string;
  optionId?: string;
  optionFeatureId?: string;
  sourceFeatureId?: string;
  minimumLevel: number;
  requiredOptionId?: string;
  effectiveLevelAdjustment?: number;
  effectiveLevelMultiplier?: number;
  stacksWithExisting?: boolean;
  usesCharacterLevel?: boolean;
  drakePowerLevels?: number[];
  drakeSizeLevels?: number[];
  rules?: string[];
}
export interface CompanionProgressionAdjustment {
  companionId: string;
  multiplier: number;
  levelAdjustment?: number;
  minimumEffectiveLevel?: number;
}
export type Prerequisite =
  | { type: "level"; minimum?: number; maximum?: number }
  | { type: "bab" | "caster-level"; minimum: number }
  | { type: "class-level"; classId: string; minimum: number }
  | {
      type: "spell-level";
      minimum: number;
      castingType?: "prepared" | "spontaneous";
    }
  | { type: "ability" | "skill"; key: string; minimum: number }
  | { type: "save"; key: "fortitude" | "reflex" | "will"; minimum: number }
  | { type: "feat" | "feature" | "spell-access"; id: string }
  | { type: "deity"; id: string }
  | { type: "no-prior-feat"; id: string }
  | { type: "racial-trait"; id: string }
  | { type: "racial-trait-name"; contains: string }
  | { type: "racial-spell-like-ability"; name?: string }
  | { type: "creature-type"; id: string }
  | { type: "worship"; requirement: "any" | "good-deity" | "matching-alignment" | "within-one-step" }
  | { type: "alignment"; allowed: Alignment[] }
  | { type: "rule"; description: string }
  | { type: "ancestry"; id: string }
  | {
      type: "size";
      minimum?:
        | "fine"
        | "diminutive"
        | "tiny"
        | "small"
        | "medium"
        | "large"
        | "huge"
        | "gargantuan"
        | "colossal";
      maximum?:
        | "fine"
        | "diminutive"
        | "tiny"
        | "small"
        | "medium"
        | "large"
        | "huge"
        | "gargantuan"
        | "colossal";
    }
  | { type: "matching-choice"; featId: string; key: string }
  | { type: "choice-value"; featId: string; key: string; value: string }
  | { type: "any"; prerequisites: Exclude<Prerequisite, { type: "any" }>[] };
export interface SelectableOption {
  id: string;
  groupId: string;
  name: string;
  classIds: string[];
  minimumLevel: number;
  prerequisites: Prerequisite[];
  benefit: string;
  source: SourceRef;
  constantRage?: boolean;
  featId?: string;
  spellId?: string;
  spellLevel?: number;
  spellAccessOnly?: boolean;
  repeatable?: boolean;
  selectionLimit?: number;
  requiredOptionIds?: string[];
  familyId?: string;
  exclusiveGroupId?: string;
  favoredTerrainId?: string;
  favoredTerrainAdvancement?: {
    newTerrainBonus: number;
    increaseBonus: number;
  };
  choice?: {
    key: string;
    label: string;
    options?: Array<{ id: string; name: string }>;
    allowCustom?: boolean;
    uniqueAcrossSelections?: boolean;
    optionSource?: "selected-favored-terrains";
  };
  resourceActions?: Array<{
    id: string;
    label: string;
    spellLikeAbility?: { spellId: string; spellName: string; cadence: "at-will" | "day" | "week" | "month"; kind?: "spell-like" | "spell-equivalent" };
    resourceId: string;
    cost: number;
    variableCost?: { label: string; minimum: number; maximum?: number };
    activeEffect?: {
      name: string;
      target: ActiveEffectTarget;
      bonus?: number;
      bonusAbilityModifier?: AbilityName;
      description: string;
      defaultRounds?: number;
      durationAbilityModifier?: AbilityName;
      d20Check?: { label: string; modifierClassLevel?: boolean; targetDcDefault: number; maximumSpellLevelFromCost?: boolean };
    };
    activeEffects?: Array<{
      name: string;
      target: ActiveEffectTarget;
      bonus: number;
      description: string;
      defaultRounds?: number;
      durationAbilityModifier?: AbilityName;
      d20Check?: { label: string; modifierClassLevel?: boolean; targetDcDefault: number; maximumSpellLevelFromCost?: boolean };
    }>;
    summary?: string;
  }>;
}

export interface RacialSpellLikeAbility {
  id: string;
  name: string;
  usesPerDay: number | null;
  minimumCharisma?: number;
  restriction?: string;
  saveDCBase?: number;
  constant?: boolean;
}

export interface CharacterAncestry {
  id: string;
  name: string;
  size: string;
  speed: number;
  climbSpeed?: number;
  swimSpeed?: number;
  type: string;
  subtypes: string[];
  abilityModifiers: {
    fixed?: Partial<AbilityScores>;
    choice?: { count: number; amount: number };
  };
  languages: { automatic: string[]; bonus: string | string[] };
  traits: Array<{
    id: string;
    name: string;
    summary: string;
    skillBonuses?: Record<string, number>;
    conditionalSkillBonus?: { skill: string; bonus: number; condition: string };
    spellLikeAbilities?: RacialSpellLikeAbility[];
    conditionalSaveBonus?: { bonus: number; condition: string };
    minimumLevel?: number;
    defense?: { kind: "spellResistance" | "immunity" | "missChance"; value: number; perLevel?: number; qualifier: string; condition?: string };
    classSkills?: string[];
    sense?: { kind: "darkvision" | "low-light-vision"; range?: number };
    energyResistance?: { energy: EnergyType; value: number };
    ignoresArmorAndLoadReduction?: boolean;
  }>;
  alternateTraits?: Array<{
    id: string;
    name: string;
    summary: string;
    replaces: string[];
    baseSpeed?: number;
    automaticLanguages?: string[];
    classSkills?: string[];
    sense?: { kind: "scent"; range: number };
    conditionalSkillBonuses?: Array<{ skill: string; bonus: number; condition: string }>;
    conditionalSaveBonus?: { bonus: number; condition: string };
    weaponProficiencyChoice?: Array<"martial" | "exotic">;
    spellLikeAbilities?: RacialSpellLikeAbility[];
    source?: SourceRef;
  }>;
  alternateTraitSource?: SourceRef;
  source: SourceRef;
}

type RankedSkillBonus = {
  bonus: number;
  rankThreshold?: { minimum: number; bonus: number };
};

export interface CharacterFeat {
  id: string;
  name: string;
  type: string;
  types?: string[];
  repeatable?: boolean;
  benefit: string;
  description?: string;
  rulesSections?: Array<{ label: string; text: string }>;
  prerequisites: Prerequisite[];
  source: SourceRef;
  effects?: {
    initiative?: number;
    saves?: Partial<Record<"fortitude" | "reflex" | "will", number>>;
    armorClass?: Partial<Record<"normal" | "touch" | "flatFooted", number>>;
    shieldArmorClass?: number;
    combatManeuverDefense?: { general?: number; dodge?: number };
    hitPoints?: { minimum: number; perLevel: number };
    skillBonuses?: Record<string, number | RankedSkillBonus>;
    chosenSkill?: RankedSkillBonus;
    chosenWeapon?: {
      attack?: number;
      damage?: number;
    };
  };
  choice?: {
    key: string;
    label: string;
    options?: Array<{ id: string; name: string; minimumLevel?: number }>;
    allowCustom?: boolean;
    uniqueAcrossSelections?: boolean;
  };
}

export type TraitCategory = "combat" | "faith" | "magic" | "social" | "campaign";
export interface CharacterTrait {
  id: string;
  name: string;
  category: TraitCategory;
  summary: string;
  effects: {
    initiative?: number;
    saves?: Partial<Record<"fortitude" | "reflex" | "will", number>>;
    skillBonuses?: Record<string, number>;
    classSkills?: string[];
    conditionalModifiers?: Array<{
      label: string;
      bonus?: number;
      condition: string;
    }>;
    chosenSpell?: {
      casterLevel?: number;
      metamagicLevelAdjustment?: number;
      spellLikeAbilityUses?: number;
    };
  };
  choice?:
    | {
        key: "classSkill";
        label: string;
        options: string[];
      }
    | {
        key: "spell";
        label: string;
        optionSource: "spells";
        maximumSpellLevel?: number;
      }
    | {
        key: "class";
        label: string;
        optionSource: "classes";
      };
  source: SourceRef;
}

export interface CharacterOption extends SelectableOption {
  shamanHexSpiritIds?: string[];
  shamanHexArchetypeFeatureId?: string;
  shamanHexCanWander?: boolean;
  shamanHexRequiresOptionId?: string;
  shamanHexCurseEffect?: boolean;
  spiritMagicSpells?: Array<{ spellId: string; spellLevel: number; restriction?: string }>;
  companionRules?: string[];
  companionNaturalArmorBonus?: number;
  companionEffectiveLevelAdjustment?: number;
  castsAsPrepared?: boolean;
  ignoresMaximumSpellLevel?: boolean;
  preparedCapacityCost?: number;
  spellSaveDcBonus?: number;
  concentrationBonus?: { base: number; improvedAtLevel?: number; improved?: number };
  signatureSpellTechniques?: boolean;
  resourceCost?: {
    resourceId: string;
    base?: number;
    levelDivisor?: number;
    minimum?: number;
    label?: string;
    consumesSpellSlot?: boolean;
    freeAtClassLevel?: number;
    summonTracker?: {
      name: string;
      description: string;
      roundsPerClassLevel: number;
      untilDismissedAtClassLevel?: number;
      replaceExisting?: boolean;
    };
  };
  featIds?: string[];
  cost?: number;
  baseForms?: string[];
  requiredEvolutionIds?: string[];
  patronSpells?: string[];
  patronSpellRestrictions?: Record<number, { energyType?: EnergyType; note?: string }>;
  associatedSchool?: string;
  elementalOppositionSchool?: string;
  elementalSpellIdsByLevel?: Record<string, string[]>;
  selectedVariant?: { id: string; name: string; energyType: string; breathShape?: string; movement?: string };
  parentDomainId?: string;
  replacesPower?: string;
  classSkills?: string[];
  alignment?: string;
  polarity?: string;
  domains?: string[];
  favoredWeapon?: string | null;
  proficiencyWeaponId?: string;
  classSkill?: string;
  classSkillChoices?: string[];
  variants?: Array<{
    id: string;
    name: string;
    energyType: string;
    breathShape?: string;
    movement?: string;
  }>;
  arcana?: string;
  bonusSpells?: Array<{
    sorcererLevel: number;
    spellLevel: number;
    name: string;
  }>;
  bonusFeats?: string[];
  powers?: Array<{ name: string; level: number; summary: string }>;
  domainSpells?: Array<{ level: number; name: string }>;
  mysteryId?: string;
  incompatibleOptionIds?: string[];
  mysterySpells?: Array<{
    oracleLevel: number;
    spellLevel: number;
    name: string;
  }>;
  revelations?: Array<{
    id: string;
    name: string;
    minimumLevel: number;
    summary: string;
  }>;
  finalRevelation?: string;
}

export interface CharacterOptionGroup {
  id: string;
  name: string;
  classIds: string[];
  options: CharacterOption[];
  uniqueAcrossSelections?: boolean;
  generatedSpellOptions?: {
    classId?: string;
    spellSources?: Array<{
      classId: string;
      descriptors?: SpellDescriptor[];
    }>;
    targetClassId?: string;
    school?: string;
    maximumSpellLevel?: number;
    minimumSpellLevel?: number;
    additionalSpellIds?: string[];
    additionalSpellLevels?: Record<string, number>;
    anyClassList?: boolean;
    excludeClassId?: string;
    minimumClassLevelBySpellLevel?: Record<string, number>;
    castsAsPrepared?: boolean;
    ignoresMaximumSpellLevel?: boolean;
    preparedCapacityCost?: number;
    spellSaveDcBonus?: number;
    concentrationBonus?: CharacterOption["concentrationBonus"];
    resourceCost?: CharacterOption["resourceCost"];
    nameIncludes?: string;
    spellIds?: string[];
  };
}

export interface CharacterSpell {
  id: string;
  baseSpellId?: string;
  bonusSpellSource?: string;
  restrictedEnergyType?: EnergyType;
  name: string;
  school?: string;
  schools?: string[];
  descriptors?: SpellDescriptor[];
  levelByClass: Record<string, number>;
  requiredAncestryIds?: string[];
  summary: string;
  description?: string;
  components?: string[];
  castingTime?: string;
  range?: string;
  target?: string;
  area?: string;
  effect?: string;
  duration?: string;
  savingThrow?: string;
  spellResistance?: string;
  source?: SourceRef;
}

export interface GeneratedDataBundle {
  generatedAt: string;
  classes: CharacterClass[];
  archetypes: CharacterArchetype[];
  races: CharacterAncestry[];
  optionGroups: CharacterOptionGroup[];
  feats: CharacterFeat[];
  traits: CharacterTrait[];
  spells: CharacterSpell[];
}
