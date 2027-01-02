"use client";

import { isUnconsciousFromNonlethal } from "./hp-conditions";

import { updateStabilization, type HitPointChange } from "../../../packages/engine/src/stabilization.js";
import { activeResistEnergy, resistEnergyTypes } from "../../../packages/engine/src/resist-energy.js";
import { maneuverFeatBonus } from "./combat-maneuver-controls";
import { hasteAttackEffect, hasteAttackEffectId, refreshHasteAttackEffect } from "./haste-effect";
import { Fragment, type ComponentProps, useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ancestries,
  archetypes as compactArchetypes,
  classes,
  feats,
  optionGroups,
  skills,
  traits,
} from "./character-catalogue";
import { AbilityEditor } from "./ability-editor";
import { normalizeSableCompanyMarineChoices } from "../../../packages/engine/src/sable-company-marine.js";
import { normalizeSeparatistDomains, separatistDomainFeatureId } from "../../../packages/engine/src/cleric-alignment.js";
import { CharacterDetails } from "./character-details";
import { ClassFeatures } from "./class-features";
import { Spellbook } from "./spellbook";
import { classSpellAutomation } from "./archetype-spell-automation";
import { adjustedSpellChoiceOptions, isAdjustedSpellChoice, spellsFromAdjustedChoices } from "./archetype-spell-choices";
import { spellCatalogueModifiers, spellsFromArchetypeGrants } from "./archetype-spell-grants";
import { hexSaveDc, WitchHexDcBonus } from "./hex-save-dc";
import { useRapture } from "./witch-rapture";
import { useReckoning } from "./witch-reckoning";
import { activeShamanHexIds, deepShamanAnimalIds, deepSpiritFeatureId, normalizeShamanChoices, reciprocalResonanceFeatureId, shamanHexEligible, shamanPassiveHexes, shamanSpirits, shamanWitchHexChoiceId, shamanWitchHexChoiceKey, shamanWitchHexOptions, spiritHexPassives, unswornAnimalBonusId, unswornBondIds, unswornBondsForPreparation, unswornMinorHexOptions, unswornMinorHexSlots, visionaryWanderingSpiritId, wanderingRitualFeatureId, wavesSpiritId } from "../../../packages/engine/src/shaman-spirit-hexes.js";
import { spiritOfNatureEffect, spiritOfNatureFastHealing } from "../../../packages/engine/src/shaman-nature-spirit.js";
import { lifeChannelUsedId, lifeSpiritId, lifeSpiritProgression, quickHealingUsedId, shamanLifeSpirit } from "../../../packages/engine/src/shaman-life-spirit.js";
import { bondedHexFeatureId, bondedSpiritFeatureId, normalizeSpiritGuideChoices, oracleBondedSpiritSpells } from "../../../packages/engine/src/oracle-spirit-guide.js";
import { spiritBurstCooldownPrefix, greaterSpiritPowers, spiritBurstUsedPrefix } from "../../../packages/engine/src/greater-spirit-powers.js";
import { SpiritBurstControls } from "./spirit-burst-controls";
import { channelEnergyProgression } from "../../../packages/engine/src/channel-energy.js";
import { SpiritTouchControls, spiritTouchPowers, spiritTouchUsedPrefix } from "./spirit-touch-controls";
import { WitchDoctorCounterCurse, WitchDoctorCounteringHex } from "./witch-doctor-controls";
import { VisionaryExpertise } from "./visionary-expertise";
import { CrowdedVessel, PossessedShamanSkills, possessedSkillChoices } from "./possessed-shaman";
import { activeFlowerForm, flowerFormPrefix, FlowersForm, Greentongue } from "./grasping-vine";
import { activeBrineDragon, brineBreathCooldownId, brineBreathUsedId, BrineDragonBreath, brineDragonFeatureId, brineDragonPrefix, BrineDragonForm, BrineFrightfulPresence, brineNaturalAttacks, brineSpellBlockReason } from "./brine-dragon-form";
import { impactWeaponDamage } from "../../../packages/engine/src/weapon-impact.js";
import { improvisedWeaponPrefix, improvisedWeaponProfile } from "../../../packages/engine/src/improvised-weapon.js";
import { AnimistExorcism, transferredConditionPenalties, WrangleCondition } from "./animist-controls";
import { AnimistPossession, animistPossessionBody } from "./animist-possession";
import { PlanarTravel, animistAstralProjectionResourceId, animistEtherealnessResourceId, animistPlanarFeatures, isEtherealTravel, planarTravelSpell } from "./planar-travel";
import { LuckFortune, LuckMisfortune, TweakTheOdds } from "./serendipity-hex-controls";
import { ChannelLuck } from "./serendipity-channel";
import { benefactorBoonPrefix, BenefactorCurseDevice, BoonReservoir, SuppressCurse } from "./benefactor-hex-controls";
import { BuoyancyControl, BeckoningChill, DeepHeart } from "./deep-shaman-controls";
import { MistShroud, mistShroudConcealment, selfMistShroudId } from "./waves-mist-shroud";
import { CrashingWaves, crashingWavesCasting, crashingWavesHexId, type CrashingWavesCast } from "./waves-crashing";
import { WaterSight, waterSightDailyId, waterSightHexId, waterSightSensorId } from "./waves-water-sight";
import { crystalAnimalDistanceId, InvokeLatentFacets, ReciprocalResonance, scionOfTheStonesFeatureId, spiritAnimalWithin } from "./crystal-tender-controls";
import { absorbingIounStones, animalWornIounStones, crystalAnimalUnavailableId, crystalIounStonesId, invokeLatentFacetsFeatureId, iounStoneBonuses, readCompanionIounStones, skillIounStones, spellStoringIounStones, wornIounStones, type AbsorbingIounStone, type SkillIounStone, type SpellStoringIounStone } from "./ioun-stones";
import { IounAbsorption } from "./ioun-absorption";
import { IounSkillTrainingControls } from "./ioun-skill-training";
import { IounSpellStorage } from "./ioun-spell-storage";
import { emptySpindleRecovery, SpindleRecoveryControls, trackSpindleWound } from "./ioun-spindle-recovery";
import type { IounSkillTraining, SpindleRecovery, StoredIounSpell } from "../../../packages/types/src/index.js";
import { spiritAnimalCasterLevelBonus, spiritAnimalCharge, spiritAnimalChargeId, touchSpellDeliveryBonus, type TouchSpellCasting, type TouchSpellDelivery } from "./spirit-animal-casting";
import { CommunityGuardianControls } from "./community-guardian";
import { ShamanLifeSpirit } from "./shaman-life-spirit";
import { fluidMagicHexId, fluidMagicSpellPrefix, grimoireSpellPrefix, occultGrimoireFeatureId, pastPathfinderFocusId, shamanAdditionalPreparedSpells, shamanSpiritMagic } from "../../../packages/engine/src/shaman-spirit-magic.js";
import { PathfindersPast, pastPathfinderChoiceIds, pathfindersPastScrolls, pathfindersPastWeaponProficiencies } from "./pathfinders-past";
import { PathfindersPastCombatFeats, eligiblePastCombatFeat, isPastCombatFeat, pastCombatChoiceId, pastCombatFeatSlots } from "./pathfinders-past-combat-feats";
import { WanderingRitual, wanderingRitualPrefix } from "./wandering-ritual";
import { SecondThroneScarab, payForScarab, readSecondThroneScarab, scarabDefenseBonus, secondThroneScarabFeatureId, writeSecondThroneScarab } from "./second-throne-scarab";
import { RitualHex, ritualHexFatiguePrefix, ritualHexState } from "./ritual-hex";
import { OccultGrimoire, occultGrimoireState, updateOccultGrimoire } from "./occult-grimoire";
import { PrimalSpiritAnimal, primalSpiritAnimalFeatureId, primalSpiritResistance, primalSpiritResistanceId } from "./primal-spirit-animal";
import { PrimalBlessing, primalBlessingFeatureId, primalBlessingSize, primalBlessingSizeChange, primalBlessingSpeedId } from "./primal-blessing";
import { UnstableSpiritMagic, unstableCastingFeatureId, unstablePendingOptionId, unstableRerollMarkerId } from "./unstable-spirit-magic";
import { SpeakerTimeSight, timeSightForesightId, timeSightTrueSeeingId } from "./speaker-time-sight";
import { SpeakerSpiritWarrior, spiritWarriorEffectId, warriorImprovedCritical } from "./speaker-spirit-warrior";
import { SpeakerMomentaryGlimpse, SpeakerSacredCouncil, momentaryGlimpseArmorId } from "./speaker-roll-revelations";
import { SpeakerAncestralWeapon, ancestralWeaponProfile, ancestralWeaponReleasedId, summonedAncestralWeapon } from "./speaker-ancestral-weapon";
import { SpeakerAgingTouch, SpeakerAncestorWisdom, SpeakerBloodOfHeroes, SpeakerContemplation, SpeakerGraveVoice, SpeakerSpeedOrSlowTime, SpeakerSpiritShield, SpeakerSpiritWalk, SpeakerStormOfSouls, SpeakerTimeFlicker, SpeakerTimeHop, SpeakerTouchRevelation, normalizeSpeakerRevelations, speakerContemplationOptionId, speakerMysteriesFeatureId, speakerRevelationGroupId, speakerSpiritShieldId, spiritShieldArmorBonus, speakerBloodOfHeroesId, bloodOfHeroesBonus, speakerSpiritWalkId } from "./speaker-revelations";
import { UnswornMinorSpirits, UnswornWanderingPreparation } from "./unsworn-minor-spirits";
import { HealingHex } from "./shaman-healing-hex";
import { SlumberHex } from "./unsworn-slumber";
import { EvilEye } from "./evil-eye";
import { AgonyHex } from "./agony-hex";
import { NightmaresHex } from "./witch-nightmares";
import { WeatherControlHex, weatherControlUseId } from "./witch-weather-control";
import { WaxenImageHex } from "./witch-waxen-image";
import { hagboundHumanoidForm, isVainGlamour, VainGlamour, vainGlamourIllusionId } from "./witch-vain-glamour";
import { VileCurse } from "./witch-vile-curse";
import { HagboundCoven, hagboundCovenId } from "./witch-hagbound-coven";
import { CovenHex, covenCasterLevelBonus, isCovenAid } from "./witch-coven-hex";
import { HagsEyeHex, hagsEyeId, hagsEyeMinutesUsedId } from "./witch-hags-eye-hex";
import { RetributionHex } from "./witch-retribution-hex";
import { WitchVisionHex } from "./witch-vision-hex";
import { LifeGiverHex, lifeGiverUseId } from "./witch-life-giver";
import { ForcedReincarnationHex } from "./witch-forced-reincarnation";
import { HoarfrostHex } from "./hoarfrost-hex";
import { NaturalDisasterHex, naturalDisasterUseId } from "./witch-natural-disaster";
import { DeathInterruptedHex } from "./witch-death-interrupted";
import { WitchHutHex } from "./witch-hut";
import { spiritPactNegativeLevels, SummonSpiritHex } from "./witch-summon-spirit";
import { EmpathicHealing, empathicConditions } from "./witch-empathic-healing";
import { HerbLore } from "./witch-herb-lore";
import { Frostfoot, useFrozenCaress } from "./witch-winter-hexes";
import { ProtectingVeil, protectingVeilFeatureId, veilChargeId, veilDeliveryFeatureId, veilTouchCharge, VeilTouchDelivery, veilWornId } from "./witch-ashiftah-veil";
import { FogOfWar, fogOfWarFeatureId, Ghostwalk, ghostwalkFeatureId } from "./witch-ashiftah-battle";
import { cardChargeId, cartomancerDeckFeature, cartomancerDeliveryFeature, CartomancerSpellDeck, cartomancerSpellCharge, DeadlyDealer, deadlyDealerFeature, deckCardCount, deckMissingCardsId, inFlightDeckCards } from "./witch-cartomancer";
import { WyrmHoard, wyrmHoardFeature, wyrmHoardPendingRestId, wyrmHoardPreparedRestId, wyrmHoardSpellUsedId, wyrmHoardValueId } from "./witch-wyrm-hoard";
import { readWyrmStudy, wyrmStudyId, WyrmSpellbookStudy } from "./witch-wyrm-study";
import { crystalSightUsedId, StoneSpiritHexes } from "./stone-spirit-hexes";
import { isJinxTrackingEffect, jinxEatingResourceId, useJinxEating } from "./witch-jinx-eating";
import { BondedItemAvailability, repairWitchBondedItem, witchBondedItem, witchBondedItemAvailable, witchBondedItemFeature, witchBondedItemResource, witchBondedSpells } from "./witch-bonded-item";
import { CovenantAlly, covenantResourceId, prepareCovenant } from "./witch-watcher";
import { conduitSurgeEffect, conduitSurgeResourceId, conduitSurgeStaggered, useConduitSurge } from "./witch-conduit-surge";
import { dimensionalAugmentationResourceId } from "./dimensional-augmentation";
import { DimensionalCommune, dimensionalCommuneBacklashId, dimensionalCommuneFeatureId } from "./dimensional-commune";
import { dimensionalWaypointFeatureId, useDimensionalWaypoints } from "./dimensional-waypoints";
import { HexTrader, alleyHexTraderId, dailyHexTradeId, tradedWitchHexIds } from "./witch-alley-hex-trader";
import { SymbiosisPoison, hasSymbiosisPoison, symbiosisPoisonProfile } from "./witch-familiar-poison";
import { VenomSiphoner, poisonousFamiliarFeatureId, replaceSiphonerFamiliar, siphonerFamiliarPoison } from "./witch-venom-siphoner";
import { toxicBloodFeatureId, toxicBloodUsesKey, useToxicBlood } from "./witch-toxic-blood";
import { ectoplasmicAptitudeEffectId, useEctoplasmicAptitude } from "./witch-medium-casting";
import { SharedSubconscious, sharedSubconsciousFeatureId, sharedSubconsciousSwiftId } from "./witch-shared-subconscious";
import { SoulWalker, soulWalkerEffectId, soulWalkerFeatureId, soulWalkerResourceId } from "./witch-soul-walker";
import { useCurdleThoughts } from "./witch-curdle-thoughts";
import { TerrifyingVisage } from "./terrifying-visage";
import { isScarredCondition, scarredToleranceConditions, shortenScarredDuration } from "../../../packages/engine/src/scarred-tolerance.js";
import { HagCrony, SunderHope, hagCronyEffectId, sunderHopeEffectId } from "./witch-hag-of-gyronna";
import { InvokePatron, invokePatronActionId, invokePatronArchetypeId, invokePatronResourceId, isPatronInvocation, patronInvocationBonuses } from "./witch-invoke-patron";
import { Scarshield, scarshieldEffectId, scarshieldEnhancement, scarshieldFeatureId, scarshieldResourceId } from "./witch-scarshield";
import { FetishMask, fetishMaskFeatureId, fetishMaskStatus, fetishMaskStatusKey, maskPowersKey } from "./witch-fetish-mask";
import { EnchantmentCrafting, readCraftedPowers } from "./enchantment-crafting";
import { SymbiosisJet, symbiosisJetId } from "./witch-symbiosis-jet";
import { familiarAttackKinds, symbiosisAttackChoice, symbiosisAttackPrefix, symbiosisNaturalAttacks } from "./witch-symbiosis-attacks";
import { Symbiosis, SymbiosisFlight, symbiosisFamiliarKey, symbiosisFeatureId, symbiosisFlight, symbiosisFlightId, symbiosisFlightMinutesId, symbiosisMovement, symbiosisSenses } from "./witch-synergist";
import { BreathSiphon, breathSiphonFeatureId, breathSiphonStrength, isBreathSiphonEffect, siphonTemporaryHpId } from "./witch-flood-siphon";
import { GaspingBreathAura, gaspingBreathFeatureId } from "./witch-flood-aura";
import { RiverStride, floodWalkerArchetype, riverStrideFeatureId, startRiverStrideTurn } from "./witch-flood-walker";
import { PrepareResults, prepareResultsFeatureId, recentNexianDivination } from "./witch-nexian-results";
import { SeaKnowDirection, seaKnowDirectionId } from "./witch-sea-direction";
import { AlleyCity, alleyCityBonus, alleyCityFeatureId, alleyCitySkills } from "./witch-alley-city";
import { CoralImmovability, coralFamiliarDeadId, coralFamiliarFeatureId, coralImmovabilityEffectId, coralImmovabilityFeatureId, coralWavesFeatureId } from "./coral-witch";
import { Rhetorician } from "./witch-rhetorician";
import { advanceRemedyDay, herbalistSkill, remedyCapacity, remedyInventory, remedyRecipientPrefix, storeRemedyInventory } from "../../../packages/engine/src/witch-herb-lore.js";
import { EternalSlumberHex, eternalSlumberDoseId } from "./witch-eternal-slumber-hex";
import { DeathCurseHex } from "./death-curse-hex";
import { CurseNonviolenceHex } from "./witch-curse-nonviolence";
import { LayToRestHex } from "./witch-lay-to-rest";
import { HostilePolymorphHex } from "./witch-hostile-polymorph";
import { DireProphecy } from "./witch-dire-prophecy";
import { DisguiseHex, disguiseEffectId, disguiseHoursId } from "./disguise-hex";
import { activeBlight, BlightHex } from "./blight-hex";
import { normalizeWitchPatronChoice, witchPatronFromChoices } from "../../../packages/engine/src/witch-patrons.js";
import { rollDice } from "../../../packages/engine/src/dice.js";
import { infernalPreparationKey, specificPatronBrokenKey, specificPatronForChoices, specificPatronMetalArmorKey,
  specificPatronSuspension, witchMaySelectSpecificPatron } from "../../../packages/engine/src/witch-specific-patrons.js";
import { feyGiftsUsedId, greenWhispersContactKey, shadowboundBlindId, shadowboundBrightLightKey,
  SpecificPatronChoice, SpecificPatronPlay } from "./witch-specific-patron-panels";
import { feralSpeechId, FeralSpeechHex, isUnnervedBeasts, ScarHex, UnnerveBeastsHex } from "./witch-patron-hexes";
import { normalizeSeasonWitchChoices, seasonWitchFeatureId, seasonWitchHexFeatureId, seasonWitchHexIds } from "../../../packages/engine/src/season-witch.js";
import { NailsHex, PrehensileHairHex, prehensileHairEffectId, prehensileHairMinutesId, trimmedNailsId } from "./witch-natural-hexes";
import { MisfortuneHex } from "./misfortune-hex";
import { CharmHex } from "./charm-hex";
import { FortuneHex } from "./fortune-hex";
import { ProtectiveLuckHex } from "./protective-luck-hex";
import { SummersHeatHex } from "./summers-heat-hex";
import { NoPlaceLikeHomeHex } from "./no-place-like-home-hex";
import { FuryHex, selfFuryBonus } from "./fury-hex";
import { DraconicResilience, draconicResilienceSelfId } from "./draconic-resilience";
import { ShamanWings, shamanWingsEffectId, shamanWingsFeatherFallId, shamanWingsMinutesId, shamanWingsPositionId } from "./shaman-wings";
import { ShamanShapeshift, shamanBeastForm, shamanHumanoidForm, shapeshiftMinutesId, shapeshiftPrefix } from "./shaman-shapeshift";
import { dazzlingRetryPrefix } from "./dramatic-slam-controls";
import { SilkstringSnare } from "./silkstring-snare";
import { TonguesHex, unswornTonguesEffectId, unswornTonguesUsedId, witchTonguesEffectId, witchTonguesUsedId } from "./unsworn-tongues";
import { FlightHex, flightHexIds, flightSpellSpeed } from "./unsworn-flight";
import { WardHex, unswornWardRecipientId, witchWardRecipientId } from "./unsworn-ward";
import { SpontaneousSpellbook } from "./spontaneous-spellbook";
import { concentrationCasterLevel, type GrappleCastingRules } from "./grapple-casting";
import { ClassSpellbook } from "./class-spellbook";
import { SkillAllocation } from "./skill-allocation";
import { FeatChoices } from "./feat-choices";
import { ClassOptions } from "./class-options";
import { EidolonBuilder } from "./eidolon-builder";
import { CompanionManager, type CompanionDescriptor } from "./companion-manager";
import { animalRagePowers } from "./animal-rage-powers";
import { ArchetypeAutomationStatus } from "./archetype-automation-status";
import { CombatPanel, ProgressionSummary } from "./character-summary";
import { RacialSpellLikePanel } from "./racial-spell-like-panel";
import { racialSpellLikeAbilities } from "../../../packages/engine/src/racial-spell-like-abilities.js";
import { CharacterTabs, type CharacterTabId } from "./character-tabs";
import { TraitChoices } from "./trait-choices";
import { armorProficienciesWithFeats, armorProficiencyFeatIds, characterArmorProficiencies } from "./armor-proficiencies";
import { fighterWeaponTraining, withFighterWeaponTraining } from "./fighter-weapon-training";
import { catalogueWeaponId, racialWeaponGrant, selectedWeaponProficiencies, weaponProficiencyStatus } from "./weapon-proficiencies";
import {
  EquipmentPanel,
  ancestralWeaponAttackPrefix,
  equipmentCombatBonuses,
  equipmentEncumbrance,
  equipmentItems,
  equipmentArmorLimits,
  equippedArmorCategory,
  isManufacturedMeleeWeapon,
  equippedShieldBonus,
  equippedArcaneSpellFailureChance,
  equippedWeaponAttacks,
  masteredWeaponAttack,
  softstrikeUnarmedDamage,
  unarmedStrikeAttack,
  type CoinPurse,
  type EquipmentAttack,
  type InventoryEntry,
} from "./equipment-panel";
import { LevelUpPanel } from "./level-up-panel";
import { activeGuardianFeline, guardianFelineFeatureId, guardianFelinePrefix } from "./guardian-feline";
import { ActivePlayPanel, monkKiDodgeId, monkKiSpeedId, savageLeapFlatFootedId, type IncomingEnergyResistances } from "./active-play-panel";
import { honeBodyWardIds } from "./disciple-wholeness-controls";
import { otherworldlyResilienceId, spiritSenseEffectId } from "./soul-shepherd-controls";
import { changeDrunkenRage, drunkenRageStateId, drunkenSpeedId } from "../../../packages/engine/src/drunken-rage.js";
import { treetopFreedomFeatureId, woodAffinityItemPrefix } from "./treetop-monk-controls";
import { bonesOfStoneChaoticId, bonesOfStoneMagicId, shaitanStyleId, soulOfStoneId } from "./student-of-stone-controls";
import { tenetOfLifeEffectId } from "./softstrike-controls";
import { TwilightSageControls } from "./twilight-sage-controls";
import { CharacterWorkspace } from "./character-workspace";
import { LevelProgression } from "./level-progression";
import { MutagenDuration } from "./mutagen-duration";
import { HatefulRagerEnemies, hatefulRagerEnemies, hatefulRagerEnemyPrefix } from "./hateful-rager-enemies";
import { barbarianRageAbilityBonus, barbarianRageRoundCost, barbarianRageExhaustionId, barbarianRageFatigueId, cinderDanceStaggeredId, controlledRageId, deadCalmCooldownId, deepwaterRageId, dreadnoughtRageId, endBarbarianRage, ferociousBeastFatigueId, ferociousBeastFatiguePrefix, flameRunnerRoundId, giveMeFireRoundId, hatefulRageId, isBarbarianRageId, limitControlledRageAllocation, ordinaryRageId, ragingDrunkMoveId, ragingDrunkNauseaId } from "../../../packages/engine/src/barbarian-rage.js";
import { deepwaterSpeechOptionId } from "./strong-lungs";
import { swamperTerrainOptionId } from "./brutish-swamper";
import { SunWalker, readBrightLightPenalty, sunWalkerOptionIds } from "./sun-walker";
import { CrowdControl, crowdControlOptionId } from "./crowd-control";
import { jungleHomeOptionId, junglePlaneOptionId, jungleTerrainOptionId } from "./jungle-home-ground";
import { hideFromConstructsActionId, hideFromConstructsId } from "../../../packages/engine/src/hide-from-constructs.js";
import { endGiantBaiterTargets } from "../../../packages/engine/src/giant-baiter.js";
import { deepwaterBreathId, marineTerrorBreathId, oceanBreathId, prepareDeepwaterCheck, setDeepwaterSuffocation } from "../../../packages/engine/src/deepwater-breath.js";
import {
  alternateFavoredClassRewards,
  alternateRewardValue,
  FavoredClassBonus,
  FavoredClassBenefits,
  favoredBarbarianRageRounds,
  favoredClassRewardsFor,
} from "./favored-class-bonus";
import { AncestryTraits } from "./ancestry-traits";
import {
  CharacterLibrary,
  characterAutosaveKey,
  characterLibraryKey,
  emptyCharacterLibrary,
  legacyCharacterKey,
  normalizeCharacterLibrary,
  type CharacterLibraryV1,
  type CharacterVersion,
} from "./character-library";
import { useFeatCatalogue } from "./use-feat-catalogue";
import { useArchetypeCatalogue } from "./use-archetype-catalogue";
import { useSpellCatalogue } from "./use-spell-catalogue";
import {
  abilityBoostCount,
  abilityModifiers,
  abilityNames,
  apgClassResourceMaximums,
  archetypeArmorConditionedBenefits,
  archetypeAbilityScoreBonuses,
  archetypeCombatBonuses,
  archetypeCompanionEffectiveLevel,
  archetypeConditionalModifiers,
  archetypeDefenses,
  archetypeInitiativeBonus,
  archetypeSavingThrowBonuses,
  archetypeConditionalSavingThrowBonuses,
  archetypeSenses,
  archetypeSkillBonusAdjustments,
  archetypeSkillBonuses,
  archetypeSkillCheckRules,
  archetypeWildEmpathyChecks,
  archetypeWeaponProficiencyRules,
  applyArchetypeResourceAdjustments,
  applyArchetypes,
  adjustedCompanionLevel,
  arcaneReservoir,
  availableOptions,
  bardicPerformanceRounds,
  characterCombatStats,
  characterAlignments,
  combatSizeModifier,
  combatManeuverSize,
  combatManeuverAbilityModifier,
  grabAvoidsGrappledCondition,
  type CreatureSize,
  channelEnergyPolarityOptionIdsForAlignment,
  characterLandSpeed,
  hasteMovementBonus,
  characterPrecisionDamageRules,
  classBaseAttackBonus,
  classProgression,
  druidWildShapeUses,
  effectiveArchetypeSkillAbility,
  effectiveSpellcastingLevels,
  featBonuses,
  featPrerequisiteResults,
  fixedOptionIdsThroughLevel,
  inferArchetypeFeatAlternatives,
  inferArchetypeFeatChoices,
  inferArchetypeGrantedFeats,
  resolvedArchetypeResourceAdjustments,
  multiclassAverageHitPoints,
  multiclassProgression,
  normalizeAbilityBoosts,
  normalizeCharacterDraft,
  normalizeClassResourcesByClass,
  normalizePreparedSourceSpells,
  preparedSourceAvailableSpells,
  preparedSourceSpellCapacity,
  normalizeSelectedAlternateRacialTraits,
  featChoiceKeyAtSlot,
  normalizeSelectedFeatChoices,
  updateSelectedFeatChoices,
  normalizeSelectedFeats,
  normalizeSelectedTraitChoices,
  normalizeSelectedTraits,
  normalizeSkillRanks,
  normalizeSpellSlotUses,
  pointBuySummary,
  parseCriticalThreatRange,
  prerequisitesMet,
  skillRankBudget,
  skillTotal,
  spellSaveDC,
  spellcastingProgression,
  spellIsAvailableToAncestry,
  spellcastingTradition,
  spellHasDescriptor,
  spellsAvailableToClass,
  traitBonuses,
  validateEidolonEvolutions,
  witchPatronSpells,
} from "../../../packages/engine/src/index.js";
import { normalizePreparedSpellsWithOpposition } from "../../../packages/engine/src/wizard-opposition-preparation.js";
import {
  normalizeKnownSpells,
  spontaneousSpellcastingProgression,
} from "../../../packages/engine/src/spontaneous-spellcasting.js";
import {
  bloodlineBonusSpells,
  bloodlineClassSkills,
} from "../../../packages/engine/src/sorcerer-bloodlines.js";
import { mysteryBonusSpells, restrictOracleMysterySelection } from "../../../packages/engine/src/oracle-mysteries.js";
import { hauntedCurseSpells, oracleCurseBenefits } from "../../../packages/engine/src/oracle-curses.js";
import { oracleCureInflictSpells } from "../../../packages/engine/src/oracle-spellcasting.js";
import type {
  ActiveEffect,
  DeepwaterSuffocation,
  GrappleCondition,
  GrabHold,
  QuiveringPalmMark,
  Chokehold,
  AbilityName,
  Alignment,
  CharacterClass,
  CharacterClassLevel,
  CharacterDraftV1,
  CharacterOption,
  CharacterSpell,
  Prerequisite,
} from "../../../packages/types/src/index.js";

const labels = {
  strength: "Strength",
  dexterity: "Dexterity",
  constitution: "Constitution",
  intelligence: "Intelligence",
  wisdom: "Wisdom",
  charisma: "Charisma",
};
const harangueGiantFeatureId = "barbarian-giant-stalker-harangue-giant-ex-1";
const giantLanguageOptionId = "barbarian-giant-stalker-knows-giant";
const harangueGiantCheckId = "barbarian-giant-stalker:" + harangueGiantFeatureId + ":Intimidate";

const goblinBiteAttackId = "goblin-natural-bite";
const defaultAbilities = {
  strength: 10,
  dexterity: 10,
  constitution: 10,
  intelligence: 10,
  wisdom: 10,
  charisma: 10,
};
const spiritGuideSpirits = optionGroups.find(({ id }) => id === "oracle-spirit-guide-spirits")?.options ?? [];
const guideLifeChannelUsedId = "oracle-spirit-guide-life-channel-used";
const secretFeatOptionId = "shaman-secret-metamagic-feat";
const witchDoctorChannelUsedId = "shaman-witch-doctor-channel-used";
const recordedDailyUses = (value: string | undefined) => Math.max(0, Number.parseInt(value ?? "", 10) || 0);
const spiritGuideHexes = optionGroups.find(({ id }) => id === "oracle-spirit-guide-hexes")?.options ?? [];
const prerequisiteFeatureKey = (value: string) =>
  value
    .toLowerCase()
    .replace(/[’']/g, "")
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

const signatureSpellOption = (spell: CharacterSpell): CharacterOption => ({
  id: `spell-specialist-signature-spells-${spell.id}`,
  name: spell.name,
  groupId: "spell-specialist-signature-spells",
  classIds: ["arcanist"],
  minimumLevel: 1,
  prerequisites: [],
  benefit: `Cast ${spell.name} as a signature spell without preparing it. ${spell.summary}`,
  spellId: spell.id,
  spellLevel: spell.levelByClass.arcanist,
  castsAsPrepared: true,
  preparedCapacityCost: 1,
  spellSaveDcBonus: 1,
  concentrationBonus: { base: 2, improvedAtLevel: 10, improved: 4 },
  signatureSpellTechniques: true,
  source: { title: "Advanced Class Guide", page: 78, url: "https://www.aonprd.com/ArchetypeDisplay.aspx?FixedName=Arcanist%20Spell%20Specialist" },
});
const archetypeSpellChoiceOption = (
  spell: CharacterSpell,
  targetClassId: string,
  sourceClassId: string,
  spellLevel: number,
): CharacterOption => ({
  id: `archetype-spell-choice-${spell.id}`,
  name: spell.name,
  groupId: "archetype-spell-choices",
  classIds: [targetClassId],
  minimumLevel: 1,
  prerequisites: [],
  benefit: `Add ${spell.name} from the ${sourceClassId} list as a level-${spellLevel} ${targetClassId} spell known. ${spell.summary}`,
  spellId: spell.id,
  spellLevel,
  source: spell.source ?? { title: "Druid spell list", url: "https://aonprd.com/Spells.aspx?Class=Druid" },
});
const prerequisiteIncludesFeat = (prerequisites: Prerequisite[], featIds: string[]): boolean =>
  prerequisites.some((prerequisite) =>
    prerequisite.type === "feat"
      ? featIds.includes(prerequisite.id)
      : prerequisite.type === "any"
        ? prerequisiteIncludesFeat(prerequisite.prerequisites, featIds)
        : false,
  );
const generatedFeatGroupIds = new Set([
  "archetype-feats",
  "monk-bonus-feats",
  "warpriest-weapon-focus",
  "warpriest-bonus-feats",
  "swashbuckler-bonus-feats",
  "brawler-bonus-feats",
  "bloodrager-bloodline-feats",
]);
const magaambyanMasteryKeyPrefix = "magaambyan-spell-mastery-";
const monkBonusFeatIds = [
  "catch-off-guard",
  "combat-reflexes",
  "deflect-arrows",
  "dodge",
  "improved-grapple",
  "scorpion-style",
  "throw-anything",
];
const monkBonusFeatIdsAt6 = [
  "gorgons-fist",
  "improved-bull-rush",
  "improved-disarm",
  "improved-feint",
  "improved-trip",
  "mobility",
];
const monkBonusFeatIdsAt10 = [
  "improved-critical",
  "medusas-wrath",
  "snatch-arrows",
  "spring-attack",
];
const adaptBonusFeatPrerequisite = (prerequisite: Prerequisite, classId: string, babUsesClassLevel = false): Prerequisite => {
  if (prerequisite.type === "class-level" && ["fighter", "monk"].includes(prerequisite.classId) && ["brawler"].includes(classId)) {
    return { ...prerequisite, classId };
  }
  if (prerequisite.type === "class-level" && prerequisite.classId === "fighter" && ["warpriest", "swashbuckler", "bloodrager"].includes(classId)) {
    return { ...prerequisite, classId };
  }
  if (prerequisite.type === "bab" && (classId === "warpriest" || babUsesClassLevel)) {
    return { type: "class-level", classId, minimum: prerequisite.minimum };
  }
  if (prerequisite.type === "any") {
    return { ...prerequisite, prerequisites: prerequisite.prerequisites.map((item) => adaptBonusFeatPrerequisite(item, classId, babUsesClassLevel) as Exclude<Prerequisite, { type: "any" }>) };
  }
  return prerequisite;
};
const archetypeIdsByClass = Object.fromEntries(
  classes.map((characterClass) => [
    characterClass.id,
    compactArchetypes
      .filter((archetype) => archetype.classId === characterClass.id)
      .map((archetype) => archetype.id),
  ]),
);
const abilityForSpecializedSkill = (name: string) =>
  name.startsWith("Craft (") || name.startsWith("Knowledge (")
    ? "intelligence" as const
    : name.startsWith("Perform (")
      ? "charisma" as const
      : name.startsWith("Profession (")
        ? "wisdom" as const
        : null;
const wizardOppositionFeatureIds = [
  "wizard-opposition-school-1-first",
  "wizard-opposition-school-1-second",
] as const;
const schoolSavantOppositionFeatureIds = [
  "school-savant-opposition-school-1-first",
  "school-savant-opposition-school-1-second",
] as const;
const oppositionSchoolsFromOptions = (
  selectedClassId: string,
  options: Record<string, string>,
) =>
  selectedClassId === "wizard" || selectedClassId === "arcanist"
    ? (selectedClassId === "wizard" ? wizardOppositionFeatureIds : schoolSavantOppositionFeatureIds)
        .map((featureId) => options[featureId])
        .filter((id): id is string => typeof id === "string" && id.length > 0)
    : [];
const elementalMasterPreparationFromOptions = (
  characterClass: (typeof classes)[number] | undefined,
  options: Record<string, string>,
) => {
  if (!characterClass?.features.some((feature) => feature.id === "arcanist-elemental-master-elemental-focus-su-1")) return null;
  const element = optionGroups
    .find((group) => group.id === "elemental-master-elements")
    ?.options.find((option) => option.id === options["arcanist-elemental-master-elemental-focus-su-1"]);
  if (!element) return null;
  const oppositionElement = optionGroups
    .find((group) => group.id === "wizard-schools")
    ?.options.find((option) => option.id === `wizard-school-${element.elementalOppositionSchool}`);
  return {
    eligibleSpellIds: Object.values(element.elementalSpellIdsByLevel ?? {}).flat(),
    oppositionSpellIds: Object.values(oppositionElement?.elementalSpellIdsByLevel ?? {}).flat(),
    countPerLevel: 1,
    label: `${element.name} bonus slot`,
  };
};
const requiredPreparedSchool = (characterClass: (typeof classes)[number] | undefined) =>
  characterClass?.features.some((feature) => feature.id === "arcanist-twilight-sage-necromantic-focus-ex-1")
    ? "necromancy"
    : undefined;
const bloodlineFromOptions = (
  selectedClassId: string,
  options: Record<string, string>,
) =>
  selectedClassId === "sorcerer"
    ? optionGroups
        .find((group) => group.id === "sorcerer-bloodlines")
        ?.options.find(
          (option) => option.id === options["sorcerer-bloodline-1"],
        )
    : undefined;
const mysteryFromOptions = (
  selectedClassId: string,
  options: Record<string, string>,
) =>
  selectedClassId === "oracle"
    ? optionGroups
        .find((group) => group.id === "oracle-mysteries")
        ?.options.find((option) => option.id === options["oracle-mystery-1"])
    : undefined;
const nameKeeperWayfinderFeature = "shaman-name-keeper-inherited-wayfinder-su-1";
const wayfinderUnavailableId = "shaman-name-keeper-wayfinder-unavailable";
const pathfinderMysteries = optionGroups.find(({ id }) => id === "oracle-mysteries")?.options
  .filter(({ source }) => source?.title === "Advanced Player's Guide") ?? [];
const speakerRevelationOptions = optionGroups.find(({ id }) => id === speakerRevelationGroupId)?.options ?? [];
const witchHexes = optionGroups.find(({ id }) => id === "witch-hexes")?.options ?? [];
const witchPatrons = optionGroups.filter(({ id }) => id === "witch-patrons" || id === "wyrm-witch-patrons").flatMap(({ options }) => options);
const witchPatronFromOptions = (
  selectedClassId: string,
  options: Record<string, string>,
) =>
  selectedClassId === "witch"
    ? witchPatronFromChoices(witchPatrons, options)
    : undefined;

function mergeSpellLists<T extends { id: string }>(
  baseSpells: T[],
  grantedSpells: T[],
) {
  const byId = new Map(baseSpells.map((spell) => [spell.id, spell]));
  for (const spell of grantedSpells) byId.set(spell.id, spell);
  return [...byId.values()];
}

function withoutExcludedSpells<T extends { id: string }>(spells: T[], exclusions: string[] | undefined) {
  if (!exclusions?.length) return spells;
  const excluded = new Set(exclusions);
  return spells.filter((spell) => !excluded.has(spell.id));
}

function spellsFromAdditions<T extends { id: string; levelByClass: Record<string, number> }>(
  catalogue: T[],
  additions: Record<string, number> | undefined,
  classId: string,
  maximumSpellLevel: number,
) {
  return Object.entries(additions ?? {}).flatMap(([spellId, spellLevel]) => {
    const spell = catalogue.find((candidate) => candidate.id === spellId);
    return spell && spellLevel <= maximumSpellLevel
      ? [{ ...spell, levelByClass: { ...spell.levelByClass, [classId]: spellLevel } }]
      : [];
  });
}

function onDemandSpellCosts(options: CharacterOption[], classId: string, classLevel: number) {
  return Object.fromEntries(options.flatMap((option) => {
    if (!option.castsAsPrepared || !option.spellId || !option.classIds.includes(classId)) return [];
    const spellLevel = option.spellLevel ?? 0;
    const resource = option.resourceCost;
    const cost = !resource || classLevel >= (resource.freeAtClassLevel ?? Number.POSITIVE_INFINITY) ? 0 : Math.max(
      resource.minimum ?? 0,
      (resource.base ?? 0) + (resource.levelDivisor ? Math.floor(spellLevel / resource.levelDivisor) : 0),
    );
    const concentrationBonus = classLevel >= (option.concentrationBonus?.improvedAtLevel ?? Number.POSITIVE_INFINITY)
      ? option.concentrationBonus?.improved ?? option.concentrationBonus?.base ?? 0
      : option.concentrationBonus?.base ?? 0;
    return [[option.spellId, {
      resourceId: resource?.resourceId,
      cost,
      label: resource?.label ?? "Signature Spell",
      consumesSpellSlot: resource?.consumesSpellSlot ?? true,
      saveDcBonus: option.spellSaveDcBonus ?? 0,
      concentrationBonus,
      signatureSpellTechniques: option.signatureSpellTechniques ?? false,
      ...(resource?.summonTracker ? {
        summonTracker: {
          name: resource.summonTracker.name,
          description: resource.summonTracker.description,
          rounds: classLevel >= (resource.summonTracker.untilDismissedAtClassLevel ?? Number.POSITIVE_INFINITY)
            ? 999
            : Math.min(999, classLevel * resource.summonTracker.roundsPerClassLevel),
          replaceExisting: resource.summonTracker.replaceExisting,
          untilDismissed: classLevel >= (resource.summonTracker.untilDismissedAtClassLevel ?? Number.POSITIVE_INFINITY),
        },
      } : {}),
    }]];
  }));
}

function preparedCapacityCosts(options: CharacterOption[], classId: string) {
  return options.reduce<Record<number, number>>((costs, option) => {
    if (!option.classIds.includes(classId) || !option.preparedCapacityCost || option.spellLevel === undefined) return costs;
    costs[option.spellLevel] = (costs[option.spellLevel] ?? 0) + option.preparedCapacityCost;
    return costs;
  }, {});
}

function normalizeAdditionalClassLevels(
  entries: CharacterClassLevel[],
  primaryClassId: string,
  characterLevel: number,
) {
  const seen = new Set([primaryClassId]);
  const valid = entries
    .filter((entry) => {
      if (
        !classes.some((item) => item.id === entry.classId) ||
        seen.has(entry.classId)
      )
        return false;
      seen.add(entry.classId);
      return true;
    })
    .slice(0, Math.max(0, characterLevel - 1));
  let remaining = characterLevel - 1;
  return valid.map((entry, index) => {
    const maximum = remaining - (valid.length - index - 1);
    const normalized = {
      classId: entry.classId,
      level: Math.max(1, Math.min(entry.level, maximum)),
    };
    remaining -= normalized.level;
    return normalized;
  });
}

const separateFeatChoiceIds = feats.filter((feat) => feat.repeatable && feat.choice).map((feat) => feat.id);

export default function Home() {
  const [name, setName] = useState("");
  const [classId, setClassId] = useState("arcanist");
  const [additionalClassLevels, setAdditionalClassLevels] = useState<
    CharacterClassLevel[]
  >([]);
  const [archetypeId, setArchetypeId] = useState("");
  const [additionalArchetypeIds, setAdditionalArchetypeIds] = useState<
    Record<string, string>
  >({});
  const [archetypeStacksByClass, setArchetypeStacksByClass] = useState<
    Record<string, string[]>
  >({});
  const [prestigeSpellcastingTargets, setPrestigeSpellcastingTargets] =
    useState<Record<string, string[]>>({});
  const [ancestryId, setAncestryId] = useState("human");
  const [alignment, setAlignment] = useState<Alignment>("neutral");
  const [worshippedDeityId, setWorshippedDeityId] = useState("");
  const [selectedAlternateRacialTraitIds, setSelectedAlternateRacialTraitIds] =
    useState<string[]>([]);
  const [selectedRacialTraitChoices, setSelectedRacialTraitChoices] = useState<Record<string, string>>({});
  const [level, setLevel] = useState(1);
  const [humanAbility, setHumanAbility] =
    useState<keyof typeof defaultAbilities>("intelligence");
  const [baseAbilities, setBaseAbilities] = useState(defaultAbilities);
  const [pointBuyBudget, setPointBuyBudget] = useState<10 | 15 | 20 | 25>(15);
  const [abilityBoosts, setAbilityBoosts] = useState<
    (keyof typeof defaultAbilities)[]
  >([]);
  const [favoredClassHitPoints, setFavoredClassHitPoints] = useState(0);
  const [favoredClassSkillRanks, setFavoredClassSkillRanks] = useState(0);
  const [favoredClassAlternateBonuses, setFavoredClassAlternateBonuses] =
    useState<Record<string, number>>({});
  const [selectedFeatIds, setSelectedFeatIds] = useState<string[]>([]);
  const [selectedTraitIds, setSelectedTraitIds] = useState<string[]>([]);
  const [selectedTraitChoices, setSelectedTraitChoices] = useState<
    Record<string, string>
  >({});
  const [selectedFeatChoices, setSelectedFeatChoices] = useState<
    Record<string, string>
  >({});
  const [skillRanks, setSkillRanks] = useState<Record<string, number>>({});
  const [storedSelectedOptions, setSelectedOptions] = useState<
    Record<string, string>
  >({});
  const [signatureSpellHighestClassLevel, setSignatureSpellHighestClassLevel] =
    useState<number | null>(null);
  const [signatureSpellExchangeCredits, setSignatureSpellExchangeCredits] =
    useState(0);
  const [selectedSpellIds, setSelectedSpellIds] = useState<string[]>([]);
  const [spellSlotUses, setSpellSlotUses] = useState<Record<number, number>>(
    {},
  );
  const [secondarySelectedSpellIds, setSecondarySelectedSpellIds] = useState<
    string[]
  >([]);
  const [secondarySpellSlotUses, setSecondarySpellSlotUses] = useState<
    Record<number, number>
  >({});
  const [shamanSpiritMagicUses, setShamanSpiritMagicUses] = useState<Record<number, number>>({});
  const [extraSelectedSpellsByClass, setExtraSelectedSpellsByClass] = useState<
    Record<string, string[]>
  >({});
  const [knownPreparedSpellsByClass, setKnownPreparedSpellsByClass] = useState<
    Record<string, string[]>
  >({});
  const [extraSpellSlotUsesByClass, setExtraSpellSlotUsesByClass] = useState<
    Record<string, Record<number, number>>
  >({});
  const [activeSpellClassId, setActiveSpellClassId] = useState("");
  const [crashingCasts, setCrashingCasts] = useState<Record<string, CrashingWavesCast>>({});
  const [reservoirPoints, setReservoirPoints] = useState(3);
  const [bardicPerformanceUsed, setBardicPerformanceUsed] = useState(0);
  const [wildShapeUsed, setWildShapeUsed] = useState(0);
  const [classResourceUsesByClass, setClassResourceUsesByClass] = useState<
    Record<string, Record<string, number>>
  >({});
  const [companions, setCompanions] = useState<
    NonNullable<CharacterDraftV1["companions"]>
  >({});
  const [eidolonSize, setEidolonSize] = useState<"Small" | "Medium">("Medium");
  const [eidolonEvolutionIds, setEidolonEvolutionIds] = useState<string[]>([]);
  const [{ hp: unadjustedHitPoints, stable: stabilizedBelowZero, pendingNatureHealing, nonlethalDamage, spindleRecovery }, setHitPointState] = useState<{
    hp: number | null;
    stable: boolean;
    pendingNatureHealing?: { amount: number };
    nonlethalDamage: number;
    spindleRecovery: SpindleRecovery;
  }>({ hp: null, stable: false, nonlethalDamage: 0, spindleRecovery: emptySpindleRecovery });
  const [regenerationSuppression, setRegenerationSuppression] = useState<CharacterDraftV1["regenerationSuppression"]>();
  const [temporaryHitPoints, setTemporaryHitPoints] = useState(0);
  const [hasAbilityDamage, setHasAbilityDamage] = useState(false);
  const [stunningFistUsed, setStunningFistUsed] = useState(0);
  const [elementalFistUsed, setElementalFistUsed] = useState(0);
  const [catsLuckUsed, setCatsLuckUsed] = useState(false);
  const [racialSpellLikeUses, setRacialSpellLikeUses] = useState<Record<string, number>>({});
  const [elementalFistSpentThisRound, setElementalFistSpentThisRound] = useState(false);
  const [quiveringPalmUsed, setQuiveringPalmUsed] = useState(false);
  const [quiveringPalmMark, setQuiveringPalmMark] = useState<QuiveringPalmMark>();
  const [stunningFistSpentThisRound, setStunningFistSpentThisRound] = useState(false);
  const [woodLungeAttackStarted, setWoodLungeAttackStarted] = useState(false);
  const [stoneGrounded, setStoneGrounded] = useState(false);
  const [grappleCondition, setGrappleCondition] = useState<GrappleCondition>("none");
  const [grabHold, setGrabHold] = useState<GrabHold>();
  const [chokehold, setChokehold] = useState<Chokehold>();
  const [jointLockFatigueRounds, setJointLockFatigueRounds] = useState<number>();
  const [immobilizedOrHelpless, setImmobilizedOrHelpless] = useState(false);
  const [activeEffects, setActiveEffects] = useState<ActiveEffect[]>([]);
  const spiritNegativeLevels = spiritPactNegativeLevels(activeEffects);
  const spiritHpPenalty = spiritNegativeLevels * 5;
  const addActiveEffect = useCallback((effect: ActiveEffect) => {
    setActiveEffects((current) => effect.id === hasteAttackEffectId
      ? refreshHasteAttackEffect(current, effect.roundsRemaining)
      : [
          ...current.filter((item) => effect.resistEnergy || item.name !== effect.name || item.target !== effect.target),
          effect,
        ].slice(-20));
  }, []);
  useEffect(() => {
    if (!pendingNatureHealing) return;
    addActiveEffect(spiritOfNatureEffect(pendingNatureHealing.amount));
    setHitPointState((current) => current.pendingNatureHealing === pendingNatureHealing
      ? { ...current, pendingNatureHealing: undefined }
      : current);
  }, [addActiveEffect, pendingNatureHealing]);
  const [inventory, setInventory] = useState<InventoryEntry[]>([]);
  const temporarilySoundItemIds = useMemo(() => new Set(activeEffects
    .filter(({ id }) => id.startsWith(woodAffinityItemPrefix))
    .map(({ id }) => id.slice(woodAffinityItemPrefix.length))), [activeEffects]);
  const [coins, setCoins] = useState<CoinPurse>({ cp: 0, sp: 0, gp: 0, pp: 0 });
  const [activeTab, setActiveTab] = useState<CharacterTabId>("overview");
  const [completedSpeakerContemplationTime, setCompletedSpeakerContemplationTime] = useState("");
  // The encounter is local to this draft, not to whichever sheet tab is visible.
  const [actionsVisited, setActionsVisited] = useState(false);
  const [actionsSession, setActionsSession] = useState(0);
  useEffect(() => {
    if (activeTab === "actions") setActionsVisited(true);
  }, [activeTab, actionsSession]);
  const resetActionsSession = () => {
    setCrashingCasts({});
    setActionsVisited(false);
    setActionsSession((session) => session + 1);
  };
  const { spells: spellCatalogue, loading: spellCatalogueLoading } = useSpellCatalogue(
    activeTab === "spells",
  );
  const ancestry =
    ancestries.find((item) => item.id === ancestryId) ?? ancestries[0];
  const { spells, unavailableAncestrySpellIds } = useMemo(() => {
    const unavailableAncestrySpellIds = new Set<string>();
    const spells = spellCatalogue.filter((spell) => {
      if (spellIsAvailableToAncestry(spell, ancestry)) return true;
      unavailableAncestrySpellIds.add(spell.id);
      return false;
    });
    return { spells, unavailableAncestrySpellIds };
  }, [ancestry, spellCatalogue]);
  const hasSelectedArchetype =
    Boolean(archetypeId) ||
    Object.values(additionalArchetypeIds).some(Boolean) ||
    Object.values(archetypeStacksByClass).some((ids) => ids.length > 0);
  const { archetypes, loading: archetypeCatalogueLoading, loaded: archetypeCatalogueLoaded } =
    useArchetypeCatalogue(hasSelectedArchetype);
  const [saveNotice, setSaveNotice] = useState("");
  const [showLevelUp, setShowLevelUp] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [selectedProgressionLevel, setSelectedProgressionLevel] = useState(1);
  const [levelUpClassId, setLevelUpClassId] = useState("");
  const [characterLibrary, setCharacterLibrary] = useState<CharacterLibraryV1>(
    emptyCharacterLibrary,
  );
  const [autosaveStatus, setAutosaveStatus] = useState(
    "All changes saved locally",
  );
  const [recoveryDraft, setRecoveryDraft] = useState<{
    updatedAt: string;
    draft: CharacterDraftV1;
  } | null>(null);
  const autosaveReady = useRef(false);
  const lastPersistedDraft = useRef("");
  const skipNextFeatNormalization = useRef(false);
  const spellDraftRevision = useRef(0);

  const baseCharacterClass =
    classes.find((item) => item.id === classId) ?? classes[0];
  const availableArchetypes = useMemo(
    () => archetypes.filter((item) => item.classId === baseCharacterClass.id),
    [archetypes, baseCharacterClass.id],
  );
  const primaryArchetypeIds =
    archetypeStacksByClass[classId] ?? (archetypeId ? [archetypeId] : []);
  const selectedArchetypes = useMemo(
    () =>
      primaryArchetypeIds.flatMap(
        (id) => availableArchetypes.find((item) => item.id === id) ?? [],
      ),
    [availableArchetypes, primaryArchetypeIds.join("|")],
  );
  const singleClassOnly = selectedArchetypes.some((entry) => entry.singleClassOnly);
  const hagboundArchetype = selectedArchetypes.find(({ id }) => id === "witch-hagbound");
  const hagboundTransformed = Boolean(hagboundArchetype && level === 20 && !additionalClassLevels.length);
  const hagboundCoven = activeEffects.find(({ id }) => id === hagboundCovenId);
  useEffect(() => {
    if ((!archetypeCatalogueLoaded && hasSelectedArchetype) || hagboundTransformed || !hagboundCoven) return;
    setActiveEffects((current) => current.filter(({ id }) => id !== hagboundCovenId));
  }, [archetypeCatalogueLoaded, hasSelectedArchetype, hagboundTransformed, hagboundCoven]);
  const hagboundAlignments = hagboundArchetype?.requirements?.find((rule) => rule.type === "alignment")?.allowed;
  const permittedAlignments = hagboundTransformed ? hagboundAlignments?.filter((value) => value.endsWith("-evil")) : hagboundAlignments;
  useEffect(() => {
    if (!hagboundTransformed || alignment.endsWith("-evil")) return;
    setAlignment(alignment.startsWith("lawful-") ? "lawful-evil" : alignment.startsWith("chaotic-") ? "chaotic-evil" : "neutral-evil");
  }, [alignment, hagboundTransformed]);
  const selectedArchetypeReplacesText = selectedArchetypes
    .map((item) => item.replacesText)
    .filter(Boolean)
    .join("; ");
  const characterClass = useMemo(
    () => applyArchetypes(baseCharacterClass, selectedArchetypes.map((entry) => floodWalkerArchetype(entry, alignment)), classes, spells),
    [alignment, baseCharacterClass, selectedArchetypes, classes, spells],
  );
  const additionalCharacterClasses = useMemo(
    () =>
      additionalClassLevels
        .map((entry) => {
          const baseClass = classes.find((item) => item.id === entry.classId);
          const selectedIds =
            archetypeStacksByClass[entry.classId] ??
            (additionalArchetypeIds[entry.classId]
              ? [additionalArchetypeIds[entry.classId]]
              : []);
          const selectedAdditionalArchetypes = selectedIds.flatMap(
            (id) =>
              archetypes.find(
                (item) => item.id === id && item.classId === entry.classId,
              ) ?? [],
          );
          return baseClass
            ? applyArchetypes(baseClass, selectedAdditionalArchetypes.map((entry) => floodWalkerArchetype(entry, alignment)), classes, spells)
            : undefined;
        })
        .filter((item): item is (typeof classes)[number] => Boolean(item)),
    [additionalArchetypeIds, additionalClassLevels, alignment, archetypeStacksByClass, archetypes, classes, spells],
  );
  const allSelectedArchetypes = useMemo(() => {
    const selectedIds = new Set([
      ...primaryArchetypeIds,
      ...Object.values(archetypeStacksByClass).flat(),
      ...Object.values(additionalArchetypeIds).filter(Boolean),
    ]);
    return archetypes.filter((archetype) => selectedIds.has(archetype.id));
  }, [
    additionalArchetypeIds,
    archetypeStacksByClass,
    archetypes,
    primaryArchetypeIds.join("|"),
  ]);
  const secondaryClassId = additionalClassLevels[0]?.classId ?? "";
  const secondaryClassLevel = additionalClassLevels[0]?.level ?? 0;
  const secondaryCharacterClass = additionalCharacterClasses[0];
  const assignedAdditionalLevels = additionalClassLevels.reduce(
    (total, entry) => total + entry.level,
    0,
  );
  const primaryClassLevel = level - assignedAdditionalLevels;
  const classLevels = useMemo(
    () => [
      { classId: characterClass.id, level: primaryClassLevel },
      ...additionalClassLevels,
    ],
    [additionalClassLevels, characterClass.id, primaryClassLevel],
  );
  const progressionClasses = useMemo(
    () => [characterClass, ...additionalCharacterClasses],
    [additionalCharacterClasses, characterClass],
  );
  const spiritShaman = progressionClasses.find(({ id }) => id === "shaman");
  const speakerForThePast = spiritShaman?.features.some(({ id }) => id === speakerMysteriesFeatureId);
  const unstableCasting = spiritShaman?.features.some(({ id }) => id === unstableCastingFeatureId);
  const nameKeeper = spiritShaman?.features.some(({ id }) => id === "shaman-name-keeper-versatile-hex-su-6") ?? false;
  const benefactorEthos = spiritShaman?.features.some(({ id }) => id === "shaman-benefactor-benefactor-ethos-1") ?? false;
  const benefactorCurseSpells = useMemo(() => benefactorEthos ? spells.flatMap((spell) => {
    const level = spell.levelByClass.shaman;
    return level !== undefined && spellHasDescriptor(spell, "curse") ? [{ id: spell.id, name: spell.name, level }] : [];
  }).sort((left, right) => left.name.localeCompare(right.name)) : [], [benefactorEthos, spells]);
  const deepShaman = spiritShaman?.features.some(({ id }) => id === deepSpiritFeatureId) ?? false;
  const shamanClassLevel = classLevels.find(({ classId }) => classId === "shaman")?.level ?? 0;
  const shamanHexes = optionGroups.find(({ id }) => id === "shaman-hexes")?.options ?? [];
  const spiritGuide = allSelectedArchetypes.some(({ id }) => id === "oracle-spirit-guide");
  const oracleClassLevel = classLevels.find(({ classId }) => classId === "oracle")?.level ?? 0;
  const selectedOptions = useMemo(() => {
    const choices = normalizeSableCompanyMarineChoices(
      progressionClasses.find(({ id }) => id === "ranger"),
      classLevels.find(({ classId }) => classId === "ranger")?.level ?? 0,
      allSelectedArchetypes.some(({ id }) => id === "ranger-sable-company-marine"),
      storedSelectedOptions,
    );
    const shamanChoices = archetypeCatalogueLoaded || !allSelectedArchetypes.some(({ classId }) => classId === "shaman")
      ? normalizeSpeakerRevelations(spiritShaman, shamanClassLevel,
        normalizeShamanChoices(spiritShaman, shamanClassLevel, choices, shamanHexes, witchHexes), speakerRevelationOptions)
      : choices;
    const witch = progressionClasses.find(({ id }) => id === "witch");
    const seasonalChoices = archetypeCatalogueLoaded || !allSelectedArchetypes.some(({ classId }) => classId === "witch")
      ? normalizeWitchPatronChoice(witch, normalizeSeasonWitchChoices(witch, shamanChoices)) : shamanChoices;
    const guidedChoices = normalizeSpiritGuideChoices(seasonalChoices, spiritGuide, oracleClassLevel, spiritGuideSpirits, spiritGuideHexes);
    const selections = restrictOracleMysterySelection(progressionClasses, guidedChoices);
    const separatist = progressionClasses.some((entry) => entry.features.some(({ id }) => id === separatistDomainFeatureId));
    if (!separatist) {
      if (!(separatistDomainFeatureId in selections)) return selections;
      const { [separatistDomainFeatureId]: _inactiveDomain, ...active } = selections;
      return active;
    }
    const deity = optionGroups.find(({ id }) => id === "cleric-deities")?.options
      .find(({ id }) => id === selections["cleric-deity-1"]);
    const domains = optionGroups.find(({ id }) => id === "cleric-domains")?.options ?? [];
    return normalizeSeparatistDomains(selections, domains, deity, alignment);
  }, [alignment, allSelectedArchetypes, archetypeCatalogueLoaded, classLevels, oracleClassLevel, progressionClasses, shamanClassLevel, shamanHexes, spiritGuide, spiritShaman, storedSelectedOptions]);
  const canSelectSpecificPatron = witchMaySelectSpecificPatron(progressionClasses.find(({ id }) => id === "witch"));
  const specificPatron = canSelectSpecificPatron ? specificPatronForChoices(selectedOptions) : undefined;
  const witchPatronSuspension = specificPatronSuspension(specificPatron, selectedOptions, alignment);
  const aidBlockedByPatron = specificPatron?.id === "hags-calling";
  const greenWhispersContact = specificPatron?.id === "green-whispers" && selectedOptions[greenWhispersContactKey] === "yes";
  const shadowboundBright = specificPatron?.id === "shadowbound" && selectedOptions[shadowboundBrightLightKey] === "yes";
  const shadowboundBlinded = shadowboundBright && activeEffects.some(({ id }) => id === shadowboundBlindId);
  const shadowboundAttackPenalty = shadowboundBright && !shadowboundBlinded ? -1 : 0;
  const wanderingRitual = activeEffects.find(({ id, roundsRemaining }) => id.startsWith(wanderingRitualPrefix) && roundsRemaining > 0);
  const activeRitualSpirit = wanderingRitual?.id.slice(wanderingRitualPrefix.length);
  const shamanSpiritOptions = useMemo(() => activeRitualSpirit
    ? { ...selectedOptions, [wanderingRitualFeatureId]: activeRitualSpirit } : selectedOptions, [activeRitualSpirit, selectedOptions]);
  const selectedShamanSpirits = shamanSpirits(spiritShaman, shamanClassLevel, shamanSpiritOptions);
  const unswornAnimalBonus = spiritShaman?.features.some(({ id, level }) => id === unswornAnimalBonusId && level <= shamanClassLevel);
  const animalSpiritId = unswornAnimalBonus
    ? selectedOptions[unswornAnimalBonusId] || selectedShamanSpirits.wandering || selectedShamanSpirits.wanderingSecond
    : selectedShamanSpirits.primary;
  const primalWardenAnimal = spiritShaman?.features.some(({ id }) => id === primalSpiritAnimalFeatureId) ?? false;
  const primalAnimalResistance = primalWardenAnimal ? primalSpiritResistance(selectedOptions[primalSpiritResistanceId]) : undefined;
  const hasRitualHex = shamanClassLevel > 0 && (selectedFeatIds.includes("ritual-hex")
    || spiritShaman?.features.some(({ grantedFeatId, level }) => grantedFeatId === "ritual-hex" && level <= shamanClassLevel));
  const ritualHex = ritualHexState(activeEffects);
  const normalShamanHexIds = new Set(activeShamanHexIds(spiritShaman, shamanClassLevel, selectedOptions));
  const eligibleRitualHexes = hasRitualHex ? shamanHexes.filter((hex) => !normalShamanHexIds.has(hex.id)
    && shamanHexEligible(hex, spiritShaman, shamanClassLevel, selectedShamanSpirits, false, normalShamanHexIds))
    .sort((left, right) => left.name.localeCompare(right.name)) : [];
  const activeRitualHexId = eligibleRitualHexes.some(({ id }) => id === ritualHex.grantedId) ? ritualHex.grantedId : undefined;
  const ritualSpellFailure = ritualHex.hiddenFailure || ritualHex.revealedFailure;
  const hasWings = normalShamanHexIds.has("shaman-hex-wings") || activeRitualHexId === "shaman-hex-wings";
  const improvedWings = normalShamanHexIds.has("shaman-hex-wings-improved") || activeRitualHexId === "shaman-hex-wings-improved";
  const wings = hasWings ? activeEffects.find(({ id }) => id === shamanWingsEffectId) : undefined;
  const wingsFeatherFall = activeEffects.find(({ id }) => id === shamanWingsFeatherFallId);
  const wingsPosition = selectedOptions[shamanWingsPositionId] ?? "";
  const hasShapeshift = normalShamanHexIds.has("shaman-hex-shapeshift") || activeRitualHexId === "shaman-hex-shapeshift";
  const pastScrolls = useMemo(() => nameKeeper ? pathfindersPastScrolls(shamanClassLevel, selectedOptions, pathfinderMysteries) : undefined,
    [nameKeeper, selectedOptions, shamanClassLevel]);
  const pastSwords = nameKeeper && shamanClassLevel >= 4 && selectedOptions[pastPathfinderFocusId] === "swords";
  const pastCombatFeatsAvailable = pastSwords && shamanClassLevel >= 20;
  const pastCombatFeats = useMemo(() => pastCombatFeatsAvailable ? pastCombatFeatSlots.flatMap((id) => {
    const feat = feats.find((entry) => entry.id === selectedOptions[id] && isPastCombatFeat(entry));
    const choice = selectedOptions[pastCombatChoiceId(id)]?.trim();
    return feat && (!feat.choice || choice) ? [{ feat, choice }] : [];
  }) : [], [pastCombatFeatsAvailable, selectedOptions]);
  const pastWeaponProficiencies = useMemo(() => pastSwords ? pathfindersPastWeaponProficiencies(selectedOptions) : undefined,
    [pastSwords, selectedOptions]);
  const crystalScion = spiritShaman?.features.some(({ id }) => id === scionOfTheStonesFeatureId) ?? false;
  const crystalResonanceAvailable = shamanClassLevel >= 4 &&
    (spiritShaman?.features.some(({ id }) => id === reciprocalResonanceFeatureId) ?? false);
  const hasCrystalAnimal = crystalScion && Boolean(selectedOptions["shaman-spirit-animal-1"]);
  const crystalAnimalDistance = selectedOptions[crystalAnimalDistanceId] ?? "";
  const crystalResonanceDr = crystalResonanceAvailable && selectedShamanSpirits.suppressWanderingAbility &&
    hasCrystalAnimal && spiritAnimalWithin(crystalAnimalDistance, 10) ? Math.floor(shamanClassLevel / 4) : 0;
  const latentFacets = shamanClassLevel >= 8 &&
    (spiritShaman?.features.some(({ id }) => id === invokeLatentFacetsFeatureId) ?? false);
  const sharesIounStones = latentFacets && hasCrystalAnimal && spiritAnimalWithin(crystalAnimalDistance, 100);
  const storedCrystalStones = selectedOptions[crystalIounStonesId];
  const crystalStones = useMemo(() => readCompanionIounStones(storedCrystalStones), [storedCrystalStones]);
  const crystalAnimalUnavailable = selectedOptions[crystalAnimalUnavailableId] === "yes";
  const wornByAnimal = useMemo(() => latentFacets && hasCrystalAnimal ? animalWornIounStones(crystalStones, crystalAnimalUnavailable)
    : [], [crystalAnimalUnavailable, crystalStones, hasCrystalAnimal, latentFacets]);
  const wornByCharacter = useMemo(() => wornIounStones(inventory), [inventory]);
  const sharedIounStones = useMemo(() => [...new Map([...wornByCharacter, ...wornByAnimal].map((stone) => [stone.id, stone])).values()],
    [wornByAnimal, wornByCharacter]);
  const iounBonuses = useMemo(() => iounStoneBonuses(sharesIounStones ? sharedIounStones : wornByCharacter),
    [sharedIounStones, sharesIounStones, wornByCharacter]);
  const iounCompetence = iounBonuses.competence;
  const shamanPassives = useMemo(() => shamanPassiveHexes(spiritShaman, shamanClassLevel, selectedOptions, activeRitualHexId),
    [activeRitualHexId, selectedOptions, shamanClassLevel, spiritShaman]);
  const guideSpirit = selectedOptions[bondedSpiritFeatureId];
  const guideHex = selectedOptions[bondedHexFeatureId];
  const guidePassives = useMemo(() => spiritHexPassives([guideHex], oracleClassLevel), [guideHex, oracleClassLevel]);
  const cinderDanceActive = shamanPassives.cinderDance || guidePassives.cinderDance;
  const natureFastHealing = Math.max(
    spiritOfNatureFastHealing(selectedShamanSpirits, shamanClassLevel),
    spiritOfNatureFastHealing({ wandering: guideSpirit }, oracleClassLevel >= 15 ? oracleClassLevel : 0),
  );
  const hasGuideLifeSpirit = guideSpirit === lifeSpiritId && oracleClassLevel >= 7;
  const hasLifeSpiritChannel = hasGuideLifeSpirit || selectedShamanSpirits.primary === lifeSpiritId ||
    selectedShamanSpirits.wanderingSecond === lifeSpiritId ||
    (selectedShamanSpirits.wandering === lifeSpiritId && !selectedShamanSpirits.suppressWanderingAbility);
  const selectedLevelUpClassId = singleClassOnly ? characterClass.id : levelUpClassId || characterClass.id;
  const levelUpClassEntry = classLevels.find(
    (entry) => entry.classId === selectedLevelUpClassId,
  ) ?? { classId: selectedLevelUpClassId, level: 0 };
  const levelUpClassChoices = classes
    .filter((entry) => !singleClassOnly || entry.id === characterClass.id)
    .filter(
      (item) =>
        item.classType !== "prestige" ||
        classLevels.some((entry) => entry.classId === item.id),
    )
    .map((item) => ({ id: item.id, name: item.name }));
  const classLevelMap = useMemo(
    () =>
      Object.fromEntries(
        classLevels.map((entry) => [entry.classId, entry.level]),
      ),
    [classLevels],
  );
  const caveDwellerLevel = allSelectedArchetypes.some(({ id }) => id === "barbarian-cave-dweller") ? classLevelMap.barbarian ?? 0 : 0;
  const sunWalkerBonus = caveDwellerLevel >= 7 ? 1 + Math.floor((caveDwellerLevel - 7) / 3) : 0;
  const brightLightPenalties = {
    attack: readBrightLightPenalty(selectedOptions, "attack"),
    save: readBrightLightPenalty(selectedOptions, "save"),
    skill: readBrightLightPenalty(selectedOptions, "skill"),
  };
  const remainingLightPenalty = (magnitude: number) => sunWalkerBonus ? -Math.max(0, magnitude - sunWalkerBonus) : 0;
  const brightLightSavingThrowPenalty = remainingLightPenalty(brightLightPenalties.save);
  const brightLightSkillPenalty = remainingLightPenalty(brightLightPenalties.skill);
  const guardianFelineLevel = progressionClasses.some(({ id, features }) => id === "monk"
    && features.some(({ id }) => id === guardianFelineFeatureId)) ? classLevelMap.monk ?? 0 : 0;
  const guardianFelineForm = activeGuardianFeline(activeEffects, guardianFelineLevel);
  const felineFormActive = Boolean(guardianFelineForm);
  const flowerFormLevel = spiritShaman?.features.some(({ id }) => id === "shaman-grasping-vine-flower-s-form-sp-8")
    ? shamanClassLevel : 0;
  const flowerForm = felineFormActive ? undefined : activeFlowerForm(activeEffects, flowerFormLevel);
  const plantPreset = flowerForm?.preset;
  const flowerFormActive = Boolean(flowerForm);
  const brineDragonLevel = spiritShaman?.features.some(({ id }) => id === brineDragonFeatureId) ? shamanClassLevel : 0;
  const brineDragon = felineFormActive || flowerFormActive ? undefined : activeBrineDragon(activeEffects, brineDragonLevel);
  const brineDragonActive = Boolean(brineDragon);
  const shapeshiftAvailable = hasShapeshift && !felineFormActive && !flowerFormActive && !brineDragonActive;
  const shamanHumanoidShape = shapeshiftAvailable ? shamanHumanoidForm(activeEffects, shamanClassLevel, ancestries) : undefined;
  const hagboundShape = hagboundArchetype && level >= 12 ? hagboundHumanoidForm(activeEffects, ancestries) : undefined;
  const vainGlamourIllusion = hagboundArchetype && level >= 4 && level < 12
    ? activeEffects.find(({ id }) => id === vainGlamourIllusionId) : undefined;
  const humanoidShape = hagboundShape ?? shamanHumanoidShape;
  const vainGlamourEffect = hagboundShape?.effect ?? vainGlamourIllusion;
  useEffect(() => {
    if ((!archetypeCatalogueLoaded && hasSelectedArchetype) || !activeEffects.some((effect) => isVainGlamour(effect) && effect.id !== vainGlamourEffect?.id)) return;
    setActiveEffects((current) => current.filter((effect) => !isVainGlamour(effect) || effect.id === vainGlamourEffect?.id));
  }, [activeEffects, archetypeCatalogueLoaded, hasSelectedArchetype, vainGlamourEffect]);
  const beastShape = shapeshiftAvailable ? shamanBeastForm(activeEffects, shamanClassLevel) : undefined;
  const activeShapeshift = shamanHumanoidShape?.effect ?? (beastShape && activeEffects.find(({ id }) => id.startsWith(shapeshiftPrefix)));
  const feline = guardianFelineForm ?? beastShape;
  const gearMelded = Boolean(feline || flowerForm || brineDragon);
  const iounStorageStones = useMemo(() => spellStoringIounStones(gearMelded ? [] : inventory,
    latentFacets && hasCrystalAnimal ? crystalStones : [], crystalAnimalUnavailable),
    [crystalAnimalUnavailable, crystalStones, gearMelded, hasCrystalAnimal, inventory, latentFacets]);
  const updateStoredIounSpells = (stone: SpellStoringIounStone, update: (stored: StoredIounSpell[]) => StoredIounSpell[]) => {
    if (stone.owner === "self") {
      setInventory((current) => current.map((entry) => {
        if (entry.itemId !== stone.itemId || stone.copyIndex >= entry.quantity) return entry;
        const stored = Array.from({ length: Math.max(entry.storedIounSpells?.length ?? 0, stone.copyIndex + 1) },
          (_, index) => entry.storedIounSpells?.[index] ?? []);
        stored[stone.copyIndex] = update(stored[stone.copyIndex]);
        return { ...entry, storedIounSpells: stored };
      }));
      return;
    }
    setSelectedOptions((current) => ({
      ...current,
      [crystalIounStonesId]: JSON.stringify(readCompanionIounStones(current[crystalIounStonesId]).map((entry) =>
        entry.key === stone.companionKey ? { ...entry, storedIounSpells: update(entry.storedIounSpells ?? []) } : entry)),
    }));
  };
  const absorptionStones = useMemo(() => absorbingIounStones(gearMelded ? [] : inventory,
    latentFacets && hasCrystalAnimal ? crystalStones : [], crystalAnimalUnavailable),
    [crystalAnimalUnavailable, crystalStones, gearMelded, hasCrystalAnimal, inventory, latentFacets]);
  const iounTrainingStones = useMemo(() => skillIounStones(inventory,
    latentFacets && hasCrystalAnimal ? crystalStones : [], crystalAnimalUnavailable),
    [crystalAnimalUnavailable, crystalStones, hasCrystalAnimal, inventory, latentFacets]);
  const updateIounTraining = (stone: SkillIounStone, training: IounSkillTraining | undefined) => {
    if (stone.owner === "self") {
      setInventory((current) => current.map((entry) => {
        if (entry.itemId !== stone.itemId || stone.copyIndex >= entry.quantity) return entry;
        const trainings = Array.from({ length: Math.max(entry.iounSkillTraining?.length ?? 0, stone.copyIndex + 1) },
          (_, index) => entry.iounSkillTraining?.[index] ?? null);
        trainings[stone.copyIndex] = training ?? null;
        return { ...entry, iounSkillTraining: trainings };
      }));
      return;
    }
    setSelectedOptions((current) => ({
      ...current,
      [crystalIounStonesId]: JSON.stringify(readCompanionIounStones(current[crystalIounStonesId]).map((entry) =>
        entry.key === stone.companionKey ? { ...entry, iounSkillTraining: training } : entry)),
    }));
  };
  const spendIounAbsorption = (stone: AbsorbingIounStone, levels: number) => {
    if (stone.owner === "self") {
      setInventory((current) => current.map((entry) => {
        if (entry.itemId !== stone.itemId || stone.copyIndex >= entry.quantity) return entry;
        const expended = Array.from({ length: Math.max(entry.absorptionExpended?.length ?? 0, stone.copyIndex + 1) },
          (_, index) => entry.absorptionExpended?.[index] ?? 0);
        expended[stone.copyIndex] = Math.min(stone.capacity, expended[stone.copyIndex] + levels);
        return { ...entry, absorptionExpended: expended };
      }));
      return;
    }
    setSelectedOptions((current) => ({
      ...current,
      [crystalIounStonesId]: JSON.stringify(readCompanionIounStones(current[crystalIounStonesId]).map((entry) =>
        entry.key === stone.companionKey ? {
          ...entry, absorptionExpended: Math.min(stone.capacity, (entry.absorptionExpended ?? 0) + levels),
        } : entry)),
    }));
  };
  const primalBlessingLevel = shamanClassLevel >= 4 && spiritShaman?.features.some(({ id }) => id === primalBlessingFeatureId)
    ? shamanClassLevel : 0;
  const primalSizeShift = primalBlessingLevel && !gearMelded && !humanoidShape ? primalBlessingSizeChange(activeEffects) : 0;
  useEffect(() => {
    if ((!hasSelectedArchetype || archetypeCatalogueLoaded) && !activeShapeshift &&
      activeEffects.some(({ id }) => id.startsWith(shapeshiftPrefix))) {
      setActiveEffects((current) => current.filter(({ id }) => !id.startsWith(shapeshiftPrefix)));
    }
  }, [activeEffects, activeShapeshift, archetypeCatalogueLoaded, hasSelectedArchetype]);
  const wayfinderUnavailable = gearMelded || selectedOptions[wayfinderUnavailableId] === "yes";
  const hasOccultGrimoire = spiritShaman?.features.some(({ id }) => id === occultGrimoireFeatureId);
  const grimoire = occultGrimoireState(selectedOptions);
  const grimoireUnavailable = Boolean(hasOccultGrimoire && (gearMelded || grimoire.missing));
  const grimoireBlockReason = grimoireUnavailable ? "Recover or replace the Occult Grimoire to prepare new spells and use Spirit Magic." : undefined;
  const titanMaulerLevel = progressionClasses.find(({ id }) => id === "barbarian")?.features
    .some(({ id }) => id === "barbarian-titan-mauler-big-game-hunter-ex-1") ? classLevelMap.barbarian ?? 0 : 0;
  const titanicAvailable = titanMaulerLevel >= 14 && (!ancestry.type || ancestry.type === "humanoid")
    && !gearMelded && !humanoidShape && !primalSizeShift;
  const titanicEnlargement = titanicAvailable && activeEffects.some(({ id, barbarianRage }) =>
    isBarbarianRageId(id) && barbarianRage?.titanic);
  const sizeShift = titanicEnlargement ? 1 : primalSizeShift;
  const combatSize = brineDragon?.size ?? flowerForm?.size ?? feline?.size ?? humanoidShape?.size ?? primalBlessingSize(ancestry.size, sizeShift);
  const effectiveInventory = useMemo(() => {
    if (!temporarilySoundItemIds.size && !gearMelded) return inventory;
    return inventory.map((entry) => {
      const sound = entry.broken && temporarilySoundItemIds.has(entry.itemId) ? { ...entry, broken: false } : entry;
      const item = gearMelded ? equipmentItems.find(({ id }) => id === entry.itemId) : undefined;
      const melded = item && ["armor", "shield", "weapon"].includes(item.category);
      return melded ? { ...sound, equipped: false } : sound;
    });
  }, [gearMelded, inventory, temporarilySoundItemIds]);
  useEffect(() => {
    if ((!hasSelectedArchetype || archetypeCatalogueLoaded) && !felineFormActive
      && activeEffects.some(({ id }) => id.startsWith(guardianFelinePrefix))) {
      setActiveEffects((current) => current.filter(({ id }) => !id.startsWith(guardianFelinePrefix)));
    }
  }, [activeEffects, archetypeCatalogueLoaded, felineFormActive, hasSelectedArchetype]);
  useEffect(() => {
    if ((!hasSelectedArchetype || archetypeCatalogueLoaded) && !flowerFormActive
      && activeEffects.some(({ id }) => id.startsWith(flowerFormPrefix))) {
      setActiveEffects((current) => current.filter(({ id }) => !id.startsWith(flowerFormPrefix)));
    }
  }, [activeEffects, archetypeCatalogueLoaded, flowerFormActive, hasSelectedArchetype]);
  useEffect(() => {
    if ((!hasSelectedArchetype || archetypeCatalogueLoaded) && !brineDragonActive &&
        activeEffects.some(({ id }) => id.startsWith(brineDragonPrefix))) {
      setActiveEffects((current) => current.filter(({ id }) => !id.startsWith(brineDragonPrefix)));
    }
  }, [activeEffects, archetypeCatalogueLoaded, brineDragonActive, hasSelectedArchetype]);
  const hasHexTrade = progressionClasses.some((entry) => entry.id === "witch"
    && entry.features.some(({ id, level }) => id === alleyHexTraderId && level <= (classLevelMap.witch ?? 0)));
  const sealedHexes = useMemo(() => hasHexTrade ? tradedWitchHexIds(selectedOptions) : [], [hasHexTrade, selectedOptions]);
  const selectedClassOptionIds = useMemo(() => Object.entries(selectedOptions)
    .filter(([id, option]) => !pastPathfinderChoiceIds.includes(id) && !(id.startsWith("witch-") && sealedHexes.includes(option)))
    .map(([, option]) => option), [sealedHexes, selectedOptions]);
  const effectiveSelectedOptionIds = useMemo(
    () => [...new Set([
      ...selectedClassOptionIds,
      ...(activeRitualHexId ? [activeRitualHexId] : []),
      ...progressionClasses.flatMap((entry) =>
        fixedOptionIdsThroughLevel(entry, classLevelMap[entry.id] ?? 0),
      ),
    ])],
    [activeRitualHexId, classLevelMap, progressionClasses, selectedClassOptionIds],
  );
  const speakerTemporalCelerity = speakerForThePast && effectiveSelectedOptionIds.includes("speaker-revelation-temporal-celerity");
  const speakerHasTimeSight = speakerForThePast && effectiveSelectedOptionIds.includes("speaker-revelation-time-sight");
  const trueSeeingActive = speakerHasTimeSight && activeEffects.some(({ id }) => id === timeSightTrueSeeingId);
  const foresightActive = speakerHasTimeSight && activeEffects.some(({ id }) => id === timeSightForesightId);
  const spiritWarrior = speakerForThePast && effectiveSelectedOptionIds.includes("speaker-revelation-spirit-of-the-warrior")
    ? activeEffects.find(({ id }) => id === spiritWarriorEffectId) : undefined;
  const warriorWeapon = spiritWarrior?.weaponIds?.[0];
  const spiritWalkActive = speakerForThePast && effectiveSelectedOptionIds.includes("speaker-revelation-spirit-walk")
    && activeEffects.some(({ id }) => id === speakerSpiritWalkId);
  const heldAncestralWeapon = speakerForThePast && effectiveSelectedOptionIds.includes("speaker-revelation-ancestral-weapon")
    && !activeEffects.some(({ id }) => id === ancestralWeaponReleasedId) ? summonedAncestralWeapon(activeEffects)?.weapon : undefined;
  const speakerSpiritArmor = speakerForThePast && effectiveSelectedOptionIds.includes("speaker-revelation-spirit-shield")
    && activeEffects.some(({ id }) => id === speakerSpiritShieldId) ? spiritShieldArmorBonus(shamanClassLevel) : 0;
  const oracleCurse = useMemo(
    () => oracleCurseBenefits(progressionClasses, classLevelMap, selectedOptions, optionGroups),
    [progressionClasses, classLevelMap, selectedOptions],
  );
  const hasSpellSpecialist = allSelectedArchetypes.some(
    (archetype) => archetype.id === "arcanist-spell-specialist",
  );
  const arcanistClassLevel = classLevelMap.arcanist ?? 0;
  useEffect(() => {
    if (!hasSpellSpecialist) {
      if (signatureSpellHighestClassLevel !== null)
        setSignatureSpellHighestClassLevel(null);
      if (signatureSpellExchangeCredits !== 0)
        setSignatureSpellExchangeCredits(0);
      return;
    }
    if (signatureSpellHighestClassLevel === null) {
      setSignatureSpellHighestClassLevel(Math.max(1, arcanistClassLevel));
      return;
    }
    if (arcanistClassLevel > signatureSpellHighestClassLevel) {
      setSignatureSpellExchangeCredits((current) =>
        Math.min(19, current + arcanistClassLevel - signatureSpellHighestClassLevel),
      );
      setSignatureSpellHighestClassLevel(arcanistClassLevel);
    }
  }, [arcanistClassLevel, hasSpellSpecialist, signatureSpellExchangeCredits, signatureSpellHighestClassLevel]);
  const effectiveSpellcastingLevelMap = useMemo(
    () =>
      effectiveSpellcastingLevels(
        progressionClasses,
        classLevels,
        prestigeSpellcastingTargets,
      ),
    [classLevels, prestigeSpellcastingTargets, progressionClasses],
  );
  const primarySpellcastingLevel =
    effectiveSpellcastingLevelMap[characterClass.id] ?? primaryClassLevel;
  const secondarySpellcastingLevel =
    effectiveSpellcastingLevelMap[secondaryClassId] ?? secondaryClassLevel;
  const hasBreathSiphon = (classLevelMap.witch ?? 0) >= 10 && progressionClasses.some((entry) =>
    entry.features.some(({ id }) => id === breathSiphonFeatureId));
  const siphonStrength = hasBreathSiphon ? breathSiphonStrength(activeEffects) : 0;
  const siphonHp = hasBreathSiphon ? activeEffects.find(({ id }) => id === siphonTemporaryHpId)?.bonus ?? 0 : 0;
  useEffect(() => {
    if (hasBreathSiphon || (hasSelectedArchetype && !archetypeCatalogueLoaded) || !activeEffects.some(isBreathSiphonEffect)) return;
    setActiveEffects((current) => current.filter((effect) => !isBreathSiphonEffect(effect)));
  }, [activeEffects, archetypeCatalogueLoaded, hasBreathSiphon, hasSelectedArchetype]);
  const casterLevelBonus = iounBonuses.casterLevel - spiritNegativeLevels + Number(siphonStrength > 0);
  const eldritchSurgeCasterLevelBonus = activeEffects.filter((effect) => effect.target === "casterLevel").reduce((total, effect) => total + effect.bonus, 0);
  const effectiveAlternateRacialTraits = useMemo(() => {
    const selectedIds = normalizeSelectedAlternateRacialTraits(selectedAlternateRacialTraitIds, ancestry.alternateTraits ?? []);
    return (ancestry.alternateTraits ?? []).filter((trait) => selectedIds.includes(trait.id));
  }, [ancestry, selectedAlternateRacialTraitIds]);
  const effectiveRacialTraits = useMemo(() => {
    const replacedIds = new Set(effectiveAlternateRacialTraits.flatMap((trait) => trait.replaces));
    return ancestry.traits.filter((trait) => !replacedIds.has(trait.id) && level >= (trait.minimumLevel ?? 1));
  }, [ancestry, effectiveAlternateRacialTraits, level]);
  const hasOrcFerocity = effectiveRacialTraits.some(({ id }) => id === "orc-ferocity");
  const hasLightSensitivity = effectiveRacialTraits.some(({ id }) => id === "orc-light-sensitivity" || id === "kobold-light-sensitivity");
  const lightSensitivityDazzled = hasLightSensitivity && selectedOptions["ancestry-bright-light"] === "yes";
  const lightSensitivityPenalty = Math.min(0, sunWalkerBonus - Number(lightSensitivityDazzled));
  const brightLightAttackPenalty = Math.min(0, Math.min(shadowboundAttackPenalty, -Number(lightSensitivityDazzled)) + sunWalkerBonus)
    + remainingLightPenalty(brightLightPenalties.attack);
  const dayrunnerAttackPenalty = effectiveAlternateRacialTraits.some(({ id }) => id === "orc-dayrunner") ? -2 : 0;
  const feralOrc = effectiveAlternateRacialTraits.some(({ id }) => id === "orc-feral");
  const lightSensitivityCheck = lightSensitivityPenalty < 0 ? [{
    label: "Light Sensitivity (Perception)", condition: "Sight-based Perception in bright sunlight or Daylight",
    bonus: lightSensitivityPenalty, source: ancestry.name,
    selfCheck: { id: "ancestry-light-sensitivity", skill: "Perception", label: "Sight-based Perception (Light Sensitivity)" },
  }] : [];
  const racialBaseSpeed = effectiveAlternateRacialTraits.find((trait) => trait.baseSpeed !== undefined)?.baseSpeed ?? ancestry.speed;
  const racialWeaponGrants = useMemo(() => (ancestry.alternateTraits ?? []).flatMap((trait) => {
    if (!trait.weaponProficiencyChoice || !selectedAlternateRacialTraitIds.includes(trait.id)) return [];
    const grant = racialWeaponGrant(trait.weaponProficiencyChoice, selectedRacialTraitChoices[trait.id], selectedRacialTraitChoices[trait.id + "-weapon-name"]);
    return grant ? [grant] : [];
  }), [ancestry, selectedAlternateRacialTraitIds, selectedRacialTraitChoices]);
  const hasCatsLuck = effectiveRacialTraits.some(({ id }) => id === "catfolk-cats-luck");
  const hasSprinter = !gearMelded && effectiveRacialTraits.some(({ id }) => id === "catfolk-sprinter");
  const racialSenseTraits = [...effectiveRacialTraits, ...effectiveAlternateRacialTraits];
  const ancestrySenses = racialSenseTraits.flatMap(({ name, sense }) => {
    const kind = sense?.kind ?? (/^low-light vision$/i.test(name) ? "low-light-vision" : undefined);
    return kind ? [{ sense: kind, label: kind === "scent" ? "Scent" : name, operation: "grant" as const,
      range: sense?.range, source: ancestry.name }] : [];
  });
  const ancestryEnergyDefenses = effectiveRacialTraits.flatMap(({ energyResistance }) =>
    energyResistance ? [{ kind: "energyResistance" as const, qualifier: energyResistance.energy, value: energyResistance.value, source: ancestry.name }] : [],
  );
  const ancestryDefenses = [
    ...ancestryEnergyDefenses,
    ...effectiveRacialTraits.flatMap(({ defense }) => defense ? [{
      kind: defense.kind,
      qualifier: defense.qualifier,
      value: defense.value + (defense.perLevel ?? 0) * level,
      condition: defense.condition,
      source: ancestry.name,
    }] : []),
  ];
  const ancestryConditionalSaves = [...effectiveRacialTraits, ...effectiveAlternateRacialTraits].flatMap(({ name, conditionalSaveBonus }) => conditionalSaveBonus ? [{
    label: `${name} (saving throws)`,
    bonus: conditionalSaveBonus.bonus,
    condition: conditionalSaveBonus.condition,
    source: ancestry.name,
  }] : []);
  const ancestryConditionalSkills = [
    ...effectiveRacialTraits.flatMap(({ id, name, conditionalSkillBonus }) => conditionalSkillBonus ? [{
      label: `${name} (${conditionalSkillBonus.skill})`,
      bonus: conditionalSkillBonus.bonus,
      condition: conditionalSkillBonus.condition,
      source: ancestry.name,
      selfCheck: { id, skill: conditionalSkillBonus.skill, label: name },
    }] : []),
    ...effectiveAlternateRacialTraits.flatMap(({ id, name, conditionalSkillBonuses }) => (conditionalSkillBonuses ?? []).map(({ skill, bonus, condition }) => ({
      label: `${name} (${skill})`, bonus, condition, source: ancestry.name,
      selfCheck: { id: `${id}-${skill}`, skill, label: name },
    }))),
  ];
  const shamanConditionalSkills = [
    ...(shamanPassives.fetish ? [{
      label: "Fetish (Spellcraft)", bonus: 4, condition: "Insight bonus to identify magic items", source: "Fetish hex",
      selfCheck: { id: "shaman-fetish-identify", skill: "Spellcraft", label: "Identify magic item (Fetish)", trainedOnly: true },
    }] : []),
    ...(activeEffects.some(({ id }) => id === disguiseEffectId("Shaman") || id === disguiseEffectId("Witch")) ? [{
      label: "Disguise hex", bonus: 10, condition: "To pass as your illusory appearance", source: "Disguise hex",
      selfCheck: { id: "disguise-hex-check", skill: "Disguise", label: "Maintain the illusory disguise" },
    }] : []),
    ...(vainGlamourEffect ? [{
      label: "Vain Glamour (Disguise)", bonus: 10, condition: "To pass as your chosen appearance", source: "Vain Glamour",
      selfCheck: { id: "vain-glamour-disguise", skill: "Disguise", label: "Maintain the Vain Glamour disguise" },
    }] : []),
    ...(activeShapeshift ? [{
      label: "Shapeshift (Disguise)", bonus: 10, condition: "To pass as a member of the assumed form", source: "Shapeshift hex",
      selfCheck: { id: "shaman-shapeshift-disguise", skill: "Disguise", label: "Disguise as the assumed form" },
    }] : []),
  ];
  const selectedTraitBonuses = useMemo(
    () =>
      traitBonuses(selectedTraitIds, traits, selectedTraitChoices, {
        spells,
        classes,
        classId,
      }),
    [classId, selectedTraitChoices, selectedTraitIds, spells],
  );
  const selectedBloodline = useMemo(
    () => bloodlineFromOptions(classId, selectedOptions),
    [classId, selectedOptions],
  );
  const selectedMystery = useMemo(
    () => mysteryFromOptions(classId, selectedOptions),
    [classId, selectedOptions],
  );
  const selectedWitchPatron = useMemo(
    () => witchPatronFromOptions(classId, selectedOptions),
    [classId, selectedOptions],
  );
  const selectedBloodlineClassSkill =
    selectedOptions["sorcerer-bloodline-class-skill"];
  const selectedOptionClassSkills = useMemo(() => {
    const selectedIds = new Set(effectiveSelectedOptionIds);
    const excludedGroups = new Set(progressionClasses.flatMap((entry) => entry.optionClassSkillExclusions ?? []));
    return optionGroups
      .filter((group) => !excludedGroups.has(group.id))
      .flatMap((group) => group.options)
      .filter((option) => selectedIds.has(option.id))
      .flatMap((option) => option.classSkills ?? []);
  }, [effectiveSelectedOptionIds, progressionClasses]);
  const skillCharacterClass = useMemo(() => {
    const bloodlineSkills = selectedBloodline?.classSkill
      ? bloodlineClassSkills(
          characterClass.classSkills,
          selectedBloodline,
          selectedBloodlineClassSkill,
        )
      : characterClass.classSkills;
    return {
      ...characterClass,
      classSkills: [
        ...new Set([
          ...bloodlineSkills,
          ...additionalCharacterClasses.flatMap((item) => item.classSkills),
          ...selectedTraitBonuses.classSkills,
          ...selectedOptionClassSkills,
          ...effectiveRacialTraits.flatMap((trait) => trait.classSkills ?? []),
          ...effectiveAlternateRacialTraits.flatMap((trait) => trait.classSkills ?? []),
        ]),
      ],
    };
  }, [
    additionalCharacterClasses,
    characterClass,
    effectiveRacialTraits,
    effectiveAlternateRacialTraits,
    selectedBloodline,
    selectedBloodlineClassSkill,
    selectedOptionClassSkills,
    selectedTraitBonuses.classSkills,
  ]);
  const fixedModifiers =
    (ancestry.abilityModifiers as { fixed?: Partial<typeof defaultAbilities> })
      .fixed ?? {};
  const choiceAmount =
    (ancestry.abilityModifiers as { choice?: { amount: number } }).choice
      ?.amount ?? 0;
  const selectedArchetypeAbilityScoreBonuses = useMemo(
    () => archetypeAbilityScoreBonuses(allSelectedArchetypes, classLevelMap),
    [allSelectedArchetypes, classLevelMap],
  );
  const cabochonFormActive = shamanClassLevel >= 20 &&
    spiritShaman?.features.some(({ id }) => id === "shaman-crystal-tender-cabochon-form-sp-20") &&
    activeEffects.some(({ id, target }) => id.startsWith("crystal-tender-cabochon-form-self-") && target === "self");
  const ironBodyActive = Boolean(cabochonFormActive) || activeEffects.some(({ id, target }) =>
    id.startsWith("monk-tetori-iron-body-su-19-resource-spell-iron-body-") && target === "self");
  const ironBodySource = cabochonFormActive ? "Cabochon Form" : "Iron Body";
  const invoker = !witchPatronSuspension && allSelectedArchetypes.some(({ id }) => id === invokePatronArchetypeId);
  const invocation = invoker ? activeEffects.find(isPatronInvocation) : undefined;
  const invocationBonuses = patronInvocationBonuses(invocation, classLevelMap.witch ?? 0);
  const invocationHitPointBonus = level * Math.floor(Math.max(0, invocationBonuses.constitution
    - Math.max(iounBonuses.abilityEnhancements.constitution ?? 0, spiritWarrior ? 4 : 0)) / 2);
  const hatefulRagerLevel = allSelectedArchetypes.some(({ id }) => id === "barbarian-hateful-rager") ? classLevelMap.barbarian ?? 0 : 0;
  const numerianLiberatorLevel = allSelectedArchetypes.some(({ id }) => id === "barbarian-numerian-liberator") ? classLevelMap.barbarian ?? 0 : 0;
  const deepwaterRagerLevel = allSelectedArchetypes.some(({ id }) => id === "barbarian-deepwater-rager") ? classLevelMap.barbarian ?? 0 : 0;
  const brutishSwamperLevel = allSelectedArchetypes.some(({ id }) => id === "barbarian-brutish-swamper") ? classLevelMap.barbarian ?? 0 : 0;
  const selectedSwampTerrain = selectedOptions[swamperTerrainOptionId];
  const swamperTerrain = selectedSwampTerrain === "swamp" || selectedSwampTerrain === "magic-swamp" || selectedSwampTerrain === "bog"
    ? selectedSwampTerrain : "outside";
  const swampHomeBonus = brutishSwamperLevel >= 2 && (swamperTerrain === "swamp" || swamperTerrain === "magic-swamp")
    ? Math.min(8, 2 + Math.floor((brutishSwamperLevel - 2) / 3)) : 0;
  const barbarianFeatures = progressionClasses.find(({ id }) => id === "barbarian")?.features;
  const focusedRageLevel = barbarianFeatures?.some(({ id }) => id === "barbarian-primal-hunter-focused-rage-ex-1")
    ? classLevelMap.barbarian ?? 0 : 0;
  const scarredRagerLevel = barbarianFeatures?.some(({ id }) => id === "barbarian-scarred-rager-terrifying-visage-ex-1")
    ? classLevelMap.barbarian ?? 0 : 0;
  const burnRiderLevel = barbarianFeatures?.some(({ id }) => id === "barbarian-shoanti-burn-rider-flame-runner-ex-1")
    ? classLevelMap.barbarian ?? 0 : 0;
  const hasCinderSight = burnRiderLevel >= 2;
  const feralGnasherLevel = barbarianFeatures?.some(({ id }) => id === "barbarian-feral-gnasher-savage-bite-ex-1")
    ? classLevelMap.barbarian ?? 0 : 0;
  const flameRunnerBonus = 10 + (burnRiderLevel >= 9 ? 10 : 0) + (burnRiderLevel >= 15 ? 10 : 0);
  const burnRiderMount = selectedOptions["barbarian-shoanti-burn-rider-mount-4"];
  const burnRiderMountSpeed = burnRiderMount === "shoanti-burn-rider-horse" ? 50 : burnRiderMount === "shoanti-burn-rider-pony" ? 40 : undefined;
  const hasTerrifyingVisage = scarredRagerLevel > 0;
  const hasScarredTolerance = scarredRagerLevel >= 2;
  const fearsomeDefenderLevel = barbarianFeatures?.some(({ id }) => id === "barbarian-fearsome-defender-intractable-ex-1")
    ? classLevelMap.barbarian ?? 0 : 0;
  const fearsomeBloodlust = fearsomeDefenderLevel >= 5;
  const offLeashWeapons = fearsomeDefenderLevel >= 2 && !gearMelded ? inventory.flatMap(({ itemId, equipped, quantity }) => {
    if (equipped || quantity < 1) return [];
    const item = equipmentItems.find(({ id, category }) => id === itemId && category === "weapon");
    return item ? [{ id: item.id, name: item.name }] : [];
  }) : [];
  const hasCrowdControl = Boolean(classLevelMap.barbarian)
    && barbarianFeatures?.some(({ id }) => id === "barbarian-urban-barbarian-crowd-control-ex-1");
  const crowdControlAttackBonus = Number(hasCrowdControl && selectedOptions[crowdControlOptionId] === "yes");
  const controlledRager = barbarianFeatures?.some(({ id }) => id === "barbarian-urban-barbarian-controlled-rage-ex-1")
    && Boolean(classLevelMap.barbarian);
  const dreadnought = barbarianFeatures?.some(({ id }) => id === "barbarian-dreadnought-dead-calm-ex-1") && Boolean(classLevelMap.barbarian);
  const madDogLevel = barbarianFeatures?.some(({ id }) => id === "barbarian-mad-dog-war-beast-ex-1")
    ? classLevelMap.barbarian ?? 0 : 0;
  const barbarianRageId = hatefulRagerLevel ? hatefulRageId : deepwaterRagerLevel ? deepwaterRageId : dreadnought ? dreadnoughtRageId
    : controlledRager ? controlledRageId : classLevelMap.barbarian && (madDogLevel >= 4 || barbarianFeatures?.some(({ id }) => id === "rage-1")) ? ordinaryRageId : undefined;
  const barbarianRage = barbarianRageId ? activeEffects.find(({ id }) => id === barbarianRageId)?.barbarianRage : undefined;
  const barbarianLevel = classLevelMap.barbarian ?? 0;
  const ragePowerRanks = (optionId: string) => barbarianRage ? barbarianFeatures?.filter(({ id, level, optionGroupId }) =>
    optionGroupId === "rage-powers" && level <= barbarianLevel && selectedOptions[id] === optionId).length ?? 0 : 0;
  const swiftFootSpeed = 5 * Math.min(3, ragePowerRanks("swift-foot"));
  const increasedRageReduction = Math.min(3, ragePowerRanks("increased-damage-reduction"));
  const quickReflexAttack = Number(ragePowerRanks("quick-reflexes") > 0);
  const harangueGiant = Boolean(classLevelMap.barbarian && barbarianFeatures?.some(({ id }) => id === harangueGiantFeatureId));
  const knowsGiant = harangueGiant && selectedOptions[giantLanguageOptionId] === "yes";
  const wrastlinBonus = brutishSwamperLevel >= 6 && barbarianRage ? 2 : 0;
  const barbarianRageLabel = hatefulRagerLevel ? "Hateful Rage" : deepwaterRagerLevel ? "Deepwater Rage" : dreadnought ? "Dead Calm" : controlledRager ? "Controlled Rage"
      : focusedRageLevel ? "Focused Rage" : "Barbarian Rage";
  const deadCalmActive = Boolean(dreadnought && barbarianRage);
  const fearlessKillerFeature = "barbarian-dreadnought-fearless-killer-su-14";
  const fearlessKiller = deadCalmActive && (classLevelMap.barbarian ?? 0) >= 14
    && barbarianFeatures?.some(({ id }) => id === fearlessKillerFeature);
  const fearlessRage = Boolean(ragePowerRanks("fearless-rage"));
  const internalFortitudeActive = Boolean(ragePowerRanks("internal-fortitude"));
  const rageConditionImmunities = useMemo(() => [
    ...(fearlessKiller || fearlessRage ? ["Shaken", "Frightened"] : []),
    ...(fearlessKiller ? ["Panicked"] : []),
    ...(internalFortitudeActive ? ["Sickened", "Nauseated"] : []),
  ], [fearlessKiller, fearlessRage, internalFortitudeActive]);
  const rageBonusCapacity = barbarianRageAbilityBonus(classLevelMap.barbarian ?? 0, barbarianFeatures);
  const intractableBonus = fearsomeDefenderLevel ? rageBonusCapacity - 2 : 0;
  const fullRageBonus = barbarianRage ? rageBonusCapacity : 0;
  const rageAbilityBonus = deadCalmActive ? fullRageBonus / 2 : fullRageBonus;
  const controlledActive = controlledRager && barbarianRage
    ? limitControlledRageAllocation(barbarianRage.controlledAllocation, rageBonusCapacity) : undefined;
  const rageStrengthBonus = controlledActive?.strength ?? rageAbilityBonus;
  const rageDexterityBonus = controlledActive?.dexterity ?? 0;
  const rageConstitutionBonus = controlledActive?.constitution ?? rageAbilityBonus;
  const rageWillBonus = focusedRageLevel || controlledActive ? 0 : Math.floor(rageAbilityBonus / 2);
  const focusedRangedBonus = barbarianRage && focusedRageLevel
    ? 2 + Number(focusedRageLevel >= 11) + Number(focusedRageLevel >= 20) : 0;
  const rageArmorPenalty = barbarianRage && !deadCalmActive && !controlledActive ? 2 : 0;
  const giantDefenseBonus = harangueGiant && effectiveSelectedOptionIds.includes("giant-stalker-defense") ? rageArmorPenalty : 0;
  const toppleGiant = Boolean(harangueGiant && barbarianRage && effectiveSelectedOptionIds.includes("topple-giant"));
  const knowsGiantUnderfoot = harangueGiant && effectiveSelectedOptionIds.includes("giant-stalker-underfoot");
  const arcaneSpellFailureChance = (entry: CharacterClass, classLevel: number) =>
    spellcastingTradition(entry) === "arcane" ? Math.max(ironBodyActive ? 35 : 0,
      equippedArcaneSpellFailureChance(effectiveInventory, entry.arcaneSpellFailure ?? entry.spellcasting?.arcaneSpellFailure, classLevel),
    ) : 0;
  const abilities = useMemo(
    () => {
      const scores = Object.fromEntries(
        Object.keys(baseAbilities).map((ability) => [
          ability,
          baseAbilities[ability as keyof typeof baseAbilities] +
            (fixedModifiers[ability as keyof typeof baseAbilities] ?? 0) +
            (choiceAmount && ability === humanAbility ? choiceAmount : 0) +
            abilityBoosts.filter((boost) => boost === ability).length +
            selectedArchetypeAbilityScoreBonuses[ability as keyof typeof selectedArchetypeAbilityScoreBonuses] +
            (ability === "strength" ? rageStrengthBonus : ability === "dexterity" ? rageDexterityBonus
              : ability === "constitution" ? rageConstitutionBonus : 0) +
            Math.max(iounBonuses.abilityEnhancements[ability as AbilityName] ?? 0,
              ironBodyActive && ability === "strength" ? 6 : 0,
              ability === "strength" ? siphonStrength : 0,
              ability === "strength" ? invocationBonuses.strength : ability === "dexterity" ? invocationBonuses.dexterity
                : ability === "constitution" ? invocationBonuses.constitution : 0,
              spiritWarrior && ["strength", "dexterity", "constitution"].includes(ability) ? 4 : 0) +
            activeEffects.filter((effect) => effect.target === ability).reduce((total, effect) => total + effect.bonus, 0),
        ]),
      ) as typeof baseAbilities;
      return ironBodyActive ? { ...scores, dexterity: Math.max(1, scores.dexterity - 6) } : scores;
    },
    [abilityBoosts, activeEffects, baseAbilities, choiceAmount, fixedModifiers, humanAbility, iounBonuses, ironBodyActive, invocationBonuses.constitution, invocationBonuses.dexterity, invocationBonuses.strength, rageStrengthBonus, rageDexterityBonus, rageConstitutionBonus, selectedArchetypeAbilityScoreBonuses, siphonStrength, spiritWarrior],
  );
  const intelligenceForSkillRanks = abilities.intelligence - (iounBonuses.abilityEnhancements.intelligence ?? 0);
  const pinned = grappleCondition === "pinned";
  const pinning = grappleCondition === "pinning";
  const grappled = grappleCondition === "grappled" || (pinning && !grabAvoidsGrappledCondition(grabHold));
  const lockjawHolding = grabHold === "lockjaw";
  const grappleCastingCondition = grappled || pinned ? grappleCondition : "none";
  const stranglerLevel = allSelectedArchetypes.some(({ id }) => id === "brawler-strangler") ? classLevelMap.brawler ?? 0 : 0;
  const grappleDexterityPenalty = grappled && stranglerLevel < 2 ? 4 : 0;
  const formStrength = brineDragon?.strength ?? flowerForm?.strength ?? feline?.strength ?? humanoidShape?.strength ?? 2 * sizeShift;
  const hagboundStrength = hagboundArchetype ? archetypeAbilityScoreBonuses([hagboundArchetype], classLevelMap).strength : 0;
  const formStrengthAdjustment = formStrength > 0 ? Math.max(0, formStrength - hagboundStrength) : formStrength;
  const formDexterity = flowerForm?.dexterity ?? feline?.dexterity ?? humanoidShape?.dexterity ?? -2 * sizeShift;
  const formConstitution = brineDragon?.constitution ?? flowerForm?.constitution ?? beastShape?.constitution ?? 0;
  const formArmor = Math.max(spiritWarrior ? 4 : 0, brineDragon?.naturalArmor ?? flowerForm?.naturalArmor ?? feline?.naturalArmor ?? 0);
  const formSpeed = brineDragon ? 60 : flowerForm?.speed ?? feline?.speed ?? humanoidShape?.speed;
  const ragingConstitution = abilities.constitution + formConstitution;
  const rageHitPointBonus = level * (Math.floor((ragingConstitution - 10) / 2)
    - Math.floor((ragingConstitution - rageConstitutionBonus - 10) / 2));
  const hitPointAdjustment = invocationHitPointBonus + rageHitPointBonus - spiritHpPenalty;
  const currentHitPoints = unadjustedHitPoints === null ? null : unadjustedHitPoints + hitPointAdjustment;
  const ferocityStaggered = hasOrcFerocity && currentHitPoints !== null && currentHitPoints <= 0;
  const animistConditions = useMemo(() => {
    const otherConditions = empathicConditions(activeEffects);
    for (const effect of activeEffects) {
      if (isScarredCondition(effect) && scarredToleranceConditions(scarredRagerLevel).includes(effect.name)) otherConditions.push(effect.name);
    }
    if (barbarianRageId && activeEffects.some(({ id }) => id === barbarianRageFatigueId)) otherConditions.push("Fatigued");
    if (barbarianRageId && activeEffects.some(({ id }) => id === barbarianRageExhaustionId)) otherConditions.push("Exhausted");
    if (barbarianRageId && activeEffects.some(({ id }) => id === ragingDrunkNauseaId)) otherConditions.push("Nauseated");
    if (conduitSurgeStaggered(activeEffects) || activeEffects.some(({ id }) => id === cinderDanceStaggeredId)) otherConditions.push("Staggered");
    if (ferocityStaggered) otherConditions.push("Staggered");
    const conditions = transferredConditionPenalties(activeEffects, { blinded: shadowboundBlinded, otherConditions, ignoreFatigue: barbarianRage?.roused, immuneConditions: rageConditionImmunities });
    return spiritNegativeLevels ? {
      ...conditions, checkPenalty: conditions.checkPenalty - spiritNegativeLevels,
      initiativePenalty: conditions.initiativePenalty - spiritNegativeLevels,
      actionRestriction: spiritNegativeLevels >= level ? "Negative levels equal or exceed your Hit Dice." : conditions.actionRestriction,
    } : conditions;
  }, [activeEffects, ferocityStaggered, barbarianRage?.roused, barbarianRageId, level, rageConditionImmunities, scarredRagerLevel, shadowboundBlinded, spiritNegativeLevels]);
  const dimensionalCommuneBacklash = activeEffects.some(({ id }) => id === dimensionalCommuneBacklashId);
  const combatAbilities = useMemo(() => ({
    ...abilities,
    intelligence: dimensionalCommuneBacklash ? Math.min(8, abilities.intelligence) : abilities.intelligence,
    charisma: dimensionalCommuneBacklash ? Math.min(8, abilities.charisma) : abilities.charisma,
    strength: animistConditions.paralyzed ? 1 : Math.max(1, abilities.strength + formStrengthAdjustment + animistConditions.abilityPenalty),
    dexterity: animistConditions.paralyzed ? 1 : Math.max(1, abilities.dexterity + formDexterity - grappleDexterityPenalty + animistConditions.abilityPenalty),
    constitution: abilities.constitution + formConstitution,
  }), [abilities, animistConditions.abilityPenalty, animistConditions.paralyzed, formConstitution, formDexterity, formStrengthAdjustment, grappleDexterityPenalty, dimensionalCommuneBacklash]);
  const deathThresholdConstitution = combatAbilities.constitution +
    (ancestryId === "orc" && classId === "fighter" ? 2 * (favoredClassAlternateBonuses["orc-fighter-survival"] ?? 0) : 0);
  const ferocityDeath = hasOrcFerocity && currentHitPoints !== null && currentHitPoints <= -deathThresholdConstitution;
  const ferocityDeathRestriction = ferocityDeath ? "You are at or past the normal death threshold." : undefined;
  const feralMeleeBonus = feralOrc && currentHitPoints !== null && currentHitPoints < 0 && currentHitPoints > -deathThresholdConstitution ? 1 : 0;
  const updateCurrentHitPoints = (next: number | ((hp: number) => number), change: HitPointChange) => {
    setHitPointState((current) => {
      const previousHp = current.hp === null ? combat.averageHitPoints : current.hp + hitPointAdjustment;
      const nextHp = typeof next === "number" ? next : next(previousHp);
      const aliveBelowZero = nextHp < 0 && nextHp > -deathThresholdConstitution;
      const spiritOfNatureTriggers = natureFastHealing > 0 && change === "damage" && previousHp >= 0 && aliveBelowZero;
      const manifestationStabilizes = (heavensManifestation || bonesManifestation) && change === "damage" && aliveBelowZero;
      const damage = trackSpindleWound(current.spindleRecovery.damage, previousHp - nextHp,
        change === "damage" && iounBonuses.regenerationRounds > 0);
      return {
        ...current,
        hp: nextHp - hitPointAdjustment,
        stable: spiritOfNatureTriggers || manifestationStabilizes || updateStabilization({
          previousHp, nextHp, constitution: deathThresholdConstitution, stable: current.stable, change,
        }),
        pendingNatureHealing: spiritOfNatureTriggers ? { amount: natureFastHealing } : aliveBelowZero ? current.pendingNatureHealing : undefined,
        spindleRecovery: {
          ...current.spindleRecovery,
          damage, elapsedRounds: damage || current.spindleRecovery.nonlethal ? current.spindleRecovery.elapsedRounds : 0,
        },
      };
    });
  };
  const updateNonlethalDamage = (next: number | ((currentDamage: number) => number), change: HitPointChange = "manual") => {
    setHitPointState((current) => {
      const nonlethalDamage = typeof next === "number" ? next : next(current.nonlethalDamage);
      const nonlethal = trackSpindleWound(current.spindleRecovery.nonlethal, nonlethalDamage - current.nonlethalDamage,
        change === "damage" && iounBonuses.regenerationRounds > 0);
      return {
        ...current, nonlethalDamage,
        spindleRecovery: {
          ...current.spindleRecovery,
          nonlethal, elapsedRounds: nonlethal || current.spindleRecovery.damage ? current.spindleRecovery.elapsedRounds : 0,
        },
      };
    });
  };
  const advanceSpindleRecovery = (rounds: number) => {
    const interval = iounBonuses.regenerationRounds;
    if (!interval) return;
    setHitPointState((current) => {
      const { damage, nonlethal, elapsedRounds, regrowing = [], lastRegrowth } = current.spindleRecovery;
      const hp = current.hp === null ? combat.averageHitPoints : current.hp + hitPointAdjustment;
      if ((!damage && !nonlethal && !regrowing.length) || hp <= -deathThresholdConstitution) return current;
      const totalRounds = elapsedRounds + rounds;
      const healed = Math.floor(totalRounds / interval);
      const eligibleHp = Math.min(damage, Math.max(0, combat.averageHitPoints - hp));
      const eligibleNonlethal = Math.min(nonlethal, current.nonlethalDamage);
      const recoveredHp = Math.min(healed, eligibleHp);
      const recoveredNonlethal = Math.min(healed, eligibleNonlethal);
      const nextHp = hp + recoveredHp;
      const nextDamage = eligibleHp - recoveredHp;
      const nextNonlethal = eligibleNonlethal - recoveredNonlethal;
      const completed = regrowing.filter(({ roundsRemaining }) => roundsRemaining <= rounds).map(({ name }) => name);
      const remaining = regrowing.filter(({ roundsRemaining }) => roundsRemaining > rounds)
        .map((part) => ({ ...part, roundsRemaining: part.roundsRemaining - rounds }));
      return {
        ...current, hp: current.hp === null && !recoveredHp ? null : nextHp - hitPointAdjustment,
        stable: updateStabilization({ previousHp: hp, nextHp, constitution: deathThresholdConstitution,
          stable: current.stable, change: "healing" }),
        pendingNatureHealing: nextHp < 0 ? current.pendingNatureHealing : undefined,
        nonlethalDamage: current.nonlethalDamage - recoveredNonlethal,
        spindleRecovery: { damage: nextDamage, nonlethal: nextNonlethal,
          regrowing: remaining, lastRegrowth: completed.length ? completed : lastRegrowth,
          elapsedRounds: nextDamage || nextNonlethal ? totalRounds % interval : 0 },
      };
    });
  };
  const restoreSelfHitPoints = (rolledAmount: number) => {
    const modifiers = activeEffects.filter((effect) => effect.consumeOnUse && effect.target === "healingReceived");
    const amount = Math.max(0, rolledAmount + modifiers.reduce((total, effect) => total + effect.bonus, 0));
    updateCurrentHitPoints((current) => Math.min(combat.averageHitPoints, current + amount), "healing");
    updateNonlethalDamage((current) => Math.max(0, current - amount), "healing");
    if (modifiers.length) setActiveEffects((current) => current.filter((effect) => !modifiers.includes(effect)));
  };
  const pointBuy = pointBuySummary(baseAbilities, pointBuyBudget);
  useEffect(
    () =>
      setAbilityBoosts((current) => {
        const next = normalizeAbilityBoosts(current, level);
        while (next.length < abilityBoostCount(level)) next.push("strength");
        return next;
      }),
    [level],
  );
  useEffect(() => setSelectedProgressionLevel(level), [level]);
  useEffect(() => {
    const validRewardIds = new Set(
      favoredClassRewardsFor(ancestryId, classId).map((reward) => reward.id),
    );
    let remaining = primaryClassLevel;
    setFavoredClassHitPoints((current) => {
      const next = Math.min(current, remaining);
      remaining -= next;
      return next;
    });
    setFavoredClassSkillRanks((current) => {
      const next = Math.min(current, remaining);
      remaining -= next;
      return next;
    });
    setFavoredClassAlternateBonuses((current) => {
      const next: Record<string, number> = {};
      for (const [id, value] of Object.entries(current)) {
        if (!validRewardIds.has(id) || remaining <= 0) continue;
        next[id] = Math.min(value, remaining);
        remaining -= next[id];
      }
      return next;
    });
  }, [ancestryId, classId, primaryClassLevel]);
  useEffect(
    () =>
      setAdditionalClassLevels((current) => {
        const next = normalizeAdditionalClassLevels(current, classId, level);
        return next.length === current.length &&
          next.every(
            (entry, index) =>
              entry.classId === current[index].classId &&
              entry.level === current[index].level,
          )
          ? current
          : next;
      }),
    [classId, level],
  );
  const ancestryBonusFeats = effectiveRacialTraits.some(
    (trait) => trait.id === "human-bonus-feat",
  )
    ? 1
    : 0;
  const progression = useMemo(() => {
    const options = {
      intelligenceScore: intelligenceForSkillRanks,
      racialSkillBonusPerLevel: effectiveRacialTraits.some(
        (trait) => trait.id === "skilled",
      )
        ? 1
        : 0,
      bonusFeats: ancestryBonusFeats,
      selectedOptionIds: effectiveSelectedOptionIds,
    };
    const base =
      additionalCharacterClasses.length > 0
        ? multiclassProgression(progressionClasses, classLevels, options)
        : classProgression(characterClass, level, options);
    return { ...base, skillRanks: base.skillRanks + favoredClassSkillRanks };
  }, [
    intelligenceForSkillRanks,
    additionalCharacterClasses.length,
    ancestry,
    ancestryBonusFeats,
    characterClass,
    classLevels,
    effectiveSelectedOptionIds,
    favoredClassSkillRanks,
    level,
    progressionClasses,
    selectedAlternateRacialTraitIds,
  ]);
  const hasSpiritManifestation = progression.features.some(({ id }) => id === "shaman-manifestation-20");
  const fierceIntelligence = allSelectedArchetypes.find(({ id }) => id === "witch-scarred-witch-doctor")?.spellcastingAbilityScoreBonus ?? 0;
  const heavensManifestation = hasSpiritManifestation && selectedShamanSpirits.primary === "shaman-spirit-heavens";
  const bonesManifestation = hasSpiritManifestation && selectedShamanSpirits.primary === "shaman-spirit-bones";
  const inferredArchetypeFeatChoices = useMemo(
    () => selectedArchetypes.flatMap((archetype) => {
      const classLevel = classLevelMap[archetype.classId] ?? 0;
      return inferArchetypeFeatChoices(archetype, feats).filter((feature) => feature.level <= classLevel);
    }),
    [classLevelMap, selectedArchetypes],
  );
  const archetypeFeatAlternatives = useMemo(
    () => allSelectedArchetypes.flatMap((archetype) => inferArchetypeFeatAlternatives(archetype, feats)
      .map((alternative) => ({ ...alternative, classId: archetype.classId }))),
    [allSelectedArchetypes],
  );
  const isStudentOfStone = allSelectedArchetypes.some(({ id }) => id === "monk-student-of-stone");
  const retainedArchetypeFeatSlots = useMemo(() => {
    const alternatives = archetypeFeatAlternatives.filter((alternative) =>
      alternative.classId === characterClass.id && alternative.restoreReplacedSlots !== false);
    const groups = new Set(alternatives.map((alternative) => alternative.optionGroupId));
    const sources = new Set(alternatives.map((alternative) => alternative.sourceFeatureId));
    const separatelyReplaced = new Set(selectedArchetypes.flatMap((archetype) => archetype.replacements
      .filter((replacement) => !replacement.features.some(({ id }) => sources.has(id)))
      .flatMap((replacement) => replacement.featureIds)));
    return baseCharacterClass.features.filter((feature) =>
      feature.choiceRequired &&
      groups.has(feature.optionGroupId ?? "") &&
      !separatelyReplaced.has(feature.id) &&
      feature.level <= primaryClassLevel &&
      !characterClass.features.some((candidate) => candidate.id === feature.id),
    );
  }, [archetypeFeatAlternatives, baseCharacterClass.features, characterClass.features, primaryClassLevel, selectedArchetypes]);
  const selectableProgressionFeatures = useMemo(
    () => [...progression.features, ...inferredArchetypeFeatChoices, ...retainedArchetypeFeatSlots]
      .filter((feature) => !feature.minimumEffectiveLevel || (feature.effectiveLevelClassIds ?? []).reduce((total, classId) => total + (classLevelMap[classId] ?? 0), 0) >= feature.minimumEffectiveLevel)
      .flatMap((feature) => {
      if (!feature.choiceCount) return [feature];
      const abilityBonus = feature.choiceCount.abilityModifier
        ? Math.floor(((abilities[feature.choiceCount.abilityModifier] ?? 10) - 10) / 2)
        : 0;
      const count = Math.max(
        feature.choiceCount.minimum ?? 0,
        Math.min(feature.choiceCount.maximum ?? 20, feature.choiceCount.base + abilityBonus),
      );
      return Array.from({ length: count }, (_, index) => ({
        ...feature,
        id: `${feature.id}-choice-${index + 1}`,
        name: `${feature.name} ${index + 1}`,
        choiceCount: undefined,
      }));
    }),
    [abilities, classLevelMap, inferredArchetypeFeatChoices, progression.features, retainedArchetypeFeatSlots],
  );
  const alternativeAllowsFeat = (feature: (typeof progression.features)[number], feat: (typeof feats)[number]) => {
    const featureClassId = "classId" in feature && typeof feature.classId === "string" ? feature.classId : characterClass.id;
    return archetypeFeatAlternatives.some((alternative) =>
      alternative.classId === featureClassId &&
      alternative.optionGroupId === feature.optionGroupId &&
      feature.level >= alternative.minimumLevel &&
      ((alternative.featChoiceIds ?? []).includes(feat.id) || (alternative.featChoiceTypes ?? []).includes(feat.type)),
    );
  };
  const unresolvedChoiceCount = selectableProgressionFeatures.filter(
    (feature) =>
      feature.level <= level &&
      feature.choiceRequired &&
      !selectedOptions[feature.id],
  ).length;
  const nextProgression = useMemo(() => {
    if (level >= 20) return null;
    const options = {
      intelligenceScore: intelligenceForSkillRanks,
      racialSkillBonusPerLevel: effectiveRacialTraits.some(
        (trait) => trait.id === "skilled",
      )
        ? 1
        : 0,
      bonusFeats: ancestryBonusFeats,
      selectedOptionIds: effectiveSelectedOptionIds,
    };
    const existingEntry = classLevels.some(
      (entry) => entry.classId === levelUpClassEntry.classId,
    );
    const nextClassLevels = existingEntry
      ? classLevels.map((entry) =>
          entry.classId === levelUpClassEntry.classId
            ? { ...entry, level: entry.level + 1 }
            : entry,
        )
      : [...classLevels, { classId: levelUpClassEntry.classId, level: 1 }];
    const nextClasses = existingEntry
      ? progressionClasses
      : [
          ...progressionClasses,
          classes.find((item) => item.id === levelUpClassEntry.classId)!,
        ].filter(Boolean);
    return nextClassLevels.length > 1
      ? multiclassProgression(nextClasses, nextClassLevels, options)
      : classProgression(characterClass, level + 1, options);
  }, [
    intelligenceForSkillRanks,
    ancestry,
    ancestryBonusFeats,
    characterClass,
    classLevels,
    effectiveSelectedOptionIds,
    level,
    levelUpClassEntry.classId,
    progressionClasses,
    selectedAlternateRacialTraitIds,
  ]);
  const willAbility = allSelectedArchetypes
    .map((archetype) => archetype.saveAbilityOverrides?.will)
    .find((ability): ability is AbilityName => Boolean(ability));
  const baseCombat = useMemo(() => {
    const base = characterCombatStats(characterClass, level, combatAbilities, combatSize);
    const willModifier = willAbility ? base.abilityModifiers[willAbility] : base.abilityModifiers.wisdom;
    const baseAttackBonus = spiritWarrior ? shamanClassLevel : additionalCharacterClasses.length ? progression.baseAttackBonus : base.baseAttackBonus;
    const babAdjustment = baseAttackBonus - base.baseAttackBonus;
    const baseWithManeuvers = {
      ...base,
      baseAttackBonus,
      combatManeuverBonus: base.combatManeuverBonus + babAdjustment,
      combatManeuverDefense: base.combatManeuverDefense + babAdjustment,
    };
    if (additionalCharacterClasses.length === 0) return willAbility
      ? { ...baseWithManeuvers, saves: { ...base.saves, will: base.saves.will - base.abilityModifiers.wisdom + willModifier } }
      : baseWithManeuvers;
    const saves = progression.saves;
    return {
      ...baseWithManeuvers,
      saves: {
        fortitude: saves.fortitude + base.abilityModifiers.constitution,
        reflex: saves.reflex + base.abilityModifiers.dexterity,
        will: saves.will + willModifier,
      },
      averageHitPoints: multiclassAverageHitPoints(
        progressionClasses,
        classLevels,
        base.abilityModifiers.constitution,
      ),
    };
  }, [
    combatAbilities,
    willAbility,
    additionalCharacterClasses.length,
    combatSize,
    characterClass,
    classLevels,
    level,
    progression.baseAttackBonus,
    progression.saves,
    progressionClasses,
    shamanClassLevel,
    spiritWarrior,
  ]);
  const weaponChoices = useMemo(
    () => selectedWeaponProficiencies(allSelectedArchetypes, selectableProgressionFeatures, optionGroups, selectedOptions),
    [allSelectedArchetypes, selectableProgressionFeatures, optionGroups, selectedOptions],
  );
  const kensaiWeapon = weaponChoices["magus-kensai-weapon-and-armor-proficiency-1-weapon"];
  const kensaiWeaponId = catalogueWeaponId(kensaiWeapon);
  const kensaiIntelligenceBonus = Math.max(0, baseCombat.abilityModifiers.intelligence);
  const iaijutsu = progression.features.some(({ id }) => id === "magus-kensai-iaijutsu-ex-7");
  const criticalPerfection = progression.features.some(({ id }) => id === "magus-kensai-critical-perfection-ex-9");
  const iaijutsuMaster = progression.features.some(({ id }) => id === "magus-kensai-iaijutsu-master-ex-19");
  const kensaiWeaponMastery = progression.features.some(({ id }) => id === "magus-kensai-weapon-mastery-ex-20");
  const fighterWeaponMastery = selectableProgressionFeatures.find(({ optionGroupId }) => optionGroupId === "fighter-mastered-weapons");
  const fighterMasteryOption = fighterWeaponMastery && optionGroups.find(({ id }) => id === fighterWeaponMastery.optionGroupId)?.options
    .find(({ id }) => id === selectedOptions[fighterWeaponMastery.id]);
  let fighterMasteredWeaponId: string | undefined;
  if (fighterWeaponMastery && fighterMasteryOption && (!fighterWeaponMastery.optionChoiceIds?.length || fighterWeaponMastery.optionChoiceIds.includes(fighterMasteryOption.id))) {
    const prefix = "fighter-mastery-";
    const weaponId = fighterMasteryOption.choice
      ? catalogueWeaponId(selectedOptions[fighterWeaponMastery.id + "-weapon"])
      : fighterMasteryOption.id.slice(prefix.length);
    if (weaponId && (!fighterWeaponMastery.optionChoiceIds?.length || fighterWeaponMastery.optionChoiceIds.includes(prefix + weaponId))) {
      fighterMasteredWeaponId = weaponId;
    }
  }
  const witchClassLevel = classLevelMap.witch ?? 0;
  const hasFetishMask = progression.features.some(({ id }) => id === fetishMaskFeatureId);
  const maskStatus = fetishMaskStatus(selectedOptions);
  const maskDestroyed = hasFetishMask && (maskStatus === "destroyed" || maskStatus === "ritual-ready");
  const maskWorn = hasFetishMask && maskStatus === "worn" && !gearMelded;
  const soulWalker = !witchPatronSuspension && progression.features.some(({ id }) => id === soulWalkerFeatureId)
    ? activeEffects.find(({ id }) => id === soulWalkerEffectId) : undefined;
  const soulWalkerActive = Boolean(soulWalker);
  const hasHerbLore = progression.features.some(({ id }) => id === "witch-herb-witch-herb-lore-ex-1");
  const hasWitchBondedItem = progression.features.some(({ id }) => id === witchBondedItemFeature);
  const hasProtectingVeil = progression.features.some(({ id }) => id === protectingVeilFeatureId);
  const hasVeilDelivery = progression.features.some(({ id }) => id === veilDeliveryFeatureId);
  const hasGhostwalk = progression.features.some(({ id }) => id === ghostwalkFeatureId);
  const hasDimensionalCommune = progression.features.some(({ id }) => id === dimensionalCommuneFeatureId);
  const hasSymbiosis = progression.features.some(({ id }) => id === symbiosisFeatureId);
  const poisonousFamiliar = progression.features.some(({ id }) => id === poisonousFamiliarFeatureId);
  const toxicBlood = progression.features.some(({ id }) => id === toxicBloodFeatureId) && !witchPatronSuspension;
  const symbiosisFamiliar = hasSymbiosis && !witchPatronSuspension ? selectedOptions["witch-familiar-1"] : undefined;
  const storedSymbiosis = selectedOptions[symbiosisFamiliarKey];
  const meldedFamiliar = Boolean(symbiosisFamiliar && storedSymbiosis === symbiosisFamiliar);
  useEffect(() => {
    if (!storedSymbiosis || meldedFamiliar || (hasSelectedArchetype && !archetypeCatalogueLoaded)) return;
    setSelectedOptions((options) => ({ ...options, [symbiosisFamiliarKey]: "" }));
  }, [archetypeCatalogueLoaded, hasSelectedArchetype, meldedFamiliar, storedSymbiosis]);
  const meldedMovement = symbiosisMovement(meldedFamiliar ? symbiosisFamiliar ?? "" : "", witchClassLevel);
  const activeSymbiosisFlight = activeEffects.find(({ id }) => id === symbiosisFlightId);
  const symbiosisMinutes = recordedDailyUses(selectedOptions[symbiosisFlightMinutesId]);
  useEffect(() => {
    if (!activeSymbiosisFlight || (meldedFamiliar && meldedMovement.fly !== undefined && witchClassLevel < 11)
      || (hasSelectedArchetype && !archetypeCatalogueLoaded)) return;
    setActiveEffects((effects) => effects.filter(({ id }) => id !== symbiosisFlightId));
  }, [activeSymbiosisFlight, archetypeCatalogueLoaded, hasSelectedArchetype, meldedFamiliar, meldedMovement.fly, witchClassLevel]);
  const hasRiverStride = progression.features.some(({ id }) => id === riverStrideFeatureId);
  const riverStrideFamiliar = Boolean(selectedOptions["witch-familiar-1"]);
  const hasCityRapport = progression.features.some(({ id }) => id === alleyCityFeatureId);
  const cityBonus = hasCityRapport ? alleyCityBonus(witchClassLevel, selectedOptions) : 0;
  const hasCoralFamiliar = progression.features.some(({ id }) => id === coralFamiliarFeatureId);
  const hasCoralWavesHexes = progression.features.some(({ id }) => id === coralWavesFeatureId);
  const hasCoralImmovability = progression.features.some(({ id }) => id === coralImmovabilityFeatureId);
  const coralImmovability = hasCoralImmovability && activeEffects.some(({ id }) => id === coralImmovabilityEffectId);
  const hasFogOfWar = progression.features.some(({ id }) => id === fogOfWarFeatureId);
  const veilWorn = selectedOptions[veilWornId] !== "no";
  const heldVeilCharge = activeEffects.find(({ id }) => id === veilChargeId);
  const hasCartomancerDeck = progression.features.some(({ id }) => id === cartomancerDeckFeature);
  const hasDeadlyDealer = progression.features.some(({ id }) => id === deadlyDealerFeature);
  const hasCardDelivery = progression.features.some(({ id }) => id === cartomancerDeliveryFeature);
  const missingDeckCards = Math.max(0, Math.min(deckCardCount, Math.trunc(Number(selectedOptions[deckMissingCardsId]) || 0)));
  const returningDeckCards = inFlightDeckCards(activeEffects);
  const heldCardCharge = activeEffects.find(({ id }) => id === cardChargeId);
  const hasWyrmHoard = progression.features.some(({ id }) => id === wyrmHoardFeature);
  const wyrmHoardRequired = 50 + 100 * Math.max(0, level - 1);
  const wyrmHoardValue = selectedOptions[wyrmHoardValueId] ?? "";
  const wyrmHoardFunded = Number(wyrmHoardValue) >= wyrmHoardRequired;
  const wyrmHoardRested = selectedOptions[wyrmHoardPreparedRestId] === "yes";
  const storedWyrmStudies = selectedOptions[wyrmStudyId];
  const wyrmStudies = useMemo(() => hasWyrmHoard ? readWyrmStudy(storedWyrmStudies) : [], [hasWyrmHoard, storedWyrmStudies]);
  const wyrmCopiedSpellIds = wyrmStudies.filter(({ result }) => result === "copied").map(({ spellId }) => spellId);
  const hasWinterWitchCantrips = progression.features.some(({ id }) => id === "witch-winter-witch-cantrips-1");
  const herbalRemedyCapacity = remedyCapacity(Math.floor((combatAbilities.intelligence - 10) / 2));
  useEffect(() => {
    if (hasHerbLore) setSelectedOptions((options) => storeRemedyInventory(options, remedyInventory(options, herbalRemedyCapacity)));
  }, [hasHerbLore, herbalRemedyCapacity]);
  const herbWitchCauldron = witchClassLevel >= 2 &&
    progression.features.some(({ id }) => id === "witch-herb-witch-hexes-2");
  const knownWitchHexes = useMemo(() => witchPatronSuspension ? [] : [
    ...progression.features.filter(({ id, optionGroupId }) => id.startsWith("witch-") && optionGroupId === "witch-hexes")
      .map(({ id }) => selectedOptions[id]),
    ...(specificPatron ? [specificPatron.hexId] : []),
    ...(herbWitchCauldron ? ["hex-cauldron"] : []),
  ], [herbWitchCauldron, progression.features, selectedOptions, specificPatron, witchPatronSuspension]);
  const witchHexSelection = useMemo(() => knownWitchHexes.filter((id) => !sealedHexes.includes(id)), [knownWitchHexes, sealedHexes]);
  const mountainWitchHexes = progression.features.some(({ id }) => id === "witch-mountain-witch-stone-spirit-hex-1");
  const mountainPassives = useMemo(() => spiritHexPassives(mountainWitchHexes ? witchHexSelection : [], witchClassLevel),
    [mountainWitchHexes, witchHexSelection, witchClassLevel]);
  const stoneStabilityActive = shamanPassives.stoneStability || guidePassives.stoneStability || mountainPassives.stoneStability;
  const witchCoven = witchHexSelection.includes("hex-coven");
  const coralFluidMagic = hasCoralWavesHexes && witchHexSelection.includes(fluidMagicHexId);
  const wavesHexSources = [
    { caster: "Shaman", classId: "shaman", ability: "wisdom", level: shamanClassLevel, deep: deepShaman, hexes: [...normalShamanHexIds, activeRitualHexId] },
    { caster: "Oracle", classId: "oracle", ability: "charisma", level: oracleClassLevel, deep: false, hexes: [guideHex] },
    { caster: "Witch", classId: "witch", ability: "intelligence", level: witchClassLevel, deep: false, hexes: hasCoralWavesHexes ? witchHexSelection : [] },
  ] as const;
  const wavesWaterSight = wavesHexSources.some(({ hexes }) => hexes.includes(waterSightHexId));
  const crashingWavesFor = (classId: string) => {
    const source = wavesHexSources.find((entry) => entry.classId === classId && entry.level > 0 && entry.hexes.includes(crashingWavesHexId));
    if (!source) return undefined;
    return crashingWavesCasting(source.level, source.caster === "Witch" ? witchHexIntelligence : combat.abilityModifiers[source.ability], (cast) => setCrashingCasts((current) => ({
      ...current, [classId]: { ...cast, sequence: (current[classId]?.sequence ?? 0) + 1 },
    })), source.classId === "witch" ? invocationBonuses.curiosity : 0);
  };
  const shamanCoven = normalShamanHexIds.has("hex-coven");
  const witchCovenBonus = witchCoven && !aidBlockedByPatron ? covenCasterLevelBonus(activeEffects, "Witch") : 0;
  const shamanCovenBonus = shamanCoven && !aidBlockedByPatron ? covenCasterLevelBonus(activeEffects, "Shaman") : 0;
  const casterLevelsForActions = useMemo(() => casterLevelBonus || witchCovenBonus || shamanCovenBonus
    ? Object.fromEntries(Object.entries(effectiveSpellcastingLevelMap).map(([id, value]) => [id, value > 0
      ? Math.max(0, value + casterLevelBonus + (id === "witch" ? witchCovenBonus : id === "shaman" ? shamanCovenBonus : 0)) : value]))
    : effectiveSpellcastingLevelMap, [casterLevelBonus, witchCovenBonus, shamanCovenBonus, effectiveSpellcastingLevelMap]);
  const spellCasterLevel = (casterClassId: string, spellcastingLevel: number) =>
    Math.max(0, concentrationCasterLevel(casterClassId, spellcastingLevel) + casterLevelBonus
    + (casterClassId === "witch" ? witchCovenBonus : casterClassId === "shaman" ? shamanCovenBonus : 0));
  const witchCauldron = witchHexSelection.includes("hex-cauldron");
  const cauldronActive = shamanPassives.cauldron || witchCauldron;
  const witchFlight = witchHexSelection.includes("hex-flight");
  const nailsHex = witchHexSelection.includes("hex-nails") || normalShamanHexIds.has("hex-nails");
  const nailsTrimmed = activeEffects.find(({ id }) => id === trimmedNailsId);
  const shamanHair = normalShamanHexIds.has("hex-prehensile-hair");
  const witchHair = witchHexSelection.includes("hex-prehensile-hair");
  const activeShamanHair = shamanHair ? activeEffects.find(({ id }) => id === prehensileHairEffectId("Shaman")) : undefined;
  const activeWitchHair = witchHair ? activeEffects.find(({ id }) => id === prehensileHairEffectId("Witch")) : undefined;
  const baseSelectedClassFeatIds = useMemo(
    () => [
      ...racialWeaponGrants.map(({ featId }) => featId),
      ...new Set([...shamanPassives.featIds, ...guidePassives.featIds, ...mountainPassives.featIds, ...(witchCauldron ? ["brew-potion"] : [])]),
      ...progression.features.flatMap((feature) =>
        [feature.grantedFeatId, ...(feature.grantedFeatIds ?? [])].filter((featId): featId is string => Boolean(featId)),
      ),
      ...selectedArchetypes.flatMap((archetype) => {
        const classLevel = classLevels.find((entry) => entry.classId === archetype.classId)?.level ?? 0;
        return inferArchetypeGrantedFeats(archetype, feats)
          .filter((grant) => grant.level <= classLevel)
          .map((grant) => grant.featId);
      }),
      ...Object.entries(selectedOptions).flatMap(([featureId, optionId]) => {
        if (featureId === secretFeatOptionId || pastPathfinderChoiceIds.includes(featureId)) return [];
        const feature = selectableProgressionFeatures.find((candidate) => candidate.id === featureId);
        const selectedFeat = feats.find((feat) => feat.id === optionId);
        if (feature && selectedFeat && (generatedFeatGroupIds.has(feature.optionGroupId ?? "") || alternativeAllowsFeat(feature, selectedFeat))) return [optionId];
        const option = optionGroups
          .flatMap((group) => group.options)
          .find((candidate) => candidate.id === optionId);
        return option?.featId ? [option.featId] : [];
      }),
    ],
    [archetypeFeatAlternatives, classLevels, selectableProgressionFeatures, progression.features, selectedArchetypes, selectedOptions, racialWeaponGrants, shamanPassives.featIds, guidePassives.featIds, mountainPassives.featIds, witchCauldron],
  );
  const selectedClassFeatChoiceEntries = useMemo(
    () => Object.entries(selectedOptions).flatMap(([featureId, optionId]) => {
      const feature = selectableProgressionFeatures.find((candidate) => candidate.id === featureId);
      const selectedOption = optionGroups.flatMap((group) => group.options).find((candidate) => candidate.id === optionId);
      const feat = feats.find((candidate) => candidate.id === optionId || candidate.id === selectedOption?.featId);
      if (!feature || !feat) return [];
      const permittedFeatChoice = generatedFeatGroupIds.has(feature.optionGroupId ?? "") || alternativeAllowsFeat(feature, feat) || selectedOption?.featId === feat.id;
      if (!permittedFeatChoice) return [];
      const choice = selectedOption?.choice ?? feat.choice;
      if (!choice) return [];
      const value = selectedOptions[`${featureId}-${choice.key}`];
      return value ? [[feat.id, value] as const] : [];
    }),
    [archetypeFeatAlternatives, selectableProgressionFeatures, selectedOptions],
  );
  const selectedClassFeatChoices = useMemo(() => Object.fromEntries(selectedClassFeatChoiceEntries), [selectedClassFeatChoiceEntries]);
  const ancestrySpellLikeAbilities = useMemo(() => racialSpellLikeAbilities([...effectiveRacialTraits, ...effectiveAlternateRacialTraits], {
    level,
    charisma: abilities.charisma,
    featIds: [...selectedFeatIds, ...baseSelectedClassFeatIds],
    enhancedGnomeMagicChoice: selectedFeatChoices["enhanced-gnome-magic"] ?? selectedClassFeatChoices["enhanced-gnome-magic"],
    heavenlyRadianceChoices: [
      ...selectedFeatIds.flatMap((id, index) => {
        if (id !== "heavenly-radiance") return [];
        const key = featChoiceKeyAtSlot(selectedFeatIds, index, true);
        return key && selectedFeatChoices[key] ? [selectedFeatChoices[key]] : [];
      }),
      ...selectedClassFeatChoiceEntries.filter(([id]) => id === "heavenly-radiance").map(([, choice]) => choice),
    ],
  }), [effectiveRacialTraits, effectiveAlternateRacialTraits, level, abilities.charisma, selectedFeatIds, baseSelectedClassFeatIds, selectedClassFeatChoiceEntries, selectedClassFeatChoices, selectedFeatChoices]);
  const activeTemporaryFeatIds = useMemo(
    () => [...new Set([...iounBonuses.featIds, ...activeEffects.flatMap((effect) => effect.grantedFeatIds ?? []), ...pastCombatFeats.map(({ feat }) => feat.id)])],
    [activeEffects, iounBonuses.featIds, pastCombatFeats],
  );
  const maneuverFeatIds = useMemo(
    () => new Set([...selectedFeatIds, ...baseSelectedClassFeatIds, ...activeTemporaryFeatIds]),
    [selectedFeatIds, baseSelectedClassFeatIds, activeTemporaryFeatIds],
  );
  const displayedSkills = useMemo(() => {
    const standardNames = new Set(skills.map((skill) => skill.name));
    const specialized = [...new Set([
      ...allSelectedArchetypes.flatMap((archetype) =>
        archetypeSkillBonusAdjustments(archetype).map((adjustment) => adjustment.skill),
      ),
      ...effectiveRacialTraits.flatMap((trait) => Object.keys(trait.skillBonuses ?? {})),
      ...(pastScrolls?.skills ?? []),
      ...(cauldronActive ? ["Craft (alchemy)"] : []),
      ...Object.keys(skillRanks).filter((name) => skillRanks[name] > 0),
    ])].flatMap((name) => {
      const ability = abilityForSpecializedSkill(name);
      return !standardNames.has(name as (typeof skills)[number]["name"]) && ability ? [{ name, ability }] : [];
    });
    return [...skills, ...specialized].sort((left, right) => left.name.localeCompare(right.name));
  }, [allSelectedArchetypes, effectiveRacialTraits, pastScrolls, cauldronActive, skillRanks]);
  const hasSharedSkill = spiritShaman?.features.some(({ id }) => id === "shaman-possessed-shaman-shared-skill-su-1") ?? false;
  const hasWanderingSkills = shamanClassLevel >= 6 &&
    (spiritShaman?.features.some(({ id }) => id === "shaman-possessed-shaman-wandering-skills-su-6") ?? false);
  const hasWanderingSkillSpirit = Boolean(selectedShamanSpirits.wandering);
  const possessedChoices = useMemo(() => hasSharedSkill
    ? possessedSkillChoices(displayedSkills, selectedOptions, hasWanderingSkills && hasWanderingSkillSpirit)
    : undefined, [displayedSkills, hasSharedSkill, hasWanderingSkillSpirit, hasWanderingSkills, selectedOptions]);
  const intrinsicSkillRanks = useMemo(() => {
    if (!possessedChoices) return skillRanks;
    const ranks = { ...skillRanks };
    for (const skill of [possessedChoices.first, possessedChoices.second, possessedChoices.wandering]) {
      if (skill) ranks[skill.name] = Math.max(shamanClassLevel, ranks[skill.name] ?? 0);
    }
    return ranks;
  }, [possessedChoices, shamanClassLevel, skillRanks]);
  const effectiveSkillRanks = useMemo(() => {
    const granted = iounTrainingStones.flatMap(({ owner, training }) => training?.wornForDay
      && (owner === "self" || sharesIounStones)
      && displayedSkills.some(({ name }) => name === training.skill) ? [training.skill] : []);
    if (!granted.length) return intrinsicSkillRanks;
    return { ...intrinsicSkillRanks, ...Object.fromEntries(granted.map((skill) =>
      [skill, Math.max(level, intrinsicSkillRanks[skill] ?? 0)])) };
  }, [displayedSkills, intrinsicSkillRanks, iounTrainingStones, level, sharesIounStones]);
  const shieldEquipped = useMemo(() => effectiveInventory.some(({ itemId, equipped }) => equipped
    && equipmentItems.some(({ id, category }) => id === itemId && category === "shield")), [effectiveInventory]);
  const selectedFeatBonuses = useMemo(
    () =>
      featBonuses(
        [...selectedFeatIds, ...baseSelectedClassFeatIds, ...activeTemporaryFeatIds],
        feats,
        { ...Object.fromEntries(pastCombatFeats.flatMap(({ feat, choice }) => choice ? [[feat.id, choice]] : [])), ...selectedFeatChoices, ...selectedClassFeatChoices },
        { level, skillRanks: effectiveSkillRanks, shieldEquipped, additionalWeaponChoices: {
          ...(kensaiWeapon ? { "weapon-focus": [kensaiWeapon] } : {}),
          ...Object.fromEntries(pastCombatFeats.filter(({ feat, choice }) => choice && feat.effects?.chosenWeapon).map(({ feat }) => [
            feat.id,
            [...(feat.id === "weapon-focus" && kensaiWeapon ? [kensaiWeapon] : []),
              ...pastCombatFeats.flatMap((entry) => entry.feat.id === feat.id && entry.choice ? [entry.choice] : [])],
          ])),
        } },
      ),
    [
      level,
      activeTemporaryFeatIds,
      pastCombatFeats,
      kensaiWeapon,
      baseSelectedClassFeatIds,
      selectedClassFeatChoices,
      selectedFeatChoices,
      selectedFeatIds,
      shieldEquipped,
      effectiveSkillRanks,
    ],
  );
  const selectedArchetypeInitiativeBonus = useMemo(
    () => archetypeInitiativeBonus(allSelectedArchetypes, classLevelMap),
    [allSelectedArchetypes, classLevelMap],
  );
  const selectedArchetypeSavingThrowBonuses = useMemo(
    () => archetypeSavingThrowBonuses(allSelectedArchetypes, classLevelMap, baseCombat.abilityModifiers),
    [allSelectedArchetypes, classLevelMap, baseCombat.abilityModifiers],
  );
  const bloodMorale = speakerForThePast && effectiveSelectedOptionIds.includes("speaker-revelation-blood-of-heroes")
    && activeEffects.some(({ id }) => id === speakerBloodOfHeroesId) ? bloodOfHeroesBonus(shamanClassLevel) : 0;
  const glimpseArmor = speakerForThePast && effectiveSelectedOptionIds.includes("speaker-revelation-momentary-glimpse")
    && activeEffects.some(({ id, startsAfterRounds }) => id === momentaryGlimpseArmorId && !startsAfterRounds);
  const selectedArchetypeSenses = useMemo(
    () => archetypeSenses(allSelectedArchetypes, classLevelMap),
    [allSelectedArchetypes, classLevelMap],
  );
  const drunkenRagerLevel = progression.features.some(({ id }) => id === "barbarian-drunken-rager-drunken-rage-ex-1")
    ? classLevelMap.barbarian ?? 0 : 0;
  const drunkenRageState = drunkenRagerLevel ? activeEffects.find(({ id }) => id === drunkenRageStateId)?.drunkenRage : undefined;
  const drunkenPoints = drunkenRageState?.points.length ?? 0;
  const drunkenReserve = drunkenRageState?.reserve.length ?? 0;
  const drunkenEvasion = drunkenRagerLevel >= 2 && drunkenPoints >= 1;
  const drunkenImprovedEvasion = drunkenRagerLevel >= 5 && drunkenPoints >= 2;
  const drunkenTolerance = drunkenPoints > 0 ? Math.floor(drunkenRagerLevel / 3) : 0;
  const armorCategory = useMemo(() => equippedArmorCategory(effectiveInventory), [effectiveInventory]);
  const shieldArmorClass = selectedFeatBonuses.shieldArmorClass;
  const shieldBonus = useMemo(() => equippedShieldBonus(effectiveInventory, undefined, shieldArmorClass), [effectiveInventory, shieldArmorClass]);
  const fighterArmorMastery = (armorCategory !== "none" || shieldBonus > 0) && progression.features.some(({ id }) => id === "armor-mastery-19");
  const armorMasteryDefense = fighterArmorMastery
    ? { kind: "damageReduction" as const, value: 5, qualifier: "—", source: "Fighter Armor Mastery" }
    : undefined;
  const towerShieldBonus = useMemo(() => equippedShieldBonus(effectiveInventory, "tower-shield", shieldArmorClass), [effectiveInventory, shieldArmorClass]);
  const selectedArchetypeArmorBenefits = useMemo(
    () => archetypeArmorConditionedBenefits(allSelectedArchetypes, classLevelMap, {
      armorCategory,
      shieldBonus,
      towerShieldBonus,
      selectedOptions,
    }),
    [allSelectedArchetypes, armorCategory, classLevelMap, selectedOptions, shieldBonus, towerShieldBonus],
  );
  const armorTraining = Math.max(selectedArchetypeArmorBenefits.armorTraining, ...progression.features
    .filter((feature) => feature.progressionKey === "armor-training")
    .map((feature) => Number(feature.scaling) || 0));
  const wornArmorWeightMultiplier = selectedArchetypeArmorBenefits.wornArmorWeightMultiplier;
  const towerShieldAttackPenalty = towerShieldBonus > 0 && !selectedArchetypeArmorBenefits.ignoresTowerShieldAttackPenalty ? -2 : 0;
  const selectedArchetypeDefenses = useMemo(
    () => [
      ...archetypeDefenses(allSelectedArchetypes, classLevelMap, selectedClassOptionIds).filter(({ sourceFeatureId }) =>
        !sourceFeatureId || (
          sourceFeatureId !== "monk-disciple-of-wholeness-hone-body-su-5"
          && sourceFeatureId !== "monk-disciple-of-wholeness-greater-hone-body-su-11"
          && sourceFeatureId !== "monk-student-of-stone-bones-of-stone-su-7"
          && !selectedArchetypeArmorBenefits.handledFeatureIds.includes(sourceFeatureId)
        )).map((defense) => defense.sourceFeatureId === fearlessKillerFeature && fearlessKiller
          ? { ...defense, condition: undefined } : defense),
      ...selectedArchetypeArmorBenefits.defenses,
      ...activeEffects.filter((effect) => effect.id === selfMistShroudId).map(
        (effect): ReturnType<typeof archetypeDefenses>[number] => ({
          kind: "concealment", qualifier: "concealment", value: mistShroudConcealment, base: mistShroudConcealment,
          label: effect.name, source: effect.name,
        }),
      ),
      ...activeEffects.filter((effect) => effect.target === "concealment").map(
        (effect): ReturnType<typeof archetypeDefenses>[number] => ({
          kind: "concealment", qualifier: "concealment", value: effect.bonus, base: effect.bonus,
          label: effect.name, source: effect.name,
        }),
      ),
    ],
    [activeEffects, allSelectedArchetypes, classLevelMap, selectedClassOptionIds, selectedArchetypeArmorBenefits.defenses, selectedArchetypeArmorBenefits.handledFeatureIds, fearlessKiller, fearlessKillerFeature],
  );
  const uncannyDodge = progression.features.some(({ name }) => /^Uncanny Dodge(?: \(Ex\))?$/.test(name))
    || selectedArchetypeDefenses.some(({ kind, condition }) => kind === "uncannyDodge" && !condition);
  const otherworldlyResilience = selectedArchetypeDefenses.filter(({ sourceFeatureId }) => sourceFeatureId === otherworldlyResilienceId);
  const resilienceDr = otherworldlyResilience.find(({ kind }) => kind === "damageReduction")?.value ?? 0;
  const madDogDamageReduction = selectedArchetypeDefenses.find(({ sourceFeatureId }) =>
    sourceFeatureId === "barbarian-mad-dog-damage-reduction-ex-10")?.value ?? 0;
  const invulnerabilityReduction = selectedArchetypeDefenses.find(({ sourceFeatureId }) =>
    sourceFeatureId === "invulnerable-rager-invulnerability-2")?.value ?? 0;
  const baseBarbarianDamageReduction = Math.max(madDogDamageReduction, barbarianFeatures?.filter(({ progressionKey, level }) =>
    progressionKey === "damage-reduction" && level <= barbarianLevel).length ?? 0);
  const barbarianDamageReduction = baseBarbarianDamageReduction > 0
    ? baseBarbarianDamageReduction + increasedRageReduction : 0;
  const resilienceEnergy = resilienceDr > 0 ? {
    cold: otherworldlyResilience.find(({ qualifier }) => qualifier === "cold")?.value ?? 0,
    electricity: otherworldlyResilience.find(({ qualifier }) => qualifier === "electricity")?.value ?? 0,
  } : undefined;
  const selectedArchetypeSkillCheckRules = useMemo(
    () => archetypeSkillCheckRules(allSelectedArchetypes, classLevelMap),
    [allSelectedArchetypes, classLevelMap],
  );
  const equipmentLoad = useMemo(
    () => {
      if (gearMelded) return "light";
      const carried = heldAncestralWeapon ? [...inventory, { itemId: heldAncestralWeapon.id, equipped: true, quantity: 1 }] : inventory;
      return equipmentEncumbrance(abilities.strength, carried, ancestry.size, wornArmorWeightMultiplier).load;
    },
    [abilities.strength, ancestry.size, gearMelded, heldAncestralWeapon, inventory, wornArmorWeightMultiplier],
  );
  const classArmor = useMemo(
    () => characterArmorProficiencies(progressionClasses, allSelectedArchetypes, progression.features, classLevelMap, effectiveSelectedOptionIds),
    [allSelectedArchetypes, classLevelMap, effectiveSelectedOptionIds, progression.features, progressionClasses],
  );
  const classArmorProficiencies = useMemo(
    () => armorProficienciesWithFeats(classArmor.proficient, baseSelectedClassFeatIds),
    [classArmor.proficient, baseSelectedClassFeatIds],
  );
  const grantedArmorFeatIds = useMemo(
    () => armorProficiencyFeatIds(classArmorProficiencies),
    [classArmorProficiencies],
  );
  const armorProficiencies = useMemo(
    () => classArmor.complete ? armorProficienciesWithFeats(classArmorProficiencies, [...selectedFeatIds, ...activeTemporaryFeatIds]) : undefined,
    [activeTemporaryFeatIds, classArmor.complete, classArmorProficiencies, selectedFeatIds],
  );
  const hasTowerShieldSpecialistFeat = selectedFeatIds.includes("tower-shield-specialist")
    || baseSelectedClassFeatIds.includes("tower-shield-specialist") || activeTemporaryFeatIds.includes("tower-shield-specialist");
  const armorLimits = useMemo(
    () => {
      const limits = equipmentArmorLimits(effectiveInventory, equipmentLoad, { armorTraining, proficiencies: armorProficiencies, hasTowerShieldSpecialistFeat });
      return ironBodyActive ? { ...limits, armorCheckPenalty: Math.min(-6, limits.armorCheckPenalty) } : limits;
    },
    [armorProficiencies, armorTraining, effectiveInventory, equipmentLoad, hasTowerShieldSpecialistFeat, ironBodyActive],
  );
  const equipmentAttackPenalty = towerShieldAttackPenalty + armorLimits.nonproficiencyAttackPenalty;
  const gracefulGrapplerImprovement = progression.features.some(({ id }) => id === "monk-tetori-graceful-grappler-ex-4");
  const penalizedWhilePinned = pinned && stranglerLevel < 9;
  const savageLeapFlatFooted = !uncannyDodge && !foresightActive && activeEffects.some(({ id }) => id === savageLeapFlatFootedId);
  const deniedDexterityToAc = animistConditions.deniesDexterity || penalizedWhilePinned || savageLeapFlatFooted || (pinning && !gracefulGrapplerImprovement && stranglerLevel < 2);
  const crowdControlDodge = deniedDexterityToAc || immobilizedOrHelpless ? 0 : crowdControlAttackBonus;
  const foresightInsight = foresightActive && !deniedDexterityToAc ? 2 : 0;
  const armorInsightBonus = Math.max(iounBonuses.armorClassInsight, glimpseArmor ? 2 : 0, foresightInsight);
  const furyBonus = selfFuryBonus(activeEffects);
  const selectedArchetypeCombatBonuses = useMemo(
    () => archetypeCombatBonuses(allSelectedArchetypes, classLevelMap, [
      ...(bloodMorale ? [
        { target: "attackRolls" as const, bonusType: "morale", bonus: bloodMorale },
        { target: "damageRolls" as const, bonusType: "morale", bonus: bloodMorale },
      ] : []),
      ...(armorInsightBonus ? [{ target: "armorClass" as const, bonusType: "insight", bonus: armorInsightBonus }] : []),
      ...(iounCompetence ? [{ target: "attackRolls" as const, bonusType: "competence", bonus: iounCompetence }] : []),
      ...(furyBonus ? [{ target: "attackRolls" as const, bonusType: "morale", bonus: furyBonus }] : []),
    ]),
    [allSelectedArchetypes, classLevelMap, bloodMorale, armorInsightBonus, iounCompetence, furyBonus],
  );
  const kensaiCannyDefense = !deniedDexterityToAc && kensaiWeaponId && inventory.some((entry) => entry.equipped && entry.itemId === kensaiWeaponId)
    && !shieldEquipped && (armorCategory === "none" || armorCategory === "light")
    ? Math.max(0, Math.min(baseCombat.abilityModifiers.intelligence, classLevelMap.magus ?? 0))
    : 0;
  const monkClass = progressionClasses.find(({ id }) => id === "monk");
  const monkClassLevel = classLevelMap.monk ?? 0;
  const stunningFistMaximum = monkClassLevel + Math.floor((level - monkClassLevel) / 4);
  const shaitanStyle = isStudentOfStone && maneuverFeatIds.has("shaitan-style");
  const shaitanSkin = isStudentOfStone && maneuverFeatIds.has("shaitan-skin");
  const shaitanEarthblast = isStudentOfStone && maneuverFeatIds.has("shaitan-earthblast");
  const elementalFistMaximum = isStudentOfStone && maneuverFeatIds.has("elemental-fist")
    ? stunningFistMaximum + Number(shaitanStyle) + Number(shaitanSkin) : 0;
  const elementalFistAcidOnly = isStudentOfStone && progression.features.some((feature) =>
    feature.id.startsWith("monk-monk-bonus-feat-") && selectedOptions[feature.id] === "elemental-fist");
  const stunningFistMonkLevel = progression.features.some(({ id }) => id === "monk-stunning-fist-1") ? monkClassLevel : 0;
  const palmAbility = progression.features.some(({ id }) => id === "monk-monk-of-the-mantis-disabling-palm-su-15")
    ? { name: "Disabling Palm", outcome: "choice" as const }
    : progression.features.some(({ id }) => id === "monk-softstrike-monk-incapacitating-palm-su-15")
      ? { name: "Incapacitating Palm", outcome: "unconscious" as const }
      : progression.features.some(({ id }) => id === "monk-quivering-palm-15")
        ? { name: "Quivering Palm", outcome: "lethal" as const }
        : undefined;
  const debilitatingBlowsLevel = progression.features.some(({ id }) => id === "monk-monk-of-the-mantis-debilitating-blows-ex-7") ? monkClassLevel : 0;
  const monkBabAdjustment = monkClass && monkClassLevel > 0 ? monkClassLevel - classBaseAttackBonus(monkClass, monkClassLevel) : 0;
  const hasMonkFlurry = progression.features.some(({ id }) => id === "monk-flurry-of-blows-1");
  const pressuringStrikesDice = progression.features.some(({ id }) => id === "monk-monk-of-the-mantis-pressuring-strikes-ex-2")
    ? 1 + Math.floor((monkClassLevel - 2) / 4) : undefined;
  const windstepPunchLevel = progression.features.some(({ id }) => id === "monk-windstep-master-hurricane-punch-ex-1") ? monkClassLevel : 0;
  const hasWindStep = progression.features.some(({ id }) => id === "monk-windstep-master-wind-step-su-4");
  const hasWindStepKi = progression.features.some(({ id }) => id === "monk-windstep-master-swift-ki-su-4");
  const soheiLightArmorFlurry = progression.features.some(({ id }) => id === "monk-sohei-weapon-and-armor-proficiency-1");
  const flurryEquipmentRestriction = (armorCategory !== "none" && !(armorCategory === "light" && soheiLightArmorFlurry))
    || shieldEquipped || equipmentLoad !== "light";
  const hasCoreMonkKi = progression.features.some(({ id }) => id === "monk-ki-pool-4");
  const hasHealingKi = progression.features.some(({ id }) => id === "monk-disciple-of-wholeness-healing-ki-su-4");
  const hasHoneBody = progression.features.some(({ id }) => id === "monk-disciple-of-wholeness-hone-body-su-5");
  const hasGreaterHoneBody = progression.features.some(({ id }) => id === "monk-disciple-of-wholeness-greater-hone-body-su-11");
  const hasHoneSoul = progression.features.some(({ id }) => id === "monk-disciple-of-wholeness-hone-soul-su-13");
  const hasSpiritSense = progression.features.some(({ id }) => id === "monk-soul-shepherd-spirit-sense-su-12");
  const hasSoulJudgment = progression.features.some(({ id }) => id === "monk-soul-shepherd-yamaraj-s-judgment-sp-15");
  const spiritSenseActive = hasSpiritSense && activeEffects.some(({ id }) => id === spiritSenseEffectId);
  const animistSpiritWorld = progression.features.some(({ id }) => id === "shaman-animist-contact-with-the-spirit-world-su-12")
    && activeEffects.some(({ id }) => id.startsWith("animist-spirit-contact-self-"));
  const animistEtherealness = progression.features.some(({ id }) => id === "shaman-animist-etherealness-sp-18");
  const animistSpiritShaman = progression.features.some(({ id }) => id === "shaman-animist-spirit-shaman-sp-20");
  const travelUnavailable = (effect: ActiveEffect) => {
    const spell = planarTravelSpell(effect);
    return spell === "etherealness" ? !animistEtherealness : Boolean(spell && !animistSpiritShaman);
  };
  const planarTravel = activeEffects.find((effect) => planarTravelSpell(effect) && !travelUnavailable(effect));
  const etherealTravel = Boolean(planarTravel && isEtherealTravel(planarTravel));
  useEffect(() => {
    if (!archetypeCatalogueLoaded || !activeEffects.some(travelUnavailable)) return;
    setActiveEffects((current) => current.filter((effect) => !travelUnavailable(effect)));
  }, [activeEffects, animistEtherealness, animistSpiritShaman, archetypeCatalogueLoaded]);
  const honeBodyPassive = !hasAbilityDamage && (currentHitPoints ?? baseCombat.averageHitPoints) >= baseCombat.averageHitPoints;
  const honeBodyDiseaseWard = activeEffects.some(({ id, target }) => id === honeBodyWardIds.disease && target === "self");
  const honeBodyPoisonWard = activeEffects.some(({ id, target }) => id === honeBodyWardIds.poison && target === "self");
  const hasFlurryKi = hasCoreMonkKi || hasWindStepKi ||
    progression.features.some(({ id }) => id === "monk-hamatulatsu-master-ki-pool-su-1");
  const monkManeuverTraining = progression.features.some(({ id }) => id === "monk-maneuver-training-3") ? monkBabAdjustment : 0;
  const gracefulGrappler = progression.features.some(({ id }) => id === "monk-tetori-graceful-grappler-ex-1");
  const breakFree = progression.features.some(({ id }) => id === "monk-tetori-break-free-ex-5") ? monkClassLevel : 0;
  const monkDefense = (armorCategory === "none" && !shieldEquipped && equipmentLoad === "light"
    && progression.features.some(({ id }) => id === "monk-ac-bonus-4"))
    ? Math.max(0, baseCombat.abilityModifiers.wisdom) + Math.floor(monkClassLevel / 4) : 0;
  const brawlerDefense = ((armorCategory === "none" || armorCategory === "light") && equipmentLoad === "light"
    && progression.features.some(({ id }) => id === "brawler-ac-bonus-4"))
    ? [4, 9, 13, 18].filter((milestone) => (classLevelMap.brawler ?? 0) >= milestone).length : 0;
  const monkArmorBonus = immobilizedOrHelpless || animistConditions.paralyzed ? 0 : monkDefense;
  const kiDodgeBonus = !deniedDexterityToAc && !immobilizedOrHelpless && activeEffects.some(({ id }) => id === monkKiDodgeId) ? 4 : 0;
  // Haste's dodge bonus is lost when Dexterity to AC is denied; an armor cap does not deny it.
  const hasteActive = activeEffects.some(({ id, roundsRemaining }) => id === hasteAttackEffectId && roundsRemaining > 0);
  const hasteDodgeBonus = !deniedDexterityToAc && hasteActive ? 1 : 0;
  const kiSpeedBonus = activeEffects.some(({ id }) => id === monkKiSpeedId) ? 20 : 0;
  const brawlerArmorBonus = immobilizedOrHelpless || deniedDexterityToAc ? 0 : brawlerDefense;
  const grappleAttackPenalty = grappled && !gracefulGrapplerImprovement ? -2 : 0;
  const tenetPenalty = activeEffects.some(({ id }) => id === tenetOfLifeEffectId) ? -2 : 0;
  const incorporealDeflection = soulWalkerActive ? Math.max(1, baseCombat.abilityModifiers.charisma) : undefined;
  const hasScarshield = progression.features.some(({ id }) => id === scarshieldFeatureId);
  const scarshield = hasScarshield ? activeEffects.find(({ id, roundsRemaining }) => id === scarshieldEffectId && roundsRemaining > 0) : undefined;
  const scarshieldArmor = scarshield ? scarshieldEnhancement(classLevelMap.witch ?? 0) : 0;
  useEffect(() => {
    if (archetypeCatalogueLoaded && !hasScarshield && activeEffects.some(({ id }) => id === scarshieldEffectId)) {
      setActiveEffects((effects) => effects.filter(({ id }) => id !== scarshieldEffectId));
    }
  }, [activeEffects, archetypeCatalogueLoaded, hasScarshield]);
  const equipmentBonuses = useMemo(() => equipmentCombatBonuses(effectiveInventory, shieldArmorClass, speakerSpiritArmor, incorporealDeflection, scarshieldArmor),
    [effectiveInventory, shieldArmorClass, speakerSpiritArmor, incorporealDeflection, scarshieldArmor]);
  const formNaturalArmor = soulWalkerActive ? 0 : formArmor;
  const combat = useMemo(() => {
    const heavensSaveBonus = heavensManifestation ? Math.max(0, baseCombat.abilityModifiers.wisdom) : 0;
    const agileManeuverAdjustment = combatManeuverAbilityModifier(baseCombat.abilityModifiers, combatSize, maneuverFeatIds.has("agile-maneuvers"))
      - combatManeuverAbilityModifier(baseCombat.abilityModifiers, combatSize);
    const defensiveTrainingAdjustment = maneuverFeatIds.has("defensive-combat-training") ? level - baseCombat.baseAttackBonus : 0;
    const armorClassPenalties = activeEffects.filter((effect) => effect.target === "armorClass" && effect.bonus < 0)
      .reduce((total, effect) => total + effect.bonus, 0);
    const dexterityReduction = Math.max(0, baseCombat.abilityModifiers.dexterity - (armorLimits.maximumDexterityBonus ?? Infinity));
    const pinnedArmorPenalty = penalizedWhilePinned ? 4 : 0;
    const lostDexterityToAc = deniedDexterityToAc ? Math.max(0, baseCombat.abilityModifiers.dexterity - dexterityReduction) : 0;
    const lostDodgeFromFeats = deniedDexterityToAc ? selectedFeatBonuses.combatManeuverDefense.normal - selectedFeatBonuses.combatManeuverDefense.flatFooted : 0;
    const maneuverDefense = baseCombat.combatManeuverDefense + armorInsightBonus
      + selectedArchetypeCombatBonuses.combatManeuverDefense + equipmentBonuses.combatManeuverDefense
      + defensiveTrainingAdjustment + armorClassPenalties + monkArmorBonus - pinnedArmorPenalty + animistConditions.armorPenalty - spiritNegativeLevels - rageArmorPenalty;
    const activeBonus = (target: ActiveEffect["target"]) =>
      activeEffects
        .filter((effect) => effect.target === target)
        .reduce((total, effect) => total + effect.bonus, 0);
    return {
      ...baseCombat,
      initiative:
        baseCombat.initiative +
        selectedTraitBonuses.initiative +
        selectedFeatBonuses.initiative +
        selectedArchetypeInitiativeBonus + cityBonus + swampHomeBonus +
        (iaijutsu ? kensaiIntelligenceBonus : 0) +
        (fearsomeBloodlust ? baseCombat.abilityModifiers.charisma : 0) +
        oracleCurse.initiative +
        activeBonus("initiative") + tenetPenalty + animistConditions.initiativePenalty + iounCompetence,
      saves: {
        fortitude:
          baseCombat.saves.fortitude +
          selectedTraitBonuses.saves.fortitude +
          selectedFeatBonuses.saves.fortitude +
          selectedArchetypeSavingThrowBonuses.fortitude +
          Math.max(equipmentBonuses.saves.fortitude, invocationBonuses.resistance) + iounCompetence +
          activeBonus("fortitude") + tenetPenalty + heavensSaveBonus + animistConditions.checkPenalty + brightLightSavingThrowPenalty,
        reflex:
          baseCombat.saves.reflex +
          selectedTraitBonuses.saves.reflex +
          selectedFeatBonuses.saves.reflex +
          selectedArchetypeSavingThrowBonuses.reflex +
          Math.max(equipmentBonuses.saves.reflex, invocationBonuses.resistance) + iounCompetence +
          activeBonus("reflex") + tenetPenalty + hasteDodgeBonus + heavensSaveBonus + foresightInsight + animistConditions.checkPenalty + brightLightSavingThrowPenalty,
        will:
          baseCombat.saves.will +
          selectedTraitBonuses.saves.will +
          selectedFeatBonuses.saves.will +
          selectedArchetypeSavingThrowBonuses.will +
          Math.max(equipmentBonuses.saves.will, invocationBonuses.resistance) + iounCompetence +
          activeBonus("will") + rageWillBonus + tenetPenalty + (willAbility && willAbility !== "wisdom" ? heavensSaveBonus : 0) + animistConditions.checkPenalty + brightLightSavingThrowPenalty,
      },
      armorClass: {
        normal:
          baseCombat.armorClass.normal + formNaturalArmor +
          selectedArchetypeCombatBonuses.armorClass.normal +
          selectedArchetypeArmorBenefits.armorClass.normal +
          equipmentBonuses.armorClass.normal +
          selectedFeatBonuses.armorClass.normal +
          kensaiCannyDefense + monkArmorBonus + brawlerArmorBonus + kiDodgeBonus + hasteDodgeBonus +
          activeBonus("armorClass") - dexterityReduction - lostDexterityToAc - lostDodgeFromFeats - pinnedArmorPenalty + animistConditions.armorPenalty - rageArmorPenalty
          + crowdControlDodge,
        touch:
          baseCombat.armorClass.touch +
          selectedArchetypeCombatBonuses.armorClass.touch +
          selectedArchetypeArmorBenefits.armorClass.touch +
          equipmentBonuses.armorClass.touch +
          selectedFeatBonuses.armorClass.touch +
          kensaiCannyDefense + monkArmorBonus + brawlerArmorBonus + kiDodgeBonus + hasteDodgeBonus +
          activeBonus("armorClass") - dexterityReduction - lostDexterityToAc - lostDodgeFromFeats - pinnedArmorPenalty + animistConditions.armorPenalty - rageArmorPenalty
          + crowdControlDodge,
        flatFooted:
          baseCombat.armorClass.flatFooted + formNaturalArmor +
          selectedArchetypeCombatBonuses.armorClass.flatFooted +
          selectedArchetypeArmorBenefits.armorClass.flatFooted +
          equipmentBonuses.armorClass.flatFooted +
          selectedFeatBonuses.armorClass.flatFooted + monkArmorBonus +
          activeBonus("armorClass") - pinnedArmorPenalty + animistConditions.armorPenalty - rageArmorPenalty,
      },
      averageHitPoints: Math.max(0, baseCombat.averageHitPoints + selectedFeatBonuses.hitPoints + favoredClassHitPoints - spiritHpPenalty),
      combatManeuverBonus:
        baseCombat.combatManeuverBonus +
        selectedArchetypeCombatBonuses.combatManeuverBonus + agileManeuverAdjustment + monkManeuverTraining + grappleAttackPenalty + tenetPenalty
        + animistConditions.checkPenalty + brightLightAttackPenalty + crowdControlAttackBonus,
      combatManeuverDefense: maneuverDefense + kensaiCannyDefense + brawlerArmorBonus + kiDodgeBonus + hasteDodgeBonus
        + selectedFeatBonuses.combatManeuverDefense.normal - lostDodgeFromFeats + crowdControlDodge
        - (animistConditions.deniesDexterity || penalizedWhilePinned || savageLeapFlatFooted ? Math.max(0, baseCombat.abilityModifiers.dexterity) : 0),
      flatFootedManeuverDefense: maneuverDefense - Math.max(0, baseCombat.abilityModifiers.dexterity)
        + selectedFeatBonuses.combatManeuverDefense.flatFooted,
    };
  }, [
    activeEffects,
    animistConditions,
    rageWillBonus,
    rageArmorPenalty,
    tenetPenalty,
    heavensManifestation,
    iounCompetence,
    willAbility,
    armorLimits.maximumDexterityBonus,
    combatSize,
    formNaturalArmor,
    armorInsightBonus,
    foresightInsight,
    equipmentBonuses,
    invocationBonuses.resistance,
    baseCombat,
    favoredClassHitPoints,
    spiritHpPenalty,
    spiritNegativeLevels,
    brawlerArmorBonus,
    monkArmorBonus,
    kiDodgeBonus,
    hasteDodgeBonus,
    brightLightAttackPenalty,
    brightLightSavingThrowPenalty,
    crowdControlAttackBonus,
    crowdControlDodge,
    grappleAttackPenalty,
    deniedDexterityToAc,
    penalizedWhilePinned,
    savageLeapFlatFooted,
    iaijutsu,
    kensaiCannyDefense,
    kensaiIntelligenceBonus,
    fearsomeBloodlust,
    level,
    maneuverFeatIds,
    monkManeuverTraining,
    oracleCurse.initiative,
    selectedArchetypeInitiativeBonus,
    cityBonus,
    swampHomeBonus,
    selectedArchetypeArmorBenefits.armorClass,
    selectedArchetypeCombatBonuses,
    selectedArchetypeSavingThrowBonuses,
    selectedFeatBonuses,
    selectedTraitBonuses,
  ]);
  const conditionalArchetypeSaves = useMemo(
    () => archetypeConditionalSavingThrowBonuses(allSelectedArchetypes, classLevelMap, combat.abilityModifiers),
    [allSelectedArchetypes, classLevelMap, combat.abilityModifiers],
  );
  const embeddedStoneLimit = Math.max(0, combat.abilityModifiers.charisma);
  useEffect(() => {
    if (!latentFacets || !hasCrystalAnimal) return;
    if (!crystalStones.some(({ position }) => position === "embedded")) return;
    const embeddedCount = crystalStones.filter(({ position }) => position === "embedded").length;
    if (!crystalAnimalUnavailable && embeddedCount <= embeddedStoneLimit) return;
    setSelectedOptions((current) => {
      let embedded = 0;
      const stones = readCompanionIounStones(current[crystalIounStonesId]).map((stone) => {
        if (stone.position !== "embedded") return stone;
        if (crystalAnimalUnavailable) return { ...stone, position: "dropped" };
        embedded += 1;
        return embedded > embeddedStoneLimit ? { ...stone, position: "orbiting" } : stone;
      });
      return { ...current, [crystalIounStonesId]: JSON.stringify(stones) };
    });
  }, [crystalAnimalUnavailable, crystalStones, embeddedStoneLimit, hasCrystalAnimal, latentFacets]);
  const monkFastMovement = !flurryEquipmentRestriction && armorCategory === "none"
    && progression.features.some(({ id }) => id === "monk-fast-movement-3")
    ? 10 * Math.floor(monkClassLevel / 3) : 0;
  const hasBranchRunner = progression.features.some(({ id }) => id === "monk-treetop-monk-branch-runner-ex-3");
  const hasWoodAffinity = progression.features.some(({ id }) => id === "monk-treetop-monk-wood-affinity-su-5");
  const hasTreetopFreedom = progression.features.some(({ id }) => id === treetopFreedomFeatureId);
  const hardAsStone = progression.features.some(({ id }) => id === "monk-student-of-stone-hard-as-stone-ex-2");
  const strengthOfStone = progression.features.some(({ id }) => id === "monk-student-of-stone-strength-of-stone-ex-3");
  const groundedStone = strengthOfStone && stoneGrounded;
  const bonesOfStone = progression.features.some(({ id }) => id === "monk-student-of-stone-bones-of-stone-su-7");
  const bodyOfStone = progression.features.some(({ id }) => id === "monk-student-of-stone-body-of-stone-ex-9");
  const soulOfStoneRange = progression.features.some(({ id }) => id === "monk-student-of-stone-soul-of-stone-su-12")
    ? monkClassLevel >= 16 ? 30 : 15 : 0;
  const stoneSelf = progression.features.some(({ id }) => id === "monk-student-of-stone-stone-self-20");
  const tremorsense = Math.max(stoneSelf ? 20 : 0, activeEffects.some(({ id }) => id === soulOfStoneId) ? soulOfStoneRange : 0);
  const stoneFortification = bodyOfStone ? Math.max(25, ...selectedArchetypeArmorBenefits.defenses.filter(({ kind }) => kind === "fortification").map(({ value }) => value)) : 0;
  const racialAcidResistance = ancestryEnergyDefenses.find(({ qualifier }) => qualifier === "acid")?.value ?? 0;
  const shaitanAcidResistance = shaitanStyle && shaitanSkin && !deniedDexterityToAc && !immobilizedOrHelpless
    && activeEffects.some(({ id }) => id === shaitanStyleId)
    ? Math.max(0, combat.baseAttackBonus + monkBabAdjustment)
    : 0;
  const improvedAcidResistance = shaitanAcidResistance > racialAcidResistance;
  const deepEnvironment = selectedOptions["shaman-deep-environment"] ?? "dry";
  const deepSubmerged = deepShaman && deepEnvironment === "submerged";
  const deepImpact = deepSubmerged && shamanClassLevel >= 11;
  const deepWaveLevelBonus = deepShaman && (normalShamanHexIds.has(crashingWavesHexId) || activeRitualHexId === crashingWavesHexId)
    ? shamanClassLevel >= 8 ? 2 : 1 : 0;
  const greaterSpirits = greaterSpiritPowers({
    shaman: selectedShamanSpirits, shamanLevel: shamanClassLevel, deepShaman, deepSubmerged, deepWaveLevelBonus,
    oracleSpirit: guideSpirit, oracleLevel: oracleClassLevel, wisdomModifier: combat.abilityModifiers.wisdom,
  });
  const spiritTouches = spiritTouchPowers(selectedShamanSpirits, shamanClassLevel, guideSpirit, oracleClassLevel, combat.abilityModifiers.charisma,
    deepShaman ? { submerged: deepSubmerged, levelBonus: deepWaveLevelBonus, wisdomModifier: combat.abilityModifiers.wisdom } : undefined);
  const spiritDamageReduction = (bypass: string) => Math.max(0, ...greaterSpirits.defenses
    .filter(({ kind, qualifier }) => kind === "damageReduction" && qualifier === bypass)
    .map(({ value }) => value));
  const incomingEnergyResistances: IncomingEnergyResistances = { ...resilienceEnergy };
  const incomingEnergyImmunities = resistEnergyTypes.filter((energy) =>
    (energy === "acid" && brineDragon?.acidImmune) ||
    selectedArchetypeDefenses.some(({ kind, qualifier, condition }) => !condition && kind === "immunity" && qualifier === energy));
  for (const energy of resistEnergyTypes) {
    const resistance = Math.max(0,
      flowerForm?.resistedElements.includes(energy) ? 20 : 0,
      ...ancestryEnergyDefenses.filter(({ qualifier }) => qualifier === energy).map(({ value }) => value),
      ...greaterSpirits.defenses.filter(({ kind, qualifier }) => kind === "energyResistance" && qualifier === energy).map(({ value }) => value),
      ...selectedArchetypeDefenses.filter(({ kind, qualifier, condition }) => !condition && kind === "energyResistance" && qualifier === energy).map(({ value }) => value));
    if (resistance) incomingEnergyResistances[energy] = Math.max(incomingEnergyResistances[energy] ?? 0, resistance);
  }
  if (brineDragon && !brineDragon.acidImmune) incomingEnergyResistances.acid = Math.max(20, incomingEnergyResistances.acid ?? 0);
  if (isStudentOfStone) {
    incomingEnergyResistances.acid = Math.max(incomingEnergyResistances.acid ?? 0, shaitanAcidResistance);
  }
  const resistEnergy = activeResistEnergy(activeEffects);
  for (const energy of resistEnergyTypes) {
    const value = resistEnergy[energy];
    if (value) incomingEnergyResistances[energy] = Math.max(incomingEnergyResistances[energy] ?? 0, value);
  }
  const magicDamageReduction = Math.max(brineDragon?.dr ?? 0, ...selectedArchetypeDefenses
    .filter(({ kind, qualifier, condition }) => !condition && kind === "damageReduction" && qualifier === "magic")
    .map(({ value }) => value));
  const jungleTerrains = optionGroups.find(({ id }) => id === "ranger-favored-terrains")?.options ?? [];
  const jungleTerrain = jungleTerrains.find(({ id }) => id === selectedOptions[jungleTerrainOptionId])?.id ?? "";
  const junglePlane = selectedOptions[junglePlaneOptionId] ?? "";
  const inJungleHome = Boolean(jungleTerrain && (jungleTerrain !== "ranger-terrain-planes" || junglePlane.trim())
    && selectedOptions[jungleHomeOptionId] === "yes");
  const jungleDamageReduction = progression.features.some(({ id }) => id === "barbarian-jungle-rager-damage-reduction-ex-8")
    ? Math.max(0, Math.floor((barbarianLevel - 5) / 3)) + increasedRageReduction : 0;
  const hasPlanarOracleCapstone = progression.features.some(({ id }) => id === "oracle-planar-oracle-final-revelation-20");
  const associatedPlane = optionGroups.find(({ id }) => id === "planar-oracle-planes")?.options
    .find(({ id }) => id === selectedOptions["oracle-planar-oracle-associated-plane-1"]);
  const onAssociatedPlane = Boolean(associatedPlane && selectedOptions["oracle-planar-oracle-current-plane"] === associatedPlane.id);
  const normalClimbSpeed = feline ? feline.climb
    : flowerForm || humanoidShape || ancestry.climbSpeed === undefined ? undefined : ancestry.climbSpeed + (hasBranchRunner ? monkFastMovement / 2 : 0);
  const etherealSpeed = (speed: number) => etherealTravel ? Math.floor(speed / 2) : speed;
  const movementPrevented = animistConditions.movementBlocked || lockjawHolding;
  const conditionAdjustedSpeed = (speed: number) => movementPrevented ? 0
    : etherealSpeed(animistConditions.exhausted ? Math.floor(speed / 2) : speed);
  const bestClimbSpeed = meldedMovement.climb === undefined ? normalClimbSpeed : Math.max(meldedMovement.climb, normalClimbSpeed ?? 0);
  const climbSpeed = bestClimbSpeed === undefined ? undefined
    : conditionAdjustedSpeed(bestClimbSpeed + (hasteActive ? hasteMovementBonus(bestClimbSpeed) : 0));
  const sharptoothLevel = allSelectedArchetypes.some(({ id }) => id === "barbarian-sharptooth") ? classLevelMap.barbarian ?? 0 : 0;
  const sharptoothSwimSpeed = sharptoothLevel ? 10 + Math.floor(sharptoothLevel / 5) * 5 : undefined;
  const normalSwimSpeed = greaterSpirits.grantsSwim
    ? Math.max(gearMelded ? 0 : (humanoidShape ? humanoidShape.swim : ancestry.swimSpeed) ?? 0, (formSpeed ?? racialBaseSpeed) + (cinderDanceActive ? 10 : 0))
    : gearMelded ? undefined : humanoidShape ? humanoidShape.swim : ancestry.swimSpeed;
  const deepHeart = deepShaman && effectiveSelectedOptionIds.includes("shaman-deep-hex-deep-heart");
  const formSwimSpeed = brineDragon ? 60 : deepHeart ? Math.max(racialBaseSpeed, normalSwimSpeed ?? 0) : normalSwimSpeed;
  const swimSources = [formSwimSpeed, meldedMovement.swim, sharptoothSwimSpeed].filter((speed): speed is number => speed !== undefined);
  const baseSwimSpeed = swimSources.length ? Math.max(...swimSources) : undefined;
  const swimSpeed = baseSwimSpeed === undefined ? undefined
    : conditionAdjustedSpeed(baseSwimSpeed + (hasteActive ? hasteMovementBonus(baseSwimSpeed) : 0));
  const activeFlightHexes = activeEffects.filter(({ id }) =>
    (shamanPassives.flight && id === flightHexIds.Shaman.fly) || (witchFlight && id === flightHexIds.Witch.fly));
  const baseFlightHexSpeed = flightSpellSpeed(armorCategory, equipmentLoad);
  const flightHexSpeed = activeFlightHexes.length
    ? grappled || pinned ? 0 : conditionAdjustedSpeed(baseFlightHexSpeed + (hasteActive ? hasteMovementBonus(baseFlightHexSpeed) : 0))
    : undefined;
  const flightHexSkillBonus = Math.max(0, ...activeFlightHexes.map(({ bonus }) => bonus));
  const wingFlySpeed = wings && shamanClassLevel >= 7
    ? grappled || pinned || equipmentLoad === "overloaded" ? 0 : conditionAdjustedSpeed(30 + (hasteActive ? hasteMovementBonus(30) : 0))
    : undefined;
  const shapeshiftFlySpeed = beastShape?.fly === undefined ? undefined
    : grappled || pinned || equipmentLoad === "overloaded" ? 0
      : conditionAdjustedSpeed(beastShape.fly + (hasteActive ? hasteMovementBonus(beastShape.fly) : 0));
  const meldedFly = meldedMovement.fly !== undefined && (witchClassLevel >= 11 || activeSymbiosisFlight)
    ? grappled || pinned || equipmentLoad === "overloaded" ? 0
      : conditionAdjustedSpeed(meldedMovement.fly + (hasteActive ? hasteMovementBonus(meldedMovement.fly) : 0))
    : undefined;
  const availableFlySpeeds = [flightHexSpeed, wingFlySpeed, shapeshiftFlySpeed, meldedFly].filter((speed): speed is number => speed !== undefined);
  const flySpeed = availableFlySpeeds.length ? Math.max(...availableFlySpeeds) : undefined;
  const burrowSpeed = stoneSelf ? conditionAdjustedSpeed(20 + (hasteActive ? hasteMovementBonus(20) : 0)) : undefined;
  const eligibleDrunkenSpeed = Boolean(drunkenRagerLevel && armorCategory !== "heavy"
    && equipmentLoad !== "heavy" && equipmentLoad !== "overloaded");
  const barbarianFastMovement = Boolean(classLevelMap.barbarian && barbarianFeatures?.some(({ id }) => id === "fast-movement-1"));
  const landSpeed = useMemo(() => {
    const primalEnhancement = activeEffects.some(({ id }) => id === primalBlessingSpeedId) ? 20 : 0;
    const enhancement = Math.max(primalEnhancement, monkFastMovement, swiftFootSpeed);
    const enhancementSource = enhancement === swiftFootSpeed ? "Swift Foot"
      : enhancement === primalEnhancement ? "Primal Blessing" : "Monk Fast Movement";
    const calculate = (sprinting: boolean) => characterLandSpeed(
      (formSpeed ?? racialBaseSpeed) + (cinderDanceActive ? 10 : 0),
      armorCategory,
      equipmentLoad,
      allSelectedArchetypes,
      classLevelMap,
      oracleCurse.lame,
      {
        ignoreArmorAndLoadReduction: effectiveRacialTraits.some((trait) => trait.ignoresArmorAndLoadReduction),
        ignoreArmorReduction: (armorCategory === "medium" && armorTraining >= 1)
          || (armorCategory === "heavy" && armorTraining >= 2),
        enhancement: enhancement ? { bonus: enhancement, source: enhancementSource } : undefined,
        beforeReductionBonus: kiSpeedBonus ? { bonus: kiSpeedBonus, source: "Ki speed" } : undefined,
        situationalBeforeReductionBonus: sprinting ? { bonus: 10, source: "Sprinter" } : undefined,
        haste: hasteActive,
        barbarianFastMovement,
      },
    );
    const adjusted = calculate(false);
    const activeSpeedBonus = activeEffects.filter((effect) => effect.target === "landSpeed" && effect.id !== primalBlessingSpeedId
      && (effect.id !== drunkenSpeedId || eligibleDrunkenSpeed))
      .reduce((total, effect) => total + effect.bonus, 0);
    const speed = adjusted.speed + activeSpeedBonus;
    const ironSpeed = (value: number) => ironBodyActive ? Math.floor(value / 2) : value;
    const fatigueSpeed = (value: number) => animistConditions.exhausted ? Math.floor(ironSpeed(value) / 2) : ironSpeed(value);
    const finalSpeed = (value: number) => movementPrevented ? 0 : etherealTravel ? Math.floor(fatigueSpeed(value) / 2) : fatigueSpeed(value);
    const adjustments = [...adjusted.adjustments];
    if (activeSpeedBonus) adjustments.push({ label: `${activeSpeedBonus >= 0 ? "+" : ""}${activeSpeedBonus} ft.`, bonus: activeSpeedBonus, source: "Active effect" });
    if (ironBodyActive) adjustments.push({ label: "Half land speed", bonus: ironSpeed(speed) - speed, source: ironBodySource });
    if (animistConditions.exhausted) adjustments.push({ label: "Half land speed", bonus: fatigueSpeed(speed) - ironSpeed(speed), source: "Exhausted" });
    if (etherealTravel && !movementPrevented) adjustments.push({ label: "Half land speed", bonus: finalSpeed(speed) - fatigueSpeed(speed), source: "Ethereal travel" });
    if (movementPrevented) adjustments.push({ label: "Movement prevented", bonus: -fatigueSpeed(speed),
      source: lockjawHolding ? "Improved Lockjaw" : "Transferred condition" });
    return { ...adjusted, speed: finalSpeed(speed), adjustments,
      sprintSpeed: hasSprinter && speed > 0 ? finalSpeed(calculate(true).speed + activeSpeedBonus) : undefined };
  }, [activeEffects, allSelectedArchetypes, animistConditions.exhausted, movementPrevented, lockjawHolding, etherealTravel, racialBaseSpeed, armorCategory, armorTraining, classLevelMap, effectiveRacialTraits, equipmentLoad, formSpeed, hasSprinter, hasteActive, ironBodyActive, ironBodySource, kiSpeedBonus, monkFastMovement, oracleCurse.lame, cinderDanceActive, eligibleDrunkenSpeed, barbarianFastMovement, swiftFootSpeed]);
  const selectedArchetypeConditionalModifiers = useMemo(
    () => archetypeConditionalModifiers(allSelectedArchetypes, classLevelMap, combat.abilityModifiers, effectiveSelectedOptionIds),
    [allSelectedArchetypes, classLevelMap, combat.abilityModifiers, effectiveSelectedOptionIds],
  );
  const steadGait = selectedArchetypeConditionalModifiers.find(({ source, condition }) =>
    source === "Dreadnought" && condition === "against slowing or immobilizing effects")?.bonus ?? 0;
  const scarabAvailable = shamanClassLevel >= 4 && spiritShaman?.features.some(({ id }) => id === secondThroneScarabFeatureId);
  const scarabMaximumHp = Math.max(1, Math.floor(combat.averageHitPoints / 2));
  const scarab = scarabAvailable ? readSecondThroneScarab(selectedOptions, scarabMaximumHp) : undefined;
  const scarabReplacementPayment = scarab && (scarab.status === "lost" || scarab.status === "destroyed") ? payForScarab(coins) : undefined;
  const selectedArchetypeSkillBonuses = useMemo(
    () => archetypeSkillBonuses(allSelectedArchetypes, classLevelMap, combat.abilityModifiers),
    [allSelectedArchetypes, classLevelMap, combat.abilityModifiers],
  );
  const selectedArchetypeWeaponProficiencyRules = useMemo(
    () => archetypeWeaponProficiencyRules(allSelectedArchetypes, { ...selectedOptions, ...weaponChoices }),
    [allSelectedArchetypes, selectedOptions, weaponChoices],
  );
  const featSlots = useMemo(
    () =>
      Array.from({ length: progression.featSlots }, (_, index) => {
        const regularFeatIndex = index - ancestryBonusFeats;
        return {
          index,
          level: regularFeatIndex < 0 ? 1 : regularFeatIndex * 2 + 1,
          name:
            regularFeatIndex < 0
              ? `${ancestry.name} bonus feat`
              : `Feat ${regularFeatIndex + 1}`,
        };
      }),
    [ancestry.name, ancestryBonusFeats, progression.featSlots],
  );
  const levelUpGains = useMemo(() => {
    if (!nextProgression) return [];
    const currentFeatureIds = new Set(
      progression.features.map((feature) => feature.id),
    );
    const gains = nextProgression.features
      .filter((feature) => !currentFeatureIds.has(feature.id))
      .map((feature) => `${feature.name}: ${feature.summary}`);
    const featGain = nextProgression.featSlots - progression.featSlots;
    const skillGain = nextProgression.skillRanks - progression.skillRanks;
    if (abilityBoostCount(level + 1) > abilityBoostCount(level))
      gains.push("Choose a +1 increase to one ability score.");
    if (featGain > 0)
      gains.push(`Choose ${featGain} new feat${featGain === 1 ? "" : "s"}.`);
    if (skillGain > 0)
      gains.push(
        `Allocate ${skillGain} new skill rank${skillGain === 1 ? "" : "s"}.`,
      );
    return gains;
  }, [level, nextProgression, progression.features, progression.featSlots, progression.skillRanks]);
  const casterLevel = Math.max(
    0,
    ...Object.values(effectiveSpellcastingLevelMap),
  );
  const hasMagaambyanInitiate = selectedArchetypes.some(
    (archetype) => archetype.id === "arcanist-magaambyan-initiate",
  );
  const repeatableFeatIds = useMemo(
    () => feats.filter((feat) => feat.repeatable).map((feat) => feat.id),
    [feats],
  );
  const spellMasteryCount = hasMagaambyanInitiate && (classLevelMap.arcanist ?? 0) >= 5
    ? 1 + selectedFeatIds.filter((featId) => featId === "spell-mastery").length
    : 0;
  const spellMasteryLimit = spellMasteryCount * Math.max(0, combat.abilityModifiers.intelligence ?? 0);
  const featClassLevelMap = useMemo(() => {
    if (!hasMagaambyanInitiate) return classLevelMap;
    return {
      ...classLevelMap,
      wizard: (classLevelMap.wizard ?? 0) + (classLevelMap.arcanist ?? 0),
    };
  }, [classLevelMap, hasMagaambyanInitiate]);
  const featSpellIds = useMemo(
    () => [
      ...new Set(
        progressionClasses.flatMap((entry) => {
          const classLevel =
            effectiveSpellcastingLevelMap[entry.id] ??
            classLevelMap[entry.id] ??
            0;
          if (!entry.spellcasting || classLevel < 1) return [];
          let casting;
          try {
            casting = spellcastingProgression(entry, classLevel, {
              abilityScore: abilities[entry.spellcasting.ability],
            });
          } catch {
            // Partial class fixtures and work-in-progress class records may not yet
            // define a complete casting table. They grant no spell-access feats.
            return [];
          }
          const availableSpellLevel = casting
            ? Math.max(
                casting.maximumSpellLevel,
                ...casting.slots
                  .filter((slot) => slot.count > 0)
                  .map((slot) => slot.level),
              )
            : -1;
          return casting
            ? spellsAvailableToClass(
                spells,
                entry.spellListClassId ?? entry.id,
                availableSpellLevel,
                entry.spellListAdditions,
                entry.spellListExclusions,
              ).map((spell) => spell.id)
            : [];
        }),
      ),
    ],
    [
      abilities,
      classLevelMap,
      effectiveSpellcastingLevelMap,
      progressionClasses,
      spells,
    ],
  );
  const featSpellLevels = useMemo(
    () =>
      progressionClasses.reduce<
        Partial<Record<"prepared" | "spontaneous", number>>
      >((levels, entry) => {
        const classLevel =
          effectiveSpellcastingLevelMap[entry.id] ??
          classLevelMap[entry.id] ??
          0;
        if (!entry.spellcasting || classLevel < 1) return levels;
        try {
          const casting = spellcastingProgression(entry, classLevel, {
            abilityScore: abilities[entry.spellcasting.ability],
          });
          if (casting)
            levels[entry.spellcasting.castingType] = Math.max(
              levels[entry.spellcasting.castingType] ?? 0,
              casting.maximumSpellLevel,
            );
        } catch {
          // Incomplete class fixtures do not grant spell-level prerequisites.
        }
        return levels;
      }, {}),
    [
      abilities,
      classLevelMap,
      effectiveSpellcastingLevelMap,
      progressionClasses,
    ],
  );
  const selectedOptionFeatureIds = useMemo(
    () =>
      effectiveSelectedOptionIds
        .flatMap((optionId) => [
          optionId,
          optionId.startsWith("domain-") ? "domain" : null,
          optionId.startsWith("oracle-mystery-") ? "mystery" : null,
          optionId.includes("animal-companion") ? "animal-companion" : null,
          optionId.includes("familiar") ? "familiar" : null,
          optionId.includes("mount") ? "mount" : null,
        ])
        .filter((id): id is string => Boolean(id)),
    [effectiveSelectedOptionIds],
  );
  const deityChoiceFeatures = useMemo(() => selectableProgressionFeatures.filter((feature) =>
    feature.choiceRequired && (feature.id.endsWith("-deity-1") || /-deit(?:y|ies)$/.test(feature.optionGroupId ?? "")),
  ), [selectableProgressionFeatures]);
  const selectedDeitiesByClass = useMemo(() => {
    const deities = new Map<string, CharacterOption>();
    for (const feature of deityChoiceFeatures) {
      const selectedId = selectedOptions[feature.id];
      if (!selectedId || (feature.optionChoiceIds?.length && !feature.optionChoiceIds.includes(selectedId))) continue;
      const deity = optionGroups.find(({ id }) => id === feature.optionGroupId)?.options.find(({ id }) => id === selectedId);
      if (!deity) continue;
      const owner = "classId" in feature && typeof feature.classId === "string" ? feature.classId : characterClass.id;
      deities.set(owner, deity);
    }
    return deities;
  }, [characterClass.id, optionGroups, deityChoiceFeatures, selectedOptions]);
  const worshipChoices = optionGroups.find(({ id }) => id === "cleric-deities")?.options ?? [];
  const hasClassDeityChoice = deityChoiceFeatures.length > 0;
  const chosenClassDeities = [...new Map([...selectedDeitiesByClass.values()].map((deity) => [deity.name.toLowerCase(), deity])).values()];
  const classDeity = chosenClassDeities.length === 1 ? chosenClassDeities[0] : undefined;
  const featDeityId = hasClassDeityChoice
    ? worshipChoices.find(({ name }) => name.toLowerCase() === classDeity?.name.toLowerCase())?.id
    : worshipChoices.find(({ id }) => id === worshippedDeityId)?.id;
  const selectedDeityAlignment = worshipChoices.find(({ id }) => id === featDeityId)?.alignment
    ?? (hasClassDeityChoice ? classDeity?.alignment : undefined);
  const featDeityAlignment = characterAlignments.find((entry) => entry === selectedDeityAlignment);
  const featContext = useMemo(
    () => {
      const bardLevelAsBab = selectedArchetypes.some((archetype) => archetype.featPrerequisiteBabUsesClassLevel)
        ? Math.max(0, (classLevelMap.bard ?? 0) - Math.floor((classLevelMap.bard ?? 0) * 3 / 4))
        : 0;
      return ({
      classId: characterClass.id,
      classLevels: featClassLevelMap,
      deityId: featDeityId,
      deityAlignment: featDeityAlignment,
      alignment,
      ancestryId,
      creatureType: hagboundTransformed ? "monstrous humanoid" : hasPlanarOracleCapstone ? "outsider" : ancestry.type,
      size: ancestry.size,
      classLevel: level,
      casterLevel,
      spellLevels: featSpellLevels,
      abilities,
      baseAttackBonus: progression.baseAttackBonus + bardLevelAsBab,
      saves: progression.saves,
      skillRanks: intrinsicSkillRanks,
      featureIds: [
        ...new Set([
          ...progression.features.flatMap((feature) => {
            const key = prerequisiteFeatureKey(feature.name);
            return [
              feature.id,
              key,
              key.replace(/-\d+$/, ""),
              ...(feature.progressionKey ? [feature.progressionKey] : []),
            ];
          }),
          ...selectedOptionFeatureIds,
          ...(hasLifeSpiritChannel ? ["channel-energy-1", "channel-energy"] : []),
        ]),
      ],
      spellIds: featSpellIds,
      racialSpellLikeAbilities: ancestrySpellLikeAbilities,
      racialTraitIds: [...effectiveRacialTraits, ...effectiveAlternateRacialTraits].map(({ id }) => id),
      racialTraitNames: [...effectiveRacialTraits, ...effectiveAlternateRacialTraits].map(({ name }) => name),
      selectedIds: baseSelectedClassFeatIds,
      grantedFeatIds: grantedArmorFeatIds,
      selectedFeatChoices,
    });
    },
    [
      abilities,
      alignment,
      ancestry.size,
      ancestry.type,
      ancestryId,
      ancestrySpellLikeAbilities,
      casterLevel,
      characterClass.id,
      featClassLevelMap,
      featDeityAlignment,
      featDeityId,
      effectiveRacialTraits,
      effectiveAlternateRacialTraits,
      featSpellIds,
      featSpellLevels,
      grantedArmorFeatIds,
      hasPlanarOracleCapstone,
      hagboundTransformed,
      hasLifeSpiritChannel,
      level,
      progression.baseAttackBonus,
      progression.features,
      progression.saves,
      selectedArchetypes,
      baseSelectedClassFeatIds,
      selectedFeatChoices,
      selectedOptionFeatureIds,
      intrinsicSkillRanks,
    ],
  );
  const hasSecretHex = normalShamanHexIds.has("shaman-hex-secret") || activeRitualHexId === "shaman-hex-secret";
  const secretFeats = useMemo(() => {
    if (!hasSecretHex) return [];
    const acquired = [...selectedFeatIds, ...baseSelectedClassFeatIds];
    const context = { ...featContext, selectedIds: acquired, selectedFeatChoices: { ...selectedFeatChoices, ...selectedClassFeatChoices } };
    return feats.filter((feat) => (feat.type === "metamagic" || feat.types?.includes("metamagic"))
      && (feat.repeatable || !acquired.includes(feat.id))
      && prerequisitesMet(feat.prerequisites, { ...context, candidateId: feat.id }))
      .sort((left, right) => left.name.localeCompare(right.name));
  }, [hasSecretHex, selectedFeatIds, baseSelectedClassFeatIds, featContext, selectedFeatChoices, selectedClassFeatChoices]);
  const secretFeat = secretFeats.find(({ id }) => id === selectedOptions[secretFeatOptionId]);
  const { feats: displayFeats, loading: featCatalogueLoading } = useFeatCatalogue(activeTab === "feats" || activeTab === "features" && Boolean(secretFeat));
  const secretFeatBenefit = secretFeat && displayFeats.find(({ id }) => id === secretFeat.id)?.benefit;
  const selectedClassFeatIds = useMemo(() => secretFeat ? [...baseSelectedClassFeatIds, secretFeat.id] : baseSelectedClassFeatIds,
    [baseSelectedClassFeatIds, secretFeat]);
  const featChoices = featSlots.map((slot) => {
    const selected = feats.find(
      (feat) => feat.id === selectedFeatIds[slot.index],
    );
    const otherFeatIds = selectedFeatIds.filter(
      (_, index) => index !== slot.index,
    );
    const context = {
      ...featContext,
      acquisitionLevel: slot.level,
      candidateId: selected?.id,
      selectedIds: [...selectedClassFeatIds, ...otherFeatIds],
      priorSelectedIds: [...selectedClassFeatIds, ...selectedFeatIds.slice(0, slot.index)].filter(Boolean),
    };
    const checks = selected ? featPrerequisiteResults(selected, context) : [];
    return {
      ...slot,
      selected,
      checks,
      eligibleFeatIds: feats
        .filter((feat) =>
          (feat.id !== secretFeat?.id || feat.repeatable)
          && prerequisitesMet(feat.prerequisites, {
            ...context,
            candidateId: feat.id,
          }),
        )
        .map((feat) => feat.id),
    };
  });
  const pastCombatPrerequisites = useMemo(() => ({
    ...featContext,
    selectedIds: [...selectedFeatIds, ...selectedClassFeatIds],
    selectedFeatChoices: { ...selectedFeatChoices, ...selectedClassFeatChoices },
  }), [featContext, selectedClassFeatChoices, selectedClassFeatIds, selectedFeatChoices, selectedFeatIds]);
  useEffect(() => {
    if (!pastCombatFeatsAvailable) return;
    const selectedIds = [...pastCombatPrerequisites.selectedIds];
    const selectedFeatChoices = { ...pastCombatPrerequisites.selectedFeatChoices };
    const invalid: string[] = [];
    for (const id of pastCombatFeatSlots) {
      if (!selectedOptions[id]) continue;
      const feat = feats.find(({ id: featId }) => featId === selectedOptions[id]);
      const choiceId = pastCombatChoiceId(id);
      const choice = selectedOptions[choiceId]?.trim();
      if (!feat || !eligiblePastCombatFeat(feat, { ...pastCombatPrerequisites, selectedIds, selectedFeatChoices }, choice)) {
        invalid.push(id, choiceId);
        continue;
      }
      if (!feat.choice || choice) selectedIds.push(feat.id);
      if (choice) selectedFeatChoices[feat.id] = choice;
    }
    if (invalid.length) setSelectedOptions((current) => Object.fromEntries(Object.entries(current).filter(([id]) => !invalid.includes(id))));
  }, [pastCombatFeatsAvailable, pastCombatPrerequisites, selectedOptions]);
  useEffect(() => {
    if (hasSelectedArchetype && !archetypeCatalogueLoaded) return;
    if (skipNextFeatNormalization.current) {
      skipNextFeatNormalization.current = false;
      return;
    }
    setSelectedFeatIds((current) => {
      const next = normalizeSelectedFeats(
        current,
        feats,
        featContext,
        featSlots.length,
        featSlots.map((slot) => slot.level),
        repeatableFeatIds,
      );
      return next.length === current.length &&
        next.every((id, index) => id === current[index])
        ? current
        : next;
    });
  }, [archetypeCatalogueLoaded, featContext, featSlots, hasSelectedArchetype, repeatableFeatIds]);
  useEffect(
    () =>
      setSelectedFeatChoices((current) => {
        const next = normalizeSelectedFeatChoices(
          current,
          selectedFeatIds,
          feats,
          level,
        );
        return Object.keys(next).length === Object.keys(current).length &&
          Object.entries(next).every(([id, choice]) => current[id] === choice)
          ? current
          : next;
      }),
    [level, selectedFeatIds],
  );
  useEffect(
    () =>
      setSelectedTraitChoices((current) => {
        const next = normalizeSelectedTraitChoices(
          current,
          selectedTraitIds,
          traits,
          { spells, classes, classId },
        );
        return Object.keys(next).length === Object.keys(current).length &&
          Object.entries(next).every(([id, choice]) => current[id] === choice)
          ? current
          : next;
      }),
    [classId, selectedTraitIds],
  );

  const updateAbility = (
    ability: keyof typeof defaultAbilities,
    value: number,
  ) =>
    setBaseAbilities((current) => ({
      ...current,
      [ability]: Math.max(7, Math.min(18, value || 7)),
    }));
  const updateAbilityBoost = (
    index: number,
    ability: keyof typeof defaultAbilities,
  ) =>
    setAbilityBoosts((current) =>
      current.map((value, boostIndex) =>
        boostIndex === index ? ability : value,
      ),
    );
  const updateFeat = (index: number, featId: string) => {
    setSelectedFeatChoices((current) => updateSelectedFeatChoices(current, selectedFeatIds, index, featId, separateFeatChoiceIds));
    setSelectedFeatIds((current) => Array.from({ length: Math.max(current.length, index + 1) },
      (_, slot) => slot === index ? featId : current[slot] ?? ""));
  };
  const updateFeatChoice = (featId: string, choice: string) =>
    setSelectedFeatChoices((current) => ({ ...current, [featId]: choice }));
  const skillBudget = skillRankBudget(progression.skillRanks, skillRanks);
  const allocatedSkillRanks = skillBudget.allocated;
  const updateSkill = (skillName: string, ranks: number) =>
    setSkillRanks((current) => {
      const otherRanks = Object.fromEntries(
        Object.entries(current).filter(([skill]) => skill !== skillName),
      );
      const available = skillRankBudget(
        progression.skillRanks,
        otherRanks,
      ).remaining;
      return {
        ...current,
        [skillName]: Math.max(0, Math.min(level, available, ranks || 0)),
      };
    });
  const bladeAdeptBondOption = selectedOptions["arcanist-blade-adept-sword-bond-su-1"];
  const bladeAdeptWeaponKey = bladeAdeptBondOption === "blade-adept-bond-other"
    ? selectedOptions["arcanist-blade-adept-sword-bond-su-1-weapon"]?.trim().toLowerCase()
    : bladeAdeptBondOption?.replace("blade-adept-bond-", "");
  const wieldingBlackBlade = selectedArchetypes.some((archetype) => archetype.id === "arcanist-blade-adept") && (classLevelMap.arcanist ?? 0) >= 3 && Boolean(bladeAdeptWeaponKey) && inventory.some((entry) => entry.equipped && entry.itemId === bladeAdeptWeaponKey);
  const lifeSpirit = shamanLifeSpirit(selectedShamanSpirits, shamanClassLevel, combat.abilityModifiers.charisma);
  const guideLifeSpirit = hasGuideLifeSpirit
    ? lifeSpiritProgression(oracleClassLevel, combat.abilityModifiers.charisma, { greater: oracleClassLevel >= 15 })
    : undefined;
  const witchDoctorChannel = progression.features.some(({ id }) => id === "shaman-witch-doctor-channel-energy-su-4")
    ? { ...channelEnergyProgression(shamanClassLevel - 3, combat.abilityModifiers.charisma), healBonus: 0, quickHealingUses: 0 }
    : undefined;
  const lifeSpiritSources = [
    { title: "Witch Doctor", progression: witchDoctorChannel, channelKey: witchDoctorChannelUsedId },
    { title: "Life spirit", progression: lifeSpirit, channelKey: lifeChannelUsedId, quickKey: quickHealingUsedId },
    { title: "Spirit Guide Life spirit", progression: guideLifeSpirit, channelKey: guideLifeChannelUsedId },
  ];
  const witchHexIntelligence = combat.abilityModifiers.intelligence + fierceIntelligence / 2;
  const hasStrongLungs = progression.features.some(({ id }) => id === "barbarian-deepwater-rager-strong-lungs-ex-1");
  const seaReaverLevel = allSelectedArchetypes.some(({ id }) => id === "barbarian-sea-reaver") ? classLevelMap.barbarian ?? 0 : 0;
  const oceanBreathBonus = Math.min(6, Math.floor(sharptoothLevel / 3));
  const breathFeature = hasStrongLungs ? { id: deepwaterBreathId, label: "Strong Lungs", multiplier: 4 }
    : seaReaverLevel ? { id: marineTerrorBreathId, label: "Marine Terror", multiplier: 4 }
      : oceanBreathBonus ? { id: oceanBreathId, label: "Ocean Breath", multiplier: 2 } : undefined;
  const breathId = breathFeature?.id;
  const breathLabel = breathFeature?.label;
  const breathCheckModifier = combat.abilityModifiers.constitution + oceanBreathBonus;
  const fullLungsActive = Boolean(deepwaterRagerLevel && barbarianRage
    && progression.features.some(({ id }) => id === "barbarian-deepwater-rager-full-lungs-ex-17"));
  const heldBreath = breathId ? activeEffects.find(({ id }) => id === breathId) : undefined;
  const suffocation = heldBreath?.deepwaterBreath?.phase;
  const suffocationRestriction = suffocation === "dead" ? "The character dies from suffocation."
    : suffocation ? "Suffocation prevents actions." : undefined;
  const breathCapacity = (Math.max(1, combatAbilities.constitution) + oceanBreathBonus) * (breathFeature?.multiplier ?? 0);
  const unconsciousWithoutAir = isUnconsciousFromNonlethal(currentHitPoints ?? combat.averageHitPoints, nonlethalDamage)
    || (currentHitPoints !== null && currentHitPoints < 0 && !hasOrcFerocity) || ferocityDeath;
  const deepwaterSpeechBlocked = Boolean(heldBreath || animistConditions.paralyzed || animistConditions.actionRestriction
    || unconsciousWithoutAir);
  const canSpeakWithStrongLungs = hasStrongLungs && !deepwaterSpeechBlocked && selectedOptions[deepwaterSpeechOptionId] !== "blocked";
  useEffect(() => {
    if (!heldBreath || fullLungsActive || !unconsciousWithoutAir || suffocation
      || heldBreath.deepwaterBreath?.unconsciousCheck || (heldBreath.untilEnded && !heldBreath.d20Check)) return;
    setActiveEffects((current) => current.map((effect) => effect.id !== breathId ? effect : effect.d20Check
      ? { ...effect, deepwaterBreath: { ...effect.deepwaterBreath, unconsciousCheck: true } }
      : prepareDeepwaterCheck(effect, breathCheckModifier, true, breathLabel)));
  }, [breathCheckModifier, breathId, breathLabel, heldBreath, suffocation, fullLungsActive, unconsciousWithoutAir]);
  const startHoldingBreath = () => {
    if (!breathFeature) return;
    const effect: ActiveEffect = {
      id: breathFeature.id, name: `${breathFeature.label} held breath`, target: "self", bonus: 0,
      description: "Breath reserve during rounds without air.", roundsRemaining: breathCapacity,
    };
    setActiveEffects((current) => current.some(({ id }) => id === breathId) ? current
      : [...current, unconsciousWithoutAir ? prepareDeepwaterCheck(effect, breathCheckModifier, true, breathLabel) : effect]);
  };
  const spendBreathForExertion = () => {
    if (!heldBreath || heldBreath.untilEnded || fullLungsActive) return;
    setActiveEffects((current) => current.map((effect) => effect.id !== breathId || effect.untilEnded ? effect
      : effect.roundsRemaining === 1 ? prepareDeepwaterCheck(effect, breathCheckModifier, unconsciousWithoutAir, breathLabel)
        : { ...effect, roundsRemaining: effect.roundsRemaining - 1 }));
  };
  const advanceSuffocation = (phase: DeepwaterSuffocation, alreadyUnconscious = false) => {
    setActiveEffects((current) => current.map((effect) => effect.id === breathId ? setDeepwaterSuffocation(effect, phase) : effect));
    const hpLimit = phase === "unconscious" ? 0 : phase === "dying" ? -1 : -Math.max(1, deathThresholdConstitution);
    updateCurrentHitPoints((hp) => Math.max(-9999, Math.min(hpLimit, hp - (alreadyUnconscious ? 1 : 0))), "manual");
    setHitPointState((current) => current.stable ? { ...current, stable: false } : current);
  };
  const resolveBreathCheck = (dc: number, success: boolean) => {
    if (!heldBreath || fullLungsActive || heldBreath.deepwaterBreath?.checked || heldBreath.d20Check?.targetDc !== dc) return;
    if (!success) {
      advanceSuffocation(unconsciousWithoutAir ? "dying" : "unconscious", unconsciousWithoutAir);
      return;
    }
    setActiveEffects((current) => current.map((effect) => effect.id === breathId && effect.d20Check?.targetDc === dc ? {
      ...effect, d20Check: { ...effect.d20Check, targetDc: Math.min(999, dc + 1) },
      deepwaterBreath: { ...effect.deepwaterBreath, checked: true },
    } : effect));
  };
  const advanceHeldBreath = () => {
    if (!heldBreath || fullLungsActive) return;
    if (suffocation === "unconscious" || suffocation === "dying") {
      advanceSuffocation(suffocation === "unconscious" ? "dying" : "dead");
    } else if (heldBreath.deepwaterBreath?.checked) {
      setActiveEffects((current) => current.map((effect) => effect.id === breathId
        ? { ...effect, deepwaterBreath: { ...effect.deepwaterBreath, checked: undefined } } : effect));
    } else if (!heldBreath.untilEnded && heldBreath.roundsRemaining === 1) {
      setActiveEffects((current) => [...current.filter(({ id }) => id !== breathId),
        prepareDeepwaterCheck(heldBreath, breathCheckModifier, unconsciousWithoutAir, breathLabel)]);
    }
  };
  const skillEntries = displayedSkills.map((skill) => {
    const ranks = skillRanks[skill.name] ?? 0;
    const effectiveRanks = effectiveSkillRanks[skill.name] ?? 0;
    const baseAbility = effectiveArchetypeSkillAbility(allSelectedArchetypes, classLevelMap, skill.name, skill.ability);
    const shamanAbility = shamanPassives.benefitOfWisdom && baseAbility === "intelligence" &&
      combatAbilities.wisdom >= combatAbilities.intelligence ? "wisdom" : baseAbility;
    const spiritAbility = guidePassives.benefitOfWisdom && baseAbility === "intelligence" &&
      combatAbilities.charisma >= combatAbilities[shamanAbility] ? "charisma" : shamanAbility;
    const usesSharedWisdom = [possessedChoices?.first, possessedChoices?.second, possessedChoices?.wandering]
      .some((choice) => choice?.name === skill.name);
    const ability = usesSharedWisdom ? "wisdom" : spiritAbility;
    const result = skillTotal(
      skillCharacterClass,
      skill,
      combatAbilities[ability],
      effectiveRanks,
      combatSize,
    );
    const scrollsSkill = pastScrolls?.skills.includes(skill.name) ?? false;
    const scrollsSacredBonus = scrollsSkill && result.isClassSkill ? 2 : 0;
    const scrollsClassBonus = scrollsSkill && !result.isClassSkill && effectiveRanks > 0 ? 3 : 0;
    const hasPermanentFocus = maneuverFeatIds.has("skill-focus")
      && (selectedClassFeatChoices["skill-focus"] ?? selectedFeatChoices["skill-focus"])?.toLowerCase() === skill.name.toLowerCase();
    const permanentFocusBonus = hasPermanentFocus ? (effectiveRanks >= 10 ? 6 : 3) : 0;
    const pastFocusBonus = shamanClassLevel >= 20 || effectiveRanks >= 10 ? 6 : 3;
    const focusIncrease = pastScrolls?.focusedSkills.has(skill.name) ? pastFocusBonus - permanentFocusBonus : 0;
    const racialBonus = effectiveRacialTraits.reduce((bonus, trait) => bonus + (trait.skillBonuses?.[skill.name] ?? 0), 0);
    const swimRacialAdjustment = skill.name === "Swim"
      ? Math.max(racialBonus, shamanPassives.flight || witchFlight ? 4 : 0, sharptoothSwimSpeed ? 8 : 0) - racialBonus : 0;
    const wingFlyPenalty = skill.name === "Fly" && !flightHexSpeed && wingFlySpeed && !improvedWings ? -4 : 0;
    const cauldronInsightBonus = skill.name === "Craft (alchemy)" && cauldronActive ? 4 : 0;
    return {
      ...skill,
      ability,
      ranks,
      effectiveRanks,
      ...result,
      isClassSkill: result.isClassSkill || scrollsSkill,
      usableUntrained: scrollsSkill,
      total:
        result.total + scrollsSacredBonus + scrollsClassBonus + focusIncrease + tenetPenalty + animistConditions.checkPenalty + brightLightSkillPenalty + (skill.name === "Climb" && feline?.climb ? 8 : 0) +
        (animistConditions.blinded && (ability === "strength" || ability === "dexterity") ? -4 : 0) +
        (ability === "strength" || ability === "dexterity" ? armorLimits.armorCheckPenalty : 0) +
        racialBonus + Math.max(iounCompetence, skill.name === "Acrobatics" ? invocationBonuses.competence : 0)
        + swimRacialAdjustment + cauldronInsightBonus + wingFlyPenalty + (skill.name === "Fly" ? flightHexSkillBonus : 0) +
        (selectedTraitBonuses.skillBonuses[skill.name] ?? 0) +
        (selectedFeatBonuses.skillBonuses[skill.name] ?? 0) +
        (selectedArchetypeSkillBonuses.skillBonuses[skill.name] ?? 0) + (alleyCitySkills.includes(skill.name) ? cityBonus : 0) +
        (["Knowledge (geography)", "Perception", "Stealth", "Survival"].includes(skill.name) ? swampHomeBonus : 0) +
        (skill.name === "Intimidate" && canSpeakWithStrongLungs ? combat.abilityModifiers.constitution : 0) +
        (maskWorn && (skill.name === "Heal" || skill.name === "Intimidate") ? 2 : 0) +
        (specificPatron?.id === "celestial-agenda" && ["Bluff", "Intimidate", "Sleight of Hand"].includes(skill.name) ? -2 : 0) +
        (skill.name === "Heal" ? Math.max(lifeSpirit?.healBonus ?? 0, guideLifeSpirit?.healBonus ?? 0) : 0) +
        (ability === "charisma" && skill.name !== "Intimidate" ? oracleCurse.charismaSkillPenalty : 0) +
        (wieldingBlackBlade && ["Perception", "Sense Motive"].includes(skill.name) ? (effectiveRanks >= 10 ? 4 : 2) : 0),
    };
  });
  const wyrmStudySkill = hasWyrmHoard ? skillEntries.find(({ name }) => name === "Spellcraft") : undefined;
  const selectedWildEmpathyChecks = archetypeWildEmpathyChecks(
    progressionClasses,
    classLevelMap,
    combat.abilityModifiers,
    Object.fromEntries(skillEntries.map((skill) => [skill.name, skill.total])),
  );
  useEffect(
    () =>
      setSkillRanks((current) => {
        const next = normalizeSkillRanks(
          current,
          progression.skillRanks,
          level,
        );
        return Object.keys(next).length === Object.keys(current).length &&
          Object.entries(next).every(
            ([skill, ranks]) => current[skill] === ranks,
          )
          ? current
          : next;
      }),
    [level, progression.skillRanks],
  );

  const favoredWeapons = useMemo(() => Object.fromEntries([...selectedDeitiesByClass].flatMap(([classId, deity]) =>
    deity.favoredWeapon !== undefined ? [[classId, deity.favoredWeapon]] : [])), [selectedDeitiesByClass]);

  const choiceFeatures = selectableProgressionFeatures.filter(
    (feature) => feature.choiceRequired && feature.optionGroupId && !unswornBondIds.includes(feature.id),
  );
  const hatefulEnemyFeatures = choiceFeatures.filter(({ id }) => id.startsWith(hatefulRagerEnemyPrefix));
  const classOptionChoices = choiceFeatures.map((feature) => {
    const featureClassId =
      "classId" in feature && typeof feature.classId === "string"
        ? feature.classId
        : characterClass.id;
    const featureClassLevel = feature.effectiveLevelClassIds?.length
      ? feature.effectiveLevelClassIds.reduce((total, classId) => total + (classLevelMap[classId] ?? 0), 0)
      : classLevelMap[featureClassId] ?? primaryClassLevel;
    const featureCharacterClass = progressionClasses.find(
      (item) => item.id === featureClassId,
    );
    const generatedFeatConfig = (() => {
      if (feature.optionGroupId === "archetype-feats") return {
        ids: feature.featChoiceIds ?? [],
        types: feature.featChoiceTypes ?? [],
        allTypes: feature.featChoiceAllTypes ?? [],
        prerequisiteIds: feature.featChoicePrerequisiteIds ?? [],
        ignorePrerequisites: Boolean(feature.ignoreFeatPrerequisites),
      };
      if (feature.optionGroupId === "monk-bonus-feats") return {
        ids: [...monkBonusFeatIds, ...(feature.level >= 6 ? monkBonusFeatIdsAt6 : []), ...(feature.level >= 10 ? monkBonusFeatIdsAt10 : [])],
        types: [],
        allTypes: [],
        prerequisiteIds: [],
        ignorePrerequisites: true,
      };
      if (feature.optionGroupId === "warpriest-weapon-focus") return { ids: ["weapon-focus"], types: [], allTypes: [], prerequisiteIds: [], ignorePrerequisites: true };
      if (feature.optionGroupId === "bloodrager-bloodline-feats") {
        const selectedBloodlineIds = [
          selectedOptions["bloodrager-bloodline-1"],
          selectedOptions["bloodrager-crossblooded-rager-primary-bloodline-1"],
          selectedOptions["bloodrager-crossblooded-rager-secondary-bloodline-1"],
        ].filter((id): id is string => Boolean(id));
        const bloodlineOptions = optionGroups.find((group) => group.id === "bloodrager-bloodlines")?.options ?? [];
        const bloodlineFeatIds = [...new Set(selectedBloodlineIds.flatMap((id) => bloodlineOptions.find((option) => option.id === id)?.featIds ?? []))];
        return { ids: bloodlineFeatIds.length ? bloodlineFeatIds : ["bloodline-selection-required"], types: [], allTypes: [], prerequisiteIds: [], ignorePrerequisites: false };
      }
      if (feature.optionGroupId === "warpriest-bonus-feats" || feature.optionGroupId === "swashbuckler-bonus-feats" || feature.optionGroupId === "brawler-bonus-feats") return { ids: [], types: ["combat"], allTypes: [], prerequisiteIds: [], ignorePrerequisites: false };
      return null;
    })();
    const generatedFeatGroup: (typeof optionGroups)[number] | undefined = generatedFeatConfig
      ? {
          id: feature.optionGroupId!,
          name: "Bonus feats",
          classIds: [featureClassId],
          options: feats
            .filter((feat) => {
              const allowedIds = generatedFeatConfig.ids;
              const allowedTypes = generatedFeatConfig.types;
              const requiredTypes = generatedFeatConfig.allTypes;
              const prerequisiteIds = generatedFeatConfig.prerequisiteIds;
              const featTypes = new Set([feat.type, ...(feat.types ?? [])]);
              return (
                (requiredTypes.length > 0 && requiredTypes.every((type) => featTypes.has(type))) ||
                (requiredTypes.length === 0 && allowedIds.length === 0 && allowedTypes.length === 0 && prerequisiteIds.length === 0) ||
                allowedIds.includes(feat.id) ||
                allowedTypes.some((type) => featTypes.has(type)) ||
                prerequisiteIncludesFeat(feat.prerequisites, prerequisiteIds)
              );
            })
            .map((feat) => ({
              id: feat.id,
              name: feat.name,
              groupId: feature.optionGroupId!,
              classIds: [featureClassId],
              minimumLevel: 1,
              prerequisites: generatedFeatConfig.ignorePrerequisites ? [] : feat.prerequisites.map((item) => adaptBonusFeatPrerequisite(item, featureClassId, Boolean(feature.featChoiceBabUsesClassLevel))),
              benefit: feat.benefit,
              featId: feat.id,
              source: feat.source,
              choice: feat.choice,
            })),
        }
      : undefined;
    const choiceCastingProgression = featureCharacterClass?.spellcasting?.castingType === "spontaneous"
      ? spontaneousSpellcastingProgression : spellcastingProgression;
    const adjustedChoiceCasting = isAdjustedSpellChoice(feature) && featureCharacterClass?.spellcasting
      ? choiceCastingProgression(featureCharacterClass, effectiveSpellcastingLevelMap[featureClassId] ?? featureClassLevel, {
          abilityScore: abilities[featureCharacterClass.spellcasting.ability],
        })
      : null;
    const archetypeSpellChoiceGroup = feature.optionGroupId === "archetype-spell-choices" && (adjustedChoiceCasting || (feature.spellChoiceClassId && feature.requiredSpellLevel !== undefined))
      ? {
          id: "archetype-spell-choices",
          name: `${feature.schoolSpellChoice?.school ?? feature.spellChoiceClassId} spell choices`,
          classIds: [featureClassId],
          uniqueAcrossSelections: Boolean(feature.schoolSpellChoice),
          options: adjustedChoiceCasting && featureCharacterClass
            ? adjustedSpellChoiceOptions(spells, feature, featureCharacterClass, adjustedChoiceCasting.maximumSpellLevel)
            : spells
                .filter((spell) => spell.levelByClass[feature.spellChoiceClassId!] === feature.requiredSpellLevel)
                .map((spell) => archetypeSpellChoiceOption(spell, featureClassId, feature.spellChoiceClassId!, feature.requiredSpellLevel!)),
        }
      : undefined;
    const signatureGroup = feature.optionGroupId === "spell-specialist-signature-spells"
      ? {
          ...(optionGroups.find((item) => item.id === feature.optionGroupId)!),
          options: spells
            .filter((spell) => spell.levelByClass.arcanist === feature.requiredSpellLevel)
            .map(signatureSpellOption),
        }
      : undefined;
    const unrestrictedBaseGroup = generatedFeatGroup ?? archetypeSpellChoiceGroup ?? signatureGroup ?? optionGroups.find(
      (item) => item.id === feature.optionGroupId,
    );
    const alignmentRestrictedGroup = unrestrictedBaseGroup && feature.optionGroupId === "hex-channeler-polarities"
      ? { ...unrestrictedBaseGroup, options: unrestrictedBaseGroup.options.filter((option) => channelEnergyPolarityOptionIdsForAlignment(alignment).includes(option.id)) }
      : unrestrictedBaseGroup;
    const alignmentChoiceIds = feature.optionChoiceIdsByAlignment?.[alignment];
    const permittedChoiceIds = alignmentChoiceIds?.length ? alignmentChoiceIds : feature.optionChoiceIds;
    const permittedGroup = alignmentRestrictedGroup && permittedChoiceIds?.length
      ? { ...alignmentRestrictedGroup, options: alignmentRestrictedGroup.options.filter((option) => permittedChoiceIds.includes(option.id)) }
      : alignmentRestrictedGroup;
    const rawBaseGroup = permittedGroup?.id === "ranger-favored-enemies" && permittedChoiceIds?.length
      ? { ...permittedGroup, classIds: [featureClassId], options: permittedGroup.options.map((option) => ({
        ...option, classIds: [featureClassId],
      })) }
      : permittedGroup;
    const augmentationOptions = (featureCharacterClass?.optionGroupAugmentations ?? [])
      .filter((augmentation) =>
        augmentation.targetGroupId === feature.optionGroupId &&
        feature.level >= (augmentation.minimumFeatureLevel ?? 1),
      )
      .flatMap((augmentation) => {
        const source = optionGroups.find((group) => group.id === augmentation.sourceGroupId);
        return (source?.options ?? []).filter((option) =>
          (!augmentation.optionChoiceIds || augmentation.optionChoiceIds.includes(option.id)) &&
          (!augmentation.matchOptionLevel || option.minimumLevel === feature.level) &&
          (!augmentation.respectOptionMinimumLevel || option.minimumLevel <= feature.level) &&
          (!source?.uniqueAcrossSelections ||
            option.id === selectedOptions[feature.id] ||
            !Object.values(selectedOptions).includes(option.id)),
        ).map((option) => ({
          ...option, groupId: feature.optionGroupId!, classIds: [featureClassId],
          minimumLevel: augmentation.sourceGroupId === "shaman-hexes" && feature.optionGroupId === "witch-hexes"
            && !augmentation.respectOptionMinimumLevel ? feature.level : option.minimumLevel,
        }));
      });
    const baseGroup = rawBaseGroup && augmentationOptions.length
      ? {
          ...rawBaseGroup,
          options: [
            ...rawBaseGroup.options,
            ...augmentationOptions.filter((option) =>
              !rawBaseGroup.options.some((baseOption) => baseOption.id === option.id),
            ),
          ],
        }
      : rawBaseGroup;
    const matchingAlternatives = archetypeFeatAlternatives.filter((alternative) =>
      alternative.classId === featureClassId && alternative.optionGroupId === feature.optionGroupId && feature.level >= alternative.minimumLevel,
    );
    const alternativeOptions = feats.filter((feat) => matchingAlternatives.some((alternative) =>
      (alternative.featChoiceIds ?? []).includes(feat.id) || (alternative.featChoiceTypes ?? []).includes(feat.type),
    )).map((feat) => ({
      id: feat.id,
      name: feat.name,
      groupId: feature.optionGroupId!,
      classIds: [featureClassId],
      minimumLevel: 1,
      prerequisites: feature.optionGroupId === "monk-bonus-feats" || matchingAlternatives.some((alternative) => alternative.ignoreFeatPrerequisites && ((alternative.featChoiceIds ?? []).includes(feat.id) || (alternative.featChoiceTypes ?? []).includes(feat.type))) ? [] : feat.prerequisites.map((item) => adaptBonusFeatPrerequisite(item, featureClassId)),
      benefit: feat.benefit,
      featId: feat.id,
      source: feat.source,
      choice: isStudentOfStone && feature.optionGroupId === "monk-bonus-feats" && feat.id === "elemental-fist" && feat.choice
        ? { ...feat.choice, options: feat.choice.options?.filter(({ id }) => id === "acid") }
        : feat.choice,
    }));
    const retainedBaseOptions = matchingAlternatives.some((alternative) => alternative.mode === "replace") ? [] : (baseGroup?.options ?? []);
    const resolvedGroup: (typeof optionGroups)[number] | undefined = baseGroup && alternativeOptions.length
      ? { ...baseGroup, options: [...retainedBaseOptions, ...alternativeOptions.filter((option) => !retainedBaseOptions.some((baseOption) => baseOption.id === option.id))] }
      : baseGroup;
    const group = resolvedGroup && (feature.id.startsWith("faith-singer-") || (featureClassId !== "cleric" && ["cleric-deities", "cleric-alignments"].includes(resolvedGroup.id)))
      ? { ...resolvedGroup, classIds: [featureClassId], options: resolvedGroup.options.map((option) => ({ ...option, classIds: [featureClassId] })) }
      : resolvedGroup;
    const selectedIds = [...selectedFeatIds, ...effectiveSelectedOptionIds];
    const baseOptions =
      group && feature.id === "sacred-servant-deity-1"
        ? group.options.filter((option) =>
            ["lawful-good", "lawful-neutral", "neutral-good"].includes(
              option.alignment ?? "",
            ),
          )
        : group && feature.id.startsWith("sacred-servant-domain-")
          ? group.options
          : group &&
              group.id === "ranger-combat-styles" &&
              featureCharacterClass?.rangerCombatStyleIds
            ? group.options.filter((option) =>
                featureCharacterClass.rangerCombatStyleIds?.includes(option.id),
              )
            : group && group.id === "ranger-favored-terrains" && featureClassId !== "ranger"
              ? group.options
            : group &&
                featureCharacterClass?.mountedCompanionOnly &&
                group.id === "ranger-animal-companions"
              ? availableOptions(
                  group,
                  featureClassId,
                  featureClassLevel,
                  selectedIds,
                  {
                    abilities,
                    size: ancestry.size,
                    baseAttackBonus: progression.baseAttackBonus,
                    classLevels: classLevelMap,
                    featureIds: [
                      ...progression.features.map((entry) => entry.id),
                      ...selectedIds,
                    ],
                  },
                ).filter((option) => {
                  const mediumMounts = [
                    "ranger-animal-companion-camel",
                    "ranger-animal-companion-horse",
                  ];
                  const smallMounts = [
                    "ranger-animal-companion-pony",
                    "ranger-animal-companion-wolf",
                    ...(featureClassLevel >= 7
                      ? ["ranger-animal-companion-dog"]
                      : []),
                  ];
                  return (
                    ancestry.size === "small" ? smallMounts : mediumMounts
                  ).includes(option.id);
                })
              : group &&
                  featureClassId === "druid" &&
                  group.id === "druid-nature-bonds" &&
                  featureCharacterClass?.druidNatureBondOptionIds
                ? group.options.filter((option) =>
                    featureCharacterClass.druidNatureBondOptionIds?.includes(
                      option.id,
                    ),
                  )
                : group &&
                  featureClassId === "druid" &&
                group.id === "ranger-animal-companions"
                ? group.options.filter(
                      (option) =>
                        !featureCharacterClass?.druidAnimalCompanionIds
                          ?.length ||
                        featureCharacterClass.druidAnimalCompanionIds.includes(
                          option.id,
                        ),
                    )
                : group &&
                    featureClassId === "druid" &&
                    group.id === "cleric-domains"
                  ? group.options.filter((option) =>
                      (
                        featureCharacterClass?.druidDomainIds ?? [
                          "domain-air",
                          "domain-animal",
                          "domain-earth",
                          "domain-fire",
                          "domain-plant",
                          "domain-water",
                          "domain-weather",
                        ]
                      ).includes(option.id),
                    )
                  : group
                    ? availableOptions(
                        group,
                        featureClassId,
                        featureClassLevel,
                        selectedIds,
                        {
                          abilities,
                          size: ancestry.size,
                          baseAttackBonus: progression.baseAttackBonus,
                          classLevels: classLevelMap,
                          racialTraitNames: racialSenseTraits.map(({ name }) => name),
                          featureIds: [
                            ...progression.features.map((entry) => entry.id),
                            ...selectedIds,
                          ],
                        },
                      )
                    : [];
    const deityDomains = selectedDeitiesByClass.get(featureClassId)?.domains;
    const priorShamanHexIds = feature.optionGroupId === "shaman-hexes"
      ? new Set(spiritShaman?.features.filter((entry) => entry.optionGroupId === "shaman-hexes" && entry.level < feature.level)
        .map(({ id }) => selectedOptions[id]))
      : undefined;
    const options =
      feature.requiredOptionId &&
      !selectedIds.includes(feature.requiredOptionId)
        ? []
        : deepShaman && feature.id === "shaman-spirit-1"
          ? baseOptions.filter(({ id }) => id === wavesSpiritId)
        : deepShaman && feature.id === "shaman-spirit-animal-1"
          ? baseOptions.filter(({ id }) => deepShamanAnimalIds.has(id))
        : feature.id === seasonWitchHexFeatureId
          ? baseOptions.filter(({ id }) => seasonWitchHexIds(selectedOptions[seasonWitchFeatureId]).includes(id))
        : feature.id === bondedHexFeatureId
          ? (baseOptions as CharacterOption[]).filter(({ shamanHexSpiritIds }) =>
              shamanHexSpiritIds?.includes(selectedOptions[bondedSpiritFeatureId]))
        : featureClassId === "shaman" && feature.optionGroupId === "shaman-hexes"
          ? (baseOptions as CharacterOption[]).filter((option) =>
              shamanHexEligible(option, spiritShaman, shamanClassLevel, selectedShamanSpirits, feature.progressionKey === "shaman-wandering-hex", priorShamanHexIds)
              && (option.id !== "shaman-hex-chant" || !normalShamanHexIds.has("hex-cackle")
                || selectedOptions[shamanWitchHexChoiceId(feature.id)] === "hex-cackle") &&
              (option.repeatable || selectedOptions[feature.id] === option.id || !effectiveSelectedOptionIds.includes(option.id)))
        : feature.progressionKey === "shaman-wandering-spirit"
          ? baseOptions.filter(({ id }) => id !== selectedOptions["shaman-spirit-1"] ||
              !featureCharacterClass?.features.some((entry) => entry.id === "shaman-spirit-1"))
        : feature.id === "inquisitor-domain-1" && deityDomains
          ? baseOptions.filter(({ id }) => id.startsWith("inquisition-") || deityDomains.includes(id))
        : feature.optionGroupId === "bloodrager-bloodlines" && feature.id.startsWith("bloodrager-crossblooded-rager-")
          ? baseOptions.filter((option) =>
              option.id === selectedOptions[feature.id] ||
              !Object.entries(selectedOptions).some(([featureId, optionId]) =>
                featureId !== feature.id && featureId.startsWith("bloodrager-crossblooded-rager-") && optionId === option.id,
              ),
            )
        : generatedFeatGroupIds.has(feature.optionGroupId ?? "")
          ? baseOptions.filter((option) =>
              option.id === selectedOptions[feature.id] ||
              !Object.entries(selectedOptions).some(([featureId, optionId]) => featureId !== feature.id && optionId === option.id),
            )
          : group?.uniqueAcrossSelections
            ? baseOptions.filter((option) =>
                option.id === selectedOptions[feature.id] ||
                !Object.entries(selectedOptions).some(([featureId, optionId]) =>
                  featureId !== feature.id &&
                  optionId === option.id &&
                  selectableProgressionFeatures.find((candidate) => candidate.id === featureId)?.optionGroupId === feature.optionGroupId,
                ),
              )
          : feature.requiredSpellLevel !== undefined
            ? baseOptions.filter((option) => (option as CharacterOption).spellLevel === feature.requiredSpellLevel)
          : feature.maximumSpellLevel !== undefined
            ? baseOptions.filter((option) => ((option as CharacterOption).spellLevel ?? 0) <= feature.maximumSpellLevel!)
            : feature.optionGroupId === "witch-hexes"
              ? baseOptions.filter((option) => option.id !== specificPatron?.hexId && (!herbWitchCauldron || option.id !== "hex-cauldron")
                && ((option as CharacterOption).repeatable
                || option.id === selectedOptions[feature.id]
                || !Object.entries(selectedOptions).some(([featureId, optionId]) => featureId !== feature.id && optionId === option.id)))
              : baseOptions;
    const eligibleOptions = (options as CharacterOption[]).filter(
      (option) => (!option.spellId || !unavailableAncestrySpellIds.has(option.spellId))
        && (feature.optionGroupId !== speakerRevelationGroupId || option.minimumLevel <= feature.level)
        && (!feature.id.startsWith(hatefulRagerEnemyPrefix) || option.id === selectedOptions[feature.id]
          || !hatefulEnemyFeatures.some(({ id }) => id !== feature.id && selectedOptions[id] === option.id)),
    );
    const levelAwareOptions = eligibleOptions.map((option) => {
      const richOption = option;
      if (featureClassId === "shaman" && option.id === "shaman-hex-witch") {
        const borrowed = shamanWitchHexOptions(shamanClassLevel, shamanHexes, witchHexes, normalShamanHexIds.has("shaman-hex-chant"), spiritShaman);
        return { ...option, choice: { key: shamanWitchHexChoiceKey, label: "Borrowed hex",
          options: borrowed.map(({ id, name }) => ({ id, name })).sort((left, right) => left.name.localeCompare(right.name)) } };
      }
      if (featureCharacterClass?.optionClassSkillExclusions?.includes(feature.optionGroupId!) || richOption.mysterySpells) {
        const mysterySpells = richOption.mysterySpells?.filter((spell) => !featureCharacterClass?.bonusSpellReplacementClassLevels?.includes(spell.oracleLevel));
        return {
          ...option,
          ...(featureCharacterClass?.optionClassSkillExclusions?.includes(feature.optionGroupId!) ? { classSkills: undefined } : {}),
          ...(richOption.mysterySpells ? { mysterySpells: mysterySpells?.length ? mysterySpells : undefined } : {}),
        };
      }
      return richOption.powers && feature.optionGroupId === "blood-arcanist-bloodlines"
        ? { ...option, powers: richOption.powers.filter((power) => power.level <= featureClassLevel) }
        : option;
    });
    return {
      id: feature.id,
      name: feature.name,
      level: feature.minimumEffectiveLevel ?? feature.level,
      classLevel: featureClassLevel,
      favoredTerrainBaseBonus: feature.favoredTerrainBaseBonus,
      companionRoster: feature.companionRoster,
      options: levelAwareOptions,
      selected: levelAwareOptions.find(
        (option) => option.id === selectedOptions[feature.id],
      ),
      requiredOptionId: feature.requiredOptionId,
      requiredOptionMessage: feature.requiredOptionMessage,
    };
  });
  const hatefulEnemies = hatefulRagerEnemies(
    classOptionChoices.filter(({ id }) => id.startsWith(hatefulRagerEnemyPrefix)), selectedOptions,
  );
  const signatureSpellChoicePrefix = "arcanist-spell-specialist-signature-spells-";
  const updateClassOption = (featureId: string, optionId: string) => {
    const currentOptionId = selectedOptions[featureId] ?? "";
    if (
      featureId.startsWith(signatureSpellChoicePrefix) &&
      currentOptionId &&
      optionId !== currentOptionId
    ) {
      if (!optionId) {
        setSaveNotice("A signature spell must be exchanged for another spell of the same level; it cannot be left empty.");
        return;
      }
      if (signatureSpellExchangeCredits <= 0) {
        setSaveNotice("Gain another Arcanist class level before exchanging a signature spell.");
        return;
      }
      setSignatureSpellExchangeCredits((current) => Math.max(0, current - 1));
      setSaveNotice(`Exchanged one signature spell. ${signatureSpellExchangeCredits - 1} exchange${signatureSpellExchangeCredits - 1 === 1 ? "" : "s"} remain from Arcanist levels gained.`);
    }
    setSelectedOptions((current) => {
      const updated = { ...current, [featureId]: optionId };
      if (featureId === "witch-familiar-1" && optionId !== current[featureId])
        return replaceSiphonerFamiliar(updated);
      if (featureId === seasonWitchFeatureId || featureId === seasonWitchHexFeatureId)
        return normalizeSeasonWitchChoices(progressionClasses.find(({ id }) => id === "witch"), updated);
      if (featureId === bondedSpiritFeatureId)
        return normalizeSpiritGuideChoices(updated, spiritGuide, oracleClassLevel, spiritGuideSpirits, spiritGuideHexes);
      return featureId === "shaman-spirit-1" || featureId === "shaman-wandering-spirit-4" || featureId === visionaryWanderingSpiritId
        ? normalizeShamanChoices(spiritShaman, shamanClassLevel, updated, shamanHexes, witchHexes)
        : updated;
    });
    const nextAlignment = optionGroups.flatMap((group) => group.options).find((option) => option.id === optionId)?.alignment;
    if (nextAlignment) setAlignment(nextAlignment as Alignment);
  };
  const signatureSpellChoiceChangeRules = Object.fromEntries(
    classOptionChoices
      .filter((choice) => choice.id.startsWith(signatureSpellChoicePrefix))
      .map((choice) => {
        const selected = Boolean(selectedOptions[choice.id]);
        const available = signatureSpellExchangeCredits > 0;
        return [choice.id, {
          locked: selected && !available,
          preventClear: true,
          message: selected
            ? available
              ? `${signatureSpellExchangeCredits} signature spell exchange${signatureSpellExchangeCredits === 1 ? "" : "s"} available from Arcanist levels gained.`
              : "Locked until another Arcanist class level is gained."
            : "Choose this signature spell once; later changes use one level-up exchange.",
        }];
      }),
  );
  const updateTrait = (index: number, traitId: string) =>
    setSelectedTraitIds((current) => {
      const next = [...current];
      if (traitId) next[index] = traitId;
      else next.splice(index, 1);
      const normalized = normalizeSelectedTraits(next, traits);
      setSelectedTraitChoices((choices) =>
        normalizeSelectedTraitChoices(choices, normalized, traits, {
          spells,
          classes,
          classId,
        }),
      );
      return normalized;
    });
  const updateTraitChoice = (traitId: string, choice: string) =>
    setSelectedTraitChoices((current) =>
      normalizeSelectedTraitChoices(
        { ...current, [traitId]: choice },
        selectedTraitIds,
        traits,
        { spells, classes, classId },
      ),
    );

  const castingAbility =
    characterClass.spellcasting &&
    abilityNames.includes(
      characterClass.spellcasting.ability as keyof typeof abilities,
    )
      ? (characterClass.spellcasting.ability as keyof typeof abilities)
      : null;
  const castingAbilityScore = castingAbility ? abilities[castingAbility] : 10;
  const castingSaveDcScore = castingAbilityScore + (characterClass.spellcastingAbilityScoreBonus ?? 0);
  const isSpontaneous =
    characterClass.spellcasting?.castingType === "spontaneous";
  const preparedCasting = useMemo(
    () =>
      characterClass.spellcasting && !isSpontaneous
        ? spellcastingProgression(characterClass, primarySpellcastingLevel, {
            abilityScore: castingAbilityScore,
          })
        : null,
    [
      castingAbilityScore,
      characterClass,
      isSpontaneous,
      primarySpellcastingLevel,
    ],
  );
  const spontaneousCasting = useMemo(
    () =>
      isSpontaneous
        ? spontaneousSpellcastingProgression(
            characterClass,
            primarySpellcastingLevel,
            { abilityScore: castingAbilityScore },
          )
        : null,
    [
      castingAbilityScore,
      characterClass,
      isSpontaneous,
      primarySpellcastingLevel,
    ],
  );
  const spellSlots = useMemo(
    () => spontaneousCasting?.slots ?? preparedCasting?.slots ?? [],
    [preparedCasting, spontaneousCasting],
  );
  const maximumSpellLevel =
    spontaneousCasting?.maximumSpellLevel ??
    preparedCasting?.maximumSpellLevel ??
    0;
  const hasSpellcasting = Boolean(preparedCasting || spontaneousCasting);
  const spiritOptions = optionGroups.find(({ id }) => id === "shaman-spirits")?.options ?? [];
  const shamanCastingLevel = effectiveSpellcastingLevelMap.shaman ?? shamanClassLevel;
  const waitingForShamanSpellRules = !archetypeCatalogueLoaded && allSelectedArchetypes.some(({ classId, id }) =>
    classId === "shaman" || id === "witch-coral-witch");
  const additionalShamanSpells = useMemo(() => {
    if (!spiritShaman) return [];
    const maximum = spellcastingProgression(spiritShaman, shamanCastingLevel, { abilityScore: abilities.wisdom })?.maximumSpellLevel ?? 0;
    return shamanAdditionalPreparedSpells(spiritShaman, shamanClassLevel, maximum, shamanSpiritOptions, spiritOptions, spells, coralFluidMagic);
  }, [abilities.wisdom, coralFluidMagic, shamanSpiritOptions, shamanCastingLevel, shamanClassLevel, spells, spiritOptions, spiritShaman]);
  const shamanSpellsDraftRevision = spellDraftRevision.current;
  useEffect(() => {
    if (waitingForShamanSpellRules || shamanSpellsDraftRevision !== spellDraftRevision.current) return;
    const eligible = new Set(additionalShamanSpells.map(({ id }) => id));
    setExtraSelectedSpellsByClass((current) => {
      const prepared = current.shaman;
      if (!prepared) return current;
      const next = prepared.filter((id) => (!id.startsWith(fluidMagicSpellPrefix) && !id.startsWith(grimoireSpellPrefix)) || eligible.has(id));
      return next.length === prepared.length ? current : { ...current, shaman: next };
    });
  }, [additionalShamanSpells, shamanSpellsDraftRevision, waitingForShamanSpellRules]);
  const baseAvailableSpells = useMemo(
    () =>
      hasSpellcasting
        ? mergeSpellLists(spellsAvailableToClass(
            spells,
            characterClass.spellListClassId ?? characterClass.id,
            maximumSpellLevel,
            characterClass.spellListAdditions,
            characterClass.spellListExclusions,
          ), [
            ...spellsFromArchetypeGrants(spells, characterClass.spellGrants, characterClass.id, primaryClassLevel, maximumSpellLevel, "list"),
            ...(characterClass.id === "shaman" ? additionalShamanSpells : []),
          ])
        : [],
    [
      characterClass.id,
      characterClass.spellListClassId,
      characterClass.spellListAdditions,
      characterClass.spellListExclusions,
      characterClass.spellGrants,
      additionalShamanSpells,
      hasSpellcasting,
      maximumSpellLevel,
      primaryClassLevel,
      spells,
    ],
  );
  const spellMasteryCatalogue = useMemo(() => {
    const arcanistLevel = classLevelMap.arcanist ?? 0;
    const highestSpellLevel = arcanistLevel > 0 ? Math.min(9, Math.floor((arcanistLevel + 1) / 2)) : 0;
    return hasMagaambyanInitiate
      ? spellsAvailableToClass(spells, "arcanist", highestSpellLevel)
      : [];
  }, [classLevelMap.arcanist, hasMagaambyanInitiate, spells]);
  const spellMasterySpellIds = useMemo(
    () => Object.entries(selectedOptions)
      .filter(([key]) => key.startsWith(magaambyanMasteryKeyPrefix))
      .sort(([left], [right]) => Number(left.slice(magaambyanMasteryKeyPrefix.length)) - Number(right.slice(magaambyanMasteryKeyPrefix.length)))
      .map(([, spellId]) => spellId),
    [selectedOptions],
  );
  const updateSpellMasterySpellIds = (spellIds: string[]) => setSelectedOptions((current) => {
    const next = Object.fromEntries(Object.entries(current).filter(([key]) => !key.startsWith(magaambyanMasteryKeyPrefix)));
    spellIds.slice(0, spellMasteryLimit).forEach((spellId, index) => { next[`${magaambyanMasteryKeyPrefix}${index}`] = spellId; });
    return next;
  });
  useEffect(() => {
    const legalIds = new Set(spellMasteryCatalogue.map((spell) => spell.id));
    const normalized = [...new Set(spellMasterySpellIds.filter((spellId) => legalIds.has(spellId)))].slice(0, spellMasteryLimit);
    if (normalized.length !== spellMasterySpellIds.length || normalized.some((spellId, index) => spellId !== spellMasterySpellIds[index])) updateSpellMasterySpellIds(normalized);
  }, [spellMasteryCatalogue, spellMasteryLimit, spellMasterySpellIds]);
  const bloodlineSpells = useMemo(
    () =>
      classId === "sorcerer"
        ? bloodlineBonusSpells(
            spells,
            selectedBloodline,
            primaryClassLevel,
            characterClass.id,
          ).filter(
            (spell) =>
              spell.levelByClass[characterClass.id] <= maximumSpellLevel,
          )
        : [],
    [
      characterClass.id,
      classId,
      maximumSpellLevel,
      primaryClassLevel,
      selectedBloodline,
      spells,
    ],
  );
  const mysterySpells = useMemo(
    () =>
      classId === "oracle"
        ? mysteryBonusSpells(
            spells,
            selectedMystery,
            primaryClassLevel,
            characterClass.id,
            characterClass.bonusSpellReplacementClassLevels,
          ).filter(
            (spell) =>
              spell.levelByClass[characterClass.id] <= maximumSpellLevel,
          )
        : [],
    [
      characterClass.bonusSpellReplacementClassLevels,
      characterClass.id,
      classId,
      maximumSpellLevel,
      primaryClassLevel,
      selectedMystery,
      spells,
    ],
  );
  const patronSpells = useMemo(
    () =>
      classId === "witch"
        ? witchPatronSpells(
            spells,
            selectedWitchPatron,
            primaryClassLevel,
            characterClass.id,
            characterClass.bonusSpellReplacementClassLevels,
          ).filter(
            (spell) =>
              spell.levelByClass[characterClass.id] <= maximumSpellLevel,
          )
        : [],
    [
      characterClass.id,
      characterClass.bonusSpellReplacementClassLevels,
      classId,
      maximumSpellLevel,
      primaryClassLevel,
      selectedWitchPatron,
      spells,
    ],
  );
  const selectedOptionSpellChoices = useMemo(
    () =>
      [...Object.entries(selectedOptions).flatMap(([featureId, optionId]) => {
        const option = optionGroups
          .flatMap((group) => group.options)
          .find((candidate) => candidate.id === optionId);
        if (option?.spellId) return [option];
        if (optionId.startsWith("archetype-spell-choice-")) {
          const feature = selectableProgressionFeatures.find((candidate) => candidate.id === featureId);
          const spell = spells.find((candidate) => `archetype-spell-choice-${candidate.id}` === optionId);
          if (feature?.spellChoiceClassId && feature.requiredSpellLevel !== undefined && spell)
            return [archetypeSpellChoiceOption(spell, characterClass.id, feature.spellChoiceClassId, feature.requiredSpellLevel)];
        }
        if (featureId.startsWith("arcanist-spell-specialist-signature-spells-") && optionId.startsWith("spell-specialist-signature-spells-")) {
          const spell = spells.find((candidate) => `spell-specialist-signature-spells-${candidate.id}` === optionId);
          return spell ? [signatureSpellOption(spell)] : [];
        }
        return [];
      }), ...characterClass.features
        .filter((feature) => feature.level <= primaryClassLevel && feature.grantsAllOptions && feature.optionGroupId)
        .flatMap((feature) => optionGroups.find((group) => group.id === feature.optionGroupId)?.options ?? [])
        .filter((option) => option.minimumLevel <= primaryClassLevel)],
    [characterClass.features, characterClass.id, primaryClassLevel, selectableProgressionFeatures, selectedOptions, spells],
  );
  const selectedOptionSpells = useMemo(
    () =>
      selectedOptionSpellChoices
        .filter((option) => option.classIds.includes(characterClass.id))
        .flatMap((option) => {
          const spell = spells.find(
            (candidate) => candidate.id === option.spellId,
          );
          const spellLevel =
            option.spellLevel ?? spell?.levelByClass[characterClass.id];
          return spell &&
            spellLevel !== undefined &&
            (option.ignoresMaximumSpellLevel || spellLevel <= maximumSpellLevel)
            ? [
                {
                  ...spell,
                  selectedAccessOnly: Boolean(option.spellAccessOnly),
                  levelByClass: {
                    ...spell.levelByClass,
                    [characterClass.id]: spellLevel,
                  },
                },
              ]
            : [];
        }),
    [characterClass.id, maximumSpellLevel, selectedOptionSpellChoices, spells],
  );
  const archetypeBonusSpells = useMemo(
    () => mergeSpellLists(
      spellsFromAdditions(spells, characterClass.bonusSpellAdditions, characterClass.id, maximumSpellLevel),
      [
        ...spellsFromArchetypeGrants(spells, characterClass.spellGrants, characterClass.id, primaryClassLevel, maximumSpellLevel, "known", activeEffects.map((effect) => effect.name), Object.values(selectedOptions)),
        ...spellsFromAdjustedChoices(spells, characterClass, primaryClassLevel, maximumSpellLevel, selectedOptions),
      ],
    ),
    [activeEffects, characterClass, maximumSpellLevel, primaryClassLevel, selectedOptions, spells],
  );
  const grantedSpells = useMemo(
    () => withoutExcludedSpells([
      ...bloodlineSpells,
      ...mysterySpells,
      ...patronSpells,
      ...oracleBondedSpiritSpells(characterClass, primaryClassLevel, maximumSpellLevel, selectedOptions, spiritGuideSpirits, spells),
      ...selectedOptionSpells.filter((spell) => !spell.selectedAccessOnly),
      ...archetypeBonusSpells,
      ...hauntedCurseSpells(spells, oracleCurse.hauntedSpellAdditions, characterClass.id, maximumSpellLevel),
      ...oracleCureInflictSpells(baseAvailableSpells, characterClass, selectedOptions),
    ], characterClass.spellListExclusions),
    [archetypeBonusSpells, baseAvailableSpells, bloodlineSpells, characterClass, maximumSpellLevel, mysterySpells, oracleCurse, patronSpells, primaryClassLevel, selectedOptions, selectedOptionSpells, spells],
  );
  const availableSpells = useMemo(
    () => mergeSpellLists(baseAvailableSpells, [...grantedSpells, ...selectedOptionSpells]),
    [baseAvailableSpells, grantedSpells, selectedOptionSpells],
  );
  const primaryArchetypeSpellBonuses = useMemo(
    () => spellCatalogueModifiers(availableSpells, characterClass, primaryClassLevel, effectiveSelectedOptionIds, {
      bonus: invocationBonuses.curiosity, patronSpells,
    }),
    [availableSpells, characterClass, effectiveSelectedOptionIds, invocationBonuses.curiosity, patronSpells, primaryClassLevel],
  );
  const grantedSpellIds = useMemo(
    () => grantedSpells.map((spell) => spell.id),
    [grantedSpells],
  );
  const spellDcs = hasSpellcasting
    ? Object.fromEntries(
        Array.from({ length: Math.max(maximumSpellLevel, ...selectedOptionSpellChoices.filter((option) => option.classIds.includes(characterClass.id)).map((option) => option.spellLevel ?? 0)) + 1 }, (_, spellLevel) => [
          spellLevel,
          spellSaveDC(castingSaveDcScore, spellLevel) + activeEffects.filter((effect) => effect.target === "spellSaveDc").reduce((total, effect) => total + effect.bonus, 0),
        ]),
      )
    : {};
  const preparedLimits = useMemo(
    () => {
      const costs = preparedCapacityCosts(selectedOptionSpellChoices, characterClass.id);
      return (preparedCasting?.prepared ?? []).map((entry) => ({ ...entry, count: Math.max(0, entry.count - (costs[entry.level] ?? 0)) }));
    },
    [characterClass.id, preparedCasting, selectedOptionSpellChoices],
  );
  const knownLimits = useMemo(
    () => (spontaneousCasting?.known ?? []).map((entry) => ({
      ...entry,
      count: entry.level > 0 && characterClass.recentSpellLevelsKnownCount && characterClass.recentSpellLevelsKnownDivisor && entry.level > maximumSpellLevel - characterClass.recentSpellLevelsKnownCount
        ? Math.ceil(entry.count / characterClass.recentSpellLevelsKnownDivisor)
        : entry.count,
    })),
    [characterClass.recentSpellLevelsKnownCount, characterClass.recentSpellLevelsKnownDivisor, maximumSpellLevel, spontaneousCasting],
  );
  const oppositionSchoolIds = useMemo(
    () => oppositionSchoolsFromOptions(classId, selectedOptions),
    [classId, selectedOptions],
  );
  const craftingOppositionSchools = useMemo(
    () => oppositionSchoolIds.map((optionId) => {
      const id = optionId.replace(/^wizard-opposition-/, "");
      return { id, name: id.charAt(0).toUpperCase() + id.slice(1) };
    }),
    [oppositionSchoolIds],
  );
  const primaryOnDemandSpellCosts = useMemo(
    () => onDemandSpellCosts(selectedOptionSpellChoices, characterClass.id, primaryClassLevel),
    [characterClass.id, primaryClassLevel, selectedOptionSpellChoices],
  );
  const elementalMasterPreparation = useMemo(
    () => elementalMasterPreparationFromOptions(characterClass, selectedOptions),
    [characterClass, selectedOptions],
  );
  const secondaryCastingAbility =
    secondaryCharacterClass?.spellcasting &&
    abilityNames.includes(
      secondaryCharacterClass.spellcasting.ability as keyof typeof abilities,
    )
      ? (secondaryCharacterClass.spellcasting.ability as keyof typeof abilities)
      : null;
  const secondaryCastingAbilityScore = secondaryCastingAbility
    ? abilities[secondaryCastingAbility]
    : 10;
  const secondaryCastingSaveDcScore = secondaryCastingAbilityScore + (secondaryCharacterClass?.spellcastingAbilityScoreBonus ?? 0);
  const secondaryIsSpontaneous =
    secondaryCharacterClass?.spellcasting?.castingType === "spontaneous";
  const secondaryPreparedCasting = useMemo(
    () =>
      secondaryCharacterClass?.spellcasting && !secondaryIsSpontaneous
        ? spellcastingProgression(
            secondaryCharacterClass,
            secondarySpellcastingLevel,
            { abilityScore: secondaryCastingAbilityScore },
          )
        : null,
    [
      secondaryCastingAbilityScore,
      secondaryCharacterClass,
      secondaryIsSpontaneous,
      secondarySpellcastingLevel,
    ],
  );
  const secondarySpontaneousCasting = useMemo(
    () =>
      secondaryCharacterClass && secondaryIsSpontaneous
        ? spontaneousSpellcastingProgression(
            secondaryCharacterClass,
            secondarySpellcastingLevel,
            { abilityScore: secondaryCastingAbilityScore },
          )
        : null,
    [
      secondaryCastingAbilityScore,
      secondaryCharacterClass,
      secondaryIsSpontaneous,
      secondarySpellcastingLevel,
    ],
  );
  const secondarySpellSlots = useMemo(
    () =>
      secondarySpontaneousCasting?.slots ??
      secondaryPreparedCasting?.slots ??
      [],
    [secondaryPreparedCasting, secondarySpontaneousCasting],
  );
  const secondaryMaximumSpellLevel =
    secondarySpontaneousCasting?.maximumSpellLevel ??
    secondaryPreparedCasting?.maximumSpellLevel ??
    0;
  const secondaryHasSpellcasting = Boolean(
    secondaryPreparedCasting || secondarySpontaneousCasting,
  );
  const secondarySelectedBloodline = useMemo(
    () =>
      secondaryCharacterClass
        ? bloodlineFromOptions(secondaryCharacterClass.id, selectedOptions)
        : undefined,
    [secondaryCharacterClass, selectedOptions],
  );
  const secondarySelectedMystery = useMemo(
    () =>
      secondaryCharacterClass
        ? mysteryFromOptions(secondaryCharacterClass.id, selectedOptions)
        : undefined,
    [secondaryCharacterClass, selectedOptions],
  );
  const secondarySelectedWitchPatron = useMemo(
    () =>
      secondaryCharacterClass
        ? witchPatronFromOptions(secondaryCharacterClass.id, selectedOptions)
        : undefined,
    [secondaryCharacterClass, selectedOptions],
  );
  const secondaryBaseSpells = useMemo(
    () =>
      secondaryHasSpellcasting && secondaryCharacterClass
        ? mergeSpellLists(spellsAvailableToClass(
            spells,
            secondaryCharacterClass.spellListClassId ?? secondaryCharacterClass.id,
            secondaryMaximumSpellLevel,
            secondaryCharacterClass.spellListAdditions,
            secondaryCharacterClass.spellListExclusions,
          ), [
            ...spellsFromArchetypeGrants(spells, secondaryCharacterClass.spellGrants, secondaryCharacterClass.id, secondaryClassLevel, secondaryMaximumSpellLevel, "list"),
            ...(secondaryCharacterClass.id === "shaman" ? additionalShamanSpells : []),
          ])
        : [],
    [
      secondaryCharacterClass,
      secondaryHasSpellcasting,
      secondaryMaximumSpellLevel,
      secondaryClassLevel,
      activeEffects,
      additionalShamanSpells,
      spells,
    ],
  );
  const secondaryBloodlineSpells = useMemo(
    () =>
      secondaryCharacterClass?.id === "sorcerer"
        ? bloodlineBonusSpells(
            spells,
            secondarySelectedBloodline,
            secondaryClassLevel,
            secondaryCharacterClass.id,
          ).filter(
            (spell) =>
              spell.levelByClass[secondaryCharacterClass.id] <=
              secondaryMaximumSpellLevel,
          )
        : [],
    [
      secondaryCharacterClass,
      secondaryClassLevel,
      secondaryMaximumSpellLevel,
      secondarySelectedBloodline,
      spells,
    ],
  );
  const secondaryMysterySpells = useMemo(
    () =>
      secondaryCharacterClass?.id === "oracle"
        ? mysteryBonusSpells(
            spells,
            secondarySelectedMystery,
            secondaryClassLevel,
            secondaryCharacterClass.id,
            secondaryCharacterClass.bonusSpellReplacementClassLevels,
          ).filter(
            (spell) =>
              spell.levelByClass[secondaryCharacterClass.id] <=
              secondaryMaximumSpellLevel,
          )
        : [],
    [
      secondaryCharacterClass,
      secondaryClassLevel,
      secondaryMaximumSpellLevel,
      secondarySelectedMystery,
      spells,
    ],
  );
  const secondaryPatronSpells = useMemo(
    () =>
      secondaryCharacterClass?.id === "witch"
        ? witchPatronSpells(
            spells,
            secondarySelectedWitchPatron,
            secondaryClassLevel,
            secondaryCharacterClass.id,
            secondaryCharacterClass.bonusSpellReplacementClassLevels,
          ).filter(
            (spell) =>
              spell.levelByClass[secondaryCharacterClass.id] <=
              secondaryMaximumSpellLevel,
          )
        : [],
    [
      secondaryCharacterClass,
      secondaryClassLevel,
      secondaryMaximumSpellLevel,
      secondarySelectedWitchPatron,
      spells,
    ],
  );
  const secondarySelectedOptionSpells = useMemo(
    () =>
      !secondaryCharacterClass
        ? []
        : selectedOptionSpellChoices
            .filter((option) =>
              option.classIds.includes(secondaryCharacterClass.id),
            )
            .flatMap((option) => {
              const spell = spells.find(
                (candidate) => candidate.id === option.spellId,
              );
              const spellLevel =
                option.spellLevel ??
                spell?.levelByClass[secondaryCharacterClass.id];
              return spell &&
                spellLevel !== undefined &&
                spellLevel <= secondaryMaximumSpellLevel
                ? [
                    {
                      ...spell,
                      selectedAccessOnly: Boolean(option.spellAccessOnly),
                      levelByClass: {
                        ...spell.levelByClass,
                        [secondaryCharacterClass.id]: spellLevel,
                      },
                    },
                  ]
                : [];
            }),
    [
      secondaryCharacterClass,
      secondaryMaximumSpellLevel,
      selectedOptionSpellChoices,
      spells,
    ],
  );
  const secondaryGrantedSpells = useMemo(
    () => withoutExcludedSpells([
      ...secondaryBloodlineSpells,
      ...secondaryMysterySpells,
      ...secondaryPatronSpells,
      ...oracleBondedSpiritSpells(secondaryCharacterClass, secondaryClassLevel, secondaryMaximumSpellLevel, selectedOptions, spiritGuideSpirits, spells),
      ...secondarySelectedOptionSpells.filter((spell) => !spell.selectedAccessOnly),
      ...spellsFromAdditions(spells, secondaryCharacterClass?.bonusSpellAdditions, secondaryCharacterClass?.id ?? "", secondaryMaximumSpellLevel),
      ...spellsFromArchetypeGrants(spells, secondaryCharacterClass?.spellGrants, secondaryCharacterClass?.id ?? "", secondaryClassLevel, secondaryMaximumSpellLevel, "known", activeEffects.map((effect) => effect.name), Object.values(selectedOptions)),
      ...spellsFromAdjustedChoices(spells, secondaryCharacterClass, secondaryClassLevel, secondaryMaximumSpellLevel, selectedOptions),
      ...hauntedCurseSpells(spells, oracleCurse.hauntedSpellAdditions, secondaryCharacterClass?.id ?? "", secondaryMaximumSpellLevel),
      ...oracleCureInflictSpells(secondaryBaseSpells, secondaryCharacterClass, selectedOptions),
    ], secondaryCharacterClass?.spellListExclusions),
    [
      secondaryBloodlineSpells,
      secondaryBaseSpells,
      secondaryMysterySpells,
      secondaryPatronSpells,
      secondarySelectedOptionSpells,
      secondaryCharacterClass,
      secondaryCharacterClass?.spellListExclusions,
      secondaryMaximumSpellLevel,
      secondaryClassLevel,
      oracleCurse,
      selectedOptions,
      spells,
    ],
  );
  const secondaryAvailableSpells = useMemo(
    () => mergeSpellLists(secondaryBaseSpells, [...secondaryGrantedSpells, ...secondarySelectedOptionSpells]),
    [secondaryBaseSpells, secondaryGrantedSpells, secondarySelectedOptionSpells],
  );
  const secondaryArchetypeSpellBonuses = useMemo(
    () => secondaryCharacterClass
      ? spellCatalogueModifiers(secondaryAvailableSpells, secondaryCharacterClass, secondaryClassLevel, effectiveSelectedOptionIds, {
        bonus: invocationBonuses.curiosity, patronSpells: secondaryPatronSpells,
      })
      : {},
    [effectiveSelectedOptionIds, invocationBonuses.curiosity, secondaryAvailableSpells, secondaryCharacterClass, secondaryClassLevel, secondaryPatronSpells],
  );
  const secondaryGrantedSpellIds = useMemo(
    () => secondaryGrantedSpells.map((spell) => spell.id),
    [secondaryGrantedSpells],
  );
  const secondaryPreparedLimits = useMemo(
    () => {
      const costs = secondaryCharacterClass ? preparedCapacityCosts(selectedOptionSpellChoices, secondaryCharacterClass.id) : {};
      return (secondaryPreparedCasting?.prepared ?? []).map((entry) => ({ ...entry, count: Math.max(0, entry.count - (costs[entry.level] ?? 0)) }));
    },
    [secondaryCharacterClass, secondaryPreparedCasting, selectedOptionSpellChoices],
  );
  const secondaryKnownLimits = useMemo(
    () => (secondarySpontaneousCasting?.known ?? []).map((entry) => ({
      ...entry,
      count: entry.level > 0 && secondaryCharacterClass?.recentSpellLevelsKnownCount && secondaryCharacterClass.recentSpellLevelsKnownDivisor && entry.level > secondaryMaximumSpellLevel - secondaryCharacterClass.recentSpellLevelsKnownCount
        ? Math.ceil(entry.count / secondaryCharacterClass.recentSpellLevelsKnownDivisor)
        : entry.count,
    })),
    [secondaryCharacterClass, secondaryMaximumSpellLevel, secondarySpontaneousCasting],
  );
  const secondarySpellDcs = secondaryHasSpellcasting
    ? Object.fromEntries(
        Array.from(
          { length: secondaryMaximumSpellLevel + 1 },
          (_, spellLevel) => [
            spellLevel,
            spellSaveDC(secondaryCastingSaveDcScore, spellLevel),
          ],
        ),
      )
    : {};
  const secondaryOppositionSchoolIds = useMemo(
    () =>
      oppositionSchoolsFromOptions(
        secondaryCharacterClass?.id ?? "",
        selectedOptions,
      ),
    [secondaryCharacterClass, selectedOptions],
  );
  const secondaryOnDemandSpellCosts = useMemo(
    () => secondaryCharacterClass ? onDemandSpellCosts(selectedOptionSpellChoices, secondaryCharacterClass.id, secondaryClassLevel) : {},
    [secondaryCharacterClass, secondaryClassLevel, selectedOptionSpellChoices],
  );
  const secondaryElementalMasterPreparation = useMemo(
    () => elementalMasterPreparationFromOptions(secondaryCharacterClass, selectedOptions),
    [secondaryCharacterClass, selectedOptions],
  );
  const witchFavoredSpellKeys = Array.from({
    length: ancestryId === "orc" && classId === "witch" ? favoredClassAlternateBonuses["orc-witch-spell"] ?? 0 : 0,
  }, (_, index) => `orc-witch-favored-spell-${index + 1}`);
  const sourceBookFor = (
    selectedClassId: string,
    selectedClassLevel: number,
    maximumLevel: number,
    catalogue: typeof spells,
    automaticSpellIds: string[],
  ) => {
    const sourceBookRewardIds = selectedClassId === "alchemist"
      ? ["human-alchemist-formula"]
      : selectedClassId === "witch"
        ? ["human-witch-spell", "half-elf-witch-spell"]
        : [];
    const bonusSourceSpells = sourceBookRewardIds.reduce((total, rewardId) => {
      const reward = alternateFavoredClassRewards.find(item => item.id === rewardId);
      return total + (reward ? alternateRewardValue(reward, favoredClassAlternateBonuses[rewardId] ?? 0) : 0);
    }, 0);
    const capacity = preparedSourceSpellCapacity(
      selectedClassId,
      selectedClassLevel,
      selectedClassId === "witch" ? witchHexIntelligence : combat.abilityModifiers.intelligence,
      bonusSourceSpells,
    );
    if (capacity === null) return undefined;
    const learnedCantripIds = selectedClassId === "witch" && hasWinterWitchCantrips ? ["ray-of-frost"] : undefined;
    const grantedSourceSpells = selectedClassId === "witch" && wyrmCopiedSpellIds.length > 0
      ? [...new Set([...automaticSpellIds, ...wyrmCopiedSpellIds])] : automaticSpellIds;
    const favoredChoices = selectedClassId === "witch" ? witchFavoredSpellKeys : [];
    const eligibleFavoredSpells = favoredChoices.length > 0 ? catalogue.filter(({ id, levelByClass }) =>
      levelByClass.witch > 0 && levelByClass.witch < maximumLevel && !grantedSourceSpells.includes(id)) : [];
    const eligibleFavoredIds = new Set(eligibleFavoredSpells.map(({ id }) => id));
    const favoredSpellIds = new Set<string>();
    const favoredSlots = favoredChoices.map((key) => {
      const selected = selectedOptions[key];
      const spellId = eligibleFavoredIds.has(selected) && !favoredSpellIds.has(selected) ? selected : "";
      if (spellId) favoredSpellIds.add(spellId);
      return { key, spellId };
    });
    const automaticallyKnown = favoredSpellIds.size ? [...grantedSourceSpells, ...favoredSpellIds] : grantedSourceSpells;
    const normalizeSourceSpells = (ids: string[]) => normalizePreparedSourceSpells(
      ids,
      catalogue,
      selectedClassId,
      maximumLevel,
      capacity,
      automaticallyKnown,
      learnedCantripIds,
    );
    const knownSpellIds = normalizeSourceSpells(knownPreparedSpellsByClass[selectedClassId] ?? []);
    return {
      label:
        selectedClassId === "witch" && hasWitchBondedItem ? "Bonded item spellbook"
          : selectedClassId === "witch" && hasFetishMask ? "Fetish mask spellbook"
          : selectedClassId === "witch" && hasWyrmHoard ? "Hoard spellbook"
          : selectedClassId === "witch" && hasCartomancerDeck ? "Harrow spell deck"
          : selectedClassId === "witch" && hasProtectingVeil ? "Veil spellbook"
            : selectedClassId === "alchemist" || selectedClassId === "investigator" ? "Formula book" : "Familiar spellbook",
      readOnly: selectedClassId === "witch" && (maskDestroyed || (hasWitchBondedItem && !witchBondedItemAvailable(selectedOptions)) || (hasWyrmHoard && !wyrmHoardFunded)),
      catalogue,
      knownSpellIds,
      automaticSpellIds: automaticallyKnown,
      learnedCantripIds,
      capacity,
      bonusCapacity: bonusSourceSpells,
      favoredChoices: favoredSlots.length ? {
        slots: favoredSlots,
        spells: eligibleFavoredSpells.filter(({ id }) => !knownSpellIds.includes(id)),
        onChange: (key: string, spellId: string) => setSelectedOptions((options) => ({ ...options, [key]: spellId })),
      } : undefined,
      onChange: (ids: string[]) =>
        setKnownPreparedSpellsByClass((current) => ({
          ...current,
          [selectedClassId]: normalizeSourceSpells(ids),
        })),
    };
  };
  const primarySourceBook = sourceBookFor(
    characterClass.id,
    primaryClassLevel,
    maximumSpellLevel,
    availableSpells,
    grantedSpellIds,
  );
  const secondarySourceBook = secondaryCharacterClass
    ? sourceBookFor(
        secondaryCharacterClass.id,
        secondaryClassLevel,
        secondaryMaximumSpellLevel,
        secondaryAvailableSpells,
        secondaryGrantedSpellIds,
      )
    : undefined;
  const replacementMaskSpells = useMemo(() => {
    if (maskStatus !== "ritual-ready" || !hasFetishMask) return [];
    const witch = progressionClasses.find(({ id }) => id === "witch");
    if (!witch) return [];
    const castingLevel = effectiveSpellcastingLevelMap.witch ?? witchClassLevel;
    const maximum = spellcastingProgression(witch, castingLevel, { abilityScore: abilities.intelligence })?.maximumSpellLevel ?? 0;
    const patron = witchPatronFromChoices(witchPatrons, selectedOptions);
    const automatic = new Set([
      ...witchPatronSpells(spells, patron, witchClassLevel, witch.id, witch.bonusSpellReplacementClassLevels),
      ...spellsFromArchetypeGrants(spells, witch.spellGrants, witch.id, witchClassLevel, maximum, "known"),
    ].map(({ id }) => id));
    for (const key of witchFavoredSpellKeys) {
      const spell = spells.find(({ id }) => id === selectedOptions[key]);
      if (spell && spell.levelByClass.witch < maximum) automatic.add(spell.id);
    }
    return spellsAvailableToClass(spells, witch.spellListClassId ?? witch.id, maximum, witch.spellListAdditions, witch.spellListExclusions)
      .filter((spell) => spell.levelByClass.witch > 0 && !automatic.has(spell.id))
      .sort((left, right) => left.name.localeCompare(right.name));
  }, [abilities.intelligence, effectiveSpellcastingLevelMap.witch, hasFetishMask, maskStatus, progressionClasses, selectedOptions, spells, witchClassLevel, witchFavoredSpellKeys.join("|")]);
  const primaryPreparedCatalogue = primarySourceBook
    ? preparedSourceAvailableSpells(
        availableSpells,
        characterClass.id,
        primarySourceBook.knownSpellIds,
        primarySourceBook.automaticSpellIds,
        primarySourceBook.learnedCantripIds,
      )
    : availableSpells;
  const secondaryPreparedCatalogue =
    secondaryCharacterClass && secondarySourceBook
      ? preparedSourceAvailableSpells(
          secondaryAvailableSpells,
          secondaryCharacterClass.id,
          secondarySourceBook.knownSpellIds,
          secondarySourceBook.automaticSpellIds,
          secondarySourceBook.learnedCantripIds,
        )
      : secondaryAvailableSpells;
  // Prestige spellcasting advances spells, not the Arcane Reservoir class feature.
  const arcanistLevel = classLevelMap.arcanist ?? 0;
  const reservoir = arcanistLevel
    ? arcaneReservoir(arcanistLevel, { ancestryId, favoredClassId: classId, allocations: favoredClassAlternateBonuses })
    : null;
  const spellReservoirFor = (casterClassId: string) =>
    casterClassId === "arcanist" && reservoir
      ? { current: Math.min(reservoirPoints, reservoir.maximum), ...reservoir, potentMagic: effectiveSelectedOptionIds.includes("potent-magic") }
      : null;
  const bardClassLevel = classLevelMap.bard ?? 0;
  const hasBardicPerformance = bardClassLevel > 0 && !allSelectedArchetypes.some(
    (archetype) => archetype.classId === "bard" && archetype.removesBardicPerformance,
  );
  const druidClassLevel = classLevelMap.druid ?? 0;
  const mutagenDurationMinutes = progression.features.some(({ id }) => id === "alchemist-mutagen-1")
    ? (classLevelMap.alchemist ?? 0) * (progression.features.some(({ id }) => id === "alchemist-persistent-mutagen-14") ? 60 : 10)
      + (ancestryId === "orc" && classId === "alchemist" ? 10 * (favoredClassAlternateBonuses["orc-alchemist-mutagen-duration"] ?? 0) : 0)
    : 0;
  const summonerClassLevel = classLevelMap.summoner ?? 0;
  const eidolonBaseFormId =
    Object.entries(selectedOptions).find(([featureId]) =>
      featureId.startsWith("summoner-eidolon-"),
    )?.[1] ?? "";
  const eidolonEvolutions =
    optionGroups.find((group) => group.id === "eidolon-evolutions")?.options ??
    [];
  const halfElfEidolonReward = alternateFavoredClassRewards.find(
    (reward) => reward.id === "half-elf-summoner-evolutions",
  );
  const bonusEidolonEvolutionPoints = halfElfEidolonReward
    ? alternateRewardValue(
        halfElfEidolonReward,
        favoredClassAlternateBonuses[halfElfEidolonReward.id] ?? 0,
      )
    : 0;
  const companionDescriptors = useMemo(() => {
    const descriptors: CompanionDescriptor[] = [];
    const selectedValue = (prefix: string) =>
      Object.entries(selectedOptions).find(([featureId]) =>
        featureId.startsWith(prefix),
      )?.[1] ?? "";
    const optionDefinition = (optionId: string) =>
      optionGroups.flatMap((group) => group.options).find((option) => option.id === optionId);
    const optionLabel = (optionId: string, fallback: string) =>
      optionDefinition(optionId)?.name ?? fallback;
    const reward = (id: string) => {
      const definition = alternateFavoredClassRewards.find(item => item.id === id);
      return definition ? alternateRewardValue(definition, favoredClassAlternateBonuses[id] ?? 0) : 0;
    };
    const orcDruidDamage = ancestryId === "orc" && classId === "druid" ? reward("orc-druid-companion-damage") : 0;
    const add = (id: string, kind: CompanionDescriptor["kind"], optionId: string, fallback: string, effectiveLevel: number, bonuses: Pick<CompanionDescriptor, "bonusHitPoints" | "bonusSkillRanks" | "bonusNaturalArmor" | "bonusNaturalAttackDamage" | "losesAlertness" | "rules"> = {}) => {
      const adjustedEffectiveLevel = effectiveLevel + (optionDefinition(optionId)?.companionEffectiveLevelAdjustment ?? 0);
      if (optionId && adjustedEffectiveLevel > 0) descriptors.push({ id, kind, optionId, label: optionLabel(optionId, fallback), effectiveLevel: adjustedEffectiveLevel, ...bonuses });
    };
    add("eidolon", "eidolon", eidolonBaseFormId, "Eidolon", summonerClassLevel, { bonusHitPoints: reward("gnome-summoner-eidolon-hp"), bonusSkillRanks: reward("halfling-summoner-eidolon-skill") });
    if (selectedOptions[specificPatronBrokenKey] !== "yes")
      add("witch-familiar", "familiar", selectedValue("witch-familiar-"), "Witch familiar", classLevelMap.witch ?? 0, {
        bonusSkillRanks: reward("half-orc-witch-familiar"), losesAlertness: poisonousFamiliar,
      });
    const spiritAnimal = spiritShaman?.features.find(({ optionGroupId }) => optionGroupId === "shaman-spirit-animals");
    if (spiritAnimal) {
      const animalSpirit = primalWardenAnimal ? undefined : optionDefinition(animalSpiritId ?? "");
      const plant = spiritAnimal.id === "shaman-grasping-vine-plant-spirit-ex-1";
      add("shaman-spirit-animal", "familiar", selectedOptions[spiritAnimal.id], plant ? "Plant spirit" : "Spirit animal", shamanClassLevel, {
        bonusNaturalArmor: (animalSpirit?.companionNaturalArmorBonus ?? 0) + (crystalScion ? 2 : 0),
        rules: [
          crystalScion ? "Native outsider with the earth subtype. Counts as crystalline for spells and abilities."
            : plant ? "Treated as a plant for spells and abilities." : "Treated as a native outsider for spells and abilities.",
          ...(crystalScion ? [`Replacing this spirit animal costs ${750 * shamanClassLevel} gp.`] : []),
          ...(crystalResonanceDr ? [`Reciprocal Resonance grants DR ${crystalResonanceDr}/adamantine.`] : []),
          ...(sharesIounStones ? sharedIounStones : wornByAnimal).map(({ name, iounStone }) => `${name} · ${iounStone.effect}`),
          ...(deepShaman ? ["Aquatic and amphibious. Can breathe both in and out of water. Gains Mobility as a bonus feat."] : animalSpirit?.companionRules ?? []),
          ...(primalAnimalResistance ? [`Daily energy resistance 10 to ${primalAnimalResistance}.`] : []),
          ...(shamanClassLevel >= 3 ? ["Can deliver your touch hexes without first touching you."] : []),
        ],
      });
    }
    if (selectedValue("wizard-arcane-bond-") === "wizard-arcane-bond-familiar")
      add("wizard-familiar", "familiar", selectedValue("wizard-familiar-"), "Wizard familiar", classLevelMap.wizard ?? 0);
    if (selectedValue("druid-nature-bond-") === "druid-nature-bond-animal")
      add("druid-companion", "animal", selectedValue("druid-animal-companion-"), "Animal companion", classLevelMap.druid ?? 0, {
        bonusNaturalAttackDamage: orcDruidDamage,
      });
    if (selectedValue("ranger-hunters-bond-") === "ranger-hunters-bond-animal")
      add("ranger-companion", "animal", selectedValue("ranger-animal-companion-"), "Animal companion", Math.max(1, (classLevelMap.ranger ?? 0) - 3), {
        bonusHitPoints: reward("half-orc-ranger-companion") + (ancestryId === "orc" ? reward("orc-ranger-companion") : 0),
        bonusSkillRanks: reward("half-elf-ranger-companion"),
      });
    add("hunter-companion", "animal", selectedValue("hunter-animal-companion-"), "Hunter companion", classLevelMap.hunter ?? 0);
    for (const feature of progression.features.filter((item) => item.companionRoster || item.id === "beast-master-companion-roster-4")) {
      const rosterLabel = feature.companionRoster?.label ?? "Beast Master";
      for (let index = 0; index < 20; index += 1) {
        const optionId = selectedOptions[`${feature.id}-${index}-companion`] ?? "";
        const effectiveLevel = Number.parseInt(selectedOptions[`${feature.id}-${index}-level`] ?? "0", 10) || 0;
        add(`roster-${feature.id}-${index}`, "animal", optionId, `${rosterLabel} companion ${index + 1}`, effectiveLevel);
      }
    }
    if (selectedValue("paladin-divine-bond-") === "paladin-divine-bond-mount")
      descriptors.push({ id: "paladin-mount", kind: "mount", optionId: "paladin-divine-bond-mount", label: "Bonded mount", effectiveLevel: classLevelMap.paladin ?? 1 });
    add("cavalier-mount", "mount", selectedValue("cavalier-mount-"), "Cavalier mount", classLevelMap.cavalier ?? 0, { bonusHitPoints: reward("elf-cavalier-mount") });
    add("samurai-mount", "mount", selectedValue("samurai-mount-"), "Samurai mount", classLevelMap.samurai ?? 0);
    if (selectedValue("magus-arcana-") === "magus-arcana-familiar")
      descriptors.push({ id: "magus-familiar", kind: "familiar", optionId: "magus-arcana-familiar", label: "Magus familiar", effectiveLevel: classLevelMap.magus ?? 1 });
    for (const progressionClass of progressionClasses) {
      const classLevel = classLevelMap[progressionClass.id] ?? 0;
      for (const grant of progressionClass.companionGrants ?? []) {
        if (classLevel < grant.minimumLevel || (grant.requiredOptionId && !effectiveSelectedOptionIds.includes(grant.requiredOptionId))) continue;
        const grantOptionId = grant.optionFeatureId ? selectedOptions[grant.optionFeatureId] : grant.optionId;
        if (!grantOptionId) continue;
        const effectiveLevel = archetypeCompanionEffectiveLevel(grant, classLevel, level);
        const existing = grant.stacksWithExisting
          ? descriptors.find((descriptor) => descriptor.kind === grant.kind)
          : undefined;
        if (existing) {
          existing.effectiveLevel += effectiveLevel;
          existing.label = `${existing.label} / ${grant.label}`;
          if (progressionClass.id === "druid" && grant.kind === "animal") existing.bonusNaturalAttackDamage = orcDruidDamage;
          continue;
        }
        const selectedOption = optionDefinition(grantOptionId);
        descriptors.push({
          id: `archetype-${progressionClass.id}-${grant.id}`,
          kind: grant.kind,
          optionId: grantOptionId,
          label: grant.optionFeatureId ? `${optionLabel(grantOptionId, grant.label)} ${grant.label}` : grant.label,
          effectiveLevel,
          bonusNaturalAttackDamage: progressionClass.id === "druid" && grant.kind === "animal" ? orcDruidDamage : undefined,
          damageReduction: progressionClass.id === "barbarian" && grant.id === "war-beast" ? madDogDamageReduction : undefined,
          drakePowerLevels: grant.drakePowerLevels,
          drakeSizeLevels: grant.drakeSizeLevels,
          monstrousMountMastery: selectedClassFeatIds.includes("monstrous-mount-mastery") || selectedFeatIds.includes("monstrous-mount-mastery"),
          rules: [...(grant.rules ?? []), ...(selectedOption?.companionRules ?? []),
            ...(progressionClass.id === "barbarian" && grant.id === "war-beast" && classLevel >= 5
              ? ["Improved Drag grants +2 on drag checks and CMD against drag. You do not provoke when you attempt a drag."] : [])],
        });
      }
      for (const adjustment of progressionClass.companionProgressionAdjustments ?? []) {
        const companion = descriptors.find((descriptor) => descriptor.id === adjustment.companionId);
        if (companion) companion.effectiveLevel = adjustedCompanionLevel(companion.effectiveLevel, adjustment);
      }
    }
    const prohibitedKinds = new Set(allSelectedArchetypes.flatMap((archetype) => archetype.prohibitedCompanionKinds ?? []));
    return descriptors.filter((descriptor) => !prohibitedKinds.has(descriptor.kind));
  }, [allSelectedArchetypes, ancestryId, animalSpiritId, classId, classLevelMap, crystalResonanceDr, crystalScion, deepShaman, effectiveSelectedOptionIds, eidolonBaseFormId, favoredClassAlternateBonuses, level, madDogDamageReduction, poisonousFamiliar, primalAnimalResistance, primalWardenAnimal, progressionClasses, selectedClassFeatIds, selectedFeatIds, selectedOptions, shamanClassLevel, sharedIounStones, sharesIounStones, spiritShaman, summonerClassLevel, wornByAnimal]);
  const warBeast = companionDescriptors.find(({ id }) => id === "archetype-barbarian-war-beast");
  const ferociousBeasts = effectiveSelectedOptionIds.includes("rage-power-ferocious-beast")
    ? companionDescriptors.filter(({ kind }) => kind === "animal").map(({ id, label }) => ({ id, name: companions[id]?.name || label })) : [];
  const sharedRageCompanionId = barbarianRage?.ferociousBeast?.companionId;
  const sharedAnimalRagePowers = sharedRageCompanionId && effectiveSelectedOptionIds.includes("rage-power-ferocious-beast-greater")
    ? animalRagePowers(classLevelMap.barbarian ?? 0, selectableProgressionFeatures.flatMap((feature) => {
        if (feature.optionGroupId !== "rage-powers") return [];
        const option = optionGroups.find(({ id }) => id === feature.optionGroupId)?.options
          .find(({ id, constantRage }) => constantRage && id === selectedOptions[feature.id]);
        return option ? [{ option, choice: option.choice && selectedOptions[`${feature.id}-${option.choice.key}`] }] : [];
      }))
    : undefined;
  const companionsWithRage = companionDescriptors.map((descriptor) => {
    const sharesRage = sharedRageCompanionId === descriptor.id;
    const powers = sharesRage ? sharedAnimalRagePowers : undefined;
    return {
      ...descriptor,
      damageReduction: descriptor.damageReduction && descriptor.damageReduction + (powers?.extraDamageReduction ?? 0),
      rageAbilityBonus: sharesRage ? rageBonusCapacity : undefined,
      rageFatigueRounds: activeEffects.find(({ id }) => id === ferociousBeastFatigueId(descriptor.id))?.roundsRemaining,
      ragePowers: powers,
    };
  });
  const validEidolonEvolutions = eidolonEvolutions.filter(
    (evolution): evolution is typeof evolution & { cost: number } =>
      Number.isFinite(evolution.cost),
  );
  const druidCharacterClass = progressionClasses.find(
    (item) => item.id === "druid",
  );
  const druidWildShapeEffectiveLevel = Math.max(
    1,
    Math.min(
      20,
      druidClassLevel + (druidCharacterClass?.wildShapeLevelAdjustment ?? 0),
    ),
  );
  const alternateBardicPerformanceRounds = alternateFavoredClassRewards
    .filter((reward) => reward.resource === "bardic-performance")
    .reduce(
      (total, reward) =>
        total +
        alternateRewardValue(
          reward,
          favoredClassAlternateBonuses[reward.id] ?? 0,
        ),
      0,
    );
  const bardicPerformanceMaximum =
    hasBardicPerformance
      ? bardicPerformanceRounds(
          bardClassLevel,
          combat.abilityModifiers.charisma,
        ) + alternateBardicPerformanceRounds
      : 0;
  const hasWildShape = progression.features.some(
    (feature) =>
      feature.progressionKey === "druid-wild-shape" ||
      feature.name === "Wild Shape" ||
      feature.resourceActions?.some((action) => action.resourceId === "wildShape"),
  );
  const baseWildShapeMaximum = druidClassLevel > 0 && hasWildShape
    ? druidWildShapeUses(druidWildShapeEffectiveLevel)
    : 0;
  const wildShapeMaximum = baseWildShapeMaximum === null
    ? null
    : Math.max(0, baseWildShapeMaximum + (druidCharacterClass?.wildShapeUseAdjustments ?? []).filter((adjustment) => druidClassLevel >= adjustment.level).reduce((total, adjustment) => total + adjustment.delta, 0));
  const resourceLabels: Record<string, [string, string]> = {
    bombs: ["Bombs", "bomb"],
    challenges: ["Challenges", "challenge"],
    tactician: ["Tactician", "use"],
    smiteEvil: ["Smite Evil", "use"],
    judgments: ["Judgments", "judgment"],
    baneRounds: ["Bane", "round"],
    summonMonster: ["Summon Monster", "use"],
    bondSensesRounds: ["Bond Senses", "round"],
    makersCall: ["Maker's Call", "use"],
    arcanePool: ["Arcane Pool", "point"],
    kiPool: ["Ki Pool", "point"],
    grit: ["Grit", "point"],
    resolve: ["Resolve", "use"],
    martialFlexibility: ["Martial Flexibility", "use"],
    knockout: ["Knockout", "use"],
    panache: ["Panache", "point"],
    charmedLife: ["Charmed Life", "use"],
    rageRounds: ["Rage", "round"],
    bloodrageRounds: ["Bloodrage", "round"],
    inspiration: ["Inspiration", "point"],
    ragingSongRounds: ["Raging Song", "round"],
    spellKenning: ["Spell Kenning", "use"],
    blessingUses: ["Blessings", "use"],
    fervor: ["Fervor", "use"],
    burn: ["Burn accepted", "point"],
    influence: ["Spirit Influence", "point"],
    mesmeristTrick: ["Mesmerist Tricks", "implant"],
    mentalFocus: ["Mental Focus", "point"],
    phrenicPool: ["Phrenic Pool", "point"],
    bondedManifestation: ["Bonded Manifestation", "round"],
  };
  const permanentRageConstitution = baseAbilities.constitution + (fixedModifiers.constitution ?? 0)
    + (humanAbility === "constitution" ? choiceAmount : 0)
    + abilityBoosts.filter((boost) => boost === "constitution").length
    + selectedArchetypeAbilityScoreBonuses.constitution
    + (iounStoneBonuses(wornByCharacter).abilityEnhancements.constitution ?? 0);
  const rageConstitutionModifier = Math.floor((permanentRageConstitution - 10) / 2);
  const extraRageRounds = favoredBarbarianRageRounds(ancestryId, classId, favoredClassAlternateBonuses)
    + (selectedFeatIds.includes("extra-rage") ? 6 : 0);
  const apgDailyResources = classLevels.flatMap(
    ({ classId: resourceClassId, level: resourceClassLevel }) => {
      const selectedResourceArchetypeIds = resourceClassId === classId
        ? primaryArchetypeIds
        : archetypeStacksByClass[resourceClassId] ?? (additionalArchetypeIds[resourceClassId] ? [additionalArchetypeIds[resourceClassId]] : []);
      const resourceArchetypes = archetypes.filter((archetype) =>
        archetype.classId === resourceClassId && selectedResourceArchetypeIds.includes(archetype.id)
      );
      const adjustments = resourceArchetypes.flatMap(resolvedArchetypeResourceAdjustments);
      return Object.entries(
        applyArchetypeResourceAdjustments(
          apgClassResourceMaximums(resourceClassId, resourceClassLevel, combat.abilityModifiers),
          resourceArchetypes,
          resourceClassLevel,
          combat.abilityModifiers,
          {
            selectedOptionIds: effectiveSelectedOptionIds,
            casterLevel: effectiveSpellcastingLevelMap[resourceClassId] ?? resourceClassLevel,
            classId: resourceClassId,
            classLevels: classLevelMap,
            barbarianRage: { constitution: rageConstitutionModifier, extraRounds: extraRageRounds },
          },
        )
      ).map(([resourceId, maximum]) => {
        const adjustment = adjustments.find((item) => item.resourceId === resourceId);
        const gnomeBombReward = resourceClassId === "alchemist" && resourceId === "bombs"
          ? alternateFavoredClassRewards.find(reward => reward.id === "gnome-alchemist-bombs")
          : undefined;
        const resourceMaximum = maximum + (gnomeBombReward
          ? alternateRewardValue(gnomeBombReward, favoredClassAlternateBonuses[gnomeBombReward.id] ?? 0)
          : 0);
        const atWill = adjustment?.atWillAtLevel !== undefined && resourceClassLevel >= adjustment.atWillAtLevel;
        return {
          classId: resourceClassId,
          id: resourceId,
          label: `${classes.find((item) => item.id === resourceClassId)?.name ?? resourceClassId} ${adjustment?.label ?? resourceLabels[resourceId]?.[0] ?? resourceId}`,
          unit: adjustment?.unit ?? resourceLabels[resourceId]?.[1] ?? "use",
          maximum: atWill ? null : resourceMaximum,
          refreshCadence: adjustment?.refreshCadence ?? "day",
          hidden: resourceId === "consumeSpells" || (adjustment?.hidden ?? false),
          used: classResourceUsesByClass[resourceClassId]?.[resourceId] ?? 0,
          onUsedChange: (used: number) => atWill ? undefined :
            setClassResourceUsesByClass((current) => ({
              ...current,
              [resourceClassId]: {
                ...(current[resourceClassId] ?? {}),
                [resourceId]: Math.max(0, Math.min(resourceMaximum, used)),
              },
            })),
        };
      });
    },
  );
  useEffect(
    () => {
      // The compact catalogue omits the features that define inferred resources.
      if (hasSelectedArchetype && !archetypeCatalogueLoaded) return;
      setClassResourceUsesByClass((current) =>
        normalizeClassResourcesByClass(
          current,
          classLevels,
          combat.abilityModifiers,
          Object.fromEntries(classLevels.map(({ classId }) => [classId, archetypes.filter((archetype) => archetype.classId === classId && (archetypeStacksByClass[classId] ?? []).includes(archetype.id))])),
          Object.fromEntries(classLevels.map(({ classId, level: classLevel }) => [classId, {
            selectedOptionIds: effectiveSelectedOptionIds, casterLevel: effectiveSpellcastingLevelMap[classId] ?? classLevel, classId, classLevels: classLevelMap,
            barbarianRage: { constitution: rageConstitutionModifier, extraRounds: extraRageRounds },
          }])),
        ),
      );
    },
    [
      archetypeCatalogueLoaded,
      hasSelectedArchetype,
      classLevels,
      combat.abilityModifiers.charisma,
      combat.abilityModifiers.intelligence,
      combat.abilityModifiers.constitution,
      combat.abilityModifiers.wisdom,
      archetypeStacksByClass,
      archetypes,
      effectiveSpellcastingLevelMap,
      extraRageRounds,
      rageConstitutionModifier,
      selectedOptions,
    ],
  );
  useEffect(() => {
    if (!summonerClassLevel) {
      setEidolonEvolutionIds([]);
      return;
    }
    const formId = eidolonBaseFormId.replace(/^eidolon-/, "");
    setEidolonEvolutionIds(
      (current) =>
        validateEidolonEvolutions(
          current,
          validEidolonEvolutions,
          summonerClassLevel,
          formId,
        ).selectedIds,
    );
  }, [summonerClassLevel, eidolonBaseFormId]);
  const classDailyResources = [
    ...(elementalFistMaximum > 0 ? [{
      id: "elementalFist", label: "Elemental Fist", unit: "use", maximum: elementalFistMaximum,
      used: Math.min(elementalFistMaximum, elementalFistUsed), onUsedChange: setElementalFistUsed,
    }] : []),
    ...(reservoir
      ? [
          {
            id: "arcaneReservoir",
            label: "Arcane Reservoir",
            unit: "point",
            maximum: reservoir.maximum,
            used: Math.max(0, reservoir.maximum - reservoirPoints),
            refreshUsed: reservoir.maximum - reservoir.dailyRefresh,
            onUsedChange: (used: number) =>
              setReservoirPoints(Math.max(0, reservoir.maximum - used)),
          },
        ]
      : []),
    ...(hasBardicPerformance
      ? [
          {
            id: "bardicPerformance",
            label: "Performance rounds",
            unit: "round",
            maximum: bardicPerformanceMaximum,
            used: bardicPerformanceUsed,
            onUsedChange: setBardicPerformanceUsed,
          },
        ]
      : []),
    ...(wildShapeMaximum !== 0
      ? [
          {
            id: "wildShape",
            label: "Wild Shape",
            unit: "use",
            maximum: wildShapeMaximum,
            used: wildShapeUsed,
            onUsedChange: setWildShapeUsed,
          },
        ]
      : []),
    ...apgDailyResources.map((resource) => resource.id === animistEtherealnessResourceId || resource.id === animistAstralProjectionResourceId
      ? { ...resource, hidden: true }
      : resource),
  ];
  const witchCovenant = apgDailyResources.find(({ classId, id }) => classId === "witch" && id === covenantResourceId);
  const sleeperHoldResource = stranglerLevel >= 4 ? apgDailyResources.find(({ classId, id }) => classId === "brawler" && id === "knockout") : undefined;
  const stranglerSaveDc = 10 + Math.floor(stranglerLevel / 2) + Math.max(combat.abilityModifiers.strength, combat.abilityModifiers.dexterity);
  const sleeperHold = sleeperHoldResource && sleeperHoldResource.maximum !== null ? {
    dc: stranglerSaveDc,
    remaining: Math.max(0, sleeperHoldResource.maximum - sleeperHoldResource.used),
    spend: () => sleeperHoldResource.onUsedChange(sleeperHoldResource.used + 1),
  } : undefined;
  const communitySpiritResource = apgDailyResources.find(({ classId, id }) => classId === "oracle" && id === "communityGuardianSpirit");
  const greentongueSpeak = apgDailyResources.find(({ classId, id }) => classId === "shaman" && id === "greentongueSpeak");
  const greentongueSuggest = apgDailyResources.find(({ classId, id }) => classId === "shaman" && id === "greentongueSuggest");
  const flowerMinutes = apgDailyResources.find(({ classId, id }) => classId === "shaman" && id === "flowersFormMinutes");
  const speakerSpeedOrSlow = apgDailyResources.find(({ classId, id }) => classId === "shaman" && id === "speakerSpeedOrSlowTime");
  const speakerTimeHop = apgDailyResources.find(({ classId, id }) => classId === "shaman" && id === "speakerTimeHopDistance");
  const speakerTimeFlicker = apgDailyResources.find(({ classId, id }) => classId === "shaman" && id === "speakerTimeFlickerMinutes");
  const speakerGraveVoice = apgDailyResources.find(({ classId, id }) => classId === "shaman" && id === "speakerGraveVoiceRounds");
  const speakerAncestorWisdom = apgDailyResources.find(({ classId, id }) => classId === "shaman" && id === "speakerAncestorWisdom");
  const speakerStorm = apgDailyResources.find(({ classId, id }) => classId === "shaman" && id === "speakerStormOfSouls");
  const speakerPhantomTouch = apgDailyResources.find(({ classId, id }) => classId === "shaman" && id === "speakerPhantomTouch");
  const speakerEraseTime = apgDailyResources.find(({ classId, id }) => classId === "shaman" && id === "speakerEraseTime");
  const speakerShield = apgDailyResources.find(({ classId, id }) => classId === "shaman" && id === "speakerSpiritShieldHours");
  const speakerKnowledge = apgDailyResources.find(({ classId, id }) => classId === "shaman" && id === "speakerKnowledgeOfAges");
  const speakerAging = apgDailyResources.find(({ classId, id }) => classId === "shaman" && id === "speakerAgingTouch");
  const speakerBlood = apgDailyResources.find(({ classId, id }) => classId === "shaman" && id === "speakerBloodOfHeroes");
  const speakerWeapon = apgDailyResources.find(({ classId, id }) => classId === "shaman" && id === "speakerAncestralWeaponMinutes");
  const speakerWalk = apgDailyResources.find(({ classId, id }) => classId === "shaman" && id === "speakerSpiritWalk");
  const speakerWarrior = apgDailyResources.find(({ classId, id }) => classId === "shaman" && id === "speakerSpiritWarriorRounds");
  const speakerCouncil = apgDailyResources.find(({ classId, id }) => classId === "shaman" && id === "speakerSacredCouncil");
  const speakerGlimpse = apgDailyResources.find(({ classId, id }) => classId === "shaman" && id === "speakerMomentaryGlimpse");
  const speakerRewind = apgDailyResources.find(({ classId, id }) => classId === "shaman" && id === "speakerRewindTime");
  const speakerSight = apgDailyResources.find(({ classId, id }) => classId === "shaman" && id === "speakerTimeSightMinutes");
  const animistWrangle = apgDailyResources.find(({ classId, id }) => classId === "shaman" && id === "animistWrangleCondition");
  const animistDominate = apgDailyResources.find(({ classId, id }) => classId === "shaman" && id === "animistDominateSpirit");
  const etherealnessUse = apgDailyResources.find(({ classId, id }) => classId === "shaman" && id === animistEtherealnessResourceId);
  const astralProjectionUse = apgDailyResources.find(({ classId, id }) => classId === "shaman" && id === animistAstralProjectionResourceId);
  const possessionBody = animistDominate ? animistPossessionBody(activeEffects) : undefined;
  const possessionAttackRestriction = possessionBody === "vessel" ? "Your spirit is in the vessel. Your own body cannot act."
    : possessionBody ? "Use the possessed body’s attack statistics while your spirit occupies it." : undefined;
  const serendipityFortune = apgDailyResources.find(({ classId, id }) => classId === "shaman" && id === "serendipityFortune");
  const serendipityTweak = apgDailyResources.find(({ classId, id }) => classId === "shaman" && id === "serendipityTweakTheOdds");
  const serendipityChannel = apgDailyResources.find(({ classId, id }) => classId === "shaman" && id === "serendipityChannelLuck");
  const brineDragonHours = apgDailyResources.find(({ classId, id }) => classId === "shaman" && id === "brineDragonHours");
  const benefactorBoon = apgDailyResources.find(({ classId, id }) => classId === "shaman" && id === "benefactorBoonRitual");
  const wanderingRitualUses = apgDailyResources.find(({ classId, id }) => classId === "shaman" && id === "wanderingRitual");
  const unstableRerolls = apgDailyResources.find(({ classId, id }) => classId === "shaman" && id === "unstableSpellRerolls");
  const communityRadianceResource = apgDailyResources.find(({ classId, id }) => classId === "oracle" && id === "communityGuardianRadiance");
  const monkKiPool = apgDailyResources.find(({ classId, id }) => classId === "monk" && id === "kiPool");
  const whirlwindResource = apgDailyResources.find(({ classId, id }) => classId === "monk" && id === "whirlwindManeuver");
  const defensiveAidResource = apgDailyResources.find(({ classId, id }) => classId === "monk" && id === "defensiveAid");
  const evasion = progression.features.some(({ id }) => id === "monk-nimble-guardian-evasion-ex-9")
    || selectedArchetypeDefenses.some(({ kind, sourceFeatureId }) =>
      kind === "evasion" && sourceFeatureId === "rogue-dark-lurker-blades-from-the-shadows-ex-2");
  const attackVisionFeats = ["shadow-strike", "blind-fight", "improved-blind-fight", "greater-blind-fight"]
    .filter((id) => maneuverFeatIds.has(id));
  const darkLurkerLevel = allSelectedArchetypes.some(({ id }) => id === "rogue-dark-lurker")
    ? classLevelMap.rogue ?? 0
    : 0;
  const calmingStrikeResource = apgDailyResources.find(({ classId, id }) => classId === "monk" && id === "calmingStrike");
  const maximumMonkKi = monkKiPool?.maximum;
  const monkKi = monkKiPool && maximumMonkKi != null ? {
    remaining: Math.max(0, maximumMonkKi - monkKiPool.used),
    spend: (points: number) => setClassResourceUsesByClass((current) => ({
      ...current,
      monk: { ...current.monk, kiPool: Math.min(maximumMonkKi, (current.monk?.kiPool ?? 0) + points) },
    })),
  } : undefined;
  const wholenessOfBodyAndSpirit = progression.features.some(({ id }) => id === "monk-softstrike-monk-wholeness-of-body-and-spirit-su-7");
  const wholenessOfBody = wholenessOfBodyAndSpirit || progression.features.some(({ id }) => id === "monk-wholeness-of-body-7");
  const tetoriGrab = gracefulGrapplerImprovement && monkClassLevel >= 8 ? monkKi : undefined;
  const inescapableGrasp = progression.features.some(({ id }) => id === "monk-tetori-inescapable-grasp-su-9")
    && activeEffects.some(({ name }) => name === "Inescapable Grasp");
  const updateSpellSlotUses = (uses: Record<number, number>) =>
    setSpellSlotUses(normalizeSpellSlotUses(uses, spellSlots));
  const updateSecondarySpellSlotUses = (uses: Record<number, number>) =>
    setSecondarySpellSlotUses(
      normalizeSpellSlotUses(uses, secondarySpellSlots),
    );
  const arcanistConsumeResource = apgDailyResources.find(({ classId, id }) => classId === "arcanist" && id === "consumeSpells");
  const consumeSpellsFor = (caster: CharacterClass) => {
    if (caster.id !== "arcanist" || !caster.features.some(({ id }) => id === "consume-spells-1")
      || arcanistConsumeResource?.maximum == null) return undefined;
    return {
      maximum: arcanistConsumeResource.maximum,
      used: arcanistConsumeResource.used,
      onUsedChange: arcanistConsumeResource.onUsedChange,
      canUseSwift: effectiveSelectedOptionIds.includes("swift-consume"),
    };
  };
  const updateReservoir = (points: number) =>
    setReservoirPoints(Math.max(0, Math.min(reservoir?.maximum ?? 0, points)));
  const refreshReservoirFor = (casterClassId: string) => {
    if (casterClassId === "arcanist" && reservoir)
      setReservoirPoints(reservoir.dailyRefresh);
  };
  const storedContemplationTime = selectedOptions[speakerContemplationOptionId] ?? "";
  const speakerContemplationTime = /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(storedContemplationTime) ? storedContemplationTime : "";
  const speakerContemplationComplete = Boolean(speakerContemplationTime && completedSpeakerContemplationTime === speakerContemplationTime);
  const requiresSpeakerContemplation = (casterClassId?: string) =>
    speakerForThePast && casterClassId === "shaman" && !speakerContemplationComplete;
  const changeSpeakerContemplationTime = (time: string) => {
    setCompletedSpeakerContemplationTime("");
    setSelectedOptions((current) => ({ ...current, [speakerContemplationOptionId]: time }));
  };
  const minorSpiritSlots = unswornMinorHexSlots(spiritShaman, shamanClassLevel);
  const unswornOptionsForTomorrow = minorSpiritSlots.length
    ? unswornBondsForPreparation(spiritShaman, shamanClassLevel, selectedOptions) : selectedOptions;
  const setUnswornPreparationChoice = (id: string, value: string) =>
    setSelectedOptions((current) => ({ ...current, [id]: value }));
  const unswornPreparation = minorSpiritSlots.length > 0 && <>
    <UnswornWanderingPreparation classLevel={shamanClassLevel} spirits={spiritOptions}
      active={selectedOptions} next={unswornOptionsForTomorrow} onChange={setUnswornPreparationChoice} />
    <UnswornMinorSpirits slots={minorSpiritSlots}
      options={unswornMinorHexOptions(spiritShaman, shamanClassLevel, unswornOptionsForTomorrow, shamanHexes, witchHexes, true)}
      activeOptions={unswornMinorHexOptions(spiritShaman, shamanClassLevel, selectedOptions, shamanHexes, witchHexes)}
      selected={selectedOptions} casterLevel={shamanClassLevel}
      saveDc={10 + Math.floor(shamanClassLevel / 2) + combat.abilityModifiers.wisdom}
      onChange={setUnswornPreparationChoice} />
  </>;
  const refreshTrackedClassResources = (resourceClassId: string) => {
    if (resourceClassId === "barbarian") {
      setActiveEffects((current) => endGiantBaiterTargets(current.filter(({ id }) => !isBarbarianRageId(id) && id !== barbarianRageFatigueId
        && id !== barbarianRageExhaustionId && id !== ragingDrunkNauseaId && id !== ragingDrunkMoveId && id !== deadCalmCooldownId && id !== giveMeFireRoundId
        && id !== flameRunnerRoundId && id !== cinderDanceStaggeredId && !id.startsWith(ferociousBeastFatiguePrefix)
        && id !== hideFromConstructsId && id !== hideFromConstructsActionId && !id.startsWith("drunken-rage-"))));
    }
    if (["witch", "shaman", "oracle"].includes(resourceClassId)) {
      setActiveEffects((current) => current.filter(({ id }) => id !== crystalSightUsedId(resourceClassId)
        && id !== waterSightDailyId(resourceClassId) && id !== waterSightSensorId(resourceClassId)));
    }
    if (resourceClassId === "witch" || resourceClassId === "shaman") setActiveEffects((current) => current.filter((effect) => !isCovenAid(effect)));
    if (resourceClassId === "oracle" || resourceClassId === "shaman") {
      setSelectedOptions((current) => Object.fromEntries(
        Object.entries(current).filter(([id]) => !id.startsWith(`${spiritBurstUsedPrefix}${resourceClassId}-`)
          && !id.startsWith(`${spiritTouchUsedPrefix}${resourceClassId}-`)),
      ));
      setActiveEffects((current) => current.filter(({ id }) =>
        !id.startsWith(`${spiritBurstCooldownPrefix}${resourceClassId}-`),
      ));
    }
    if (resourceClassId === "oracle") setSelectedOptions((current) => Object.fromEntries(
      Object.entries(current).filter(([id]) => id !== bondedSpiritFeatureId && id !== bondedHexFeatureId && id !== guideLifeChannelUsedId),
    ));
    if (resourceClassId === "shaman") {
      setCompletedSpeakerContemplationTime("");
      setShamanSpiritMagicUses({});
      if (minorSpiritSlots.length) setSelectedOptions((current) => {
        const valid = normalizeShamanChoices(spiritShaman, shamanClassLevel, current, shamanHexes, witchHexes);
        const choices = unswornBondsForPreparation(spiritShaman, shamanClassLevel, valid);
        for (const { id, pendingId } of minorSpiritSlots) {
          if (choices[pendingId]) choices[id] = choices[pendingId];
          delete choices[pendingId];
        }
        return normalizeShamanChoices(spiritShaman, shamanClassLevel, choices, shamanHexes, witchHexes);
      });
      setActiveEffects((current) => current.filter(({ id }) => !id.startsWith(benefactorBoonPrefix)
        && id !== brineBreathCooldownId && !id.startsWith(wanderingRitualPrefix) && !id.startsWith(ritualHexFatiguePrefix)
        && id !== unstableRerollMarkerId && id !== unswornTonguesEffectId && !id.startsWith(flightHexIds.Shaman.prefix)
        && !id.startsWith(dazzlingRetryPrefix) && id !== shamanWingsEffectId && id !== shamanWingsFeatherFallId
        && !id.startsWith(shapeshiftPrefix) && id !== disguiseEffectId("Shaman") && id !== prehensileHairEffectId("Shaman")));
      setSelectedOptions((current) => Object.fromEntries(
        Object.entries(current).filter(([id]) => id !== lifeChannelUsedId && id !== quickHealingUsedId && id !== witchDoctorChannelUsedId && id !== brineBreathUsedId
          && id !== primalSpiritResistanceId && id !== unstablePendingOptionId && id !== unswornTonguesUsedId
          && id !== flightHexIds.Shaman.minutesUsed && id !== flightHexIds.Shaman.levitateUsed
          && id !== shamanWingsMinutesId && id !== shamanWingsPositionId && id !== shapeshiftMinutesId && id !== disguiseHoursId("Shaman") && id !== prehensileHairMinutesId("Shaman")
          && (!nameKeeper || (id !== "shaman-wandering-hex-6" && id !== "shaman-wandering-hex-14"
            && !pastPathfinderChoiceIds.includes(id)))),
      ));
    }
    if (resourceClassId === "witch") {
      setActiveEffects((current) => current.filter((effect) => !isVainGlamour(effect) && !effect.naturalDisaster && !isUnnervedBeasts(effect) && !conduitSurgeEffect(effect) && !isJinxTrackingEffect(effect) && !isPatronInvocation(effect) && effect.id !== invokePatronActionId)
        .filter(({ id }) => id !== naturalDisasterUseId && id !== feralSpeechId && id !== feyGiftsUsedId && id !== infernalPreparationKey && id !== witchTonguesEffectId && id !== eternalSlumberDoseId && id !== hagsEyeId && id !== lifeGiverUseId && id !== weatherControlUseId && id !== disguiseEffectId("Witch") && id !== prehensileHairEffectId("Witch") && !id.startsWith(flightHexIds.Witch.prefix) && id !== symbiosisFlightId && id !== ectoplasmicAptitudeEffectId && id !== sharedSubconsciousSwiftId && id !== soulWalkerEffectId && id !== sunderHopeEffectId && id !== hagCronyEffectId && id !== scarshieldEffectId));
      setSelectedOptions((current) => Object.fromEntries(Object.entries(current).filter(([id]) =>
        id !== dailyHexTradeId && id !== symbiosisFlightMinutesId && id !== toxicBloodUsesKey && id !== witchTonguesUsedId && id !== hagsEyeMinutesUsedId && id !== disguiseHoursId("Witch") && id !== prehensileHairMinutesId("Witch") && id !== flightHexIds.Witch.minutesUsed && id !== flightHexIds.Witch.levitateUsed)));
      if (witchCovenant) setSelectedOptions(prepareCovenant);
      if (hasWitchBondedItem) setSelectedOptions(repairWitchBondedItem);
      if (hasWyrmHoard) setSelectedOptions((options) => ({
        ...options,
        [wyrmHoardPreparedRestId]: wyrmHoardFunded && options[wyrmHoardPendingRestId] === "yes" ? "yes" : "no",
        [wyrmHoardPendingRestId]: "no",
        [wyrmHoardSpellUsedId]: "no",
      }));
      if (hasHerbLore) setSelectedOptions((current) => {
        const { away } = remedyInventory(current, herbalRemedyCapacity);
        return storeRemedyInventory(current, { away, held: herbalRemedyCapacity - away });
      });
      if (specificPatron?.id === "infernal-contract" && !witchPatronSuspension) {
        const damage = rollDice(1 + Math.floor(witchClassLevel / 5), 6, 0).total;
        updateCurrentHitPoints((hp) => hp - damage, "damage");
        addActiveEffect({ id: infernalPreparationKey, name: "Infernal preparation",
          target: "self", bonus: 0, roundsRemaining: 1, daysRemaining: 1,
          description: `Prepared Witch spells after paying ${damage} hit points in the infernal ritual.` });
      }
    }
    setClassResourceUsesByClass((current) => ({
      ...current,
      [resourceClassId]: Object.fromEntries(
        Object.entries(current[resourceClassId] ?? {}).filter(([resourceId]) =>
          apgDailyResources.some((resource) => resource.classId === resourceClassId && resource.id === resourceId && resource.refreshCadence !== "day"),
        ),
      ),
    }));
  };
  const refreshDay = () => {
    if (requiresSpeakerContemplation(classId)) return;
    setCatsLuckUsed(false);
    setRacialSpellLikeUses({});
    setSpellSlotUses({});
    setStunningFistUsed(0);
    setElementalFistUsed(0);
    refreshTrackedClassResources(classId);
    refreshReservoirFor(classId);
    if (classId === "bard" && hasBardicPerformance) setBardicPerformanceUsed(0);
    if (classId === "druid") setWildShapeUsed(0);
    setActiveEffects((current) => current.filter((effect) => !["Eldritch Surge fatigue", "Eldritch Surge exhaustion", "Eldritch Surge spell", "Eldritch Surge exploit"].includes(effect.name)));
  };
  const refreshSecondaryDay = () => {
    if (requiresSpeakerContemplation(secondaryCharacterClass?.id)) return;
    setCatsLuckUsed(false);
    setRacialSpellLikeUses({});
    setSecondarySpellSlotUses({});
    setStunningFistUsed(0);
    setElementalFistUsed(0);
    if (secondaryCharacterClass)
      refreshTrackedClassResources(secondaryCharacterClass.id);
    if (secondaryCharacterClass) refreshReservoirFor(secondaryCharacterClass.id);
    if (secondaryCharacterClass?.id === "bard") setBardicPerformanceUsed(0);
    if (secondaryCharacterClass?.id === "druid") setWildShapeUsed(0);
    setActiveEffects((current) => current.filter((effect) => !["Eldritch Surge fatigue", "Eldritch Surge exhaustion", "Eldritch Surge spell", "Eldritch Surge exploit"].includes(effect.name)));
  };
  const normalizeSelectedSpells = (spellIds: string[]) =>
    isSpontaneous
      ? normalizeKnownSpells(
          spellIds,
          availableSpells,
          characterClass.spellListClassId ?? characterClass.id,
          knownLimits,
          grantedSpellIds,
        )
      : normalizePreparedSpellsWithOpposition(
          spellIds.filter((id) => !primaryOnDemandSpellCosts[id]),
          primaryPreparedCatalogue,
          characterClass.spellListClassId ?? characterClass.id,
          preparedLimits,
          oppositionSchoolIds,
          elementalMasterPreparation?.oppositionSpellIds ?? [],
          elementalMasterPreparation,
          requiredPreparedSchool(characterClass),
        );
  const updateSelectedSpells = (spellIds: string[]) =>
    setSelectedSpellIds(normalizeSelectedSpells(spellIds));
  const normalizeSecondarySelectedSpells = (spellIds: string[]) =>
    !secondaryCharacterClass
      ? []
      : secondaryIsSpontaneous
        ? normalizeKnownSpells(
            spellIds,
            secondaryAvailableSpells,
            secondaryCharacterClass.spellListClassId ?? secondaryCharacterClass.id,
            secondaryKnownLimits,
            secondaryGrantedSpellIds,
          )
        : normalizePreparedSpellsWithOpposition(
            spellIds.filter((id) => !secondaryOnDemandSpellCosts[id]),
            secondaryPreparedCatalogue,
            secondaryCharacterClass.spellListClassId ?? secondaryCharacterClass.id,
            secondaryPreparedLimits,
            secondaryOppositionSchoolIds,
            secondaryElementalMasterPreparation?.oppositionSpellIds ?? [],
            secondaryElementalMasterPreparation,
            requiredPreparedSchool(secondaryCharacterClass),
          );
  const updateSecondarySelectedSpells = (spellIds: string[]) =>
    setSecondarySelectedSpellIds(normalizeSecondarySelectedSpells(spellIds));
  const currentSpellDraftRevision = spellDraftRevision.current;
  useEffect(
    () =>
      setSelectedSpellIds((current) => {
        if (currentSpellDraftRevision !== spellDraftRevision.current) return current;
        if (characterClass.id === "shaman" && waitingForShamanSpellRules) return current;
        const next = normalizeSelectedSpells(current);
        return next.length === current.length &&
          next.every((id, index) => id === current[index])
          ? current
          : next;
      }),
    [
      availableSpells,
      currentSpellDraftRevision,
      grantedSpellIds,
      characterClass.id,
      isSpontaneous,
      knownLimits,
      oppositionSchoolIds,
      elementalMasterPreparation,
      preparedLimits,
      waitingForShamanSpellRules,
    ],
  );
  useEffect(
    () =>
      setSpellSlotUses((current) =>
        normalizeSpellSlotUses(current, spellSlots),
      ),
    [spellSlots],
  );
  useEffect(
    () =>
      setSecondarySelectedSpellIds((current) => {
        if (currentSpellDraftRevision !== spellDraftRevision.current) return current;
        if (secondaryCharacterClass?.id === "shaman" && waitingForShamanSpellRules) return current;
        const next = normalizeSecondarySelectedSpells(current);
        return next.length === current.length &&
          next.every((id, index) => id === current[index])
          ? current
          : next;
      }),
    [
      currentSpellDraftRevision,
      secondaryAvailableSpells,
      secondaryCharacterClass?.id,
      secondaryGrantedSpellIds,
      secondaryIsSpontaneous,
      secondaryKnownLimits,
      secondaryOppositionSchoolIds,
      secondaryPreparedLimits,
      waitingForShamanSpellRules,
    ],
  );
  useEffect(
    () =>
      setSecondarySpellSlotUses((current) =>
        normalizeSpellSlotUses(current, secondarySpellSlots),
      ),
    [secondarySpellSlots],
  );
  const spellcastingClassIds = useMemo(
    () =>
      progressionClasses
        .filter(
          (item) =>
            item.spellcasting &&
            (effectiveSpellcastingLevelMap[item.id] ?? 0) > 0,
        )
        .map((item) => item.id),
    [effectiveSpellcastingLevelMap, progressionClasses],
  );
  useEffect(
    () =>
      setActiveSpellClassId((current) =>
        spellcastingClassIds.includes(current)
          ? current
          : (spellcastingClassIds[0] ?? ""),
      ),
    [spellcastingClassIds],
  );
  useEffect(() => {
    if (activeTab === "spells" && spellcastingClassIds.length === 0)
      setActiveTab("features");
  }, [activeTab, spellcastingClassIds.length]);
  useEffect(() => {
    if (reservoir)
      setReservoirPoints((current) => Math.min(current, reservoir.maximum));
  }, [reservoir?.maximum]);
  useEffect(
    () =>
      setBardicPerformanceUsed((current) =>
        Math.min(current, bardicPerformanceMaximum),
      ),
    [bardicPerformanceMaximum],
  );
  useEffect(
    () =>
      setWildShapeUsed((current) =>
        wildShapeMaximum === null ? 0 : Math.min(current, wildShapeMaximum),
      ),
    [wildShapeMaximum],
  );

  const concentrationBonus = (maneuverFeatIds.has("combat-casting") ? 4 : 0)
    + (selectedTraitIds.includes("focused-mind") ? 2 : 0) + eldritchSurgeCasterLevelBonus + invocationBonuses.competence;
  const wayfinderConcentration = (entry: CharacterClass, spellcastingLevel: number): GrappleCastingRules["bondedObject"] =>
    wayfinderUnavailable && entry.features.some(({ id }) => id === nameKeeperWayfinderFeature)
      ? {
        name: "Inherited Wayfinder",
        modifier: spellCasterLevel(entry.id, spellcastingLevel) + combat.abilityModifiers.wisdom
          + (selectedTraitIds.includes("focused-mind") ? 2 : 0) + invocationBonuses.competence,
      } : undefined;
  const missingBondedObjectConcentration = (entry: CharacterClass, spellcastingLevel: number, ability: AbilityName | null) => {
    if (entry.id === "witch" && hasWyrmHoard && !wyrmHoardRested) {
      return {
        name: "Wyrmwitch hoard", reason: "Preparing without eight hours of rest on the hoard requires a concentration check against DC 20 + spell level.",
        modifier: spellCasterLevel(entry.id, spellcastingLevel) + (ability ? combat.abilityModifiers[ability] : 0)
          + (selectedTraitIds.includes("focused-mind") ? 2 : 0) + invocationBonuses.competence,
      };
    }
    if (entry.id === "witch" && hasWitchBondedItem && !witchBondedItemAvailable(selectedOptions)) {
      return {
        name: "Witch Bonded Item",
        modifier: spellCasterLevel(entry.id, spellcastingLevel) + (ability ? combat.abilityModifiers[ability] : 0)
          + (selectedTraitIds.includes("focused-mind") ? 2 : 0) + invocationBonuses.competence,
      };
    }
    return wayfinderConcentration(entry, spellcastingLevel);
  };
  const preparationBlockReasonFor = (entry: CharacterClass) => {
    if (entry.id === "shaman") return grimoireBlockReason;
    if (entry.id !== "witch") return undefined;
    if (maskDestroyed) return "Replace the destroyed fetish mask to prepare Witch spells.";
    if (hasWitchBondedItem && !witchBondedItemAvailable(selectedOptions)) return "Make the bonded item available to prepare Witch spells.";
    if (hasProtectingVeil && !veilWorn) return "Wear your veil to prepare Witch spells.";
    if (hasCartomancerDeck && missingDeckCards + returningDeckCards > 0) return "Collect all the cards in your spell deck to prepare Witch spells.";
    return undefined;
  };
  const grappleCastingRules = (castingClass: CharacterClass, spellcastingLevel: number, ability: AbilityName | null): GrappleCastingRules => ({
    condition: grappleCastingCondition,
    modifier: spellCasterLevel(castingClass.id, spellcastingLevel) + (ability ? combat.abilityModifiers[ability] : 0) + concentrationBonus,
    divine: spellcastingTradition(castingClass) === "divine",
    bondedObject: missingBondedObjectConcentration(castingClass, spellcastingLevel, ability),
  });
  const unconsciousFromNonlethal = isUnconsciousFromNonlethal(currentHitPoints ?? combat.averageHitPoints, nonlethalDamage);
  const unconsciousForRage = unconsciousWithoutAir || Boolean(suffocation);
  const sympatheticRageFeature = "barbarian-pack-hunter-sympathetic-rage-ex-6";
  const hasSympatheticRage = progression.features.some(({ id }) => id === sympatheticRageFeature);
  const maintainingSympatheticRage = Boolean(hasSympatheticRage && barbarianRage?.sympathetic && unconsciousForRage
    && !suffocation && (currentHitPoints ?? combat.averageHitPoints) > -deathThresholdConstitution);
  const hasRagingDrunk = progression.features.some(({ id }) => id === "drunken-brute-raging-drunk-1");
  const internalFortitude = effectiveSelectedOptionIds.includes("internal-fortitude");
  const instantDispassion = progression.features.some(({ id }) => id === "barbarian-dreadnought-instant-dispassion-ex-17");
  const deadCalmCooldown = dreadnought && !instantDispassion ? activeEffects.find(({ id }) => id === deadCalmCooldownId)?.roundsRemaining : undefined;
  const tirelessBarbarianRage = progression.features.some(({ id }) => id === "tireless-rage-17");
  const hatefulTrapSense = progression.features.some(({ id }) => id === "trap-sense-3")
    ? Math.floor(hatefulRagerLevel / 3) - Number(hatefulRagerLevel >= 9) : 0;
  useEffect(() => {
    if (hasSelectedArchetype && !archetypeCatalogueLoaded) return;
    if (barbarianRage && barbarianRageId && unconsciousForRage && !maintainingSympatheticRage) {
      setActiveEffects((current) => endBarbarianRage(current, barbarianRageId, tirelessBarbarianRage, internalFortitude, instantDispassion, hasScarredTolerance));
    }
  }, [archetypeCatalogueLoaded, barbarianRage, barbarianRageId, hasScarredTolerance, hasSelectedArchetype, instantDispassion, internalFortitude, maintainingSympatheticRage, tirelessBarbarianRage, unconsciousForRage]);
  const barbarianRagePool = barbarianRageId
    ? apgDailyResources.find(({ classId, id }) => classId === "barbarian" && id === "rageRounds")
    : undefined;
  const barbarianRageRemaining = Math.max(0, (barbarianRagePool?.maximum ?? 0) - (barbarianRagePool?.used ?? 0));
  const knownFeatureFeats = useMemo(() => [...new Set([...selectedFeatIds, ...selectedClassFeatIds, ...activeTemporaryFeatIds])].flatMap((id) => {
    const feat = feats.find((candidate) => candidate.id === id);
    return feat ? [{ id: feat.id, name: feat.name, type: feat.type, types: feat.types }] : [];
  }), [selectedFeatIds, selectedClassFeatIds, activeTemporaryFeatIds, feats]);
  const ragingTacticianFeatureId = "barbarian-pack-rager-raging-tactician-7";
  const ragingTacticianAction = progression.features.find(({ id }) => id === ragingTacticianFeatureId)
    ?.resourceActions?.find(({ featSelection }) => featSelection?.featType === "teamwork");
  const tacticianCount = ragingTacticianAction?.featSelection?.countByLevel.filter(({ level }) => level <= barbarianLevel).at(-1)?.count;
  const tacticianRange = ragingTacticianAction?.activeEffect?.rangeByLevel?.filter(({ level }) => level <= barbarianLevel).at(-1)?.feet;
  const ragingTactician = tacticianCount && tacticianRange ? {
    count: tacticianCount, range: tacticianRange,
    feats: knownFeatureFeats.filter(({ type, types }) => type === "teamwork" || types?.includes("teamwork")),
  } : undefined;
  const hasHideFromConstructs = numerianLiberatorLevel >= 14;
  const hideFromConstructs = hasHideFromConstructs ? activeEffects.find(({ id }) => id === hideFromConstructsId) : undefined;
  const endHideFromConstructs = () => setActiveEffects((current) => current.filter(({ id }) => id !== hideFromConstructsId));
  const rousedAnger = animistConditions.fatigued && effectiveSelectedOptionIds.includes("roused-anger");
  const barbarianRageRestriction = unconsciousForRage ? "Rage requires consciousness."
    : deadCalmCooldown ? `Dead Calm recovery lasts ${deadCalmCooldown} more ${deadCalmCooldown === 1 ? "round" : "rounds"}.`
    : (animistConditions.fatigued && !rousedAnger) || animistConditions.exhausted ? "You cannot start Rage while fatigued or exhausted."
    : animistConditions.actionRestriction;
  const advanceRagePool = () => {
    if (!barbarianRagePool || !barbarianRageId) return;
    let spent = 0;
    if (barbarianRage) {
      const roundCost = barbarianRageRoundCost(barbarianRage);
      const bonusRounds = Math.min(roundCost, barbarianRage.extraRounds);
      const survivingReserve = drunkenRageState?.reserve.filter((rounds) => rounds > 1).length ?? 0;
      const reserveRounds = Math.min(roundCost - bonusRounds, survivingReserve);
      const dailyCost = roundCost - bonusRounds - reserveRounds;
      if (dailyCost > barbarianRageRemaining) {
        setActiveEffects((current) => endBarbarianRage(current, barbarianRageId, tirelessBarbarianRage, internalFortitude, instantDispassion, hasScarredTolerance));
      } else {
        spent = dailyCost;
        setActiveEffects((current) => (reserveRounds ? changeDrunkenRage(current, (state) => ({
          ...state, reserve: state.reserve.slice(reserveRounds),
        })) : current).map((effect) => effect.id === barbarianRageId && effect.barbarianRage ? {
          ...effect,
          barbarianRage: { ...effect.barbarianRage, roundsSpent: effect.barbarianRage.roundsSpent + 1,
            extraRounds: Math.max(0, effect.barbarianRage.extraRounds - bonusRounds), canAttackOtherTargets: undefined,
            brutePaidDaily: hasRagingDrunk && dailyCost ? true : undefined },
        } : effect));
      }
    }
    if (hideFromConstructs) {
      if (unconsciousForRage || barbarianRageRemaining <= spent) endHideFromConstructs();
      else spent += 1;
    }
    if (spent) barbarianRagePool.onUsedChange(barbarianRagePool.used + spent);
  };
  const spiritMagic = useMemo(() => {
    if (!spiritShaman || activeSpellClassId !== "shaman") return undefined;
    const maximum = spellcastingProgression(spiritShaman, shamanCastingLevel, { abilityScore: abilities.wisdom })?.maximumSpellLevel ?? 0;
    return shamanSpiritMagic(spiritShaman, shamanClassLevel, maximum, shamanSpiritOptions, spiritOptions, spells);
  }, [abilities.wisdom, activeSpellClassId, shamanSpiritOptions, shamanCastingLevel, shamanClassLevel, spells, spiritOptions, spiritShaman]);
  const counterCurseSlots = spiritMagic?.slots.filter(({ level, count }) => level >= 3
    && (shamanSpiritMagicUses[level] ?? 0) < count
    && spiritMagic.spells.some((spell) => spell.levelByClass.shaman === level)).map(({ level }) => level) ?? [];
  const hasSpiritSurge = progression.features.some(({ id }) => id === "shaman-overseer-spirit-surge-ex-3")
    && progression.features.some(({ id }) => id === "shaman-spirit-animal-1");
  const isTouchCharge = ({ id }: ActiveEffect) => id === spiritAnimalChargeId || id === veilChargeId || id === cardChargeId;
  const clearHeldTouchCharges = () => setActiveEffects((current) => current.some(isTouchCharge)
    ? current.filter((effect) => !isTouchCharge(effect)) : current);
  const touchSpellCastingFor = (casterClassId: string): TouchSpellCasting | undefined => {
    const deliveries: TouchSpellDelivery[] = [];
    if (casterClassId === "alchemist" || casterClassId === "investigator") return undefined;
    if (hasSpiritSurge) deliveries.push({
      label: "Charge through spirit animal", accessibleLabel: (spell) => `Charge ${spell.name} through spirit animal`,
      casterLevelBonus: spiritAnimalCasterLevelBonus,
      holdCharge: (spell, casterLevel, saveDc) => addActiveEffect(spiritAnimalCharge(spell, casterLevel, saveDc)),
    });
    if (hasVeilDelivery && veilWorn) deliveries.push({
      label: "Cast for veil delivery", accessibleLabel: (spell) => `Cast ${spell.name} for veil delivery`,
      casterLevelBonus: touchSpellDeliveryBonus,
      holdCharge: (spell, casterLevel, saveDc) => addActiveEffect(veilTouchCharge(spell, casterLevel, saveDc)),
    });
    if (hasCardDelivery) deliveries.push({
      label: "Cast for card delivery", accessibleLabel: (spell) => `Cast ${spell.name} for card delivery`,
      casterLevelBonus: touchSpellDeliveryBonus,
      holdCharge: (spell, casterLevel, saveDc) => addActiveEffect(cartomancerSpellCharge(spell, casterLevel, saveDc)),
    });
    return deliveries.length > 0 || activeEffects.some(isTouchCharge) ? { clearCharge: clearHeldTouchCharges, deliveries } : undefined;
  };
  const nativeShamanSpellLevels = useMemo(() => new Map(spells.filter((spell) => spell.levelByClass.shaman !== undefined)
    .map((spell) => [spell.id, spell.levelByClass.shaman])), [spells]);
  const bondedObjectCastFor = (entry: CharacterClass) => {
    if (entry.id === "witch" && hasWyrmHoard && wyrmHoardRested) return {
      label: "Hoard spell", objectName: "hoard", maximum: 1,
      used: selectedOptions[wyrmHoardSpellUsedId] === "yes" ? 1 : 0,
      onUsedChange: (used: number) => setSelectedOptions((options) => ({ ...options, [wyrmHoardSpellUsedId]: used ? "yes" : "no" })),
      unmodified: true,
      accepts: (spell: CharacterSpell, spellLevel: number) => !spell.baseSpellId && combatAbilities.intelligence >= 10 + spellLevel,
    };
    if (entry.id === "witch" && hasWitchBondedItem && witchBondedItemAvailable(selectedOptions)) {
      const resource = apgDailyResources.find(({ classId, id }) => classId === "witch" && id === witchBondedItemResource);
      const item = witchBondedItem(selectedOptions);
      return resource && item ? {
        ...resource,
        objectName: `bonded ${item}`,
        itemSpells: witchBondedSpells(selectedOptions[witchBondedItemFeature], witchClassLevel, combatAbilities.intelligence, spells),
        accepts: (spell: CharacterSpell) => spell.id.startsWith("bonded-item-"),
      } : undefined;
    }
    if (entry.features.some(({ id }) => id === "arcanist-blade-adept-sword-bond-su-1")) {
      return apgDailyResources.find(({ classId, id }) => classId === entry.id && id === "bladeAdeptSwordBondSpell");
    }
    if (wayfinderUnavailable || !entry.features.some(({ id }) => id === nameKeeperWayfinderFeature)) return undefined;
    const resource = apgDailyResources.find(({ classId, id }) => classId === entry.id && id === "nameKeeperWayfinderSpell");
    return resource && {
      ...resource,
      label: "Inherited Wayfinder",
      objectName: "inherited wayfinder",
      accepts: (spell: CharacterSpell, level: number) =>
        nativeShamanSpellLevels.get(spell.id) === level && abilities.wisdom >= 10 + level,
    };
  };
  const formSpellCastRestriction = (entry: CharacterClass) => {
    if (dimensionalCommuneBacklash && spellcastingTradition(entry) === "arcane") return () => "Commune with Familiar backlash prevents arcane spellcasting for 24 hours.";
    if (specificPatron?.id === "green-whispers" && selectedOptions[specificPatronMetalArmorKey] === "yes")
      return () => "Metal armor prevents Green Whispers spellcasting.";
    if (entry.id === "witch" && witchPatronSuspension) return () => witchPatronSuspension;
    if (entry.id === "witch" && specificPatron?.id === "infernal-contract" && !activeEffects.some(({ id }) => id === infernalPreparationKey))
      return () => "Refresh Witch spells to complete the infernal ritual.";
    if (spiritWalkActive) return () => "Spirit Walk allows only movement until it ends.";
    if (possessionBody === "vessel") return () => "Your spirit is in the vessel and cannot cast from your body.";
    if (possessionBody === "object") return () => "While possessing an object, you cannot speak or cast spells.";
    if (ferocityDeathRestriction) return () => ferocityDeathRestriction;
    if (suffocationRestriction) return () => suffocationRestriction;
    if (barbarianRage && !deadCalmActive) return () => "Rage prevents spellcasting.";
    if (animistConditions.castingRestriction) return () => animistConditions.castingRestriction;
    const brineRestriction = brineDragonActive && !maneuverFeatIds.has("natural-spell");
    const beastRestriction = beastShape && !maneuverFeatIds.has("natural-spell");
    if (!brineRestriction && !beastRestriction && !animistConditions.paralyzed && !animistConditions.staggered && !lockjawHolding) return undefined;
    const divine = spellcastingTradition(entry) === "divine";
    const psychic = spellcastingTradition(entry) === "psychic";
    const eschew = maneuverFeatIds.has("eschew-materials") || progression.features.some(({ name }) => /^Eschew Materials\b/i.test(name));
    return (spell: CharacterSpell) => {
      const needsNonmentalComponents = !spell.components || spell.components.some((component) =>
        component.split("/").some((part) => /^(?:M|F|DF)(?:\b|\s)/i.test(part.trim()) || (!psychic && /^[VS](?:\b|\s)/i.test(part.trim()))),
      );
      if (animistConditions.paralyzed && needsNonmentalComponents) return "Paralysis allows only purely mental spells.";
      if (lockjawHolding && !psychic && (!spell.components || spell.components.some((component) =>
        component.split("/").some((part) => /^V\b/i.test(part.trim()))))) return "Release Lockjaw before casting spells with verbal components.";
      if (animistConditions.staggered && /full.round|^\s*(?:\d+|one)\s*(?:round|minute|hour|day)/i.test(spell.castingTime ?? ""))
        return "While staggered, you cannot cast a spell that takes a full-round action or longer.";
      if (beastRestriction && (!spell.components || spell.components.some((component) =>
        component.split("/").some((part) => {
          const key = part.trim();
          return !psychic && /^[VS](?:\b|\s)/i.test(key) || !eschew && /^M(?:\b|\s)/i.test(key) || /^(?:F|DF)(?:\b|\s)/i.test(key);
        })))) return "This Shapeshift form cannot provide the spell’s components.";
      return brineRestriction ? brineSpellBlockReason(spell, divine, eschew) : undefined;
    };
  };
  const deafenedCastingFor = (entry: CharacterClass) => animistConditions.deafened && spellcastingTradition(entry) !== "psychic";
  const conduitSurge = useConduitSurge({
    level: witchClassLevel, effects: activeEffects, fortitude: combat.saves.fortitude,
    resource: apgDailyResources.find(({ classId, id }) => classId === "witch" && id === conduitSurgeResourceId),
    restriction: unconsciousFromNonlethal ? "You are unconscious from nonlethal damage."
      : animistConditions.actionRestriction ?? possessionAttackRestriction,
    onEffects: setActiveEffects,
  });
  const conduitCastingFor = (entry: CharacterClass) => {
    if (!conduitSurge || spellcastingTradition(entry) === "alchemy") return undefined;
    return entry.id === "witch" ? conduitSurge : { ...conduitSurge, panel: undefined };
  };
  const dimensionalAugmentationFor = (entry: CharacterClass) => entry.id === "witch" ? apgDailyResources.find(({ classId, id }) =>
    classId === "witch" && id === dimensionalAugmentationResourceId) : undefined;
  const frozenCaress = useFrozenCaress({
    effects: activeEffects, onEffects: setActiveEffects, restriction: unconsciousFromNonlethal
      ? "You are unconscious from nonlethal damage." : animistConditions.actionRestriction ?? possessionAttackRestriction,
  });
  const frozenCaressFor = (entry: CharacterClass) => entry.id === "witch" && witchHexSelection.includes("witch-winter-frozen-caress")
    ? frozenCaress : undefined;
  const witchSpellActionRestriction = unconsciousFromNonlethal ? "You are unconscious from nonlethal damage."
    : animistConditions.actionRestriction ?? possessionAttackRestriction;
  const rapture = useRapture(invocationBonuses.rapture, addActiveEffect);
  const raptureFor = (entry: CharacterClass) => spellcastingTradition(entry) === "alchemy" ? undefined : rapture.casting;
  const reckoning = useReckoning(invocationBonuses.reckoning);
  const reckoningFor = (entry: CharacterClass) => spellcastingTradition(entry) === "alchemy" ? undefined : reckoning.casting;
  const toxicBloodCasting = useToxicBlood({
    poison: toxicBlood ? siphonerFamiliarPoison(selectedOptions["witch-familiar-1"] ?? "", witchClassLevel, combat.abilityModifiers.intelligence, selectedOptions) : undefined,
    maximum: Math.max(0, 3 + combat.abilityModifiers.intelligence),
    options: selectedOptions, onOptions: setSelectedOptions,
    restriction: witchSpellActionRestriction,
  });
  const ectoplasmicResource = apgDailyResources.find(({ classId, id }) => classId === "witch" && id === "ectoplasmicAptitude");
  const curdleResource = !witchPatronSuspension ? apgDailyResources.find(({ classId, id }) => classId === "witch" && id === "curdleThoughts") : undefined;
  const sunderResource = !witchPatronSuspension ? apgDailyResources.find(({ classId, id }) => classId === "witch" && id === "sunderHope") : undefined;
  const hagCronyResource = !witchPatronSuspension ? apgDailyResources.find(({ classId, id }) => classId === "witch" && id === "hagCrony") : undefined;
  const invokePatronResource = invoker ? apgDailyResources.find(({ classId, id }) => classId === "witch" && id === invokePatronResourceId) : undefined;
  const scarshieldResource = hasScarshield ? apgDailyResources.find(({ classId, id }) => classId === "witch" && id === scarshieldResourceId) : undefined;
  const curdleCasting = useCurdleThoughts(curdleResource, witchSpellActionRestriction);
  const soulWalkerResource = !witchPatronSuspension ? apgDailyResources.find(({ classId, id }) => classId === "witch" && id === soulWalkerResourceId) : undefined;
  const ectoplasmicCasting = useEctoplasmicAptitude({
    resource: ectoplasmicResource, effects: activeEffects, onEffect: addActiveEffect, restriction: witchSpellActionRestriction,
    swiftActionUsed: activeEffects.some(({ id }) => id === sharedSubconsciousSwiftId),
  });
  const castingEnhancementFor = (entry: CharacterClass) => {
    const enhancement = toxicBlood ? toxicBloodCasting : curdleResource ? curdleCasting
      : ectoplasmicResource && !witchPatronSuspension ? ectoplasmicCasting : undefined;
    if (spellcastingTradition(entry) === "alchemy") return undefined;
    if (!hasTerrifyingVisage) return enhancement && (entry.id === "witch" ? enhancement : { ...enhancement, panel: undefined });
    return {
      panel: entry.id === "witch" ? enhancement?.panel : undefined,
      saveDcBonus: (spell: CharacterSpell) => (enhancement?.saveDcBonus?.(spell) ?? 0)
        + Number(spellHasDescriptor(spell, "fear") && spell.savingThrow?.trim().toLowerCase() !== "none"),
      onCast: (spell: CharacterSpell, succeeded: boolean, dc: number) => enhancement?.onCast(spell, succeeded, dc),
    };
  };
  const jinxWitch = witchClassLevel >= 10 ? progressionClasses.find((entry) => entry.id === "witch"
    && entry.features.some(({ id }) => id === "witch-jinx-witch-jinx-feast-su-10")) : undefined;
  const jinxCastingLevel = effectiveSpellcastingLevelMap.witch ?? witchClassLevel;
  const jinxMaximumSpellLevel = jinxWitch ? spellcastingProgression(jinxWitch, jinxCastingLevel, { abilityScore: combatAbilities.intelligence })?.maximumSpellLevel ?? 0 : 0;
  const jinxEating = useJinxEating({
    level: witchClassLevel, effects: activeEffects, onEffects: setActiveEffects,
    resource: apgDailyResources.find(({ classId, id }) => classId === "witch" && id === jinxEatingResourceId),
    feast: jinxWitch ? { spells, maximumSpellLevel: jinxMaximumSpellLevel,
      witchSpells: characterClass.id === "witch" ? availableSpells : secondaryCharacterClass?.id === "witch" ? secondaryAvailableSpells
        : spellsAvailableToClass(spells, "witch", jinxMaximumSpellLevel, jinxWitch.spellListAdditions, jinxWitch.spellListExclusions),
      intelligence: combat.abilityModifiers.intelligence, concentration: witchClassLevel + combat.abilityModifiers.intelligence
        + (selectedTraitIds.includes("focused-mind") ? 2 : 0),
      longRestriction: animistConditions.fullRoundRestriction } : undefined,
    restriction: unconsciousFromNonlethal ? "You are unconscious from nonlethal damage."
      : animistConditions.actionRestriction ?? possessionAttackRestriction,
  });
  const jinxCastingFor = (entry: CharacterClass) => spellcastingTradition(entry) === "alchemy" ? undefined : jinxEating;
  const dimensionalWaypoints = useDimensionalWaypoints({
    level: progression.features.some(({ id }) => id === dimensionalWaypointFeatureId) ? witchClassLevel : 0,
    options: selectedOptions, onOptions: setSelectedOptions,
    restriction: unconsciousFromNonlethal ? "You are unconscious from nonlethal damage." : animistConditions.actionRestriction ?? possessionAttackRestriction,
  });
  const familiarDivinationFor = (entry: CharacterClass) => entry.id === "witch" && progression.features.some(({ id }) =>
    id === "witch-nexian-spellspy-infiltrating-vessel-su-1") ? Boolean(selectedOptions["witch-familiar-1"]) : undefined;
  const canPrepareDivinationResults = progression.features.some(({ id }) => id === prepareResultsFeatureId)
    && Boolean(selectedOptions["witch-familiar-1"]);
  const recordDivination = canPrepareDivinationResults ? (spell: CharacterSpell, slotLevel: number) =>
    addActiveEffect(recentNexianDivination(spell, slotLevel)) : undefined;
  const divinationResultsCapacity = canPrepareDivinationResults ? progressionClasses.reduce((highest, entry) => {
    const castingLevel = effectiveSpellcastingLevelMap[entry.id] ?? 0;
    if (!castingLevel || !entry.spellcasting) return highest;
    const abilityScore = combatAbilities[entry.spellcasting.ability];
    const progression = entry.spellcasting.castingType === "spontaneous"
      ? spontaneousSpellcastingProgression(entry, castingLevel, { abilityScore })
      : spellcastingProgression(entry, castingLevel, { abilityScore });
    return Math.max(highest, progression?.maximumSpellLevel ?? 0);
  }, 0) : 0;
  const primarySpellbook = spontaneousCasting ? (
    <SpontaneousSpellbook
      key={characterClass.id}
      silentCasting={oracleCurse.silentCasting}
      unconsciousFromNonlethal={unconsciousFromNonlethal}
      deafened={deafenedCastingFor(characterClass)}
      touchSpellCasting={touchSpellCastingFor(characterClass.id)}
      spellCastRestriction={formSpellCastRestriction(characterClass)}
      conduitSurge={conduitCastingFor(characterClass)}
      onDimensionalTravel={dimensionalWaypoints.onSpell}
      crashingWaves={crashingWavesFor(characterClass.id)}
      castingEnhancement={castingEnhancementFor(characterClass)}
      rapture={raptureFor(characterClass)}
      reckoning={reckoningFor(characterClass)}
      onDivinationCast={recordDivination}
      grappleCasting={grappleCastingRules(characterClass, primarySpellcastingLevel, castingAbility)}
      spells={availableSpells}
      spellTraitBonuses={selectedTraitBonuses.spellBonuses}
      spellArchetypeBonuses={primaryArchetypeSpellBonuses}
      classId={characterClass.spellListClassId ?? characterClass.id}
      className={characterClass.name}
      casterLevel={spellCasterLevel(characterClass.id, primarySpellcastingLevel) + (characterClass.id === "arcanist" ? eldritchSurgeCasterLevelBonus : 0)}
      castingAbilityName={
        castingAbility ? labels[castingAbility] : "casting ability"
      }
      slots={spontaneousCasting.slots}
      knownLimits={knownLimits}
      spellDcs={spellDcs}
      maximumSpellLevel={maximumSpellLevel}
      knownSpellIds={selectedSpellIds}
      grantedSpellIds={grantedSpellIds}
      grantedSpellLabel={
        selectedOptionSpells.some((spell) => !spell.selectedAccessOnly) ? "Feature" : undefined
      }
      onKnownSpellIdsChange={updateSelectedSpells}
      slotUses={spellSlotUses}
      onSlotUsesChange={updateSpellSlotUses}
      onRefreshDay={refreshDay}
      onAddEffect={addActiveEffect}
      arcaneSpellFailureChance={arcaneSpellFailureChance(characterClass, primaryClassLevel)}
      ritualSpellFailure={ritualSpellFailure}
    />
  ) : preparedCasting ? (
    <Spellbook
      key={characterClass.id}
      silentCasting={oracleCurse.silentCasting}
      unconsciousFromNonlethal={unconsciousFromNonlethal}
      deafened={deafenedCastingFor(characterClass)}
      touchSpellCasting={touchSpellCastingFor(characterClass.id)}
      spellCastRestriction={formSpellCastRestriction(characterClass)}
      conduitSurge={conduitCastingFor(characterClass)}
      dimensionalAugmentation={dimensionalAugmentationFor(characterClass)}
      familiarDivination={familiarDivinationFor(characterClass)}
      onDimensionalTravel={dimensionalWaypoints.onSpell}
      crashingWaves={crashingWavesFor(characterClass.id)}
      castingEnhancement={castingEnhancementFor(characterClass)}
      rapture={raptureFor(characterClass)}
      reckoning={reckoningFor(characterClass)}
      onDivinationCast={recordDivination}
      grappleCasting={grappleCastingRules(characterClass, primarySpellcastingLevel, castingAbility)}
      spells={primaryPreparedCatalogue}
      sourceBook={primarySourceBook}
      frozenCaress={frozenCaressFor(characterClass)}
      jinxCasting={jinxCastingFor(characterClass)}
      spellTraitBonuses={selectedTraitBonuses.spellBonuses}
      spellArchetypeBonuses={primaryArchetypeSpellBonuses}
      classId={characterClass.spellListClassId ?? characterClass.id}
      className={characterClass.name}
      casterLevel={spellCasterLevel(characterClass.id, primarySpellcastingLevel) + (characterClass.id === "arcanist" ? eldritchSurgeCasterLevelBonus : 0)}
      castingAbilityName={
        castingAbility ? labels[castingAbility] : "casting ability"
      }
      slots={preparedCasting.slots}
      preparedLimits={preparedLimits}
      spellDcs={spellDcs}
      maximumSpellLevel={maximumSpellLevel}
      preparedSpellIds={selectedSpellIds}
      onPreparedSpellIdsChange={updateSelectedSpells}
      slotUses={spellSlotUses}
      onSlotUsesChange={updateSpellSlotUses}
      reservoir={spellReservoirFor(characterClass.id)}
      onReservoirChange={updateReservoir}
      consumeSpells={consumeSpellsFor(characterClass)}
      onRefreshDay={refreshDay}
      oppositionSchoolIds={oppositionSchoolIds}
      oppositionSpellIds={elementalMasterPreparation?.oppositionSpellIds}
      restrictedBonus={elementalMasterPreparation}
      onDemandSpellCosts={primaryOnDemandSpellCosts}
      requiredPreparedSchool={requiredPreparedSchool(characterClass)}
      spellAutomation={classSpellAutomation(characterClass, primaryClassLevel, effectiveSelectedOptionIds)}
      criticalStrikeResource={classDailyResources.find((resource) => resource.id === "bladeAdeptCriticalStrike")}
      bondedObjectCastResource={bondedObjectCastFor(characterClass)}
      preparationBlockReason={preparationBlockReasonFor(characterClass)}
      refreshDayBlocked={Boolean(requiresSpeakerContemplation(characterClass.id))}
      abilityModifiers={combat.abilityModifiers}
      spellMastery={characterClass.id === "arcanist" && spellMasteryCount > 0 ? { limit: spellMasteryLimit, selectedIds: spellMasterySpellIds, catalogue: spellMasteryCatalogue, onChange: updateSpellMasterySpellIds } : undefined}
      activeEffects={activeEffects}
      onAddEffect={addActiveEffect}
      onRemoveEffectByName={(effectName) => setActiveEffects((current) => current.filter((effect) => effect.name !== effectName))}
      arcaneSpellFailureChance={arcaneSpellFailureChance(characterClass, primaryClassLevel)}
      ritualSpellFailure={ritualSpellFailure && !["alchemist", "investigator"].includes(characterClass.id)}
    />
  ) : null;
  const secondarySpellbook =
    secondaryCharacterClass && secondarySpontaneousCasting ? (
      <SpontaneousSpellbook
        key={secondaryCharacterClass.id}
        silentCasting={oracleCurse.silentCasting}
        unconsciousFromNonlethal={unconsciousFromNonlethal}
        deafened={deafenedCastingFor(secondaryCharacterClass)}
        touchSpellCasting={touchSpellCastingFor(secondaryCharacterClass.id)}
        spellCastRestriction={formSpellCastRestriction(secondaryCharacterClass)}
        conduitSurge={conduitCastingFor(secondaryCharacterClass)}
        onDimensionalTravel={dimensionalWaypoints.onSpell}
        crashingWaves={crashingWavesFor(secondaryCharacterClass.id)}
        castingEnhancement={castingEnhancementFor(secondaryCharacterClass)}
        rapture={raptureFor(secondaryCharacterClass)}
        reckoning={reckoningFor(secondaryCharacterClass)}
        onDivinationCast={recordDivination}
        grappleCasting={grappleCastingRules(secondaryCharacterClass, secondarySpellcastingLevel, secondaryCastingAbility)}
        spells={secondaryAvailableSpells}
        spellTraitBonuses={selectedTraitBonuses.spellBonuses}
        spellArchetypeBonuses={secondaryArchetypeSpellBonuses}
        classId={secondaryCharacterClass.spellListClassId ?? secondaryCharacterClass.id}
        className={secondaryCharacterClass.name}
        casterLevel={spellCasterLevel(secondaryCharacterClass.id, secondarySpellcastingLevel) + (secondaryCharacterClass.id === "arcanist" ? eldritchSurgeCasterLevelBonus : 0)}
        castingAbilityName={
          secondaryCastingAbility
            ? labels[secondaryCastingAbility]
            : "casting ability"
        }
        slots={secondarySpontaneousCasting.slots}
        knownLimits={secondaryKnownLimits}
        spellDcs={secondarySpellDcs}
        maximumSpellLevel={secondaryMaximumSpellLevel}
        knownSpellIds={secondarySelectedSpellIds}
        grantedSpellIds={secondaryGrantedSpellIds}
        grantedSpellLabel={
          secondarySelectedOptionSpells.some((spell) => !spell.selectedAccessOnly) ? "Feature" : undefined
        }
        onKnownSpellIdsChange={updateSecondarySelectedSpells}
        slotUses={secondarySpellSlotUses}
        onSlotUsesChange={updateSecondarySpellSlotUses}
        onRefreshDay={refreshSecondaryDay}
        onAddEffect={addActiveEffect}
        arcaneSpellFailureChance={arcaneSpellFailureChance(secondaryCharacterClass, secondaryClassLevel)}
        ritualSpellFailure={ritualSpellFailure}
      />
    ) : secondaryCharacterClass && secondaryPreparedCasting ? (
      <Spellbook
        key={secondaryCharacterClass.id}
        silentCasting={oracleCurse.silentCasting}
        unconsciousFromNonlethal={unconsciousFromNonlethal}
        deafened={deafenedCastingFor(secondaryCharacterClass)}
        touchSpellCasting={touchSpellCastingFor(secondaryCharacterClass.id)}
        spellCastRestriction={formSpellCastRestriction(secondaryCharacterClass)}
        conduitSurge={conduitCastingFor(secondaryCharacterClass)}
        dimensionalAugmentation={dimensionalAugmentationFor(secondaryCharacterClass)}
        familiarDivination={familiarDivinationFor(secondaryCharacterClass)}
        onDimensionalTravel={dimensionalWaypoints.onSpell}
        crashingWaves={crashingWavesFor(secondaryCharacterClass.id)}
        castingEnhancement={castingEnhancementFor(secondaryCharacterClass)}
        rapture={raptureFor(secondaryCharacterClass)}
        reckoning={reckoningFor(secondaryCharacterClass)}
        onDivinationCast={recordDivination}
        grappleCasting={grappleCastingRules(secondaryCharacterClass, secondarySpellcastingLevel, secondaryCastingAbility)}
        spells={secondaryPreparedCatalogue}
        sourceBook={secondarySourceBook}
        frozenCaress={frozenCaressFor(secondaryCharacterClass)}
        jinxCasting={jinxCastingFor(secondaryCharacterClass)}
        spellTraitBonuses={selectedTraitBonuses.spellBonuses}
        spellArchetypeBonuses={secondaryArchetypeSpellBonuses}
        classId={secondaryCharacterClass.spellListClassId ?? secondaryCharacterClass.id}
        className={secondaryCharacterClass.name}
        casterLevel={spellCasterLevel(secondaryCharacterClass.id, secondarySpellcastingLevel) + (secondaryCharacterClass.id === "arcanist" ? eldritchSurgeCasterLevelBonus : 0)}
        castingAbilityName={
          secondaryCastingAbility
            ? labels[secondaryCastingAbility]
            : "casting ability"
        }
        slots={secondaryPreparedCasting.slots}
        preparedLimits={secondaryPreparedLimits}
        spellDcs={secondarySpellDcs}
        maximumSpellLevel={secondaryMaximumSpellLevel}
        preparedSpellIds={secondarySelectedSpellIds}
        onPreparedSpellIdsChange={updateSecondarySelectedSpells}
        slotUses={secondarySpellSlotUses}
        onSlotUsesChange={updateSecondarySpellSlotUses}
        reservoir={spellReservoirFor(secondaryCharacterClass.id)}
        onReservoirChange={updateReservoir}
        consumeSpells={consumeSpellsFor(secondaryCharacterClass)}
        onRefreshDay={refreshSecondaryDay}
        oppositionSchoolIds={secondaryOppositionSchoolIds}
        oppositionSpellIds={secondaryElementalMasterPreparation?.oppositionSpellIds}
        restrictedBonus={secondaryElementalMasterPreparation}
        onDemandSpellCosts={secondaryOnDemandSpellCosts}
        requiredPreparedSchool={requiredPreparedSchool(secondaryCharacterClass)}
        spellAutomation={classSpellAutomation(secondaryCharacterClass, secondaryClassLevel, effectiveSelectedOptionIds)}
        criticalStrikeResource={classDailyResources.find((resource) => resource.id === "bladeAdeptCriticalStrike")}
        bondedObjectCastResource={bondedObjectCastFor(secondaryCharacterClass)}
        preparationBlockReason={preparationBlockReasonFor(secondaryCharacterClass)}
        refreshDayBlocked={Boolean(requiresSpeakerContemplation(secondaryCharacterClass.id))}
        abilityModifiers={combat.abilityModifiers}
        spellMastery={secondaryCharacterClass.id === "arcanist" && spellMasteryCount > 0 ? { limit: spellMasteryLimit, selectedIds: spellMasterySpellIds, catalogue: spellMasteryCatalogue, onChange: updateSpellMasterySpellIds } : undefined}
        activeEffects={activeEffects}
        onAddEffect={addActiveEffect}
        onRemoveEffectByName={(effectName) => setActiveEffects((current) => current.filter((effect) => effect.name !== effectName))}
        arcaneSpellFailureChance={arcaneSpellFailureChance(secondaryCharacterClass, secondaryClassLevel)}
        ritualSpellFailure={ritualSpellFailure && !["alchemist", "investigator"].includes(secondaryCharacterClass.id)}
      />
    ) : null;
  const extraActiveClassLevel = additionalClassLevels
    .slice(1)
    .find((entry) => entry.classId === activeSpellClassId);
  const extraActiveClass = extraActiveClassLevel
    ? additionalCharacterClasses.find((item) => item.id === extraActiveClassLevel.classId)
    : undefined;
  const extraSpellbook =
    extraActiveClass && extraActiveClassLevel ? (
      <ClassSpellbook
        key={extraActiveClass.id}
        characterClass={extraActiveClass}
        arcaneSpellFailureChance={arcaneSpellFailureChance(extraActiveClass, extraActiveClassLevel.level)}
        ritualSpellFailure={ritualSpellFailure && !["alchemist", "investigator"].includes(extraActiveClass.id)}
        spells={spells}
        earnedClassLevel={extraActiveClassLevel.level}
        casterLevelBonus={casterLevelBonus + (extraActiveClass.id === "witch" ? witchCovenBonus : extraActiveClass.id === "shaman" ? shamanCovenBonus : 0)}
        additionalBaseSpells={extraActiveClass.id === "shaman" ? additionalShamanSpells : undefined}
        preparedSourceBookFor={extraActiveClass.id === "witch" ? (catalogue, maximum, automatic) =>
          sourceBookFor(extraActiveClass.id, extraActiveClassLevel.level, maximum, catalogue, automatic) : undefined}
        hauntedSpellAdditions={oracleCurse.hauntedSpellAdditions}
        silentCasting={oracleCurse.silentCasting}
        unconsciousFromNonlethal={unconsciousFromNonlethal}
        deafened={deafenedCastingFor(extraActiveClass)}
        touchSpellCasting={touchSpellCastingFor(extraActiveClass.id)}
        spellCastRestriction={formSpellCastRestriction(extraActiveClass)}
        conduitSurge={conduitCastingFor(extraActiveClass)}
        dimensionalAugmentation={dimensionalAugmentationFor(extraActiveClass)}
        familiarDivination={familiarDivinationFor(extraActiveClass)}
        onDimensionalTravel={dimensionalWaypoints.onSpell}
        crashingWaves={crashingWavesFor(extraActiveClass.id)}
        castingEnhancement={castingEnhancementFor(extraActiveClass)}
        rapture={raptureFor(extraActiveClass)}
        reckoning={reckoningFor(extraActiveClass)}
        onDivinationCast={recordDivination}
        frozenCaress={frozenCaressFor(extraActiveClass)}
        jinxCasting={jinxCastingFor(extraActiveClass)}
        patronSaveDcBonus={invocationBonuses.curiosity}
        grappleCasting={{ condition: grappleCastingCondition, bonus: concentrationBonus,
          bondedObject: missingBondedObjectConcentration(extraActiveClass, effectiveSpellcastingLevelMap[extraActiveClass.id] ?? extraActiveClassLevel.level,
            extraActiveClass.spellcasting?.ability ?? null) }}
        classLevel={
          effectiveSpellcastingLevelMap[extraActiveClass.id] ??
          extraActiveClassLevel.level
        }
        abilities={abilities}
        selectedOptions={selectedOptions}
        spellTraitBonuses={selectedTraitBonuses.spellBonuses}
        selectedSpellIds={extraSelectedSpellsByClass[extraActiveClass.id] ?? []}
        onSelectedSpellIdsChange={(spellIds) =>
          setExtraSelectedSpellsByClass((current) => ({
            ...current,
            [extraActiveClass.id]: spellIds,
          }))
        }
        slotUses={extraSpellSlotUsesByClass[extraActiveClass.id] ?? {}}
        onSlotUsesChange={(uses) =>
          setExtraSpellSlotUsesByClass((current) => ({
            ...current,
            [extraActiveClass.id]: uses,
          }))
        }
        reservoir={spellReservoirFor(extraActiveClass.id)}
        onReservoirPointsChange={updateReservoir}
        consumeSpells={consumeSpellsFor(extraActiveClass)}
        criticalStrikeResource={classDailyResources.find((resource) => resource.id === "bladeAdeptCriticalStrike")}
        bondedObjectCastResource={bondedObjectCastFor(extraActiveClass)}
        preparationBlockReason={preparationBlockReasonFor(extraActiveClass)}
        refreshDayBlocked={Boolean(requiresSpeakerContemplation(extraActiveClass.id))}
        onRefreshClassResources={() => {
          refreshTrackedClassResources(extraActiveClass.id);
          refreshReservoirFor(extraActiveClass.id);
        }}
        activeEffects={activeEffects}
        onAddEffect={addActiveEffect}
        onRemoveEffectByName={(effectName) => setActiveEffects((current) => current.filter((effect) => effect.name !== effectName))}
        inventory={inventory}
      />
    ) : null;

  const preparedSpellsByClass = Object.fromEntries(
    classLevels.map((entry, index) => [
      entry.classId,
      index === 0
        ? selectedSpellIds
        : index === 1
          ? secondarySelectedSpellIds
          : (extraSelectedSpellsByClass[entry.classId] ?? []),
    ]),
  );
  const spellSlotUsesByClass = Object.fromEntries(
    classLevels.map((entry, index) => [
      entry.classId,
      Object.fromEntries(
        Object.entries(
          index === 0
            ? spellSlotUses
            : index === 1
              ? secondarySpellSlotUses
              : (extraSpellSlotUsesByClass[entry.classId] ?? {}),
        ),
      ),
    ]),
  );
  const savedArchetypeIdsByClass = Object.fromEntries(
    classLevels.flatMap((entry, index) => {
      const selectedId = (
        archetypeStacksByClass[entry.classId] ?? [
          index === 0 ? archetypeId : additionalArchetypeIds[entry.classId],
        ]
      ).filter(Boolean)[0];
      return selectedId ? [[entry.classId, selectedId]] : [];
    }),
  );
  const characterDraft: CharacterDraftV1 = {
    version: 1,
    name,
    classId,
    classLevels,
    archetypeId,
    archetypeIdsByClass: savedArchetypeIdsByClass,
    archetypeStacksByClass,
    prestigeSpellcastingTargets,
    ancestryId,
    alignment,
    ...(worshippedDeityId ? { worshippedDeityId } : {}),
    selectedAlternateRacialTraitIds,
    ...(Object.keys(selectedRacialTraitChoices).length ? { selectedRacialTraitChoices } : {}),
    level,
    humanAbility,
    baseAbilities,
    pointBuyBudget,
    abilityBoosts,
    favoredClassHitPoints,
    favoredClassSkillRanks,
    favoredClassAlternateBonuses,
    selectedFeatIds,
    selectedTraitIds,
    selectedTraitChoices,
    selectedFeatChoices,
    skillRanks,
    selectedOptions,
    signatureSpellHighestClassLevel,
    signatureSpellExchangeCredits,
    preparedSpells: selectedSpellIds,
    preparedSpellsByClass,
    knownPreparedSpellsByClass,
    spellSlotUses: Object.fromEntries(Object.entries(spellSlotUses)),
    spellSlotUsesByClass,
    ...(shamanClassLevel && Object.keys(shamanSpiritMagicUses).length ? { shamanSpiritMagicUses } : {}),
    classResourceUsesByClass,
    companions,
    eidolon: summonerClassLevel
      ? { size: eidolonSize, evolutionIds: eidolonEvolutionIds }
      : undefined,
    arcaneReservoir: classLevelMap.arcanist ? reservoirPoints : null,
    bardicPerformanceUsed: hasBardicPerformance ? bardicPerformanceUsed : 0,
    wildShapeUsed: druidClassLevel > 0 ? wildShapeUsed : 0,
    currentHitPoints,
    ...(currentHitPoints !== null && invocationHitPointBonus > 0 ? { patronInvocationHitPoints: invocationHitPointBonus } : {}),
    ...(currentHitPoints !== null && rageHitPointBonus > 0 ? { barbarianRageHitPoints: rageHitPointBonus } : {}),
    ...(stabilizedBelowZero && currentHitPoints !== null && currentHitPoints < 0 ? { stabilizedBelowZero: true as const } : {}),
    ...(regenerationSuppression ? { regenerationSuppression } : {}),
    temporaryHitPoints,
    nonlethalDamage,
    ...(spindleRecovery.damage || spindleRecovery.nonlethal || spindleRecovery.regrowing?.length || spindleRecovery.lastRegrowth?.length ? { spindleRecovery } : {}),
    ...(hasAbilityDamage ? { hasAbilityDamage } : {}),
    ...(stunningFistUsed > 0 ? { stunningFistUsed } : {}),
    ...(elementalFistUsed > 0 ? { elementalFistUsed } : {}),
    ...(hasCatsLuck && catsLuckUsed ? { catsLuckUsed } : {}),
    ...(Object.keys(racialSpellLikeUses).length > 0 ? { racialSpellLikeUses } : {}),
    ...(quiveringPalmUsed ? { quiveringPalmUsed } : {}),
    ...(quiveringPalmMark ? { quiveringPalmMark } : {}),
    ...(chokehold && grappleCondition === "pinning" ? { chokehold } : {}),
    ...(jointLockFatigueRounds ? { jointLockFatigueRounds } : {}),
    ...(grappleCondition !== "none" ? { grappleCondition } : {}),
    ...(grabHold ? { grabHold } : {}),
    activeEffects,
    inventory,
    coins,
  };
  const bladeAdeptAdvancementLevel = effectiveSelectedOptionIds.includes("blade-adept-eldritch-blade")
    ? effectiveSpellcastingLevelMap.arcanist ?? classLevelMap.arcanist ?? 0
    : classLevelMap.arcanist ?? 0;
  const bladeAdeptEnhancement = selectedArchetypes.some((archetype) => archetype.id === "arcanist-blade-adept") && bladeAdeptAdvancementLevel >= 3
    ? bladeAdeptAdvancementLevel >= 17 ? 5 : bladeAdeptAdvancementLevel >= 13 ? 4 : bladeAdeptAdvancementLevel >= 9 ? 3 : bladeAdeptAdvancementLevel >= 5 ? 2 : 1
    : 0;
  const intrinsicWeaponEnhancements = bladeAdeptWeaponKey && bladeAdeptEnhancement ? { [bladeAdeptWeaponKey]: bladeAdeptEnhancement } : {};
  const archetypeUnarmedDamageLevel = Math.max(
    0,
    ...progressionClasses.flatMap((entry) =>
      (entry.unarmedDamageProgressions ?? [])
        .filter((rule) => (classLevelMap[rule.classId] ?? 0) >= (rule.minimumLevel ?? 1))
        .filter((rule) => !rule.requiredActiveEffectName || activeEffects.some((effect) => effect.name === rule.requiredActiveEffectName))
        .map((rule) => Math.max(0, (classLevelMap[rule.classId] ?? 0) + (rule.levelAdjustment ?? 0))),
    ),
  );
  const brawlerUnarmedDamageLevel = progression.features.some(({ id }) => id === "brawler-unarmed-strike-1") ? classLevelMap.brawler ?? 0 : 0;
  const strangleDice = [1, 2, 8, 15].filter((milestone) => stranglerLevel >= milestone).length;
  const { nonproficientWeaponIds, bludgeoningOnlyWeaponIds } = useMemo(() => hasSelectedArchetype && !archetypeCatalogueLoaded
    ? { nonproficientWeaponIds: new Set<string>(), bludgeoningOnlyWeaponIds: new Set<string>() } : weaponProficiencyStatus({
    classes: progressionClasses,
    archetypes: allSelectedArchetypes,
    classLevels: classLevelMap,
    optionIds: effectiveSelectedOptionIds,
    racialTraitIds: effectiveRacialTraits.map(({ id }) => id),
    racialWeaponIds: racialWeaponGrants.flatMap(({ weaponId }) => weaponId ? [weaponId] : []),
    additionalWeaponIds: pastWeaponProficiencies,
    featGroups: [
      { ids: selectedFeatIds, choices: selectedFeatChoices },
      { ids: selectedClassFeatIds },
      ...selectedClassFeatChoiceEntries.map(([id, value]) => ({ ids: [id], choices: { [id]: value } })),
      { ids: activeTemporaryFeatIds },
      ...pastCombatFeats.flatMap(({ feat, choice }) => choice ? [{ ids: [feat.id], choices: { [feat.id]: choice } }] : []),
    ],
    favoredWeapons,
    bondedWeapon: bladeAdeptWeaponKey,
    weaponChoices,
  }), [hasSelectedArchetype, archetypeCatalogueLoaded, progressionClasses, allSelectedArchetypes, classLevelMap, effectiveSelectedOptionIds, effectiveRacialTraits, racialWeaponGrants,
    selectedFeatIds, selectedFeatChoices, selectedClassFeatIds, selectedClassFeatChoiceEntries, activeTemporaryFeatIds, favoredWeapons, bladeAdeptWeaponKey, weaponChoices, pastWeaponProficiencies, pastCombatFeats]);
  const maneuverTraining = new Map<string, number>();
  const dirtyFighter = allSelectedArchetypes.some(({ id }) => id === "fighter-dirty-fighter") ? {
    speedy: progression.features.some(({ id }) => id === "fighter-dirty-fighter-speedy-tricks-ex-9"),
    conditionLimit: progression.features.some(({ id }) => id === "fighter-dirty-fighter-double-tricks-ex-13")
      ? (classLevelMap.fighter ?? 0) >= 17 ? 3 : 2 : 1,
  } : undefined;
  const dirtyFighterSidestep = progression.features.some(({ id }) => id === "fighter-dirty-fighter-sidestep-ex-2")
    ? 1 + Math.floor(((classLevelMap.fighter ?? 0) - 2) / 4) : 0;
  const brawlerTrainingStages = progression.features.filter(({ optionGroupId }) => optionGroupId === "brawler-maneuvers")
    .sort((left, right) => left.level - right.level);
  const brawlerManeuvers = optionGroups.find(({ id }) => id === "brawler-maneuvers")?.options ?? [];
  brawlerTrainingStages.forEach(({ id }, index) => {
    const selected = brawlerManeuvers.find(({ id: optionId }) => optionId === selectedOptions[id]);
    if (selected) {
      const maneuver = selected.id.slice("brawler-".length);
      maneuverTraining.set(maneuver, Math.max(maneuverTraining.get(maneuver) ?? 0, brawlerTrainingStages.length - index));
    }
  });
  if (progression.features.some(({ id }) => id === "fighter-dirty-fighter-maneuver-training-ex-5")) {
    maneuverTraining.set("dirty-trick", (maneuverTraining.get("dirty-trick") ?? 0) + 2);
  }
  const trainingByWeapon = fighterWeaponTraining(
    progression.features,
    classLevelMap.fighter ?? 0,
    selectedOptions,
    allSelectedArchetypes.some(({ id }) => id === "fighter-two-handed-fighter"),
  );
  const equipmentWeaponBonuses = withFighterWeaponTraining(selectedFeatBonuses.weaponBonuses, trainingByWeapon);
  const ratedWeaponTraining = {
    exceptionalPull: knownFeatureFeats.some(({ id }) => id === "exceptional-pull"),
    archetypeBonus: Number(focusedRageLevel >= 11) + Number(focusedRageLevel >= 20),
  };
  const meleeAttackModifier = selectedArchetypeCombatBonuses.attackRolls + equipmentAttackPenalty;
  const finesse = maneuverFeatIds.has("weapon-finesse") ? {
    attack: Math.max(0, combat.abilityModifiers.dexterity - combat.abilityModifiers.strength + armorLimits.finesseShieldPenalty),
    maneuver: Math.max(0, combat.abilityModifiers.dexterity + armorLimits.finesseShieldPenalty
      - combatManeuverAbilityModifier(combat.abilityModifiers, combatSize, maneuverFeatIds.has("agile-maneuvers"))),
  } : undefined;
  const rangedTouchModifier = combat.baseAttackBonus + combat.abilityModifiers.dexterity + combatSizeModifier(combatSize)
    + selectedArchetypeCombatBonuses.attackRolls + equipmentAttackPenalty + grappleAttackPenalty + tenetPenalty
    + animistConditions.checkPenalty + brightLightAttackPenalty + dayrunnerAttackPenalty + crowdControlAttackBonus;
  const speakerTouchModifier = combat.baseAttackBonus + combat.abilityModifiers.strength + combatSizeModifier(combatSize)
    + (finesse?.attack ?? 0) + meleeAttackModifier + grappleAttackPenalty + tenetPenalty + animistConditions.checkPenalty
    + brightLightAttackPenalty + crowdControlAttackBonus;
  const effectiveUnarmedLevel = Math.max(classLevelMap.monk ?? 0, brawlerUnarmedDamageLevel, archetypeUnarmedDamageLevel);
  const unarmedAttack = unarmedStrikeAttack(combat.baseAttackBonus, combat.abilityModifiers.strength, combatSize,
    effectiveUnarmedLevel, equipmentWeaponBonuses, finesse);
  const softstrikeDamage = progression.features.some(({ id }) => id === "monk-softstrike-monk-feather-touch-ex-1")
    ? softstrikeUnarmedDamage(combatSize, monkClassLevel, Math.max(brawlerUnarmedDamageLevel, archetypeUnarmedDamageLevel))
    : undefined;
  const rakeDamage = feline?.rake;
  const plantAttackProfile = plantPreset?.attack;
  const plantAttacks: EquipmentAttack[] = plantPreset && plantAttackProfile ? Array.from({ length: plantAttackProfile.count }, (_, index) => {
    const bonus = equipmentWeaponBonuses[plantAttackProfile.kind] ?? { attack: 0, damage: 0 };
    const strength = combat.abilityModifiers.strength;
    const damageStrength = plantAttackProfile.count === 1 && strength > 0 ? Math.floor(strength * 1.5) : strength;
    const attackName = `${plantPreset.name} ${plantAttackProfile.kind}${plantAttackProfile.count > 1 ? ` ${index + 1}` : ""}`;
    return {
      id: `flower-natural-${plantPreset.id}-${index}`, name: attackName, damage: plantAttackProfile.damage, critical: "×2",
      attack: combat.baseAttackBonus + strength + (finesse?.attack ?? 0) + combatSizeModifier(combatSize) + bonus.attack
        + meleeAttackModifier + grappleAttackPenalty + tenetPenalty,
      damageBonus: damageStrength + bonus.damage + selectedArchetypeCombatBonuses.damageRolls,
      physicalDamageType: plantAttackProfile.kind === "slam" ? "bludgeoning" : "piercing and slashing",
      naturalReach: plantPreset.reach, naturalRider: plantPreset.constrict ? "grab" : undefined, cannotBeDisarmed: true, naturalAttack: true,
      maneuverModifier: meleeAttackModifier + bonus.attack + (finesse?.maneuver ?? 0),
    };
  }) : [];
  const ancestralProfile = ancestralWeaponProfile(shamanClassLevel);
  const ancestralAttackBonus = ancestralProfile.masterwork && !ancestralProfile.enhancement ? 1 : 0;
  const ancestralAttacks = heldAncestralWeapon && !gearMelded ? equippedWeaponAttacks([
    { itemId: heldAncestralWeapon.id, quantity: 1, equipped: true, enhancementBonus: ancestralProfile.enhancement },
  ], combat.baseAttackBonus, combat.abilityModifiers.strength, combat.abilityModifiers.dexterity,
  equipmentWeaponBonuses, {}, combatSize, undefined, finesse, ratedWeaponTraining, titanMaulerLevel, titanicEnlargement ? ancestry.size : combatSize).map((attack) => ({
    ...attack, id: ancestralWeaponAttackPrefix + attack.id, name: `Ancestral ${attack.name}`, ghostTouch: ancestralProfile.ghostTouch,
    attack: attack.attack + ancestralAttackBonus + meleeAttackModifier + grappleAttackPenalty + tenetPenalty + Number(groundedStone)
      + (grappled ? attack.oneHandedFiringPenalty ?? 0 : 0),
    damageBonus: attack.damageBonus + selectedArchetypeCombatBonuses.damageRolls + Number(groundedStone),
    maneuverModifier: (attack.maneuverModifier ?? 0) + meleeAttackModifier + ancestralAttackBonus,
  })) : [];
  const wingAttacks: EquipmentAttack[] = wings ? [{
    id: "shaman-wings-natural", name: "Wings", damage: combatManeuverSize(combatSize).effectiveSize === "small" ? "1d2" : "1d3",
    critical: "×2", physicalDamageType: "bludgeoning", cannotBeDisarmed: true, naturalAttack: true,
    attack: combat.baseAttackBonus + combat.abilityModifiers.strength + combatSizeModifier(combatSize)
      - (maneuverFeatIds.has("multiattack") ? 2 : 5) + (finesse?.attack ?? 0) + meleeAttackModifier + grappleAttackPenalty + tenetPenalty,
    damageBonus: Math.floor(combat.abilityModifiers.strength / 2) + selectedArchetypeCombatBonuses.damageRolls,
  }] : [];
  const isSmallCombatSize = combatManeuverSize(combatSize).effectiveSize === "small";
  const secondaryHexPenalty = maneuverFeatIds.has("multiattack") ? 2 : 5;
  const naturalHexAttack = (id: string, name: string, kind: "claw" | "hair", ability: number, reach?: number): EquipmentAttack => {
    const finesseAbility = finesse ? combat.abilityModifiers.dexterity + armorLimits.finesseShieldPenalty : ability;
    const bonus = equipmentWeaponBonuses[kind] ?? { attack: 0, damage: 0 };
    return {
      id, name, damage: isSmallCombatSize ? "1d2" : "1d3", critical: "×2", cannotBeDisarmed: true, naturalAttack: true,
      physicalDamageType: kind === "claw" ? "piercing and slashing" : "bludgeoning", naturalReach: reach,
      attack: combat.baseAttackBonus + Math.max(ability, finesseAbility) + combatSizeModifier(combatSize)
        - secondaryHexPenalty + bonus.attack + meleeAttackModifier + grappleAttackPenalty + tenetPenalty,
      damageBonus: Math.floor(ability / 2) + bonus.damage + selectedArchetypeCombatBonuses.damageRolls,
    };
  };
  const hagClaws = Boolean(hagboundArchetype && !hagboundShape && !activeShapeshift && !gearMelded);
  const hagClawBonus = equipmentWeaponBonuses.claw ?? { attack: 0, damage: 0 };
  const hagClawAttacks: EquipmentAttack[] = hagClaws ? [1, 2].map((number) => ({
    id: `hagbound-claw-${number}`, name: `Hag claw ${number}`, damage: isSmallCombatSize ? "1d3" : "1d4",
    critical: "×2", physicalDamageType: "bludgeoning and slashing", cannotBeDisarmed: true, naturalAttack: true,
    attack: combat.baseAttackBonus + combat.abilityModifiers.strength + combatSizeModifier(combatSize)
      + hagClawBonus.attack + (finesse?.attack ?? 0) + meleeAttackModifier + grappleAttackPenalty + tenetPenalty,
    damageBonus: combat.abilityModifiers.strength + hagClawBonus.damage + selectedArchetypeCombatBonuses.damageRolls,
  })) : [];
  const nailAttacks = nailsHex && !hagClaws && !hagboundShape && !nailsTrimmed && !activeShapeshift && !gearMelded
    ? [1, 2].map((number) => naturalHexAttack(`hex-nail-${number}`, `Witch nail ${number}`, "claw", combat.abilityModifiers.strength)) : [];
  const hairAttack = activeShamanHair || activeWitchHair
    ? [naturalHexAttack("hex-prehensile-hair-attack", "Prehensile Hair", "hair",
      activeShamanHair ? combat.abilityModifiers.wisdom : witchHexIntelligence, 10)] : [];
  const naturalSymbiosis = symbiosisNaturalAttacks(meldedFamiliar ? symbiosisFamiliar ?? "" : "", witchClassLevel, selectedOptions[symbiosisAttackChoice], combatManeuverSize(combatSize).effectiveSize);
  const symbiosisKinds = meldedFamiliar && witchClassLevel >= 8 && witchClassLevel < 14 ? familiarAttackKinds(symbiosisFamiliar ?? "") : [];
  const symbiosisAttacks: EquipmentAttack[] = naturalSymbiosis.map((natural) => {
    const strength = combat.abilityModifiers.strength;
    const bonus = equipmentWeaponBonuses[natural.kind] ?? { attack: 0, damage: 0 };
    const penalty = natural.secondary ? (maneuverFeatIds.has("multiattack") ? 2 : 5) : 0;
    const multiplier = natural.secondary ? 0.5 : naturalSymbiosis.length === 1 ? 1.5 : 1;
    return {
      id: natural.id, name: natural.name, damage: natural.damage, critical: "×2", cannotBeDisarmed: true, naturalAttack: true,
      physicalDamageType: natural.damageType, naturalReach: natural.reach, naturalRider: natural.grab ? "grab" : undefined,
      attack: combat.baseAttackBonus + strength + (finesse?.attack ?? 0) + combatSizeModifier(combatSize) + bonus.attack
        - penalty + meleeAttackModifier + grappleAttackPenalty + tenetPenalty,
      damageBonus: (strength > 0 ? Math.floor(strength * multiplier) : strength) + bonus.damage + selectedArchetypeCombatBonuses.damageRolls,
      maneuverModifier: meleeAttackModifier + bonus.attack + (finesse?.maneuver ?? 0),
    };
  });
  const poisonProfile = witchClassLevel >= 11 && meldedFamiliar ? symbiosisPoisonProfile(symbiosisFamiliar) : undefined;
  const poisonFamiliar = poisonProfile && symbiosisAttacks.some(({ id }) => id.startsWith(symbiosisAttackPrefix + poisonProfile.attack + "-"))
    ? symbiosisFamiliar : undefined;
  const spiritAttacks: EquipmentAttack[] = [...symbiosisAttacks, ...ancestralAttacks, ...wingAttacks, ...hagClawAttacks, ...nailAttacks, ...hairAttack, ...equippedWeaponAttacks(
    effectiveInventory,
    combat.baseAttackBonus,
    combat.abilityModifiers.strength,
    combat.abilityModifiers.dexterity,
    equipmentWeaponBonuses,
    intrinsicWeaponEnhancements,
    combatSize,
    nonproficientWeaponIds,
    finesse,
    ratedWeaponTraining,
    titanMaulerLevel,
    titanicEnlargement ? ancestry.size : combatSize,
  ).map((attack) => {
    const isKensaiWeapon = attack.id === kensaiWeaponId;
    const modifiedAttack = {
      ...attack,
      ...(deepImpact ? { impact: true, damage: impactWeaponDamage(attack.damage, combatSize) } : {}),
      proficientOnlyWithBludgeoning: bludgeoningOnlyWeaponIds.has(attack.id),
      attack: attack.attack + meleeAttackModifier + grappleAttackPenalty + tenetPenalty + Number(groundedStone) + (grappled ? attack.oneHandedFiringPenalty ?? 0 : 0),
      maneuverModifier: (attack.maneuverModifier ?? 0) + meleeAttackModifier,
      damageBonus: attack.damageBonus + selectedArchetypeCombatBonuses.damageRolls + Number(groundedStone),
      criticalConfirmationBonus: criticalPerfection && isKensaiWeapon ? kensaiIntelligenceBonus : undefined,
    };
    const hasWeaponMastery = (kensaiWeaponMastery && isKensaiWeapon) || attack.id === fighterMasteredWeaponId;
    return hasWeaponMastery ? masteredWeaponAttack(modifiedAttack) : modifiedAttack;
  }), {
    ...(fighterMasteredWeaponId === unarmedAttack.id ? masteredWeaponAttack(unarmedAttack) : unarmedAttack),
    naturalAttack: monkClassLevel > 0 || brawlerUnarmedDamageLevel > 0,
    naturalReach: feline?.reach ?? plantPreset?.reach,
    ...(ironBodyActive ? { damage: String(ancestry.size).toLowerCase() === "small" ? "1d4" : "1d6" }
      : titanicEnlargement && !effectiveUnarmedLevel && combatSize === "large" ? { damage: "1d4" } : {}),
    attack: unarmedAttack.attack + meleeAttackModifier + grappleAttackPenalty + tenetPenalty + Number(groundedStone),
    maneuverModifier: (unarmedAttack.maneuverModifier ?? 0) + meleeAttackModifier,
    damageBonus: unarmedAttack.damageBonus + selectedArchetypeCombatBonuses.damageRolls + Number(groundedStone),
  }, ...(feline ? [...feline.attacks.map((natural) => ({ ...natural, rake: false })),
    ...(rakeDamage ? [1, 2].map((number) => ({
      name: `${beastShape ? "Shapeshift" : "Feline"} rake ${number}`, kind: "claw" as const, damage: rakeDamage,
      secondary: false, rider: undefined, rake: true,
    })) : []),
  ].map((natural, index) => {
    const bonus = equipmentWeaponBonuses[natural.kind] ?? { attack: 0, damage: 0 };
    const secondary = Boolean(natural.secondary);
    const strength = combat.abilityModifiers.strength;
    const naturalPenalty = secondary ? (maneuverFeatIds.has("multiattack") ? 2 : 5) : 0;
    const attackAbility = strength + (finesse?.attack ?? 0);
    return {
      id: "guardian-feline-natural-" + index, name: natural.name, damage: natural.damage, critical: "×2",
      attack: combat.baseAttackBonus + attackAbility + combatSizeModifier(combatSize) + bonus.attack
        - naturalPenalty + meleeAttackModifier + grappleAttackPenalty + tenetPenalty,
      damageBonus: (secondary && strength > 0 ? Math.floor(strength / 2) : strength) + bonus.damage + selectedArchetypeCombatBonuses.damageRolls,
      physicalDamageType: natural.kind === "bite" ? "bludgeoning, piercing, and slashing" : natural.kind === "talon" ? "slashing" : "piercing and slashing",
      naturalReach: feline.reach, naturalRider: natural.rider, cannotBeDisarmed: true, naturalAttack: true, rake: natural.rake,
      maneuverModifier: meleeAttackModifier + bonus.attack + (finesse?.maneuver ?? 0),
    };
  }) : []), ...(brineDragon ? brineNaturalAttacks(brineDragon.size).map((natural, index) => {
    const bonus = equipmentWeaponBonuses[natural.kind] ?? { attack: 0, damage: 0 };
    const strength = combat.abilityModifiers.strength;
    const naturalPenalty = natural.secondary ? (maneuverFeatIds.has("multiattack") ? 2 : 5) : 0;
    return {
      id: `brine-natural-${index}`, name: natural.name, damage: natural.damage, critical: "×2",
      attack: combat.baseAttackBonus + strength + (finesse?.attack ?? 0) + combatSizeModifier(combatSize) + bonus.attack
        - naturalPenalty + meleeAttackModifier + grappleAttackPenalty + tenetPenalty,
      damageBonus: (strength > 0 ? Math.floor(strength * natural.strengthMultiplier) : strength) + bonus.damage + selectedArchetypeCombatBonuses.damageRolls,
      physicalDamageType: natural.damageType, naturalReach: natural.reach, cannotBeDisarmed: true, naturalAttack: true,
      maneuverModifier: meleeAttackModifier + bonus.attack + (finesse?.maneuver ?? 0),
    };
  }) : []), ...plantAttacks];
  const hardHeadBigTeeth = effectiveAlternateRacialTraits.some(({ id }) => id === "goblin-hard-head-big-teeth");
  if ((feralGnasherLevel || hardHeadBigTeeth) && !gearMelded && !humanoidShape && !hagboundShape) {
    const bite = equipmentWeaponBonuses.bite ?? { attack: 0, damage: 0 };
    const strength = combat.abilityModifiers.strength;
    const onlyNaturalAttack = !spiritAttacks.some(({ id, naturalAttack }) => naturalAttack && id !== unarmedAttack.id);
    const biteDamage = feralGnasherLevel >= 10 ? (hardHeadBigTeeth ? "1d8" : "1d6")
      : feralGnasherLevel && hardHeadBigTeeth ? "1d6" : "1d4";
    spiritAttacks.push({
      id: goblinBiteAttackId, name: feralGnasherLevel ? "Savage Bite" : "Bite",
      damage: biteDamage, critical: feralGnasherLevel >= 10 ? "×3" : "×2",
      naturalRider: feralGnasherLevel >= 3 ? "grab" : undefined,
      physicalDamageType: "bludgeoning, piercing, and slashing", cannotBeDisarmed: true, naturalAttack: true,
      attack: combat.baseAttackBonus + strength + (finesse?.attack ?? 0) + combatSizeModifier(combatSize)
        + bite.attack + meleeAttackModifier + grappleAttackPenalty + tenetPenalty,
      damageBonus: (onlyNaturalAttack && strength > 0 ? Math.floor(strength * 1.5) : strength)
        + bite.damage + selectedArchetypeCombatBonuses.damageRolls,
    });
  }
  const improvisedWeapon = activeEffects.find((effect) => effect.id.startsWith(improvisedWeaponPrefix) && effect.improvisedWeapon);
  const mastery = maneuverFeatIds.has("improvised-weapon-mastery");
  const catchOffGuard = maneuverFeatIds.has("catch-off-guard");
  const throwAnything = maneuverFeatIds.has("throw-anything");
  if (improvisedWeapon?.improvisedWeapon && !gearMelded) {
    const weapon = improvisedWeapon.improvisedWeapon;
    const strength = combat.abilityModifiers.strength;
    const requiresTwoHands = weapon.handling === "two-handed";
    for (const thrown of [false, true]) {
      const profile = improvisedWeaponProfile(weapon, { mastery, catchOffGuard, throwAnything, thrown });
      const ability = thrown ? combat.abilityModifiers.dexterity
        : strength + (weapon.handling === "light" ? finesse?.attack ?? 0 : 0);
      const damageAbility = !thrown && requiresTwoHands && strength > 0 ? Math.floor(strength * 1.5) : strength;
      spiritAttacks.push({
        ...profile, id: `${improvisedWeapon.id}-${thrown ? "thrown" : "melee"}`,
        damage: titanicEnlargement && !thrown ? impactWeaponDamage(profile.damage, ancestry.size) : profile.damage,
        name: `${improvisedWeapon.name} (${thrown ? "thrown" : "improvised"})`,
        attack: combat.baseAttackBonus + ability + combatSizeModifier(combatSize) + profile.nonproficiencyPenalty
          + meleeAttackModifier + grappleAttackPenalty + tenetPenalty,
        damageBonus: damageAbility + selectedArchetypeCombatBonuses.damageRolls,
        maneuverModifier: meleeAttackModifier + profile.nonproficiencyPenalty
          + (weapon.handling === "light" ? finesse?.maneuver ?? 0 : 0),
        requiresTwoHands, physicalDamageType: weapon.damageType,
      });
    }
  }
  const wickedImprovisationBonus = barbarianRage && feralGnasherLevel >= 12 ? 1 + Math.floor((feralGnasherLevel - 12) / 2) : 0;
  const combatAttacks = heavensManifestation || warriorWeapon || animistConditions.checkPenalty || animistConditions.weaponDamagePenalty
    || wickedImprovisationBonus
    || brightLightAttackPenalty || crowdControlAttackBonus || dayrunnerAttackPenalty || focusedRangedBonus || feralMeleeBonus || invocationBonuses.revelation || invocationBonuses.reckoning
    ? spiritAttacks.map((attack) => {
        const weaponId = attack.id.startsWith(ancestralWeaponAttackPrefix)
          ? attack.id.slice(ancestralWeaponAttackPrefix.length) : attack.id;
        const reckoningTier = attack.naturalAttack ? invocationBonuses.reckoning : 0;
        const expanded = (warriorWeapon === weaponId && !attack.broken)
          || (reckoningTier >= 3 && parseCriticalThreatRange(attack.critical).minimum === 20);
        const existingInsight = attack.insightAttackBonus ?? 0;
        const insightAttackBonus = Math.max(existingInsight, invocationBonuses.revelation);
        const rangedModifier = attack.range === undefined ? 0 : dayrunnerAttackPenalty + focusedRangedBonus;
        const feralBonus = attack.range === undefined ? feralMeleeBonus : 0;
        return { ...attack, attack: attack.attack + animistConditions.checkPenalty + brightLightAttackPenalty + crowdControlAttackBonus
          + rangedModifier + feralBonus + insightAttackBonus - existingInsight,
          damageBonus: attack.damageBonus + animistConditions.weaponDamagePenalty + feralBonus
            + (attack.naturalAttack || attack.id.startsWith(improvisedWeaponPrefix) ? wickedImprovisationBonus : 0),
          ...(insightAttackBonus ? { insightAttackBonus } : {}),
          ...(reckoningTier ? { reckoning: true } : {}),
          ...(reckoningTier >= 2 ? { criticalConfirmationBonus: (attack.criticalConfirmationBonus ?? 0) + 4 } : {}),
          ...(heavensManifestation ? { automaticallyConfirmsCriticals: true } : {}),
          ...(expanded ? {
            critical: warriorImprovedCritical(attack.critical),
            criticalMinimumBeforeExpansion: parseCriticalThreatRange(attack.critical).minimum,
          } : {}) };
      })
    : spiritAttacks;
  const precisionDamageRules = characterPrecisionDamageRules(progressionClasses, classLevelMap);
  const serializedCharacterDraft = JSON.stringify(characterDraft);
  useEffect(() => {
    try {
      const stored = localStorage.getItem(characterLibraryKey);
      const library = stored
        ? normalizeCharacterLibrary(JSON.parse(stored))
        : emptyCharacterLibrary();
      const legacy = localStorage.getItem(legacyCharacterKey);
      if (library.characters.length === 0 && legacy) {
        const draft = normalizeCharacterDraft(JSON.parse(legacy), {
          classIds: classes.map((item) => item.id),
          ancestryIds: ancestries.map((item) => item.id),
          archetypeIds: archetypes.map((item) => item.id),
          archetypeIdsByClass,
        });
        if (draft) {
          const id =
            globalThis.crypto?.randomUUID?.() ?? `character-${Date.now()}`;
          const migrated = {
            version: 1 as const,
            activeCharacterId: id,
            characters: [{ id, updatedAt: new Date().toISOString(), draft }],
          };
          localStorage.setItem(characterLibraryKey, JSON.stringify(migrated));
          setCharacterLibrary(migrated);
          setSaveNotice(
            "Your previous save was added to the character library",
          );
          return;
        }
      }
      setCharacterLibrary(library);
      const autosave = localStorage.getItem(characterAutosaveKey);
      if (autosave) {
        const candidate = JSON.parse(autosave) as {
          updatedAt?: unknown;
          draft?: unknown;
        };
        const draft = normalizeCharacterDraft(candidate.draft, {
          classIds: classes.map((item) => item.id),
          ancestryIds: ancestries.map((item) => item.id),
          archetypeIds: archetypes.map((item) => item.id),
          archetypeIdsByClass,
        });
        const activeDraft = library.characters.find(
          (entry) => entry.id === library.activeCharacterId,
        )?.draft;
        if (
          draft &&
          typeof candidate.updatedAt === "string" &&
          JSON.stringify(draft) !== JSON.stringify(activeDraft)
        )
          setRecoveryDraft({ updatedAt: candidate.updatedAt, draft });
      }
    } catch {
      setSaveNotice(
        "Saved character library is invalid; starting with an empty library",
      );
    }
  }, []);
  useEffect(() => {
    if (!autosaveReady.current) {
      autosaveReady.current = true;
      lastPersistedDraft.current = serializedCharacterDraft;
      return;
    }
    if (serializedCharacterDraft === lastPersistedDraft.current) return;
    setAutosaveStatus("Unsaved changes");
    const timer = globalThis.setTimeout(() => {
      const updatedAt = new Date().toISOString();
      localStorage.setItem(
        characterAutosaveKey,
        JSON.stringify({ updatedAt, draft: characterDraft }),
      );
      lastPersistedDraft.current = serializedCharacterDraft;
      setAutosaveStatus(
        `Autosaved ${new Date(updatedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`,
      );
    }, 750);
    return () => globalThis.clearTimeout(timer);
  }, [serializedCharacterDraft]);
  useEffect(() => {
    const protectUnsavedChanges = (event: BeforeUnloadEvent) => {
      if (serializedCharacterDraft === lastPersistedDraft.current) return;
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", protectUnsavedChanges);
    return () =>
      window.removeEventListener("beforeunload", protectUnsavedChanges);
  }, [serializedCharacterDraft]);
  const persistLibrary = (library: CharacterLibraryV1) => {
    localStorage.setItem(characterLibraryKey, JSON.stringify(library));
    setCharacterLibrary(library);
  };
  const applyCharacterDraft = (value: unknown, successNotice: string) => {
    if (
      value &&
      typeof value === "object" &&
      "version" in value &&
      value.version !== 1
    ) {
      setSaveNotice("Unsupported character file version");
      return null;
    }
    const draft = normalizeCharacterDraft(value, {
      classIds: classes.map((item) => item.id),
      ancestryIds: ancestries.map((item) => item.id),
      archetypeIds: archetypes
        .filter(
          (item) => item.classId === (value as { classId?: string })?.classId,
        )
        .map((item) => item.id),
      archetypeIdsByClass,
    });
    if (!draft) {
      setSaveNotice("Character file is invalid");
      return null;
    }
    setCompletedSpeakerContemplationTime("");
    resetActionsSession();
    const draftAncestry =
      ancestries.find((item) => item.id === draft.ancestryId) ?? ancestries[0];
    const spells = spellCatalogue.filter((spell) =>
      spellIsAvailableToAncestry(spell, draftAncestry),
    );
    // Reset and load can queue feat normalization from different renders. Keep
    // the normalized saved selections intact until the restored class, level,
    // ancestry, and archetype context have committed together.
    skipNextFeatNormalization.current = true;
    // A queued normalization from the previous ancestry must not prune the
    // incoming character's selections.
    spellDraftRevision.current += 1;
    const draftArchetypes = (selectedClassId: string) =>
      (
        draft.archetypeStacksByClass?.[selectedClassId] ??
        (draft.archetypeIdsByClass[selectedClassId]
          ? [draft.archetypeIdsByClass[selectedClassId]]
          : [])
      ).flatMap(
        (id) =>
          archetypes.find(
            (item) => item.id === id && item.classId === selectedClassId,
          ) ?? [],
      );
    const alignedDraftArchetypes = (id: string) => draftArchetypes(id).map((entry) => floodWalkerArchetype(entry, draft.alignment));
    const draftBaseClass =
      classes.find((item) => item.id === draft.classId) ?? classes[0];
    const draftClass = applyArchetypes(
      draftBaseClass,
      alignedDraftArchetypes(draft.classId),
      classes,
      spells,
    );
    const draftPrimaryLevel = draft.classLevels[0]?.level ?? draft.level;
    const draftSecondaryLevel = draft.classLevels[1];
    const draftSecondaryBaseClass = classes.find(
      (item) => item.id === draftSecondaryLevel?.classId,
    );
    const draftSecondaryClass = draftSecondaryBaseClass
      ? applyArchetypes(
          draftSecondaryBaseClass,
          alignedDraftArchetypes(draftSecondaryBaseClass.id),
          classes,
          spells,
        )
      : undefined;
    const draftProgressionClasses = draft.classLevels.flatMap((entry) => {
      const baseClass = classes.find((item) => item.id === entry.classId);
      return baseClass
        ? [applyArchetypes(baseClass, alignedDraftArchetypes(entry.classId), classes, spells)]
        : [];
    });
    draft.selectedOptions = normalizeSableCompanyMarineChoices(
      draftProgressionClasses.find(({ id }) => id === "ranger"),
      draft.classLevels.find(({ classId }) => classId === "ranger")?.level ?? 0,
      draftArchetypes("ranger").some(({ id }) => id === "ranger-sable-company-marine"),
      draft.selectedOptions,
    );
    // The compact archetype catalogue omits changes to spirit and hex progression.
    if (archetypeCatalogueLoaded || !draftArchetypes("shaman").length) {
      draft.selectedOptions = normalizeShamanChoices(
        draftProgressionClasses.find(({ id }) => id === "shaman"),
        draft.classLevels.find(({ classId }) => classId === "shaman")?.level ?? 0,
        draft.selectedOptions,
        shamanHexes,
        witchHexes,
      );
    }
    draft.selectedOptions = normalizeSpiritGuideChoices(
      draft.selectedOptions,
      draftArchetypes("oracle").some(({ id }) => id === "oracle-spirit-guide"),
      draft.classLevels.find(({ classId }) => classId === "oracle")?.level ?? 0,
      spiritGuideSpirits, spiritGuideHexes,
    );
    draft.selectedOptions = restrictOracleMysterySelection(draftProgressionClasses, draft.selectedOptions);
    const draftWitchLevel = draft.classLevels.find(({ classId }) => classId === "witch")?.level ?? 0;
    const draftWitchFeatures = draftProgressionClasses.find(({ id }) => id === "witch")?.features.filter(({ level }) => level <= draftWitchLevel) ?? [];
    const draftCoralFluidMagic = draftWitchFeatures.some(({ id }) => id === coralWavesFeatureId)
      && draftWitchFeatures.some(({ id, optionGroupId }) => optionGroupId === "witch-hexes" && draft.selectedOptions[id] === fluidMagicHexId);
    const draftOracleCurse = oracleCurseBenefits(
      draftProgressionClasses,
      Object.fromEntries(draft.classLevels.map(({ classId, level }) => [classId, level])),
      draft.selectedOptions,
      optionGroups,
    );
    const draftEffectiveSpellcastingLevels = effectiveSpellcastingLevels(
      draftProgressionClasses,
      draft.classLevels,
      draft.prestigeSpellcastingTargets,
    );
    const draftPrimarySpellcastingLevel =
      draftEffectiveSpellcastingLevels[draft.classId] ?? draftPrimaryLevel;
    const draftSecondarySpellcastingLevel = draftSecondaryLevel
      ? (draftEffectiveSpellcastingLevels[draftSecondaryLevel.classId] ??
        draftSecondaryLevel.level)
      : 1;
    const draftFixedModifiers =
      (
        draftAncestry.abilityModifiers as {
          fixed?: Partial<typeof defaultAbilities>;
        }
      ).fixed ?? {};
    const draftChoiceAmount =
      (draftAncestry.abilityModifiers as { choice?: { amount: number } }).choice
        ?.amount ?? 0;
    const draftAbilities = Object.fromEntries(
      Object.keys(draft.baseAbilities).map((ability) => [
        ability,
        draft.baseAbilities[ability as keyof typeof defaultAbilities] +
          (draftFixedModifiers[ability as keyof typeof defaultAbilities] ?? 0) +
          (draftChoiceAmount && ability === draft.humanAbility
            ? draftChoiceAmount
            : 0) +
          draft.abilityBoosts.filter((boost) => boost === ability).length,
      ]),
    ) as typeof defaultAbilities;
    const draftCastingAbility =
      draftClass.spellcasting &&
      abilityNames.includes(
        draftClass.spellcasting.ability as keyof typeof draftAbilities,
      )
        ? (draftClass.spellcasting.ability as keyof typeof draftAbilities)
        : null;
    const draftAbilityScore = draftCastingAbility
      ? draftAbilities[draftCastingAbility]
      : 10;
    const draftIsSpontaneous =
      draftClass.spellcasting?.castingType === "spontaneous";
    const draftPreparedCasting =
      draftClass.spellcasting && !draftIsSpontaneous
        ? spellcastingProgression(draftClass, draftPrimarySpellcastingLevel, {
            abilityScore: draftAbilityScore,
          })
        : null;
    const draftSpontaneousCasting = draftIsSpontaneous
      ? spontaneousSpellcastingProgression(
          draftClass,
          draftPrimarySpellcastingLevel,
          { abilityScore: draftAbilityScore },
        )
      : null;
    const draftCasting = draftSpontaneousCasting ?? draftPreparedCasting;
    const draftBaseSpells = draftCasting
      ? mergeSpellLists(
          spellsAvailableToClass(
            spells, draftClass.spellListClassId ?? draftClass.id, draftCasting.maximumSpellLevel,
            draftClass.spellListAdditions, draftClass.spellListExclusions,
          ),
          shamanAdditionalPreparedSpells(draftClass, draftPrimaryLevel, draftCasting.maximumSpellLevel, draft.selectedOptions, spiritOptions, spells, draftCoralFluidMagic),
        )
      : [];
    const draftBardLevel =
      draft.classLevels.find((entry) => entry.classId === "bard")?.level ?? 0;
    const draftHasBardicPerformance = draftBardLevel > 0 && !draftArchetypes("bard").some(
      (archetype) => archetype.removesBardicPerformance,
    );
    const draftDruidLevel =
      draft.classLevels.find((entry) => entry.classId === "druid")?.level ?? 0;
    const draftBardicPerformanceMaximum =
      draftHasBardicPerformance
        ? bardicPerformanceRounds(
            draftBardLevel,
            Math.floor((draftAbilities.charisma - 10) / 2),
          )
        : 0;
    const draftDruidClass =
      draftClass.id === "druid"
        ? draftClass
        : draftSecondaryClass?.id === "druid"
          ? draftSecondaryClass
          : undefined;
    const draftWildShapeEffectiveLevel = Math.max(
      1,
      Math.min(
        20,
        draftDruidLevel + (draftDruidClass?.wildShapeLevelAdjustment ?? 0),
      ),
    );
    const draftHasWildShape = Boolean(draftDruidClass?.features.some(
      (feature) =>
        feature.progressionKey === "druid-wild-shape" ||
        feature.name === "Wild Shape" ||
        feature.resourceActions?.some((action) => action.resourceId === "wildShape"),
    ));
    const draftBaseWildShapeMaximum = draftDruidLevel > 0 && draftHasWildShape
      ? druidWildShapeUses(draftWildShapeEffectiveLevel)
      : 0;
    const draftWildShapeMaximum = draftBaseWildShapeMaximum === null
      ? null
      : Math.max(0, draftBaseWildShapeMaximum + (draftDruidClass?.wildShapeUseAdjustments ?? []).filter((adjustment) => draftDruidLevel >= adjustment.level).reduce((total, adjustment) => total + adjustment.delta, 0));
    const draftOppositionSchoolIds = oppositionSchoolsFromOptions(
      draft.classId,
      draft.selectedOptions,
    );
    const draftBloodline = bloodlineFromOptions(
      draft.classId,
      draft.selectedOptions,
    );
    const draftBloodlineSpells =
      draftIsSpontaneous && draftCasting
        ? bloodlineBonusSpells(
            spells,
            draftBloodline,
            draftPrimaryLevel,
            draftClass.id,
          ).filter(
            (spell) =>
              spell.levelByClass[draftClass.id] <=
              draftCasting.maximumSpellLevel,
          )
        : [];
    const draftPatronSpells =
      draftClass.id === "witch" && draftCasting
        ? witchPatronSpells(
            spells,
            witchPatronFromOptions(draft.classId, draft.selectedOptions),
            draftPrimaryLevel,
            draftClass.id,
            draftClass.bonusSpellReplacementClassLevels,
          ).filter(
            (spell) =>
              spell.levelByClass[draftClass.id] <=
              draftCasting.maximumSpellLevel,
          )
        : [];
    const draftOptionSpellChoices = Object.values(
      draft.selectedOptions,
    ).flatMap((optionId) => {
      const option = optionGroups
        .flatMap((group) => group.options)
        .find((candidate) => candidate.id === optionId);
      return option?.spellId ? [option] : [];
    });
    const draftOptionSpells = draftOptionSpellChoices
      .filter((option) => option.classIds.includes(draftClass.id))
      .flatMap((option) => {
        const spell = spells.find(
          (candidate) => candidate.id === option.spellId,
        );
        const spellLevel =
          option.spellLevel ?? spell?.levelByClass[draftClass.id];
        return spell &&
          spellLevel !== undefined &&
          spellLevel <= (draftCasting?.maximumSpellLevel ?? 0)
          ? [
              {
                ...spell,
                levelByClass: {
                  ...spell.levelByClass,
                  [draftClass.id]: spellLevel,
                },
              },
            ]
          : [];
      });
    const draftGrantedSpells = withoutExcludedSpells([
      ...draftBloodlineSpells,
      ...mysteryBonusSpells(spells, mysteryFromOptions(draftClass.id, draft.selectedOptions), draftPrimaryLevel, draftClass.id, draftClass.bonusSpellReplacementClassLevels)
        .filter((spell) => spell.levelByClass[draftClass.id] <= (draftCasting?.maximumSpellLevel ?? 0)),
      ...draftPatronSpells,
      ...oracleBondedSpiritSpells(draftClass, draftPrimaryLevel, draftCasting?.maximumSpellLevel ?? 0, draft.selectedOptions, spiritGuideSpirits, spells),
      ...draftOptionSpells,
      ...spellsFromAdditions(spells, draftClass.bonusSpellAdditions, draftClass.id, draftCasting?.maximumSpellLevel ?? 0),
      ...spellsFromArchetypeGrants(spells, draftClass.spellGrants, draftClass.id, draftPrimaryLevel, draftCasting?.maximumSpellLevel ?? 0, "known"),
      ...spellsFromAdjustedChoices(spells, draftClass, draftPrimaryLevel, draftCasting?.maximumSpellLevel ?? 0, draft.selectedOptions),
      ...hauntedCurseSpells(spells, draftOracleCurse.hauntedSpellAdditions, draftClass.id, draftCasting?.maximumSpellLevel ?? 0),
      ...oracleCureInflictSpells(draftBaseSpells, draftClass, draft.selectedOptions),
    ], draftClass.spellListExclusions);
    const draftSpells = mergeSpellLists(draftBaseSpells, draftGrantedSpells);
    const draftBloodlineSpellIds = draftGrantedSpells.map((spell) => spell.id);
    const draftPrimarySelections =
      draft.preparedSpellsByClass[draft.classId] ?? draft.preparedSpells;
    const normalizedDraftSpells = draftIsSpontaneous
      ? normalizeKnownSpells(
          draftPrimarySelections,
          draftSpells,
          draftClass.spellListClassId ?? draftClass.id,
          draftSpontaneousCasting?.known ?? [],
          draftBloodlineSpellIds,
        )
      : normalizePreparedSpellsWithOpposition(
          draftPrimarySelections,
          draftSpells,
          draftClass.spellListClassId ?? draftClass.id,
          draftPreparedCasting?.prepared ?? [],
          draftOppositionSchoolIds,
          [],
          null,
          requiredPreparedSchool(draftClass),
        );
    const draftSecondaryAbility =
      draftSecondaryClass?.spellcasting &&
      abilityNames.includes(
        draftSecondaryClass.spellcasting.ability as keyof typeof draftAbilities,
      )
        ? (draftSecondaryClass.spellcasting
            .ability as keyof typeof draftAbilities)
        : null;
    const draftSecondaryAbilityScore = draftSecondaryAbility
      ? draftAbilities[draftSecondaryAbility]
      : 10;
    const draftSecondaryIsSpontaneous =
      draftSecondaryClass?.spellcasting?.castingType === "spontaneous";
    const draftSecondaryPrepared =
      draftSecondaryClass?.spellcasting && !draftSecondaryIsSpontaneous
        ? spellcastingProgression(
            draftSecondaryClass,
            draftSecondarySpellcastingLevel,
            { abilityScore: draftSecondaryAbilityScore },
          )
        : null;
    const draftSecondarySpontaneous =
      draftSecondaryClass && draftSecondaryIsSpontaneous
        ? spontaneousSpellcastingProgression(
            draftSecondaryClass,
            draftSecondarySpellcastingLevel,
            { abilityScore: draftSecondaryAbilityScore },
          )
        : null;
    const draftSecondaryCasting =
      draftSecondarySpontaneous ?? draftSecondaryPrepared;
    const draftSecondaryBaseSpells =
      draftSecondaryClass && draftSecondaryCasting
        ? mergeSpellLists(
            spellsAvailableToClass(
              spells, draftSecondaryClass.spellListClassId ?? draftSecondaryClass.id, draftSecondaryCasting.maximumSpellLevel,
              draftSecondaryClass.spellListAdditions, draftSecondaryClass.spellListExclusions,
            ),
            shamanAdditionalPreparedSpells(draftSecondaryClass, draftSecondaryLevel?.level ?? 0, draftSecondaryCasting.maximumSpellLevel, draft.selectedOptions, spiritOptions, spells, draftCoralFluidMagic),
          )
        : [];
    const draftSecondaryBloodline = draftSecondaryClass
      ? bloodlineFromOptions(draftSecondaryClass.id, draft.selectedOptions)
      : undefined;
    const draftSecondaryMystery = draftSecondaryClass
      ? mysteryFromOptions(draftSecondaryClass.id, draft.selectedOptions)
      : undefined;
    const draftSecondaryGranted =
      draftSecondaryClass?.id === "sorcerer" && draftSecondaryCasting
        ? bloodlineBonusSpells(
            spells,
            draftSecondaryBloodline,
            draftSecondaryLevel?.level ?? 1,
            draftSecondaryClass.id,
          ).filter(
            (spell) =>
              spell.levelByClass[draftSecondaryClass.id] <=
              draftSecondaryCasting.maximumSpellLevel,
          )
        : draftSecondaryClass?.id === "oracle" && draftSecondaryCasting
          ? mysteryBonusSpells(
            spells,
              draftSecondaryMystery,
              draftSecondaryLevel?.level ?? 1,
              draftSecondaryClass.id,
              draftSecondaryClass.bonusSpellReplacementClassLevels,
            ).filter(
              (spell) =>
                spell.levelByClass[draftSecondaryClass.id] <=
                draftSecondaryCasting.maximumSpellLevel,
            )
          : [];
    const draftSecondaryPatronSpells =
      draftSecondaryClass?.id === "witch" && draftSecondaryCasting
        ? witchPatronSpells(
            spells,
            witchPatronFromOptions(
              draftSecondaryClass.id,
              draft.selectedOptions,
            ),
            draftSecondaryLevel?.level ?? 1,
            draftSecondaryClass.id,
            draftSecondaryClass.bonusSpellReplacementClassLevels,
          ).filter(
            (spell) =>
              spell.levelByClass[draftSecondaryClass.id] <=
              draftSecondaryCasting.maximumSpellLevel,
          )
        : [];
    const draftSecondaryOptionSpells = !draftSecondaryClass
      ? []
      : draftOptionSpellChoices
          .filter((option) => option.classIds.includes(draftSecondaryClass.id))
          .flatMap((option) => {
            const spell = spells.find(
              (candidate) => candidate.id === option.spellId,
            );
            const spellLevel =
              option.spellLevel ?? spell?.levelByClass[draftSecondaryClass.id];
            return spell &&
              spellLevel !== undefined &&
              spellLevel <= (draftSecondaryCasting?.maximumSpellLevel ?? 0)
              ? [
                  {
                    ...spell,
                    levelByClass: {
                      ...spell.levelByClass,
                      [draftSecondaryClass.id]: spellLevel,
                    },
                  },
                ]
              : [];
          });
    const draftAllSecondaryGranted = withoutExcludedSpells([
      ...draftSecondaryGranted,
      ...draftSecondaryPatronSpells,
      ...oracleBondedSpiritSpells(draftSecondaryClass, draftSecondaryLevel?.level ?? 0, draftSecondaryCasting?.maximumSpellLevel ?? 0, draft.selectedOptions, spiritGuideSpirits, spells),
      ...draftSecondaryOptionSpells,
      ...spellsFromAdditions(spells, draftSecondaryClass?.bonusSpellAdditions, draftSecondaryClass?.id ?? "", draftSecondaryCasting?.maximumSpellLevel ?? 0),
      ...spellsFromArchetypeGrants(spells, draftSecondaryClass?.spellGrants, draftSecondaryClass?.id ?? "", draftSecondaryLevel?.level ?? 0, draftSecondaryCasting?.maximumSpellLevel ?? 0, "known"),
      ...spellsFromAdjustedChoices(spells, draftSecondaryClass, draftSecondaryLevel?.level ?? 0, draftSecondaryCasting?.maximumSpellLevel ?? 0, draft.selectedOptions),
      ...hauntedCurseSpells(spells, draftOracleCurse.hauntedSpellAdditions, draftSecondaryClass?.id ?? "", draftSecondaryCasting?.maximumSpellLevel ?? 0),
      ...oracleCureInflictSpells(draftSecondaryBaseSpells, draftSecondaryClass, draft.selectedOptions),
    ], draftSecondaryClass?.spellListExclusions);
    const draftSecondarySpells = mergeSpellLists(
      draftSecondaryBaseSpells,
      draftAllSecondaryGranted,
    );
    const draftSecondarySelections = draftSecondaryClass
      ? (draft.preparedSpellsByClass[draftSecondaryClass.id] ?? [])
      : [];
    const normalizedDraftSecondarySpells = !draftSecondaryClass
      ? []
      : draftSecondaryIsSpontaneous
        ? normalizeKnownSpells(
            draftSecondarySelections,
            draftSecondarySpells,
            draftSecondaryClass.id,
            draftSecondarySpontaneous?.known ?? [],
            draftAllSecondaryGranted.map((spell) => spell.id),
          )
        : normalizePreparedSpellsWithOpposition(
            draftSecondarySelections,
            draftSecondarySpells,
            draftSecondaryClass.id,
            draftSecondaryPrepared?.prepared ?? [],
            oppositionSchoolsFromOptions(
              draftSecondaryClass.id,
              draft.selectedOptions,
            ),
            [],
            null,
            requiredPreparedSchool(draftSecondaryClass),
          );
    const draftTraitIds = normalizeSelectedTraits(
      draft.selectedTraitIds,
      traits,
    );
    const draftArcanistLevel = draft.classLevels.find(
      (entry) => entry.classId === "arcanist",
    )?.level;
    const draftAnyReservoir = draftArcanistLevel
      ? arcaneReservoir(draftArcanistLevel, {
          ancestryId: draft.ancestryId, favoredClassId: draft.classId, allocations: draft.favoredClassAlternateBonuses,
        })
      : null;
    const draftRageConstitution = draftAbilities.constitution
      + archetypeAbilityScoreBonuses(draft.classLevels.flatMap(({ classId }) => draftArchetypes(classId)),
        Object.fromEntries(draft.classLevels.map(({ classId, level }) => [classId, level]))).constitution
      + (iounStoneBonuses(wornIounStones(draft.inventory ?? [])).abilityEnhancements.constitution ?? 0);
    const draftExtraRageRounds = favoredBarbarianRageRounds(draft.ancestryId, draft.classId, draft.favoredClassAlternateBonuses ?? {})
      + (draft.selectedFeatIds.includes("extra-rage") ? 6 : 0);
    setClassResourceUsesByClass(
      archetypeCatalogueLoaded ? normalizeClassResourcesByClass(
        draft.classResourceUsesByClass,
        draft.classLevels,
        abilityModifiers(draftAbilities),
        Object.fromEntries(draft.classLevels.map(({ classId }) => [classId, draftArchetypes(classId)])),
        Object.fromEntries(draft.classLevels.map(({ classId, level: classLevel }) => [classId, {
          selectedOptionIds: Object.values(draft.selectedOptions), casterLevel: draftEffectiveSpellcastingLevels[classId] ?? classLevel,
          barbarianRage: { constitution: Math.floor((draftRageConstitution - 10) / 2), extraRounds: draftExtraRageRounds },
        }])),
      ) : draft.classResourceUsesByClass ?? {},
    );
    setCompanions(draft.companions ?? {});
    setShamanSpiritMagicUses(draft.shamanSpiritMagicUses ?? {});
    setEidolonSize(draft.eidolon?.size ?? "Medium");
    setEidolonEvolutionIds(draft.eidolon?.evolutionIds ?? []);
    const alternateTraitIds = normalizeSelectedAlternateRacialTraits(draft.selectedAlternateRacialTraitIds, draftAncestry.alternateTraits ?? []);
    setSelectedAlternateRacialTraitIds(alternateTraitIds);
    const racialChoiceKeys = new Set((draftAncestry.alternateTraits ?? [])
      .filter((trait) => trait.weaponProficiencyChoice && alternateTraitIds.includes(trait.id))
      .flatMap(({ id }) => [id, id + "-weapon-name"]));
    setSelectedRacialTraitChoices(Object.fromEntries(Object.entries(draft.selectedRacialTraitChoices ?? {})
      .filter(([id]) => racialChoiceKeys.has(id))
      .map(([id, value]) => [id, value.slice(0, 80)])));
    reckoning.clear();
    setName(draft.name);
    setClassId(draft.classId);
    setAdditionalClassLevels(draft.classLevels.slice(1));
    setArchetypeId(
      draft.archetypeIdsByClass[draft.classId] ?? draft.archetypeId,
    );
    setAdditionalArchetypeIds(
      Object.fromEntries(
        Object.entries(draft.archetypeIdsByClass).filter(
          ([selectedClassId]) => selectedClassId !== draft.classId,
        ),
      ),
    );
    setArchetypeStacksByClass(draft.archetypeStacksByClass ?? {});
    setPrestigeSpellcastingTargets(draft.prestigeSpellcastingTargets);
    setAncestryId(draft.ancestryId);
    setAlignment(draft.alignment);
    setWorshippedDeityId(draft.worshippedDeityId ?? "");
    setLevel(draft.level);
    setHumanAbility(draft.humanAbility);
    setBaseAbilities(draft.baseAbilities);
    setPointBuyBudget(draft.pointBuyBudget);
    setAbilityBoosts(draft.abilityBoosts);
    setFavoredClassHitPoints(draft.favoredClassHitPoints);
    setFavoredClassSkillRanks(draft.favoredClassSkillRanks);
    setFavoredClassAlternateBonuses(draft.favoredClassAlternateBonuses);
    setSelectedFeatIds(draft.selectedFeatIds);
    setSelectedTraitIds(draftTraitIds);
    setSelectedTraitChoices(
      normalizeSelectedTraitChoices(
        draft.selectedTraitChoices,
        draftTraitIds,
        traits,
        { spells, classes, classId: draft.classId },
      ),
    );
    setSelectedFeatChoices(
      normalizeSelectedFeatChoices(
        draft.selectedFeatChoices,
        draft.selectedFeatIds,
        feats,
        draft.level,
      ),
    );
    setSkillRanks(draft.skillRanks);
    setSelectedOptions(draft.selectedOptions);
    const draftHasSpellSpecialist = Object.values(draft.archetypeStacksByClass ?? {})
      .flat()
      .includes("arcanist-spell-specialist") || draft.archetypeId === "arcanist-spell-specialist";
    const loadedSpellSpecialistLevel = draft.classLevels.find((entry) => entry.classId === "arcanist")?.level ?? 0;
    setSignatureSpellHighestClassLevel(
      draftHasSpellSpecialist
        ? draft.signatureSpellHighestClassLevel ?? Math.max(1, loadedSpellSpecialistLevel)
        : null,
    );
    setSignatureSpellExchangeCredits(
      draftHasSpellSpecialist ? draft.signatureSpellExchangeCredits ?? 0 : 0,
    );
    const deferShamanSpellNormalization = !archetypeCatalogueLoaded && (draftArchetypes("shaman").length > 0
      || draftArchetypes("witch").some(({ id }) => id === "witch-coral-witch"));
    setSelectedSpellIds(deferShamanSpellNormalization && draftClass.id === "shaman" ? draftPrimarySelections : normalizedDraftSpells);
    setSecondarySelectedSpellIds(deferShamanSpellNormalization && draftSecondaryClass?.id === "shaman"
      ? draft.preparedSpellsByClass.shaman ?? [] : normalizedDraftSecondarySpells);
    setKnownPreparedSpellsByClass(draft.knownPreparedSpellsByClass ?? {});
    setExtraSelectedSpellsByClass(
      Object.fromEntries(
        draft.classLevels
          .slice(2)
          .map((entry) => [
            entry.classId,
            draft.preparedSpellsByClass[entry.classId] ?? [],
          ]),
      ),
    );
    setSpellSlotUses(
      normalizeSpellSlotUses(
        draft.spellSlotUsesByClass[draft.classId] ?? draft.spellSlotUses,
        draftCasting?.slots ?? [],
      ),
    );
    setSecondarySpellSlotUses(
      normalizeSpellSlotUses(
        draftSecondaryClass
          ? (draft.spellSlotUsesByClass[draftSecondaryClass.id] ?? {})
          : {},
        draftSecondaryCasting?.slots ?? [],
      ),
    );
    setExtraSpellSlotUsesByClass(
      Object.fromEntries(
        draft.classLevels
          .slice(2)
          .map((entry) => [
            entry.classId,
            Object.fromEntries(
              Object.entries(
                draft.spellSlotUsesByClass[entry.classId] ?? {},
              ).map(([spellLevel, uses]) => [Number(spellLevel), uses]),
            ),
          ]),
      ),
    );
    setReservoirPoints(
      draftAnyReservoir
        ? Math.min(
            draft.arcaneReservoir ?? draftAnyReservoir.dailyRefresh,
            draftAnyReservoir.maximum,
          )
        : 0,
    );
    setBardicPerformanceUsed(
      Math.min(draft.bardicPerformanceUsed, draftBardicPerformanceMaximum),
    );
    setWildShapeUsed(
      draftWildShapeMaximum === null
        ? 0
        : Math.min(draft.wildShapeUsed, draftWildShapeMaximum),
    );
    const draftBarbarianArchetypes = draftArchetypes("barbarian");
    const draftBarbarianFeatures = draftProgressionClasses.find(({ id }) => id === "barbarian")?.features;
    const draftRageId = draftBarbarianArchetypes.some(({ id }) => id === "barbarian-hateful-rager") ? hatefulRageId
      : draftBarbarianArchetypes.some(({ id }) => id === "barbarian-deepwater-rager") ? deepwaterRageId
      : draftBarbarianArchetypes.some(({ id }) => id === "barbarian-dreadnought") ? dreadnoughtRageId
      : draftBarbarianArchetypes.some(({ id }) => id === "barbarian-urban-barbarian") ? controlledRageId
      : draftBarbarianFeatures?.some(({ id }) => id === "rage-1")
        || (draftBarbarianArchetypes.some(({ id }) => id === "barbarian-mad-dog")
          && (draft.classLevels.find(({ classId }) => classId === "barbarian")?.level ?? 0) >= 4) ? ordinaryRageId : undefined;
    const draftRage = draft.activeEffects?.find(({ id }) => id === draftRageId)?.barbarianRage;
    const draftRageCapacity = barbarianRageAbilityBonus(draft.classLevels.find(({ classId }) => classId === "barbarian")?.level ?? 0, draftBarbarianFeatures);
    const draftRageBonus = !draftRage ? 0 : draftRageId === controlledRageId
      ? limitControlledRageAllocation(draftRage.controlledAllocation, draftRageCapacity).constitution : draftRageCapacity;
    setHitPointState({
      hp: draft.currentHitPoints === null ? null
        : draft.currentHitPoints + 5 * spiritPactNegativeLevels(draft.activeEffects)
          - (draft.patronInvocationHitPoints ?? 0) - (draft.barbarianRageHitPoints ?? draft.level * draftRageBonus / 2),
      stable: draft.stabilizedBelowZero === true,
      nonlethalDamage: draft.nonlethalDamage ?? 0, spindleRecovery: draft.spindleRecovery ?? emptySpindleRecovery,
    });
    setRegenerationSuppression(draft.regenerationSuppression);
    setTemporaryHitPoints(draft.temporaryHitPoints);
    setHasAbilityDamage(draft.hasAbilityDamage === true);
    setStunningFistUsed(draft.stunningFistUsed ?? 0);
    setElementalFistUsed(draft.elementalFistUsed ?? 0);
    setCatsLuckUsed(draft.catsLuckUsed === true);
    setRacialSpellLikeUses(draft.racialSpellLikeUses ?? {});
    setElementalFistSpentThisRound(false);
    setQuiveringPalmUsed(draft.quiveringPalmUsed ?? false);
    setQuiveringPalmMark(draft.quiveringPalmMark);
    setStunningFistSpentThisRound(false);
    setWoodLungeAttackStarted(false);
    setStoneGrounded(false);
    setGrappleCondition(draft.grappleCondition ?? "none");
    setGrabHold(draft.grabHold);
    setChokehold(draft.chokehold);
    setJointLockFatigueRounds(draft.jointLockFatigueRounds);
    setImmobilizedOrHelpless(false);
    setActiveEffects(draft.activeEffects.map((effect) => effect.id === hasteAttackEffectId
      ? hasteAttackEffect(effect.roundsRemaining) : effect));
    setInventory(draft.inventory);
    setCoins(draft.coins);
    setSaveNotice(successNotice);
    return draft;
  };
  const saveCharacter = (nameOverride = name) => {
    const id =
      characterLibrary.activeCharacterId ??
      globalThis.crypto?.randomUUID?.() ??
      `character-${Date.now()}`;
    const draft =
      nameOverride === characterDraft.name
        ? characterDraft
        : { ...characterDraft, name: nameOverride };
    const previous = characterLibrary.characters.find((item) => item.id === id);
    const versions =
      previous && JSON.stringify(previous.draft) !== JSON.stringify(draft)
        ? [
            ...(previous.versions ?? []),
            { savedAt: previous.updatedAt, draft: previous.draft },
          ].slice(-5)
        : (previous?.versions ?? []);
    const entry = { id, updatedAt: new Date().toISOString(), draft, versions };
    persistLibrary({
      version: 1,
      activeCharacterId: id,
      characters: [
        ...characterLibrary.characters.filter((item) => item.id !== id),
        entry,
      ],
    });
    localStorage.setItem(legacyCharacterKey, JSON.stringify(draft));
    localStorage.setItem(
      characterAutosaveKey,
      JSON.stringify({ updatedAt: entry.updatedAt, draft }),
    );
    lastPersistedDraft.current = JSON.stringify(draft);
    setAutosaveStatus("All changes saved locally");
    setRecoveryDraft(null);
    setName(nameOverride);
    setSaveNotice(
      `Saved ${nameOverride.trim() || "unnamed hero"} to your library`,
    );
  };
  const loadCharacter = () => {
    let latestLibrary = characterLibrary;
    try {
      const storedLibrary = localStorage.getItem(characterLibraryKey);
      if (storedLibrary)
        latestLibrary = normalizeCharacterLibrary(JSON.parse(storedLibrary));
    } catch {
      // Fall back to the last valid in-memory library.
    }
    const active = latestLibrary.characters.find(
      (entry) => entry.id === latestLibrary.activeCharacterId,
    );
    if (active) {
      if (latestLibrary !== characterLibrary) setCharacterLibrary(latestLibrary);
      applyCharacterDraft(active.draft, "Loaded saved character");
      return;
    }
    const saved = localStorage.getItem(legacyCharacterKey);
    if (!saved) {
      setSaveNotice("No saved character");
      return;
    }
    try {
      const draft = applyCharacterDraft(
        JSON.parse(saved),
        "Loaded saved character",
      );
      if (draft) {
        const id =
          globalThis.crypto?.randomUUID?.() ?? `character-${Date.now()}`;
        persistLibrary({
          version: 1,
          activeCharacterId: id,
          characters: [{ id, updatedAt: new Date().toISOString(), draft }],
        });
        localStorage.setItem(legacyCharacterKey, JSON.stringify(draft));
      }
    } catch {
      setSaveNotice("Saved character is invalid");
    }
  };
  const importCharacter = async (file: File) => {
    if (file.size > 1_000_000) {
      setSaveNotice("Character file is too large");
      return;
    }
    try {
      applyCharacterDraft(JSON.parse(await file.text()), "Imported character");
    } catch {
      setSaveNotice("Character file is invalid");
    }
  };
  const resetCharacter = () => {
    reckoning.clear();
    setCompletedSpeakerContemplationTime("");
    resetActionsSession();
    localStorage.removeItem(legacyCharacterKey);
    setName("");
    setClassId("arcanist");
    setAdditionalClassLevels([]);
    setArchetypeId("");
    setAdditionalArchetypeIds({});
    setArchetypeStacksByClass({});
    setPrestigeSpellcastingTargets({});
    setAncestryId("human");
    setCatsLuckUsed(false);
    setRacialSpellLikeUses({});
    setSelectedAlternateRacialTraitIds([]);
    setSelectedRacialTraitChoices({});
    setAlignment("neutral");
    setWorshippedDeityId("");
    setLevel(1);
    setHumanAbility("intelligence");
    setBaseAbilities(defaultAbilities);
    setPointBuyBudget(15);
    setAbilityBoosts([]);
    setFavoredClassHitPoints(0);
    setFavoredClassSkillRanks(0);
    setFavoredClassAlternateBonuses({});
    setSelectedFeatIds([]);
    setSelectedTraitIds([]);
    setSelectedTraitChoices({});
    setSelectedFeatChoices({});
    setSkillRanks({});
    setSelectedOptions({});
    setSignatureSpellHighestClassLevel(null);
    setSignatureSpellExchangeCredits(0);
    setSelectedSpellIds([]);
    setSecondarySelectedSpellIds([]);
    setExtraSelectedSpellsByClass({});
    setKnownPreparedSpellsByClass({});
    setSpellSlotUses({});
    setSecondarySpellSlotUses({});
    setExtraSpellSlotUsesByClass({});
    setActiveSpellClassId("");
    setReservoirPoints(3);
    setBardicPerformanceUsed(0);
    setWildShapeUsed(0);
    setClassResourceUsesByClass({});
    setShamanSpiritMagicUses({});
    setCompanions({});
    setEidolonSize("Medium");
    setEidolonEvolutionIds([]);
    setHitPointState({ hp: null, stable: false, nonlethalDamage: 0, spindleRecovery: emptySpindleRecovery });
    setRegenerationSuppression(undefined);
    setHasAbilityDamage(false);
    setTemporaryHitPoints(0);
    setStunningFistUsed(0);
    setElementalFistUsed(0);
    setElementalFistSpentThisRound(false);
    setQuiveringPalmUsed(false);
    setQuiveringPalmMark(undefined);
    setStunningFistSpentThisRound(false);
    setWoodLungeAttackStarted(false);
    setStoneGrounded(false);
    setGrappleCondition("none");
    setGrabHold(undefined);
    setChokehold(undefined);
    setJointLockFatigueRounds(undefined);
    setImmobilizedOrHelpless(false);
    setActiveEffects([]);
    setInventory([]);
    setCoins({ cp: 0, sp: 0, gp: 0, pp: 0 });
    setSaveNotice("Character reset");
  };
  const newCharacter = () => {
    resetCharacter();
    persistLibrary({ ...characterLibrary, activeCharacterId: null });
    setSaveNotice("New character started; your library is unchanged");
  };
  const openLibraryCharacter = (
    entry: CharacterLibraryV1["characters"][number],
  ) => {
    const draft = applyCharacterDraft(
      entry.draft,
      `Opened ${entry.draft.name.trim() || "unnamed hero"}`,
    );
    if (draft) {
      persistLibrary({ ...characterLibrary, activeCharacterId: entry.id });
      localStorage.setItem(legacyCharacterKey, JSON.stringify(draft));
    }
  };
  const restoreCharacterVersion = (
    entry: CharacterLibraryV1["characters"][number],
    version: CharacterVersion,
  ) => {
    const draft = applyCharacterDraft(
      version.draft,
      `Restored version from ${new Date(version.savedAt).toLocaleString()}`,
    );
    if (draft) {
      persistLibrary({ ...characterLibrary, activeCharacterId: entry.id });
      lastPersistedDraft.current = JSON.stringify(draft);
      setAutosaveStatus("Restored version; save to keep it");
    }
  };
  const recoverAutosave = () => {
    if (!recoveryDraft) return;
    const draft = applyCharacterDraft(
      recoveryDraft.draft,
      `Recovered autosave from ${new Date(recoveryDraft.updatedAt).toLocaleString()}`,
    );
    if (draft) {
      lastPersistedDraft.current = JSON.stringify(draft);
      setAutosaveStatus("Recovered autosave");
      setRecoveryDraft(null);
    }
  };
  const dismissRecovery = () => {
    localStorage.removeItem(characterAutosaveKey);
    setRecoveryDraft(null);
  };
  const deleteLibraryCharacter = (id: string) => {
    const characters = characterLibrary.characters.filter(
      (entry) => entry.id !== id,
    );
    const activeCharacterId =
      characterLibrary.activeCharacterId === id
        ? null
        : characterLibrary.activeCharacterId;
    persistLibrary({ version: 1, activeCharacterId, characters });
    if (!activeCharacterId) localStorage.removeItem(legacyCharacterKey);
    setSaveNotice("Character deleted from your library");
  };
  const exportCharacter = () => {
    const draft = { ...characterDraft, exportedAt: new Date().toISOString() };
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(draft, null, 2)], { type: "application/json" }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = `${
      name
        .trim()
        .replace(/[^a-z0-9]+/gi, "-")
        .toLowerCase() || "pf1e-character"
    }.json`;
    link.click();
    URL.revokeObjectURL(url);
    setSaveNotice("Character exported");
  };
  const printCharacter = () => window.print();

  const reviewProgressionSection = (tab: CharacterTabId) => {
    if (tab === "spells" && spellcastingClassIds.length === 0) return;
    setActiveTab(tab);
    setSidebarOpen(false);
    globalThis.setTimeout(
      () => document.getElementById(`character-tab-${tab}`)?.focus(),
      0,
    );
  };

  const combatSenses: NonNullable<ComponentProps<typeof CombatPanel>["senses"]> = [
    ...(feline ? [
      { sense: "low-light-vision", label: "Low-Light Vision", operation: "grant" as const, source: beastShape ? "Shapeshift" : "Guardian Feline" },
      { sense: "scent", label: "Scent", operation: "grant" as const, source: beastShape ? "Shapeshift" : "Guardian Feline" },
      ...(feline.darkvision ? [{ sense: "darkvision", label: "Darkvision", operation: "grant" as const, range: feline.darkvision, source: beastShape ? "Shapeshift" : "Guardian Feline" }] : []),
    ] : brineDragon ? [
      { sense: "darkvision", label: "Darkvision", operation: "grant" as const, range: brineDragon.darkvision, source: "Brine Dragon Form" },
      ...(brineDragon.blindsense ? [{ sense: "blindsense", label: "Blindsense", operation: "grant" as const, range: brineDragon.blindsense, source: "Brine Dragon Form" }] : []),
    ] : plantPreset ? [
      ...(plantPreset.lowLightVision ? [{ sense: "low-light-vision", label: "Low-Light Vision", operation: "grant" as const, source: "Flower’s Form" }] : []),
      ...(plantPreset.darkvision ? [{ sense: "darkvision", label: "Darkvision", operation: "grant" as const, range: plantPreset.darkvision, source: "Flower’s Form" }] : []),
    ] : humanoidShape ? humanoidShape.senses.map(({ kind, range }) => ({ sense: kind,
      label: kind === "darkvision" ? "Darkvision" : kind === "scent" ? "Scent" : "Low-Light Vision", operation: "grant" as const,
      range, source: hagboundShape ? "Vain Glamour" : "Shapeshift",
    })) : ancestrySenses),
    ...selectedArchetypeSenses.filter(({ sense, source }) => sense !== "tremorsense" || source !== "Student of Stone"),
    ...(sharptoothLevel >= 5 ? [{ sense: "keen-scent", label: "Keen Scent", operation: "grant" as const, range: 180,
      condition: "Underwater. Detect blood in the water up to 1 mile away.", source: "Scent of Blood" }] : []),
    ...oracleCurse.senses,
    ...(meldedFamiliar && symbiosisFamiliar ? symbiosisSenses(symbiosisFamiliar, witchClassLevel) : []),
    ...(trueSeeingActive ? [{ sense: "true-seeing", label: "True Seeing", range: 120, operation: "grant" as const, source: "Time Sight" }] : []),
    ...(spiritSenseActive ? [{ sense: "spiritsense", label: "Spiritsense", range: 30, operation: "grant" as const, source: "Spirit Sense" }] : []),
    ...(animistSpiritWorld ? [{ sense: "ethereal-sight", label: "See nearby ethereal creatures", operation: "grant" as const, source: "Contact with the Spirit World" }] : []),
    ...(etherealTravel ? [{ sense: "material-plane-senses", label: "Sight and hearing onto the Material Plane", range: 60, operation: "grant" as const, source: planarTravel!.name }] : []),
    ...(tremorsense > 0 ? [{ sense: "tremorsense", label: "Tremorsense", range: tremorsense, operation: "grant" as const, source: stoneSelf && tremorsense === 20 ? "Stone Self" : "Soul of Stone" }] : []),
  ];
  if (ragePowerRanks("low-light-vision") && !combatSenses.some(({ sense }) => sense === "low-light-vision")) {
    combatSenses.push({ sense: "low-light-vision", label: "Low-Light Vision", operation: "grant", source: "Rage Power" });
  }
  const eligibleNightVision = ragePowerRanks("low-light-vision") || ancestrySenses.some(({ sense }) => sense === "low-light-vision");
  if (eligibleNightVision && ragePowerRanks("night-vision")
    && !combatSenses.some(({ sense, range }) => sense === "darkvision" && (range ?? 0) >= 60)) {
    combatSenses.push({ sense: "darkvision", label: "Darkvision", range: 60, operation: "grant", source: "Night Vision Rage Power" });
  }
  if (ragePowerRanks("scent") && !combatSenses.some(({ sense }) => sense === "scent")) {
    combatSenses.push({ sense: "scent", label: "Scent", operation: "grant", source: "Rage Power" });
  }
  if (greaterSpirits.voidAdaptation) {
    const priorDarkvision = Math.max(0, ...combatSenses.filter(({ sense, operation }) =>
      sense === "darkvision" && operation === "grant").map(({ range }) => range ?? 0));
    combatSenses.push({
      sense: "darkvision", label: "Darkvision", operation: "grant",
      range: priorDarkvision ? priorDarkvision + 30 : 60, source: "Void Adaptation",
    }, { sense: "see-in-darkness", label: "See in supernatural darkness", operation: "grant", source: "Void Adaptation" });
  }

  return (
    <WitchHexDcBonus.Provider value={invocationBonuses.curiosity}>
    <main id="character-builder-main" tabIndex={-1}>
      <CharacterWorkspace
        sidebarOpen={sidebarOpen}
        onSidebarOpen={() => setSidebarOpen(true)}
        onSidebarClose={() => setSidebarOpen(false)}
        sidebar={
          <>
            <CharacterDetails
              name={name}
              classId={classId}
              additionalClassLevels={additionalClassLevels}
              additionalArchetypeIds={additionalArchetypeIds}
              archetypeStacksByClass={archetypeStacksByClass}
              prestigeSpellcastingTargets={prestigeSpellcastingTargets}
              archetypeId={archetypeId}
              ancestryId={ancestryId}
              alignment={alignment}
              allowedAlignments={permittedAlignments}
              racialTraitNames={[...effectiveRacialTraits, ...effectiveAlternateRacialTraits].map(({ name }) => name)}
              selectedFeatIds={[...selectedFeatIds, ...selectedClassFeatIds]}
              selectedFeatChoices={selectedFeatChoices}
              worshippedDeityId={featDeityId ?? ""}
              worshipChoices={worshipChoices}
              classDeityLabel={hasClassDeityChoice ? (chosenClassDeities.length > 1 ? "Resolve conflicting deity choices in Features." : classDeity?.name ?? "Choose a deity in Features.") : undefined}
              onWorshippedDeityChange={setWorshippedDeityId}
              level={level}
              classes={classes}
              archetypes={archetypes}
              ancestries={ancestries}
              saveNotice={saveNotice}
              autosaveStatus={autosaveStatus}
              recoveryAvailable={Boolean(recoveryDraft)}
              onRecover={recoverAutosave}
              onDismissRecovery={dismissRecovery}
              onNameChange={setName}
              onClassChange={(next) => {
                setClassId(next);
                setArchetypeId("");
                setArchetypeStacksByClass((current) =>
                  Object.fromEntries(
                    Object.entries(current).filter(
                      ([selectedClassId]) => selectedClassId !== classId,
                    ),
                  ),
                );
              }}
              onAdditionalClassLevelsChange={(next) => {
                if (singleClassOnly && next.length > additionalClassLevels.length) return;
                setAdditionalClassLevels(next);
                const validIds = new Set(next.map((entry) => entry.classId));
                setAdditionalArchetypeIds((current) =>
                  Object.fromEntries(
                    Object.entries(current).filter(([selectedClassId]) =>
                      validIds.has(selectedClassId),
                    ),
                  ),
                );
                setArchetypeStacksByClass((current) =>
                  Object.fromEntries(
                    Object.entries(current).filter(
                      ([selectedClassId]) =>
                        selectedClassId === classId ||
                        validIds.has(selectedClassId),
                    ),
                  ),
                );
                setPrestigeSpellcastingTargets((current) =>
                  Object.fromEntries(
                    Object.entries(current).filter(([prestigeClassId]) =>
                      validIds.has(prestigeClassId),
                    ),
                  ),
                );
              }}
              onAdditionalArchetypeChange={(selectedClassId, selectedId) =>
                setAdditionalArchetypeIds((current) =>
                  selectedId
                    ? { ...current, [selectedClassId]: selectedId }
                    : Object.fromEntries(
                        Object.entries(current).filter(
                          ([key]) => key !== selectedClassId,
                        ),
                      ),
                )
              }
              onArchetypeStackChange={(selectedClassId, ids) => {
                setArchetypeStacksByClass((current) =>
                  ids.length
                    ? { ...current, [selectedClassId]: ids }
                    : Object.fromEntries(
                        Object.entries(current).filter(
                          ([key]) => key !== selectedClassId,
                        ),
                      ),
                );
                if (selectedClassId !== classId)
                  setAdditionalArchetypeIds((current) =>
                    ids[0]
                      ? { ...current, [selectedClassId]: ids[0] }
                      : Object.fromEntries(
                          Object.entries(current).filter(
                            ([key]) => key !== selectedClassId,
                          ),
                        ),
                  );
              }}
              onPrestigeSpellcastingTargetChange={(
                prestigeClassId,
                targetClassId,
                targetIndex = 0,
              ) =>
                setPrestigeSpellcastingTargets((current) => {
                  const targets = [...(current[prestigeClassId] ?? [])];
                  targets[targetIndex] = targetClassId;
                  return targets.some(Boolean)
                    ? { ...current, [prestigeClassId]: targets }
                    : Object.fromEntries(
                        Object.entries(current).filter(
                          ([key]) => key !== prestigeClassId,
                        ),
                      );
                })
              }
              onArchetypeChange={setArchetypeId}
              onAncestryChange={(next) => {
                setAncestryId(next);
                setCatsLuckUsed(false);
                setRacialSpellLikeUses({});
                setSelectedAlternateRacialTraitIds([]);
                setSelectedRacialTraitChoices({});
              }}
              onAlignmentChange={(next) => {
                if (permittedAlignments && !permittedAlignments.includes(next)) return;
                setAlignment(next);
                if (classLevelMap.cleric) setSelectedOptions((current) => ({ ...current, "cleric-alignment-1": `alignment-${next}` }));
              }}
              onLevelChange={(next) => {
                setAdditionalClassLevels((current) =>
                  normalizeAdditionalClassLevels(current, classId, next),
                );
                setLevel(next);
                setShowLevelUp(false);
              }}
              onReviewLevelUp={() => {
                setLevelUpClassId(characterClass.id);
                setShowLevelUp(true);
                setSidebarOpen(false);
              }}
              onSave={saveCharacter}
              onLoad={loadCharacter}
              onImport={importCharacter}
              onExport={exportCharacter}
              onPrint={printCharacter}
              onReset={resetCharacter}
            />
            <LevelProgression
              currentLevel={level}
              selectedLevel={selectedProgressionLevel}
              features={progression.features}
              selectedOptions={selectedOptions}
              suppressFeatureDetails={activeTab === "features"}
              onSelectLevel={setSelectedProgressionLevel}
              onReviewSection={reviewProgressionSection}
            />
          </>
        }
      >
        <header className="workspace-header">
          <div>
            <p className="eyebrow">PATHFINDER FIRST EDITION</p>
            <h1>{name || "Character Builder"}</h1>
            <p>
              {ancestry.name} ·{" "}
              {additionalClassLevels.length > 0
                ? classLevels
                    .map(
                      (entry) =>
                        `${classes.find((item) => item.id === entry.classId)?.name ?? entry.classId} ${entry.level}`,
                    )
                    .join(" / ")
                : `${characterClass.name} ${level}`}
            </p>
          </div>
          <div className="workspace-vitals" aria-label="Character at a glance">
            <span>
              <small>Level</small>
              <strong>{level}</strong>
            </span>
            <span>
              <small>Hit points</small>
              <strong>
                {currentHitPoints ?? combat.averageHitPoints}/
                {combat.averageHitPoints}
              </strong>
            </span>
            <span>
              <small>Armor class</small>
              <strong>{combat.armorClass.normal}</strong>
            </span>
            <span>
              <small>Base attack</small>
              <strong>
                {combat.baseAttackBonus >= 0 ? "+" : ""}
                {combat.baseAttackBonus}
              </strong>
            </span>
          </div>
        </header>
        {unresolvedChoiceCount > 0 && (
          <button
            type="button"
            className="unresolved-choice-banner"
            onClick={() => {
              setActiveTab("features");
              setSidebarOpen(false);
            }}
          >
            <strong>
              {unresolvedChoiceCount} choice
              {unresolvedChoiceCount === 1 ? "" : "s"} remaining
            </strong>
            <span>Open Features to finish this character level.</span>
          </button>
        )}
        {showLevelUp && level < 20 && (
          <LevelUpPanel
            currentLevel={level}
            classId={levelUpClassEntry.classId}
            classLevel={levelUpClassEntry.level}
            classChoices={levelUpClassChoices}
            gains={levelUpGains}
            onClassChange={setLevelUpClassId}
            onCancel={() => setShowLevelUp(false)}
            onConfirm={() => {
              if (levelUpClassEntry.classId !== characterClass.id)
                setAdditionalClassLevels((current) => {
                  const existing = current.find(
                    (entry) => entry.classId === levelUpClassEntry.classId,
                  );
                  return existing
                    ? current.map((entry) =>
                        entry.classId === levelUpClassEntry.classId
                          ? { ...entry, level: entry.level + 1 }
                          : entry,
                      )
                    : [
                        ...current,
                        { classId: levelUpClassEntry.classId, level: 1 },
                      ];
                });
              setLevel(level + 1);
              setShowLevelUp(false);
              setSaveNotice(
                levelUpClassEntry.classId === characterClass.id
                  ? `Advanced to level ${level + 1}. Review newly unlocked choices.`
                  : `Advanced ${levelUpClassChoices.find((choice) => choice.id === levelUpClassEntry.classId)?.name ?? levelUpClassEntry.classId} to level ${levelUpClassEntry.level + 1}. Review newly unlocked choices.`,
              );
            }}
          />
        )}
        <CharacterTabs
          activeTab={activeTab}
          onChange={setActiveTab}
          showSpells={spellcastingClassIds.length > 0}
        />
        <section
          id="character-tab-panel"
          className="tab-panel"
          role="tabpanel"
          aria-labelledby={`character-tab-${activeTab}`}
          tabIndex={0}
        >
          {activeTab === "overview" && (
            <section className="sheet-grid">
              <AbilityEditor
                abilityNames={abilityNames}
                ancestryName={ancestry.name}
                choiceAbility={humanAbility}
                choiceAmount={choiceAmount}
                baseAbilities={baseAbilities}
                abilities={feline ? combatAbilities : abilities}
                modifiers={combat.abilityModifiers}
                pointBuyBudget={pointBuyBudget}
                pointBuySpent={pointBuy.spent}
                abilityBoosts={abilityBoosts}
                onChoiceAbilityChange={setHumanAbility}
                onAbilityChange={updateAbility}
                onPointBuyBudgetChange={setPointBuyBudget}
                onAbilityBoostChange={updateAbilityBoost}
              />
              <ProgressionSummary combat={combat} progression={progression} />
              <FavoredClassBonus
                ancestryId={ancestry.id}
                ancestryName={ancestry.name}
                classId={characterClass.id}
                className={characterClass.name}
                level={primaryClassLevel}
                hitPoints={favoredClassHitPoints}
                skillRanks={favoredClassSkillRanks}
                alternateBonuses={favoredClassAlternateBonuses}
                onChange={(hitPoints, skillRanks, alternateBonuses) => {
                  setFavoredClassHitPoints(hitPoints);
                  setFavoredClassSkillRanks(skillRanks);
                  setFavoredClassAlternateBonuses(alternateBonuses);
                }}
              />
              <AncestryTraits
                ancestry={ancestry}
                selectedIds={selectedAlternateRacialTraitIds}
                choices={selectedRacialTraitChoices}
                onChoiceChange={(id, value) => setSelectedRacialTraitChoices((current) => ({ ...current, [id]: value }))}
                onChange={(ids) => {
                  const next = normalizeSelectedAlternateRacialTraits(ids, ancestry.alternateTraits ?? []);
                  setSelectedAlternateRacialTraitIds(next);
                  setSelectedRacialTraitChoices((current) => Object.fromEntries(Object.entries(current)
                    .filter(([key]) => next.some((id) => key === id || key === id + "-weapon-name"))));
                }}
              />
            </section>
          )}
          {(activeTab === "actions" || actionsVisited) && (
            <div key={actionsSession} className="actions-workspace" hidden={activeTab !== "actions"}>
              <CombatPanel
                combat={combat}
                climbSpeed={climbSpeed}
                swimSpeed={swimSpeed}
                flySpeed={flySpeed}
                burrowSpeed={burrowSpeed}
                creatureType={hasPlanarOracleCapstone ? (onAssociatedPlane ? "Outsider (native)" : "Outsider (extraplanar)")
                  : hagboundTransformed ? "Monstrous humanoid" : stoneSelf ? "Outsider (native, earth)" : undefined}
                form={brineDragon ? `Brine Dragon Form (${brineDragon.size} dragon)` : flowerForm ? `${flowerForm.effect.name} (${flowerForm.size} plant)`
                  : feline ? `${feline.name} (${feline.size} ${feline.magical ? "magical beast" : "animal"})`
                  : humanoidShape ? `${humanoidShape.name} (${humanoidShape.size} humanoid)` : undefined}
                sprintSpeed={grappled || pinned ? undefined : landSpeed.sprintSpeed}
                landSpeed={grappled || pinned ? {
                  ...landSpeed, speed: 0,
                  adjustments: [...landSpeed.adjustments, { label: "Movement restricted", bonus: -landSpeed.speed, source: pinned ? "Pinned" : "Grappled" }],
                } : landSpeed}
                armorLimits={armorLimits}
                equipmentAttackPenalty={equipmentAttackPenalty}
                senses={combatSenses}
                defenses={[
                  ...ancestryDefenses.filter(({ qualifier }) => qualifier !== "acid" || !improvedAcidResistance),
                  ...selectedArchetypeDefenses.filter(({ sourceFeatureId }) => sourceFeatureId !== "barbarian-mad-dog-damage-reduction-ex-10"),
                  ...oracleCurse.defenses, ...greaterSpirits.defenses, ...iounBonuses.itemDefenses,
                  ...(fearlessRage ? [{ kind: "immunity" as const, value: 0, qualifier: "shaken and frightened", source: "Fearless Rage" }] : []),
                  ...(internalFortitudeActive ? [{ kind: "immunity" as const, value: 0, qualifier: "sickened and nauseated", source: "Internal Fortitude" }] : []),
                  ...(invulnerabilityReduction > 0 ? [{ kind: "damageReduction" as const, value: 2 * invulnerabilityReduction, qualifier: "—",
                    condition: "Against nonlethal damage", source: "Invulnerability" }] : []),
                  ...(barbarianDamageReduction > 0 ? [{ kind: "damageReduction" as const, value: barbarianDamageReduction, qualifier: "—",
                    source: madDogDamageReduction > 0 ? "Mad Dog" : "Barbarian" }] : []),
                  ...(jungleDamageReduction > 0 ? [
                    { kind: "damageReduction" as const, value: jungleDamageReduction, qualifier: "—", source: "Jungle Rager" },
                    { kind: "damageReduction" as const, value: jungleDamageReduction * 2, qualifier: "—",
                      condition: "against swarm damage", source: "Jungle Rager" },
                  ] : []),
                  ...(flowerForm?.resistedElements ?? []).map((qualifier) => ({ kind: "energyResistance" as const, qualifier, value: 20, source: "Flower’s Form" })),
                  ...(plantPreset?.vulnerability ? [{ kind: "vulnerability" as const, qualifier: plantPreset.vulnerability, value: 50, source: "Flower’s Form" }] : []),
                  ...(flowerForm?.damageReduction ? [{ kind: "damageReduction" as const, qualifier: flowerForm.damageReduction.bypass.join(" or "),
                    value: flowerForm.damageReduction.value, source: "Flower’s Form" }] : []),
                  ...(brineDragon ? [
                    brineDragon.acidImmune
                      ? { kind: "immunity" as const, value: 0, qualifier: "acid", source: "Brine Dragon Form" }
                      : { kind: "energyResistance" as const, value: 20, qualifier: "acid", source: "Brine Dragon Form" },
                    ...(brineDragon.dr ? [{ kind: "damageReduction" as const, value: brineDragon.dr, qualifier: "magic", source: "Brine Dragon Form" }] : []),
                  ] : []),
                  ...(activeEffects.some(({ id }) => id === draconicResilienceSelfId) ? [{
                    kind: "immunity" as const, value: 0, qualifier: shamanClassLevel >= 7 ? "magical sleep and paralysis" : "magical sleep",
                    source: "Draconic Resilience",
                  }] : []),
                  ...(heavensManifestation ? [{ kind: "immunity" as const, value: 0, qualifier: "fear effects", source: "Heavens manifestation" }] : []),
                  ...(greaterSpirits.voidAdaptation ? [
                    { kind: "immunity" as const, value: 0, qualifier: "harm from environmental heat and cold", condition: "Endure Elements (−50°F to 140°F)", source: "Void Adaptation" },
                    { kind: "immunity" as const, value: 0, qualifier: "suffocation", source: "Void Adaptation" },
                  ] : []),
                  ...(improvedAcidResistance ? [{ kind: "energyResistance" as const, value: shaitanAcidResistance, qualifier: "acid", source: "Shaitan Skin" }] : []),
                  ...(hasHoneBody && (honeBodyDiseaseWard || honeBodyPassive) ? [{
                    kind: "immunity" as const, value: 0,
                    qualifier: honeBodyDiseaseWard ? "all diseases" : "supernatural and magical diseases", source: "Hone Body",
                  }] : []),
                  ...(hasGreaterHoneBody && (honeBodyPoisonWard || honeBodyPassive) ? [{
                    kind: "immunity" as const, value: 0, qualifier: "poison", source: "Greater Hone Body",
                  }] : []),
                  ...(armorMasteryDefense ? [armorMasteryDefense] : []),
                  ...(crystalResonanceDr ? [{ kind: "damageReduction" as const, value: crystalResonanceDr, qualifier: "adamantine", source: "Reciprocal Resonance" }] : []),
                  ...activeEffects.flatMap(({ id, bonus }) => id === bonesOfStoneMagicId || (id === bonesOfStoneChaoticId && !stoneSelf) ? [{
                    kind: "damageReduction" as const, value: bonus, qualifier: id === bonesOfStoneMagicId ? "magic" : "chaotic", source: "Bones of Stone",
                  }] : []),
                  ...(ironBodyActive ? [
                    { kind: "damageReduction" as const, value: 15, qualifier: "adamantine", source: ironBodySource },
                    { kind: "immunity" as const, value: 0, qualifier: "blindness, critical hits, ability damage, deafness, disease, drowning, electricity, poison, stunning, and effects requiring physiology or respiration", source: ironBodySource },
                  ] : []),
                ]}
                modifierSources={selectedFeatBonuses.sources}
                conditionalModifiers={[
                  ...(selectedTraitBonuses.conditionalModifiers ?? []),
                  ...ancestryConditionalSkills,
                  ...lightSensitivityCheck,
                  ...shamanConditionalSkills,
                  ...ancestryConditionalSaves,
                  ...selectedArchetypeConditionalModifiers.filter((modifier) =>
                    !selectedArchetypeArmorBenefits.suppressedConditionalModifierLabels.includes(`${modifier.source}:${modifier.label}`),
                  ),
                  ...selectedArchetypeArmorBenefits.conditionalModifiers,
                  ...selectedArchetypeSkillBonuses.conditionalModifiers,
                  ...oracleCurse.conditionalModifiers,
                  ...(scarab?.status === "worn" && !gearMelded ? [{
                    label: "Armor Class", bonus: scarabDefenseBonus, condition: "against sneak attacks or attacks of opportunity", source: "Scarab of the Second Throne",
                  }] : []),
                ]}
              >
                {quickReflexAttack > 0 && <p>Quick Reflexes grants one additional attack of opportunity per round.</p>}
                {(maneuverFeatIds.has("nimble-moves") || maneuverFeatIds.has("acrobatic-steps")) &&
                  <p aria-label="Difficult terrain allowance">Treat up to {(maneuverFeatIds.has("nimble-moves") ? 5 : 0) + (maneuverFeatIds.has("acrobatic-steps") ? 15 : 0)} feet of difficult terrain as normal each round.</p>}
                {hasPlanarOracleCapstone && associatedPlane && <section aria-label="Planar Oracle Final Revelation">
                <label><input type="checkbox" checked={onAssociatedPlane} onChange={(event) =>
                  updateClassOption("oracle-planar-oracle-current-plane", event.target.checked ? associatedPlane.id : "")} /> Currently on {associatedPlane.name}</label>
                <p>Use your previous creature type’s rules when returning from death.</p>
                </section>}
              </CombatPanel>
              {(monkDefense > 0 || brawlerDefense > 0) && <label className="attack-damage-toggle">
                <input type="checkbox" checked={immobilizedOrHelpless} onChange={(event) => setImmobilizedOrHelpless(event.target.checked)} />
                Suspend class defense bonuses while immobilized or helpless
              </label>}
              {hasLightSensitivity && <label className="attack-damage-toggle">
                <input type="checkbox" checked={lightSensitivityDazzled}
                  onChange={(event) => setSelectedOptions((options) => ({ ...options, "ancestry-bright-light": event.target.checked ? "yes" : "" }))} />
                In bright sunlight or a Daylight spell
              </label>}
              {lightSensitivityDazzled && <p className="hint" role="status">Dazzled by Light Sensitivity.
                {sunWalkerBonus > 0 && " Sun Walker offsets its roll penalties."}
              </p>}
              {sunWalkerBonus > 0 && <SunWalker bonus={sunWalkerBonus}
                armorClass={combat.armorClass} dodgeAllowed={!deniedDexterityToAc && !immobilizedOrHelpless}
                penalties={brightLightPenalties}
                onPenaltyChange={(kind, penalty) => setSelectedOptions((options) => ({
                  ...options, [sunWalkerOptionIds[kind]]: penalty > 0 ? String(penalty) : "",
                }))}
              />}
              {harangueGiant && <fieldset>
                <legend>Harangue Giant</legend>
                <label><input type="checkbox" checked={knowsGiant} onChange={(event) => {
                  const value = event.currentTarget.checked ? "yes" : "";
                  setSelectedOptions((options) => ({ ...options, [giantLanguageOptionId]: value }));
                }} /> You know Giant outside Rage</label>
                {barbarianRage && !suffocation && <p role="status">You can speak Giant during this Rage.</p>}
              </fieldset>}
              {giantDefenseBonus > 0 && <fieldset>
                <legend>Giant Stalker Defense</legend>
                <p>Against attacks from giants, AC <output aria-label="AC against giant attacks">{combat.armorClass.normal + giantDefenseBonus}</output>
                  {" · "}touch AC <output aria-label="Touch AC against giant attacks">{combat.armorClass.touch + giantDefenseBonus}</output>.
                </p>
              </fieldset>}
              {hasTerrifyingVisage && <TerrifyingVisage />}
              {hasCrowdControl && <CrowdControl adjacent={crowdControlAttackBonus > 0}
                landSpeed={grappled || pinned || unconsciousForRage ? 0 : landSpeed.speed}
                onAdjacentChange={(adjacent) => setSelectedOptions((options) => ({
                  ...options, [crowdControlOptionId]: adjacent ? "yes" : "",
                }))}
              />}
              {mutagenDurationMinutes > 0 && <MutagenDuration durationMinutes={mutagenDurationMinutes}
                effects={activeEffects} onEffectsChange={setActiveEffects} />}
              <ActivePlayPanel
                favoredEnemies={hatefulEnemies.enemies}
                spiralingCharge={progression.features.some(({ id }) => id === "barbarian-deepwater-rager-spiraling-charge-ex-2") ? [
                  { id: "land", label: "Land", speed: landSpeed.speed },
                  { id: "swim", label: "Swim", speed: swimSpeed ?? 0 },
                  { id: "fly", label: "Fly", speed: flySpeed ?? 0 },
                ].filter(({ speed }) => speed > 0) : undefined}
                deepwaterGrapple={progression.features.some(({ id }) => id === "barbarian-deepwater-rager-disorienting-grapple-ex-5") ? {
                  constricts: progression.features.some(({ id }) => id === "barbarian-deepwater-rager-crushing-grapple-ex-14"),
                } : undefined}
                numerianLiberator={numerianLiberatorLevel >= 2 ? {
                  hardnessBypass: Math.floor(numerianLiberatorLevel / 2),
                  disruptorBonus: Math.min(4, Math.floor(numerianLiberatorLevel / 5)),
                  disruptiveRage: Boolean(barbarianRage && effectiveSelectedOptionIds.includes("disruptive-rage")),
                } : undefined}
                giantBaiter={progression.features.some(({ id }) => id === "barbarian-giant-stalker-giant-baiter-su-3") ? {
                  level: barbarianLevel, constitution: combat.abilityModifiers.constitution,
                  raging: Boolean(barbarianRage && !suffocation), armorClass: combat.armorClass.normal + giantDefenseBonus,
                  canDodge: !deniedDexterityToAc && !immobilizedOrHelpless,
                } : undefined}
                madDogCombat={warBeast && madDogLevel >= 2 ? {
                  name: companions[warBeast.id]?.name || warBeast.label, level: madDogLevel,
                  strengthModifier: sharedRageCompanionId === warBeast.id ? Math.floor(rageBonusCapacity / 2) : 0,
                  speedBonus: sharedRageCompanionId === warBeast.id ? sharedAnimalRagePowers?.extraSpeed ?? 0 : 0,
                  attacksPerRound: 1 + quickReflexAttack + (maneuverFeatIds.has("combat-reflexes") ? Math.max(0, combat.abilityModifiers.dexterity) : 0),
                  canReact: !savageLeapFlatFooted || maneuverFeatIds.has("combat-reflexes"),
                } : undefined}
                titanMauler={titanMaulerLevel ? {
                  size: combatManeuverSize(combatSize).effectiveSize as CreatureSize,
                  armorClass: combat.armorClass.normal, touchArmorClass: combat.armorClass.touch,
                  dodgeAllowed: !deniedDexterityToAc && !penalizedWhilePinned && !savageLeapFlatFooted,
                  reachReduction: 5 * Math.floor(titanMaulerLevel / 5),
                  enlargedReach: titanicEnlargement ? (combatSize === "large" ? 10 : 5) : undefined,
                } : undefined}
                improvised={!gearMelded && (feralGnasherLevel || mastery || catchOffGuard || throwAnything) ? {
                  held: improvisedWeapon, canPickUp: feralGnasherLevel >= 2, catchOffGuard,
                } : undefined}
                lockjaw={feralGnasherLevel >= 3 ? {
                  attackId: goblinBiteAttackId,
                  size: combatManeuverSize(combatSize).effectiveSize as CreatureSize,
                  maximumSizeIncrease: 1 + Number(feralGnasherLevel >= 9) + Number(feralGnasherLevel >= 15),
                  improved: feralGnasherLevel >= 6,
                } : undefined}
                scarredRagerLevel={scarredRagerLevel}
                immuneConditions={rageConditionImmunities}
                burnRiderMovement={burnRiderLevel ? {
                  landSpeed: grappled || pinned ? 0 : landSpeed.speed,
                  mountSpeed: burnRiderMountSpeed,
                  canDance: burnRiderLevel >= 3,
                  flameRunner: {
                    bonus: flameRunnerBonus,
                    activeBonus: activeEffects.some(({ id }) => id === flameRunnerRoundId) ? flameRunnerBonus : 0,
                    spent: Boolean(barbarianRage?.flameRunnerSpent),
                    available: Boolean(barbarianRage),
                    use: () => setActiveEffects((current) => {
                      const rage = current.find(({ id }) => id === barbarianRageId)?.barbarianRage;
                      if (!rage || rage.flameRunnerSpent) return current;
                      return [...current.filter(({ id }) => id !== flameRunnerRoundId).map((effect) => effect.id === barbarianRageId
                        ? { ...effect, barbarianRage: { ...rage, flameRunnerSpent: true as const } } : effect), {
                        id: flameRunnerRoundId, name: "Flame Runner", target: "self", bonus: 0, roundsRemaining: 1,
                        description: "Your mount gains a burst of speed through the end of this turn.",
                      }];
                    }),
                  },
                } : undefined}
                onFireDamage={burnRiderLevel >= 5 ? () => {
                  if (!barbarianRage || !barbarianRagePool?.used || activeEffects.some(({ id }) => id === giveMeFireRoundId)) return;
                  barbarianRagePool.onUsedChange(barbarianRagePool.used - 1);
                  setActiveEffects((current) => [...current, {
                    id: giveMeFireRoundId, name: "Give Me Fire", target: "self",
                    description: "Recovered one round of Rage after taking fire damage this round.",
                    bonus: 0, roundsRemaining: 1,
                  }]);
                } : undefined}
                fearsomeDefender={fearsomeDefenderLevel ? {
                  intractable: intractableBonus,
                  demoralizeDc: 10 + level + combat.abilityModifiers.wisdom + intractableBonus,
                  silentThreat: Math.floor(fearsomeDefenderLevel / 3),
                  bloodlust: fearsomeBloodlust && !foresightActive,
                } : undefined}
                giantUnderfoot={knowsGiantUnderfoot ? {
                  raging: Boolean(barbarianRage), size: combatManeuverSize(combatSize).effectiveSize,
                } : undefined}
                constructHiding={hasHideFromConstructs && barbarianRagePool ? {
                  dc: 10 + Math.floor(numerianLiberatorLevel / 2) + combat.abilityModifiers.constitution,
                  active: hideFromConstructs,
                  canStart: !unconsciousForRage && barbarianRageRemaining > 0,
                  remaining: barbarianRageRemaining,
                  onStart: () => {
                    if (hideFromConstructs || unconsciousForRage || !barbarianRageRemaining
                      || activeEffects.some(({ id }) => id === hideFromConstructsActionId)) return;
                    barbarianRagePool.onUsedChange(barbarianRagePool.used + 1);
                    setActiveEffects((current) => [...current, {
                      id: hideFromConstructsId, name: "Hide from Constructs", target: "self", bonus: 0, roundsRemaining: 1,
                      untilEnded: true, constructDetection: [],
                      description: "Nonintelligent constructs fail to detect you. Each intelligent construct can attempt one Will save.",
                    }, {
                      id: hideFromConstructsActionId, name: "Hide from Constructs activation", target: "self", bonus: 0,
                      roundsRemaining: 1, description: "You spent your standard action activating Hide from Constructs.",
                    }]);
                  },
                  onEnd: endHideFromConstructs,
                } : undefined}
                brutishSwamper={brutishSwamperLevel ? {
                  terrain: swamperTerrain, landSpeed: grappled || pinned ? 0 : landSpeed.speed,
                  stubbornPenalty: Math.floor(brutishSwamperLevel / 3) * 2,
                  onTerrain: (terrain) => setSelectedOptions((options) => ({ ...options, [swamperTerrainOptionId]: terrain })),
                } : undefined}
                sharptoothBleed={barbarianRage && sharptoothLevel >= 6
                  ? Math.max(3, sharptoothLevel >= 12 ? combat.abilityModifiers.constitution : 0) : 0}
                seaReaver={seaReaverLevel ? { eyesOfTheStorm: seaReaverLevel >= 2, sureFooted: seaReaverLevel >= 5,
                  landSpeed: grappled || pinned ? 0 : landSpeed.speed } : undefined}
                tightTunnels={progression.features.some(({ id }) => id === "barbarian-cave-dweller-tight-tunnels-ex-1") ? {
                  landSpeed: grappled || pinned ? 0 : landSpeed.speed,
                  runningSpeed: grappled || pinned || animistConditions.exhausted || animistConditions.fatigued || equipmentLoad === "overloaded" ? 0
                    : (landSpeed.sprintSpeed ?? landSpeed.speed)
                      * ((armorCategory === "heavy" || equipmentLoad === "heavy" ? 3 : 4) + Number(maneuverFeatIds.has("run"))),
                } : undefined}
                breathControl={breathFeature ? {
                  label: breathFeature.label, breath: heldBreath, capacity: breathCapacity, constitutionModifier: breathCheckModifier,
                  breathingUnneeded: fullLungsActive,
                  speech: hasStrongLungs ? {
                    canSpeak: canSpeakWithStrongLungs, blocked: deepwaterSpeechBlocked,
                    onChange: (canSpeak) => setSelectedOptions((options) => ({ ...options, [deepwaterSpeechOptionId]: canSpeak ? "" : "blocked" })),
                  } : undefined,
                  onStart: startHoldingBreath, onExertion: spendBreathForExertion,
                  onStop: () => setActiveEffects((current) => current.filter(({ id }) => id !== breathId)),
                  onCheckResult: resolveBreathCheck,
                } : undefined}
                trapSenseArmorClass={hatefulTrapSense ? combat.armorClass.normal
                  + (deniedDexterityToAc || immobilizedOrHelpless ? 0 : hatefulTrapSense) : undefined}
                ragingDrunk={hasRagingDrunk && barbarianRage && barbarianRageId && barbarianRagePool ? {
                  drinks: barbarianRage.bruteDrinks ?? 0,
                  onDrink: (kind) => {
                    if (activeEffects.some(({ id }) => id === ragingDrunkMoveId)) return;
                    if (kind === "alcohol" && barbarianRage.brutePaidDaily) {
                      barbarianRagePool.onUsedChange(Math.max(0, barbarianRagePool.used - 1));
                    }
                    setActiveEffects((current) => [...current.map((effect) => kind === "alcohol"
                      && effect.id === barbarianRageId && effect.barbarianRage ? {
                        ...effect, barbarianRage: { ...effect.barbarianRage, brutePaidDaily: undefined,
                          bruteDrinks: (effect.barbarianRage.bruteDrinks ?? 0) + 1 },
                      } : effect), {
                      id: ragingDrunkMoveId, name: kind === "alcohol" ? "Drank alcohol during Rage" : "Drank a potion during Rage",
                      description: kind === "alcohol" ? "Alcohol sustains this round of Rage as a move action." : "Apply the potion effect. Drinking used one move action.",
                      target: "self", bonus: 0, roundsRemaining: 1,
                    }]);
                  },
                } : undefined}
                drunkenRage={drunkenRagerLevel ? {
                  points: drunkenPoints, maximum: Math.ceil(drunkenRagerLevel / 2),
                  reserve: drunkenReserve, raging: Boolean(barbarianRage), canUseSpeed: eligibleDrunkenSpeed,
                  swingLimit: drunkenRagerLevel >= 12 ? 1 + Math.floor((drunkenRagerLevel - 12) / 4) : 0,
                } : undefined}
                barbarianRage={barbarianRagePool && barbarianRageId ? {
                  label: barbarianRageLabel, rage: barbarianRage, remaining: barbarianRageRemaining, canFeed: hatefulRagerLevel >= 5,
                  hasAmplifiedByHate: hatefulRagerLevel >= 9, reserve: drunkenReserve, deadCalm: deadCalmActive,
                  allowsStealth: focusedRageLevel > 0,
                  controlled: controlledRager ? { bonus: rageBonusCapacity, allocation: controlledActive } : undefined,
                  startRestriction: barbarianRageRestriction,
                  tactician: ragingTactician,
                  offLeashWeapons,
                  titanicAvailable,
                  ferociousBeasts,
                  onStart: (tacticianFeats, controlledAllocation, drawnWeaponId, chooseTitanic, chosenBeast) => {
                    const titanic = titanicAvailable && chooseTitanic;
                    const ferociousBeast = chosenBeast && ferociousBeasts.some(({ id }) => id === chosenBeast.companionId)
                      ? chosenBeast : undefined;
                    const cost = barbarianRageRoundCost({ titanic, ferociousBeast });
                    const reserveRounds = Math.min(cost, drunkenReserve);
                    const dailyCost = cost - reserveRounds;
                    if (barbarianRage || barbarianRageRestriction || barbarianRageRemaining < dailyCost) return;
                    if (offLeashWeapons.some(({ id }) => id === drawnWeaponId)) {
                      setInventory((current) => current.map((entry) => entry.itemId === drawnWeaponId ? { ...entry, equipped: true } : entry));
                    }
                    if (dailyCost) barbarianRagePool.onUsedChange(barbarianRagePool.used + dailyCost);
                    setActiveEffects((current) => [
                      ...endGiantBaiterTargets(reserveRounds ? changeDrunkenRage(current, (state) => ({
                        ...state, reserve: state.reserve.slice(reserveRounds),
                      })) : current).filter(({ id }) => !isBarbarianRageId(id)), {
                      id: barbarianRageId, name: barbarianRageLabel, description: "Rage is active.", target: "self",
                      bonus: 0, roundsRemaining: 1, untilEnded: true,
                      barbarianRage: { roundsSpent: 1, extraRounds: 0, defeated: [],
                        ...(rousedAnger ? { roused: true } : {}), ...(hasRagingDrunk && dailyCost ? { brutePaidDaily: true } : {}),
                        ...(titanic ? { titanic: true } : {}),
                        ...(ferociousBeast ? { ferociousBeast } : {}),
                        ...(tacticianFeats.length ? { tacticianFeats } : {}),
                        ...(controlledRager && controlledAllocation ? { controlledAllocation } : {}) },
                    }]);
                  },
                  onEnd: () => setActiveEffects((current) => endBarbarianRage(current, barbarianRageId, tirelessBarbarianRage, internalFortitude, instantDispassion, hasScarredTolerance)),
                  onBeastAdjacencyChange: (adjacent) => setActiveEffects((current) => current.map((effect) =>
                    effect.id === barbarianRageId && effect.barbarianRage?.ferociousBeast ? {
                      ...effect, barbarianRage: { ...effect.barbarianRage, ferociousBeast: { ...effect.barbarianRage.ferociousBeast, adjacent } },
                    } : effect)),
                  onSympathyChange: hasSympatheticRage ? (confirmed) => setActiveEffects((current) => current.map((effect) =>
                    effect.id === barbarianRageId && effect.barbarianRage
                      ? { ...effect, barbarianRage: { ...effect.barbarianRage, sympathetic: confirmed ? true : undefined } }
                      : effect)) : undefined,
                  onFeed: (defeated) => setActiveEffects((current) => current.map((effect) => {
                    const rage = effect.id === hatefulRageId ? effect.barbarianRage : undefined;
                    if (!rage || rage.defeated.includes(defeated) || rage.defeated.length >= 250) return effect;
                    return { ...effect, barbarianRage: { ...rage, extraRounds: rage.extraRounds + 1, defeated: [...rage.defeated, defeated] } };
                  })),
                  onWillOutcome: (success) => setActiveEffects((current) => current.map((effect) => effect.id === hatefulRageId && effect.barbarianRage
                    ? { ...effect, barbarianRage: { ...effect.barbarianRage, canAttackOtherTargets: success } }
                    : effect)),
                } : undefined}
                maximumHitPoints={combat.averageHitPoints}
                currentHitPoints={currentHitPoints ?? combat.averageHitPoints}
                stabilization={{
                  constitution: deathThresholdConstitution,
                  modifier: combat.abilityModifiers.constitution,
                  stable: stabilizedBelowZero,
                  diehard: maneuverFeatIds.has("diehard"),
                  ferocity: hasOrcFerocity,
                  onRecordStable: () => setHitPointState((current) => current.hp !== null
                    && current.hp + hitPointAdjustment < 0 && current.hp + hitPointAdjustment > -deathThresholdConstitution
                    ? { ...current, stable: true } : current),
                }}
                temporaryHitPoints={temporaryHitPoints}
                sourcedTemporaryHp={siphonHp > 0 ? {
                  name: "Breath Siphon temporary HP", points: siphonHp,
                  spend: (points) => setActiveEffects((effects) => effects.flatMap((effect) => {
                    if (effect.id !== siphonTemporaryHpId) return [effect];
                    const bonus = effect.bonus - points;
                    return bonus > 0 ? [{ ...effect, bonus }] : [];
                  })),
                } : undefined}
                nonlethalDamage={nonlethalDamage}
                conditionActionRestriction={suffocationRestriction ?? ferocityDeathRestriction
                  ?? (maintainingSympatheticRage ? "Sympathetic Rage continues while you are unconscious." : undefined)
                  ?? animistConditions.actionRestriction ?? possessionAttackRestriction}
                conditionFullRoundRestriction={suffocationRestriction ?? ferocityDeathRestriction ?? animistConditions.fullRoundRestriction ?? possessionAttackRestriction}
                planarForm={planarTravel ? (etherealTravel ? "Ethereal" : "Astral") : undefined}
                conditionPreventsCharge={animistConditions.fatigued || animistConditions.exhausted || deadCalmActive}
                dazzlingDisplaySize={shamanPassives.intimidatingDisplay ? combatManeuverSize(combatSize).effectiveSize : undefined}
                conditionSenses={{ blinded: animistConditions.blinded, deafened: animistConditions.deafened, canMove: landSpeed.speed > 0 && !grappled && !pinned }}
                incorporeal={soulWalkerActive}
                grappleCondition={soulWalkerActive ? "none" : grappleCondition}
                grabHold={grabHold}
                onGrabHoldChange={setGrabHold}
                grappleDexterityPenalty={grappleDexterityPenalty}
                onGrappleConditionChange={soulWalkerActive ? undefined : (condition) => {
                  setGrappleCondition(condition);
                  if (condition !== "pinning") setChokehold(undefined);
                }}
                chokehold={grappleCondition === "pinning" ? chokehold : undefined}
                onChokeholdChange={setChokehold}
                jointLockFatigueRounds={jointLockFatigueRounds}
                onJointLockChange={setJointLockFatigueRounds}
                ignoresFlatFooted={uncannyDodge || foresightActive}
                phantomPresence={progression.features.some(({ id }) => id === "rogue-cat-burglar-phantom-presence-ex-4")}
                trapSaboteur={progression.features.some(({ id }) => id === "rogue-cat-burglar-trap-saboteur-su-8") ? {
                  hasTools: !gearMelded && effectiveInventory.some(({ itemId, quantity, broken }) => itemId === "thieves-tools" && quantity > 0 && !broken),
                  trapfindingBonus: progression.features.some(({ id }) => id === "trapfinding-1")
                    ? Math.max(1, Math.floor((classLevelMap.rogue ?? 0) / 2)) : 0,
                } : undefined}
                passiveDamageReduction={Math.max(armorMasteryDefense?.value ?? 0, resilienceDr, barbarianDamageReduction, invulnerabilityReduction)}
                invulnerabilityReduction={invulnerabilityReduction}
                jungleDamageReduction={jungleDamageReduction}
                jungleHomeGround={progression.features.some(({ id }) => id === "barbarian-jungle-rager-home-ground-advantage-ex-2") ? {
                  terrain: jungleTerrain, terrains: jungleTerrains, plane: junglePlane, atHome: inJungleHome,
                  supremacy: progression.features.some(({ id }) => id === "barbarian-jungle-rager-home-ground-supremacy-ex-5"),
                  armorClass: combat.armorClass, reflexModifier: combat.saves.reflex,
                  landSpeed: grappled || pinned || unconsciousForRage ? 0 : landSpeed.speed,
                  onTerrainChange: (terrain) => setSelectedOptions((options) => ({
                    ...options, [jungleTerrainOptionId]: terrain, [jungleHomeOptionId]: "",
                  })),
                  onPlaneChange: (plane) => setSelectedOptions((options) => ({
                    ...options, [junglePlaneOptionId]: plane, [jungleHomeOptionId]: "",
                  })),
                  onHomeChange: (home) => setSelectedOptions((options) => ({
                    ...options, [jungleHomeOptionId]: home ? "yes" : "",
                  })),
                } : undefined}
                magicDamageReduction={Math.max(magicDamageReduction, spiritDamageReduction("magic"))}
                adamantineDamageReduction={Math.max(spiritDamageReduction("adamantine"), crystalResonanceDr)}
                energyImmunities={incomingEnergyImmunities}
                energyResistances={Object.keys(incomingEnergyResistances).length ? incomingEnergyResistances : undefined}
                energyVulnerabilities={plantPreset?.vulnerability ? [plantPreset.vulnerability] : undefined}
                weaponDamageReduction={flowerForm?.damageReduction}
                symbiosisCombatSize={symbiosisAttacks.some(({ naturalRider }) => naturalRider) ? combatManeuverSize(combatSize).effectiveSize : undefined}
                symbiosisConstrict={witchClassLevel >= 11 && symbiosisFamiliar === "witch-familiar-crab" ? symbiosisAttacks[0] : undefined}
                plantFormCombat={flowerForm && plantPreset ? {
                  size: flowerForm.size, strength: combat.abilityModifiers.strength,
                  canMove: !immobilizedOrHelpless && landSpeed.speed > 0,
                  constrict: plantPreset.constrict,
                  trample: flowerForm.trample ? { damage: flowerForm.trample, dc: 10 + 7 + combat.abilityModifiers.charisma } : undefined,
                } : undefined}
                ironBodyActive={ironBodyActive}
                ironBodySource={ironBodySource}
                pathfindersPastAttack={pastSwords && shamanClassLevel >= 12}
                guardianFeline={guardianFelineLevel >= 7 && monkKi ? { level: guardianFelineLevel, form: guardianFelineForm, ki: monkKi,
                  cannotTransform: immobilizedOrHelpless || pinned || flowerFormActive || brineDragonActive || Boolean(activeShapeshift), strength: combat.abilityModifiers.strength,
                  trampleDc: 10 + Math.floor(level / 2) + combat.abilityModifiers.strength } : undefined}
                defensiveAid={defensiveAidResource && defensiveAidResource.maximum !== null ? {
                  remaining: Math.max(0, defensiveAidResource.maximum - defensiveAidResource.used),
                  spend: () => defensiveAidResource.onUsedChange(defensiveAidResource.used + 1),
                  allowedArmor: armorCategory === "none" || armorCategory === "light",
                  canReact: !immobilizedOrHelpless && !savageLeapFlatFooted,
                  mastery: monkClassLevel >= 5,
                  ki: monkKi,
                } : undefined}
                evasion={evasion || drunkenEvasion ? {
                  canEvade: (armorCategory === "none" || armorCategory === "light") && !immobilizedOrHelpless
                    && !unconsciousWithoutAir && !suffocation && !animistConditions.paralyzed,
                  improved: drunkenImprovedEvasion,
                  reflex: combat.saves.reflex,
                } : undefined}
                catsLuck={hasCatsLuck ? { used: catsLuckUsed, spend: () => setCatsLuckUsed(true), refresh: () => setCatsLuckUsed(false) } : undefined}
                attacks={spiritWalkActive ? [] : animistSpiritWorld ? combatAttacks.map((attack) =>
                  attack.id === "unarmed-strike" || isManufacturedMeleeWeapon(attack.id)
                    ? { ...attack, ghostTouch: true } : attack) : combatAttacks}
                softstrikeDamage={softstrikeDamage}
                lifeGivingBlows={progression.features.some(({ id }) => id === "monk-softstrike-monk-life-giving-blows-su-6") ? {
                  constructs: monkClassLevel >= 10,
                  rounds: Math.max(0, combat.abilityModifiers.wisdom) * 10,
                  ki: monkKi,
                } : undefined}
                wholenessOfBody={wholenessOfBody && monkKi ? {
                  monkLevel: monkClassLevel, spirit: wholenessOfBodyAndSpirit, ki: monkKi,
                  dc: 10 + Math.floor(monkClassLevel / 2) + combat.abilityModifiers.wisdom,
                } : undefined}
                healingKi={hasHealingKi && monkKi ? { monkLevel: monkClassLevel, enhanced: wholenessOfBody, ki: monkKi } : undefined}
                honeBody={hasHoneBody && monkKi ? {
                  greater: hasGreaterHoneBody, ki: monkKi, hasAbilityDamage, onAbilityDamageChange: setHasAbilityDamage,
                } : undefined}
                honeSoul={hasHoneSoul && monkKi ? { monkLevel: monkClassLevel, ki: monkKi } : undefined}
                calmingStrike={calmingStrikeResource && calmingStrikeResource.maximum !== null ? {
                  level: monkClassLevel,
                  dc: 10 + Math.floor(monkClassLevel / 2) + combat.abilityModifiers.wisdom,
                  touchModifier: combat.baseAttackBonus + combat.abilityModifiers.strength + combatSizeModifier(combatSize)
                    + (finesse?.attack ?? 0) + meleeAttackModifier + grappleAttackPenalty + tenetPenalty,
                  remaining: Math.max(0, calmingStrikeResource.maximum - calmingStrikeResource.used),
                  spend: () => calmingStrikeResource.onUsedChange(calmingStrikeResource.used + 1),
                } : undefined}
                spiritSense={hasSpiritSense && monkKi ? { rounds: Math.max(1, combat.abilityModifiers.wisdom), ki: monkKi } : undefined}
                soulJudgment={hasSoulJudgment && monkKi ? { monkLevel: monkClassLevel, ki: monkKi } : undefined}
                treetop={hasWoodAffinity && monkKi ? {
                  ki: monkKi, canLunge: monkClassLevel >= 8, canUseFreedom: hasTreetopFreedom,
                  madeAttackThisTurn: woodLungeAttackStarted, onAttack: () => setWoodLungeAttackStarted(true),
                  brokenItems: inventory.flatMap(({ itemId, broken }) => {
                    if (!broken) return [];
                    const item = equipmentItems.find(({ id, wooden }) => id === itemId && wooden);
                    return item ? [{ id: item.id, name: item.name }] : [];
                  }),
                } : undefined}
                studentOfStone={hardAsStone ? {
                  armorClass: combat.armorClass,
                  grounded: strengthOfStone ? { checked: groundedStone, onChange: setStoneGrounded } : undefined,
                  fortification: stoneFortification, stoneSelf, bones: bonesOfStone,
                  chaoticDr: monkClassLevel >= 15 ? 5 : monkClassLevel >= 10 ? 2 : 0,
                  tremorsense: soulOfStoneRange, ki: monkKi,
                } : undefined}
                elementalFist={elementalFistMaximum > 0 ? {
                  acidOnly: elementalFistAcidOnly,
                  remaining: Math.max(0, elementalFistMaximum - elementalFistUsed),
                  spentThisRound: elementalFistSpentThisRound,
                  spend: (cost) => {
                    if (cost === 1) setElementalFistSpentThisRound(true);
                    setElementalFistUsed((used) => Math.min(elementalFistMaximum, used + cost));
                  },
                } : undefined}
                shaitan={shaitanStyle || shaitanSkin || shaitanEarthblast ? {
                  style: shaitanStyle, skin: shaitanSkin, earthblast: shaitanEarthblast,
                  dc: 10 + Math.floor(level / 2) + combat.abilityModifiers.wisdom,
                  wisdomBonus: Math.max(0, combat.abilityModifiers.wisdom),
                } : undefined}
                resilientBody={progression.features.some(({ id }) => id === "monk-softstrike-monk-resilient-body-su-19")}
                tenetOfLife={progression.features.some(({ id }) => id === "monk-softstrike-monk-tenet-of-life-su-1") ? {
                  kiLoss: Math.floor(monkClassLevel / 2), ki: monkKi,
                  abilityModifiers: combat.abilityModifiers, penalty: tenetPenalty,
                } : undefined}
                monkFlurry={hasMonkFlurry ? {
                  monkLevel: monkClassLevel,
                  baseAttackBonus: combat.baseAttackBonus + monkBabAdjustment,
                  babAdjustment: monkBabAdjustment,
                  maneuverBabAdjustment: monkBabAdjustment - monkManeuverTraining,
                  strengthModifier: combat.abilityModifiers.strength,
                  pressuringStrikesDice,
                  restriction: flurryEquipmentRestriction ? "Armor, a shield, or a medium or heavy load prevents this flurry." : undefined,
                  ki: hasFlurryKi ? monkKi : undefined,
                } : undefined}
                masterFlurry={progression.features.some(({ id }) => id === "monk-maneuver-master-flurry-of-maneuvers-ex-1") ? {
                  level: monkClassLevel, babAdjustment: monkBabAdjustment - monkManeuverTraining,
                  sweeping: progression.features.some(({ id }) => id === "monk-maneuver-master-sweeping-maneuver-ex-11"),
                  whirlwind: whirlwindResource ? { remaining: Math.max(0, 1 - whirlwindResource.used),
                    spend: () => whirlwindResource.onUsedChange(1) } : undefined,
                  restriction: flurryEquipmentRestriction ? "Armor, a shield, or a medium or heavy load prevents this flurry." : undefined,
                } : undefined}
                masterFocus={progression.features.some(({ id }) => id === "monk-maneuver-master-reliable-maneuver-ex-4") ? {
                  ki: monkKi,
                  wisdomModifier: progression.features.some(({ id }) => id === "monk-maneuver-master-meditative-maneuver-ex-5") ? combat.abilityModifiers.wisdom : undefined,
                } : undefined}
                hurricanePunch={maneuverFeatIds.has("hurricane-punch") ? {
                  largestTarget: combatManeuverSize(combatSize, 0,
                    windstepPunchLevel >= 20 ? 8 : windstepPunchLevel >= 12 ? 3 : windstepPunchLevel >= 4 ? 2 : 1).largestTarget,
                  extraDistance: windstepPunchLevel >= 16 ? 10 : windstepPunchLevel >= 8 ? 5 : 0,
                  avoidsOpportunityAttack: windstepPunchLevel > 0 || maneuverFeatIds.has("improved-bull-rush"),
                } : undefined}
                windStep={hasWindStep ? {
                  distance: monkFastMovement, ki: hasWindStepKi ? monkKi : undefined,
                  movementBlocked: landSpeed.speed <= 0,
                } : undefined}
                monkKiActions={(hasCoreMonkKi || hasWindStepKi || hasHealingKi) && monkKi ? { ki: monkKi, canIncreaseSpeed: !hasWindStepKi } : undefined}
                quiveringPalm={palmAbility ? {
                  ...palmAbility,
                  monkLevel: monkClassLevel,
                  dc: 10 + Math.floor(monkClassLevel / 2) + combat.abilityModifiers.wisdom,
                  used: quiveringPalmUsed,
                  mark: quiveringPalmMark,
                  declare: () => {
                    setQuiveringPalmUsed(true);
                    setQuiveringPalmMark(undefined);
                  },
                  setMark: setQuiveringPalmMark,
                  advanceDay: () => {
                    setQuiveringPalmUsed(false);
                    setQuiveringPalmMark((mark) => mark && mark.daysRemaining > 1
                      ? { ...mark, daysRemaining: mark.daysRemaining - 1 } : undefined);
                  },
                } : undefined}
                stunningFist={maneuverFeatIds.has("stunning-fist") ? {
                  dc: 10 + Math.floor(level / 2) + combat.abilityModifiers.wisdom,
                  monkLevel: stunningFistMonkLevel,
                  maximum: stunningFistMaximum,
                  remaining: Math.max(0, stunningFistMaximum - stunningFistUsed),
                  spentThisRound: stunningFistSpentThisRound,
                  canPin: maneuverFeatIds.has("stunning-pin"),
                  canNeckbreaker: maneuverFeatIds.has("neckbreaker"),
                  debilitatingBlows: debilitatingBlowsLevel > 0 ? {
                    exhausts: debilitatingBlowsLevel >= 11,
                    extension: debilitatingBlowsLevel >= 13 && monkKi ? {
                      rounds: Math.max(2, combat.abilityModifiers.wisdom), available: monkKi.remaining > 0,
                      spend: () => monkKi.spend(1),
                    } : undefined,
                  } : undefined,
                  spend: () => {
                    setStunningFistUsed((used) => Math.min(stunningFistMaximum, used + 1));
                    setStunningFistSpentThisRound(true);
                  },
                  refresh: () => setStunningFistUsed(0),
                } : undefined}
                onRoundReset={() => { setStunningFistSpentThisRound(false); setWoodLungeAttackStarted(false); setElementalFistSpentThisRound(false); }}
                onAdvanceRound={() => {
                  advanceRagePool();
                  advanceHeldBreath();
                  if (hasRiverStride) setSelectedOptions((options) => startRiverStrideTurn(options, riverStrideFamiliar));
                  advanceSpindleRecovery(1);
                  if (greenWhispersContact) {
                    const damage = rollDice(1, 3, 0).total;
                    updateCurrentHitPoints((hp) => hp - damage, "damage");
                  }
                  if (wingsPosition === "airborne" && !flightHexSpeed
                    && (!wingFlySpeed || !improvedWings || (wings?.roundsRemaining ?? 0) <= 1)) {
                    setSelectedOptions((current) => ({ ...current, [shamanWingsPositionId]: "falling" }));
                  }
                }}
                ghostTouchGrappleDc={inescapableGrasp && monkClassLevel >= 17 ? 10 + Math.floor(monkClassLevel / 2) + combat.abilityModifiers.wisdom : undefined}
                counterGrapple={progression.features.some(({ id }) => id === "monk-tetori-counter-grapple-ex-4") ? {
                  level: monkClassLevel,
                  combatReflexes: maneuverFeatIds.has("combat-reflexes"),
                  attacksPerRound: 1 + quickReflexAttack + (maneuverFeatIds.has("combat-reflexes") ? Math.max(0, combat.abilityModifiers.dexterity) : 0),
                } : undefined}
                maneuvers={spiritWalkActive || soulWalkerActive ? undefined : {
                  bonus: combat.combatManeuverBonus,
                  challengedManeuverBonus: ancestryId === "orc" && classId === "cavalier"
                    && progression.features.some(({ id }) => id === "cavalier-challenge-1")
                    ? favoredClassAlternateBonuses["orc-cavalier-challenge-maneuvers"] ?? 0 : undefined,
                  dirtyFighter,
                  sidestep: dirtyFighterSidestep > 0 ? {
                    bonus: dirtyFighterSidestep, armorClass: combat.armorClass.normal, flatFootedArmorClass: combat.armorClass.flatFooted,
                    deniesDodge: deniedDexterityToAc || immobilizedOrHelpless,
                  } : undefined,
                  maneuverDefense: progression.features.some(({ id }) => id === "monk-maneuver-master-maneuver-defense-ex-3") ? {
                    attacksPerRound: 1 + quickReflexAttack + (maneuverFeatIds.has("combat-reflexes") ? Math.max(0, combat.abilityModifiers.dexterity) : 0),
                  } : undefined,
                  toppleGiant,
                  trip: combatManeuverSize(combatSize, progression.features.some(({ id }) => id === "monk-underfoot-adept-underfoot-trip-ex-1")
                    ? Math.floor(monkClassLevel / 4) : 0),
                  baseAttackBonus: combat.baseAttackBonus,
                  whirlingHoldRounds: Math.max(0, combat.abilityModifiers.strength, combat.abilityModifiers.dexterity),
                  defense: combat.combatManeuverDefense,
                  grappleCondition,
                  landSpeed: landSpeed.speed,
                  grabHold,
                  selfFlatFooted: savageLeapFlatFooted,
                  deniesDodge: deniedDexterityToAc,
                  grappleCheckPenaltyExemption: -grappleAttackPenalty,
                  sleeperHold,
                  tetoriGrab,
                  savageTossLevel: progression.features.some(({ id }) => id === "monk-lifting-hand-savage-toss-ex-4") ? monkClassLevel : 0,
                  jointLockLevel: progression.features.some(({ id }) => id === "monk-lifting-hand-joint-lock-ex-10") ? monkClassLevel : 0,
                  counterThrow: progression.features.some(({ id }) => id === "monk-lifting-hand-counter-throw-sp-12"),
                  inescapableGrasp,
                  neckbreaker: stranglerLevel >= 16 ? { dc: stranglerSaveDc, action: stranglerLevel >= 20 ? "move" : "standard" } : undefined,
                  flatFootedDefense: uncannyDodge || penalizedWhilePinned || savageLeapFlatFooted ? undefined : combat.flatFootedManeuverDefense,
                  attackModifier: meleeAttackModifier,
                  trainingByWeapon,
                  maneuverTraining,
                  strengthOfStone: groundedStone,
                  stoneStability: stoneStabilityActive,
                  coralImmovability: coralImmovability ? witchClassLevel : undefined,
                  steadGait,
                  hardnessBypass: Math.floor(numerianLiberatorLevel / 2),
                  grappleAdjustments: gracefulGrappler || breakFree || strangleDice || wrastlinBonus ? {
                    check: gracefulGrappler ? monkBabAdjustment - monkManeuverTraining : 0,
                    defense: (gracefulGrappler && !maneuverFeatIds.has("defensive-combat-training") ? monkBabAdjustment : 0) + wrastlinBonus,
                    damage: wrastlinBonus,
                    escape: breakFree,
                    constrict: gracefulGrappler && monkClassLevel >= 15,
                    strangleDice,
                  } : undefined,
                  featIds: maneuverFeatIds,
                  ancestryTraitIds: new Set([
                    ...effectiveRacialTraits.map(({ id }) => id),
                    ...(ancestry.alternateTraits ?? []).filter(({ id }) => selectedAlternateRacialTraitIds.includes(id)).map(({ id }) => id),
                  ]),
                }}
                checks={[
                  {
                    id: "initiative", name: "Initiative", modifier: combat.initiative,
                    automaticNatural20: iaijutsuMaster,
                    description: [iaijutsuMaster ? "Iaijutsu Master" : speakerTemporalCelerity ? "Temporal Celerity" : undefined,
                      fearsomeBloodlust ? "Bloodlust" : undefined].filter(Boolean).join(", ") || undefined,
                    temporalCelerity: speakerTemporalCelerity
                      ? { rolls: shamanClassLevel >= 11 ? 3 : 2, surpriseRound: shamanClassLevel >= 7 && !foresightActive } : undefined,
                  },
                  { id: "fortitude", name: "Fortitude save", modifier: combat.saves.fortitude },
                  { id: "reflex", name: "Reflex save", modifier: combat.saves.reflex },
                  ...(hatefulTrapSense ? [{
                    id: "conditional-save-reflex-trap-sense", name: "Reflex save against traps (Trap Sense)",
                    modifier: combat.saves.reflex + hatefulTrapSense,
                  }] : []),
                  { id: "will", name: "Will save", modifier: combat.saves.will },
                  ...(barbarianRage && progression.features.some(({ id }) => id === "indomitable-will-14") ? [{
                    id: "conditional-save-indomitable-will", name: "Will save against enchantment (Indomitable Will)",
                    modifier: combat.saves.will + 4,
                  }] : []),
                  ...(drunkenTolerance ? (["fortitude", "reflex", "will"] as const).map((save) => ({
                    id: `drunken-tolerance-${save}`,
                    name: `${save[0].toUpperCase()}${save.slice(1)} save with Tolerance`,
                    modifier: combat.saves[save] + drunkenTolerance,
                    description: "Against nausea, poison, sickening, or harmful effects of alcohol.",
                  })) : []),
                  ...(maskWorn ? (["fortitude", "reflex", "will"] as const).map((save) => ({
                    id: `fetish-mask-${save}`, name: `${save[0].toUpperCase()}${save.slice(1)} save against pain (Fetish Mask)`,
                    modifier: combat.saves[save] + 2, description: "Fetish Mask bonus against pain",
                  })) : []),
                  ...effectiveAlternateRacialTraits.flatMap(({ id, name, conditionalSaveBonus }) =>
                    conditionalSaveBonus ? (["fortitude", "reflex", "will"] as const).map((save) => ({
                      id: `${id}-${save}`, name: `${save[0].toUpperCase()}${save.slice(1)} save ${conditionalSaveBonus.condition} (${name})`,
                      modifier: combat.saves[save] + conditionalSaveBonus.bonus, description: `${name} racial bonus`,
                    })) : []),
                  ...(bloodMorale ? [{
                    id: "conditional-save-will-blood-of-heroes", name: "Will save against fear (Blood of Heroes)",
                    modifier: combat.saves.will + bloodMorale, description: "Blood of Heroes morale bonus",
                  }] : []),
                  ...(furyBonus ? (["fortitude", "reflex", "will"] as const).map((save) => ({
                    id: `conditional-save-${save}-fury`, name: `${save[0].toUpperCase()}${save.slice(1)} save against fear (Fury)`,
                    modifier: combat.saves[save] + Math.max(0, furyBonus - Math.max(equipmentBonuses.saves[save], invocationBonuses.resistance)) + (save === "will" ? bloodMorale : 0),
                    description: "Fury resistance bonus",
                  })) : []),
                  ...conditionalArchetypeSaves.map(({ save, condition, bonus, sources }) => ({
                    id: `conditional-save-${save}-${condition}`,
                    name: `${save[0].toUpperCase()}${save.slice(1)} save ${condition}`,
                    modifier: combat.saves[save] + bonus + (condition === "against pain effects" && sources.includes("Fearsome Defender")
                      ? intractableBonus - 2 : 0),
                    description: sources.join(", "),
                  })),
                  { id: "caster-level", name: "Caster level check", modifier: Math.max(0, ...Object.values(casterLevelsForActions)) + eldritchSurgeCasterLevelBonus },
                  ...selectedWildEmpathyChecks,
                ]}
                abilityChecks={animistConditions.checkPenalty || iounCompetence ? { abilityModifiers: combat.abilityModifiers,
                  modifier: animistConditions.checkPenalty + tenetPenalty + iounCompetence } : undefined}
                skills={skillEntries.map(skill => ({ id: skill.name, name: skill.name, modifier: skill.total, ranks: skill.effectiveRanks, ability: skill.ability }))}
                onAdvanceDailyUses={symbiosisMinutes > 0 || (hasHerbLore && Object.keys(selectedOptions).some((id) => id.startsWith(remedyRecipientPrefix)))
                  ? () => setSelectedOptions((options) => ({
                    ...(hasHerbLore ? advanceRemedyDay(options) : options), [symbiosisFlightMinutesId]: "",
                  })) : undefined}
                knowledgeOfAges={speakerKnowledge ? { resource: speakerKnowledge, insight: Math.max(0, combat.abilityModifiers.wisdom) } : undefined}
                rewindTime={spiritWalkActive ? undefined : speakerRewind}
                movementAcrobatics={{
                  fullSpeedPenalty: progression.features.some(({ id }) => id === "monk-underfoot-adept-improved-underfoot-grace-ex-5") ? 0
                    : progression.features.some(({ id }) => id === "monk-underfoot-adept-underfoot-grace-ex-1") ? 5 : 10,
                  speedRestricted: landSpeed.slowedByEquipment || landSpeed.speed <= 0,
                }}
                effects={activeEffects}
                conditionalSkillModifiers={[
                  ...ancestryConditionalSkills, ...lightSensitivityCheck, ...shamanConditionalSkills,
                  ...selectedArchetypeSkillBonuses.conditionalModifiers.filter(({ selfCheck }) => selfCheck?.id !== harangueGiantCheckId
                    || (knowsGiant && Boolean(barbarianRage) && !suffocation)),
                ]}
                regenerationSuppression={regenerationSuppression}
                onRegenerationSuppressionChange={setRegenerationSuppression}
                recurringHealing={selectedArchetypeDefenses.filter((defense) => defense.kind === "fastHealing" || defense.kind === "regeneration").map((defense, index) => ({
                  id: defense.sourceFeatureId ?? `${defense.source}-${defense.kind}-${index}`,
                  kind: defense.kind as "fastHealing" | "regeneration",
                  label: defense.label,
                  value: defense.value,
                  condition: defense.condition,
                  source: defense.source,
                }))}
                skillCheckRules={[
                  ...selectedArchetypeSkillCheckRules.map((rule, index) => ({
                    id: rule.sourceFeatureId ?? `${rule.source}-${rule.result}-${index}`,
                    label: rule.label,
                    skills: rule.skills,
                    result: rule.result,
                    allowsStress: rule.allowsStress,
                    trainedOnly: rule.trainedOnly,
                    condition: rule.condition,
                    source: rule.source,
                  })),
                  ...((climbSpeed ?? 0) > 0 ? [{
                    id: "climb-speed",
                    label: "Climb Speed",
                    skills: ["Climb"],
                    result: 10 as const,
                    allowsStress: true,
                    condition: "While climbing",
                    source: "Core Rulebook: Climb",
                  }] : []),
                  ...((swimSpeed ?? 0) > 0 ? [{
                    id: "swim-speed",
                    label: "Swim Speed",
                    skills: ["Swim"],
                    result: 10 as const,
                    allowsStress: true,
                    condition: "While swimming",
                    source: "Core Rulebook: Swim",
                  }] : []),
                ]}
                precisionDamageRules={precisionDamageRules}
                attackVision={attackVisionFeats.length || darkLurkerLevel >= 6 || trueSeeingActive || wavesWaterSight || hasCinderSight ? {
                  feats: attackVisionFeats,
                  precisionThroughTotal: darkLurkerLevel >= 6,
                  blindsightRange: darkLurkerLevel >= 20 ? 30 : undefined,
                  trueSeeingRange: trueSeeingActive ? 120 : undefined,
                  fogSight: wavesWaterSight,
                  cinderSight: hasCinderSight,
                } : undefined}
                elementalExecution={progression.features.some(({ id }) => id === "rogue-planar-sneak-elemental-execution-su-4")
                  ? { allowsImmuneOutsiders: (classLevelMap.rogue ?? 0) >= 8 } : undefined}
                craftingOppositionSchools={craftingOppositionSchools}
                onCurrentHitPointsChange={updateCurrentHitPoints}
                onTemporaryHitPointsChange={setTemporaryHitPoints}
                onNonlethalDamageChange={updateNonlethalDamage}
                onEffectsChange={setActiveEffects}
              />
              {heavensManifestation && <section className="class-options" aria-label="Heavens manifestation">
                <article>
                  <h3>Heavens manifestation</h3>
                  <p>Apply your Wisdom bonus once to each save. You are immune to fear effects and automatically confirm critical threats. You stabilize when you survive damage below 0 HP.</p>
                  <p>After death, return as a star child in three days and mature over the next seven days. Resolve this reincarnation at the table.</p>
                </article>
              </section>}
              {crystalResonanceAvailable && <ReciprocalResonance level={shamanClassLevel} distance={crystalAnimalDistance}
                hasWanderingSpirit={Boolean(selectedShamanSpirits.wandering)} hasSpiritAnimal={hasCrystalAnimal}
                isChosen={Boolean(selectedShamanSpirits.suppressWanderingAbility)} reduction={crystalResonanceDr}
                onChange={(id, value) => setSelectedOptions((current) => ({ ...current, [id]: value }))} />}
              {latentFacets && hasCrystalAnimal && <InvokeLatentFacets stones={crystalStones} embeddedLimit={embeddedStoneLimit}
                animalUnavailable={crystalAnimalUnavailable} sharing={sharesIounStones}
                sharedBenefits={sharedIounStones.map(({ name, iounStone }) => `${name} · ${iounStone.effect}`)}
                onChange={(stones, unavailable) => setSelectedOptions((current) => ({ ...current,
                  [crystalIounStonesId]: JSON.stringify(stones),
                  [crystalAnimalUnavailableId]: unavailable ? "yes" : "",
                }))} />}
              {iounBonuses.regenerationRounds > 0 && <SpindleRecoveryControls recovery={spindleRecovery}
                interval={iounBonuses.regenerationRounds} onAdvance={advanceSpindleRecovery}
                onRegrow={(name, roundsRemaining) => setHitPointState((current) => ({
                  ...current, spindleRecovery: {
                    ...current.spindleRecovery,
                    regrowing: [...(current.spindleRecovery.regrowing ?? []), { name, roundsRemaining }],
                  },
                }))} />}
              {iounStorageStones.length > 0 && <IounSpellStorage stones={iounStorageStones} shares={sharesIounStones}
                animalCanAct={hasCrystalAnimal && !crystalAnimalUnavailable}
                restriction={animistConditions.castingRestriction ?? possessionAttackRestriction}
                longCastRestriction={animistConditions.fullRoundRestriction} onChange={updateStoredIounSpells} onAddEffect={addActiveEffect} />}
              {absorptionStones.length > 0 && <IounAbsorption stones={absorptionStones} shares={sharesIounStones}
                animalCanAct={hasCrystalAnimal && !crystalAnimalUnavailable} effects={activeEffects}
                restriction={animistConditions.actionRestriction ?? possessionAttackRestriction}
                onReady={addActiveEffect}
                onClear={(id) => setActiveEffects((current) => current.filter((effect) => effect.id !== id))}
                onAbsorb={spendIounAbsorption} />}
              {deepShaman && <section className="class-options" aria-label="Deep Shaman water conditions"><article>
                <h3>Deep Shaman water conditions</h3>
                <label>Water conditions<select value={deepEnvironment} disabled={brineDragonActive} onChange={(event) => {
                  const environment = event.target.value;
                  setSelectedOptions((current) => ({ ...current, "shaman-deep-environment": environment }));
                }}>
                  <option value="dry">Out of water</option><option value="surface">In water at the surface</option><option value="submerged">Underwater</option>
                </select></label>
                {shamanClassLevel >= 8 && deepEnvironment !== "dry" && <p>Fluid Mastery grants 30 feet of tremorsense.</p>}
                {deepImpact && <p>Your held weapons gain Impact while underwater.</p>}
              </article></section>}
              {speakerWalk && <SpeakerSpiritWalk level={shamanClassLevel} resource={speakerWalk}
                effects={activeEffects} onEffectsChange={setActiveEffects} />}
              {!spiritWalkActive && <>
                {speakerSpeedOrSlow && <SpeakerSpeedOrSlowTime level={shamanClassLevel} wisdomModifier={combat.abilityModifiers.wisdom}
                  resource={speakerSpeedOrSlow} onAddEffect={addActiveEffect} />}
                {speakerTimeHop && <SpeakerTimeHop resource={speakerTimeHop} />}
                {speakerSight && <SpeakerTimeSight level={shamanClassLevel} resource={speakerSight} effects={activeEffects}
                  onEffectsChange={setActiveEffects} armorClass={combat.armorClass} armorInsight={armorInsightBonus} />}
                {speakerWarrior && <SpeakerSpiritWarrior level={shamanClassLevel} resource={speakerWarrior} effects={activeEffects} onEffectsChange={setActiveEffects} />}
                {speakerCouncil && <SpeakerSacredCouncil resource={speakerCouncil} effects={activeEffects} onEffectsChange={setActiveEffects} />}
                {speakerGlimpse && <SpeakerMomentaryGlimpse resource={speakerGlimpse} effects={activeEffects} onEffectsChange={setActiveEffects} />}
                {speakerWeapon && <SpeakerAncestralWeapon level={shamanClassLevel} resource={speakerWeapon}
                  effects={activeEffects} onEffectsChange={setActiveEffects} />}
                {speakerBlood && <SpeakerBloodOfHeroes level={shamanClassLevel} wisdomModifier={combat.abilityModifiers.wisdom}
                  resource={speakerBlood} effects={activeEffects} onEffectsChange={setActiveEffects} />}
                {speakerTimeFlicker && <SpeakerTimeFlicker level={shamanClassLevel} resource={speakerTimeFlicker}
                  effects={activeEffects} onEffectsChange={setActiveEffects} />}
                {speakerGraveVoice && <SpeakerGraveVoice level={shamanClassLevel} resource={speakerGraveVoice} onAddEffect={addActiveEffect} />}
                {speakerAncestorWisdom && <SpeakerAncestorWisdom level={shamanClassLevel} resource={speakerAncestorWisdom} />}
                {speakerStorm && <SpeakerStormOfSouls level={shamanClassLevel} wisdomModifier={combat.abilityModifiers.wisdom} resource={speakerStorm} />}
                {speakerShield && <SpeakerSpiritShield level={shamanClassLevel} resource={speakerShield}
                  effects={activeEffects} onEffectsChange={setActiveEffects} />}
                {([["phantom", speakerPhantomTouch], ["erase", speakerEraseTime]] as const).map(([revelation, resource]) => resource &&
                  <SpeakerTouchRevelation key={revelation} revelation={revelation} level={shamanClassLevel}
                    wisdomModifier={combat.abilityModifiers.wisdom} resource={resource} onAddEffect={addActiveEffect}
                    touchModifier={speakerTouchModifier} />)}
                {speakerAging && <SpeakerAgingTouch level={shamanClassLevel} resource={speakerAging}
                  touchModifier={speakerTouchModifier}
                  sunderModifier={combat.combatManeuverBonus + (unarmedAttack.maneuverModifier ?? 0) + meleeAttackModifier
                    + maneuverFeatBonus(maneuverFeatIds, "sunder", "improved") + maneuverFeatBonus(maneuverFeatIds, "sunder", "greater")
                    + (maneuverTraining.get("sunder") ?? 0)} />}
              </>}
              {primalBlessingLevel > 0 && <PrimalBlessing level={primalBlessingLevel} effects={activeEffects} onEffectsChange={setActiveEffects} />}
              {([
                { caster: "Shaman", level: shamanClassLevel, casterLevel: spellCasterLevel("shaman", shamanCastingLevel), healing: shamanPassives.healing,
                  slumber: shamanPassives.slumber, modifier: combat.abilityModifiers.wisdom },
                { caster: "Witch", level: witchClassLevel, casterLevel: spellCasterLevel("witch", witchClassLevel), healing: witchHexSelection.includes("hex-healing"),
                  slumber: witchHexSelection.includes("hex-slumber"), modifier: witchHexIntelligence },
              ] as const).map(({ caster, level: hexLevel, casterLevel: hexCasterLevel, healing, slumber, modifier }) =>
                <Fragment key={caster}>
                  {healing && <HealingHex caster={caster} classLevel={hexLevel} casterLevel={hexCasterLevel}
                    effects={activeEffects} restriction={animistConditions.actionRestriction ?? possessionAttackRestriction}
                    onAddEffect={addActiveEffect} onHealSelf={restoreSelfHitPoints} />}
                  {slumber && <SlumberHex caster={caster} level={hexLevel}
                    dc={hexSaveDc(hexLevel, modifier, caster === "Witch" ? invocationBonuses.curiosity : 0)}
                    effects={activeEffects} restriction={animistConditions.actionRestriction ?? possessionAttackRestriction}
                    onEffectsChange={setActiveEffects} />}
                </Fragment>)}
              {(shamanPassives.evilEye || shamanPassives.sustainHex) && <EvilEye caster="Shaman" level={shamanClassLevel}
                abilityModifier={combat.abilityModifiers.wisdom} sustainHex={shamanPassives.sustainHex}
                showCast={shamanPassives.evilEye}
                effects={activeEffects} restriction={animistConditions.actionRestriction ?? possessionAttackRestriction} onEffectsChange={setActiveEffects} />}
              {(witchHexSelection.includes("hex-evil-eye") || witchHexSelection.includes("hex-cackle")) && <EvilEye caster="Witch" level={classLevelMap.witch ?? 0}
                abilityModifier={witchHexIntelligence} sustainHex={witchHexSelection.includes("hex-cackle") ? "Cackle" : undefined}
                showCast={witchHexSelection.includes("hex-evil-eye")}
                effects={activeEffects} restriction={animistConditions.actionRestriction ?? possessionAttackRestriction} onEffectsChange={setActiveEffects} />}
              {(normalShamanHexIds.has("shaman-hex-silkstring-snare") || activeRitualHexId === "shaman-hex-silkstring-snare") &&
                <SilkstringSnare level={shamanClassLevel} wisdomModifier={combat.abilityModifiers.wisdom} effects={activeEffects}
                  restriction={animistConditions.actionRestriction ?? possessionAttackRestriction} onEffectsChange={setActiveEffects} />}
              {(hasWings || wingsPosition || wingsFeatherFall) &&
                <ShamanWings level={shamanClassLevel} improved={improvedWings}
                  used={recordedDailyUses(selectedOptions[shamanWingsMinutesId])} effect={wings} featherFall={wingsFeatherFall}
                  speed={wingFlySpeed} position={wingsPosition}
                  restriction={!hasWings ? "Wings hex unavailable." : animistConditions.actionRestriction ?? possessionAttackRestriction}
                  onGrow={(minutes) => {
                    setSelectedOptions((current) => ({ ...current,
                      [shamanWingsMinutesId]: String(recordedDailyUses(current[shamanWingsMinutesId]) + minutes) }));
                    addActiveEffect({ id: shamanWingsEffectId, name: "Shaman Wings", target: "self", bonus: 0,
                      roundsRemaining: minutes * 10, description: "Your wings are grown and grant a secondary natural attack." });
                  }}
                  onEnd={() => {
                    setActiveEffects((current) => current.filter(({ id }) => id !== shamanWingsEffectId));
                    if (wingsPosition === "airborne" && !flightHexSpeed)
                      setSelectedOptions((current) => ({ ...current, [shamanWingsPositionId]: "falling" }));
                  }}
                  onFeatherFall={() => {
                    setSelectedOptions((current) => ({ ...current, [shamanWingsPositionId]: "falling" }));
                    addActiveEffect({ id: shamanWingsFeatherFallId, name: "Wings Feather Fall", target: "self", bonus: 0,
                      roundsRemaining: spellCasterLevel("shaman", shamanCastingLevel), description: "Descend up to 60 feet per round and land safely." });
                  }}
                  onPosition={(position) => {
                    setSelectedOptions((current) => ({ ...current, [shamanWingsPositionId]: position }));
                    if (!position) setActiveEffects((current) => current.filter(({ id }) => id !== shamanWingsFeatherFallId));
                  }} />}
              {hasShapeshift && <ShamanShapeshift level={shamanClassLevel} ancestries={ancestries}
                used={recordedDailyUses(selectedOptions[shapeshiftMinutesId])} active={activeShapeshift}
                restriction={!shapeshiftAvailable ? "End your other polymorph first." : animistConditions.actionRestriction ?? possessionAttackRestriction}
                onShape={(effect, minutes) => {
                  setSelectedOptions((current) => ({ ...current,
                    [shapeshiftMinutesId]: String(recordedDailyUses(current[shapeshiftMinutesId]) + minutes) }));
                  setActiveEffects((current) => [...current.filter(({ id }) => !id.startsWith(shapeshiftPrefix)), effect]);
                }} onEnd={() => setActiveEffects((current) => current.filter(({ id }) => !id.startsWith(shapeshiftPrefix)))} />}
              {shamanPassives.charm && <CharmHex caster="Shaman" level={shamanClassLevel} minimumRounds={shamanPassives.charmMinimumRounds}
                abilityModifier={combat.abilityModifiers.wisdom} effects={activeEffects}
                restriction={animistConditions.actionRestriction ?? possessionAttackRestriction} onEffectsChange={setActiveEffects} />}
              {witchHexSelection.includes("hex-charm") && <CharmHex caster="Witch" level={classLevelMap.witch ?? 0}
                abilityModifier={witchHexIntelligence} effects={activeEffects}
                restriction={animistConditions.actionRestriction ?? possessionAttackRestriction} onEffectsChange={setActiveEffects} />}
              {([
                { caster: "Shaman", level: shamanClassLevel, modifier: combat.abilityModifiers.wisdom, hexes: [...normalShamanHexIds, activeRitualHexId] },
                { caster: "Oracle", level: oracleClassLevel, modifier: combat.abilityModifiers.charisma, hexes: [guideHex] },
                { caster: "Witch", level: witchClassLevel, modifier: witchHexIntelligence, hexes: mountainWitchHexes ? witchHexSelection : [] },
              ] as const).map(({ caster, level: hexLevel, modifier, hexes }) => hexLevel > 0 &&
                <StoneSpiritHexes key={caster} caster={caster} level={hexLevel} abilityModifier={modifier} hexes={hexes}
                  effects={activeEffects} restriction={animistConditions.actionRestriction ?? possessionAttackRestriction} onEffectsChange={setActiveEffects} />)}
              {progression.features.some(({ id }) => id === seaKnowDirectionId) && <SeaKnowDirection
                restriction={unconsciousFromNonlethal ? "You are unconscious from nonlethal damage." : animistConditions.actionRestriction ?? possessionAttackRestriction} />}
              {progression.features.some(({ id }) => id === gaspingBreathFeatureId) && <GaspingBreathAura
                level={witchClassLevel} options={selectedOptions} onOptions={setSelectedOptions} />}
              {hasSymbiosis && <Symbiosis familiarAvailable={Boolean(symbiosisFamiliar)} melded={meldedFamiliar}
                restriction={unconsciousFromNonlethal ? "You are unconscious from nonlethal damage." : animistConditions.actionRestriction ?? possessionAttackRestriction}
                onMeld={(melded) => setSelectedOptions((options) => ({ ...options, [symbiosisFamiliarKey]: melded ? symbiosisFamiliar ?? "" : "" }))} />}
              {symbiosisKinds.length > 1 && <label>Symbiosis natural attack
                <select value={symbiosisKinds.find((kind) => kind === selectedOptions[symbiosisAttackChoice]) ?? symbiosisKinds[0]}
                  onChange={(event) => {
                    const kind = event.target.value;
                    setSelectedOptions((options) => ({ ...options, [symbiosisAttackChoice]: kind }));
                  }}>{symbiosisKinds.map((kind) => <option key={kind} value={kind}>{kind}</option>)}</select>
              </label>}
              {meldedMovement.fly !== undefined && <SymbiosisFlight level={witchClassLevel} active={activeSymbiosisFlight}
                remaining={Math.max(0, witchClassLevel - symbiosisMinutes)} onStart={() => {
                  if (witchClassLevel >= 11 || symbiosisMinutes >= witchClassLevel || activeSymbiosisFlight) return;
                  setSelectedOptions((options) => ({ ...options, [symbiosisFlightMinutesId]: String(symbiosisMinutes + 1) }));
                  addActiveEffect(symbiosisFlight());
                }} onEnd={() => setActiveEffects((effects) => effects.filter(({ id }) => id !== symbiosisFlightId))} />}
              {meldedFamiliar && witchClassLevel >= 11 && symbiosisFamiliar === "witch-familiar-octopus" && <SymbiosisJet
                used={activeEffects.some(({ id }) => id === symbiosisJetId)}
                restriction={unconsciousFromNonlethal ? "You are unconscious from nonlethal damage."
                  : grappled || pinned ? "End your grapple before jetting." : animistConditions.fullRoundRestriction ?? possessionAttackRestriction}
                onJet={(distance) => addActiveEffect({ id: symbiosisJetId, name: "Symbiosis Jet", target: "self",
                  bonus: 0, roundsRemaining: 1, description: `Jetted ${distance} feet backward underwater this round.` })} />}
              {hasSymbiosis && (witchClassLevel >= 11 || hasSymbiosisPoison(selectedOptions)) && <SymbiosisPoison
                familiar={poisonFamiliar} options={selectedOptions} onOptions={setSelectedOptions} />}
              {!witchPatronSuspension && progression.features.some(({ id }) => id === sharedSubconsciousFeatureId) && <SharedSubconscious
                skills={skillEntries} effects={activeEffects} onEffect={addActiveEffect} options={selectedOptions} onOptions={setSelectedOptions}
                restriction={witchSpellActionRestriction} immediateActionUsed={activeEffects.some(({ id }) => id === ectoplasmicAptitudeEffectId)} />}
              {soulWalkerResource && <SoulWalker resource={soulWalkerResource} effect={soulWalker} restriction={witchSpellActionRestriction}
                onEffect={(effect) => {
                  setGrappleCondition("none");
                  setGrabHold(undefined);
                  addActiveEffect(effect);
                }} onEnd={() => setActiveEffects((current) => current.filter(({ id }) => id !== soulWalkerEffectId))} />}
              {sunderResource && <SunderHope level={witchClassLevel} intelligence={combat.abilityModifiers.intelligence}
                resource={sunderResource} effects={activeEffects} onEffects={setActiveEffects} restriction={witchSpellActionRestriction} />}
              {hagCronyResource && <HagCrony level={witchClassLevel} resource={hagCronyResource} effects={activeEffects}
                onEffects={setActiveEffects} restriction={unconsciousFromNonlethal ? "You are unconscious from nonlethal damage."
                  : animistConditions.fullRoundRestriction ?? possessionAttackRestriction} />}
              {hasFetishMask && <FetishMask key={actionsSession} level={witchClassLevel} status={maskStatus} coins={coins} spells={replacementMaskSpells}
                onStatusChange={(status) => setSelectedOptions((options) => ({ ...options, [fetishMaskStatusKey]: status }))}
                crafting={witchClassLevel >= 5 && <EnchantmentCrafting itemName="fetish mask" resultLabel="Mask crafting result"
                  coins={coins} powers={readCraftedPowers(selectedOptions[maskPowersKey])}
                  spellcraft={skillEntries.find(({ name, effectiveRanks }) => name === "Spellcraft" && effectiveRanks > 0)?.total}
                  onCraft={(payment, power) => {
                    setCoins(payment);
                    if (power) setSelectedOptions((options) => ({ ...options,
                      [maskPowersKey]: JSON.stringify([...readCraftedPowers(options[maskPowersKey]), power]),
                    }));
                  }} />}
                onReplacement={(payment, spellIds) => {
                  setCoins(payment);
                  setKnownPreparedSpellsByClass((current) => ({ ...current, witch: spellIds }));
                  if (classId === "witch") setSelectedSpellIds([]);
                  else if (secondaryCharacterClass?.id === "witch") setSecondarySelectedSpellIds([]);
                  else setExtraSelectedSpellsByClass((current) => ({ ...current, witch: [] }));
                  setSelectedOptions((options) => ({ ...options, [fetishMaskStatusKey]: "stowed", [maskPowersKey]: "" }));
                }} />}
              {scarshieldResource && <Scarshield level={witchClassLevel} resource={scarshieldResource} effect={scarshield}
                onActivate={addActiveEffect} onEnd={() => setActiveEffects((effects) => effects.filter(({ id }) => id !== scarshieldEffectId))}
                restriction={witchSpellActionRestriction} />}
              {invokePatronResource && <InvokePatron level={witchClassLevel} resource={invokePatronResource}
                effect={invocation} actionSpent={activeEffects.some(({ id }) => id === invokePatronActionId)} restriction={witchSpellActionRestriction}
                casters={Object.entries(effectiveSpellcastingLevelMap).filter(([, level]) => level > 0).map(([id, level]) => ({
                  id, level: spellCasterLevel(id, level), name: classes.find((entry) => entry.id === id)?.name ?? id,
                })).filter(({ level }) => level > 0)}
                spellPenetration={2 * (Number(maneuverFeatIds.has("spell-penetration")) + Number(maneuverFeatIds.has("greater-spell-penetration")))}
                onEffect={(effect) => {
                  addActiveEffect(effect);
                  addActiveEffect({ id: invokePatronActionId, name: "Invoke Patron action", target: "self",
                    bonus: 0, roundsRemaining: 1, description: "You spent a swift action on Invoke Patron." });
                }} onEnd={() => setActiveEffects((current) => current.filter((effect) => !isPatronInvocation(effect)))} />}
              {poisonousFamiliar && <VenomSiphoner key={selectedOptions["witch-familiar-1"]}
                familiar={!witchPatronSuspension ? selectedOptions["witch-familiar-1"] : undefined}
                level={witchClassLevel} intelligence={combat.abilityModifiers.intelligence} options={selectedOptions}
                onOptions={setSelectedOptions} effects={activeEffects} onEffects={setActiveEffects} toxicBlood={toxicBlood} />}
              {hasBreathSiphon && <BreathSiphon effects={activeEffects} onEffects={setActiveEffects} />}
              {hasRiverStride && <RiverStride options={selectedOptions} hasFamiliar={riverStrideFamiliar}
                onChoice={(key, value) => setSelectedOptions((options) => ({ ...options, [key]: value }))} />}
              {canPrepareDivinationResults && <PrepareResults level={witchClassLevel} modifier={combat.abilityModifiers.intelligence}
                maximum={divinationResultsCapacity} effects={activeEffects} options={selectedOptions} onOptions={setSelectedOptions}
                restriction={unconsciousFromNonlethal ? "You are unconscious from nonlethal damage." : animistConditions.actionRestriction ?? possessionAttackRestriction} />}
              {hasCityRapport && <AlleyCity options={selectedOptions} onOptionsChange={setSelectedOptions} />}
              {hasHexTrade && <HexTrader level={witchClassLevel} options={selectedOptions} onOptionsChange={setSelectedOptions}
                hexes={witchHexes.filter(({ id }) => knownWitchHexes.includes(id))}
                restriction={unconsciousFromNonlethal ? "You are unconscious from nonlethal damage." : animistConditions.fullRoundRestriction ?? possessionAttackRestriction} />}
              {hasCoralImmovability && <CoralImmovability level={witchClassLevel} active={coralImmovability}
                onEffectsChange={setActiveEffects}
                restriction={unconsciousFromNonlethal ? "You are unconscious from nonlethal damage." : animistConditions.actionRestriction ?? possessionAttackRestriction} />}
              {hasDimensionalCommune && <DimensionalCommune level={witchClassLevel} effects={activeEffects}
                familiar={progression.features.some(({ id }) => id === "witch-familiar-1") ? companionDescriptors.find(({ id }) => id === "witch-familiar")?.label : undefined}
                intelligence={combat.abilityModifiers.intelligence} onEffectsChange={setActiveEffects}
                restriction={unconsciousFromNonlethal ? "You are unconscious from nonlethal damage." : animistConditions.actionRestriction ?? possessionAttackRestriction} />}
              {hasGhostwalk && <Ghostwalk casterLevel={spellCasterLevel("witch", witchClassLevel)} effects={activeEffects}
                restriction={animistConditions.actionRestriction ?? possessionAttackRestriction} onEffectsChange={setActiveEffects} />}
              {hasFogOfWar && <FogOfWar casterLevel={spellCasterLevel("witch", witchClassLevel)} effects={activeEffects}
                restriction={animistConditions.actionRestriction ?? possessionAttackRestriction} onEffectsChange={setActiveEffects} />}
              {hasVeilDelivery && <VeilTouchDelivery charge={heldVeilCharge}
                attackModifier={rangedTouchModifier}
                restriction={animistConditions.actionRestriction ?? animistConditions.fullRoundRestriction ?? possessionAttackRestriction}
                onRelease={() => setActiveEffects((effects) => effects.filter(({ id }) => id !== veilChargeId))} />}
              {hasDeadlyDealer && <DeadlyDealer casterLevel={spellCasterLevel("witch", witchClassLevel)} attackModifier={rangedTouchModifier}
                damageModifier={combat.abilityModifiers.strength + selectedArchetypeCombatBonuses.damageRolls} size={combatSize}
                returns={hasCardDelivery} missing={missingDeckCards} charge={hasCardDelivery ? heldCardCharge : undefined} effects={activeEffects}
                restriction={animistConditions.actionRestriction ?? possessionAttackRestriction} onEffectsChange={setActiveEffects}
                onLoseCard={() => setSelectedOptions((options) => ({
                  ...options, [deckMissingCardsId]: String(Math.min(deckCardCount, (Number(options[deckMissingCardsId]) || 0) + 1)),
                }))}
                onDischarge={() => setActiveEffects((effects) => effects.filter(({ id }) => id !== cardChargeId))} />}
              {shamanPassives.misfortune && <MisfortuneHex caster="Shaman" level={shamanClassLevel}
                abilityModifier={combat.abilityModifiers.wisdom}
                effects={activeEffects} restriction={animistConditions.actionRestriction ?? possessionAttackRestriction} onEffectsChange={setActiveEffects} />}
              {shamanPassives.fortune && <FortuneHex caster="Shaman" level={shamanClassLevel}
                effects={activeEffects} restriction={animistConditions.actionRestriction ?? possessionAttackRestriction} onEffectsChange={setActiveEffects} />}
              {shamanPassives.draconicResilience && <DraconicResilience level={shamanClassLevel}
                effects={activeEffects} restriction={animistConditions.actionRestriction ?? possessionAttackRestriction} onEffectsChange={setActiveEffects} />}
              {shamanPassives.fury && <FuryHex level={shamanClassLevel} wisdomModifier={combat.abilityModifiers.wisdom}
                effects={activeEffects} restriction={animistConditions.actionRestriction ?? possessionAttackRestriction} onEffectsChange={setActiveEffects} />}
              {witchHexSelection.includes("hex-fortune") && <FortuneHex caster="Witch" level={classLevelMap.witch ?? 0}
                effects={activeEffects} restriction={animistConditions.actionRestriction ?? possessionAttackRestriction} onEffectsChange={setActiveEffects} />}
              {nailsHex && <NailsHex trimmed={nailsTrimmed}
                restriction={animistConditions.actionRestriction ?? possessionAttackRestriction} onTrim={addActiveEffect} />}
              {([
                { caster: "Shaman", available: shamanHair, effect: activeShamanHair, other: activeWitchHair, level: shamanClassLevel, strength: combatAbilities.wisdom },
                { caster: "Witch", available: witchHair, effect: activeWitchHair, other: activeShamanHair, level: witchClassLevel, strength: combatAbilities.intelligence + fierceIntelligence },
              ] as const).map(({ caster, available, effect, other, level: hexLevel, strength }) => available &&
                <PrehensileHairHex key={caster} caster={caster} level={hexLevel} strength={strength}
                  used={recordedDailyUses(selectedOptions[prehensileHairMinutesId(caster)])} effect={effect}
                  restriction={animistConditions.actionRestriction ?? possessionAttackRestriction ?? (other ? "Your hair is already extended." : undefined)}
                  onUse={(next, minutes) => {
                    const usedId = prehensileHairMinutesId(caster);
                    setSelectedOptions((current) => ({ ...current, [usedId]: String(recordedDailyUses(current[usedId]) + minutes) }));
                    addActiveEffect(next);
                  }} onEnd={() => setActiveEffects((current) => current.filter(({ id }) => id !== prehensileHairEffectId(caster)))} />)}

              {([
                { caster: "Shaman", available: normalShamanHexIds.has("hex-protective-luck"), level: shamanClassLevel },
                { caster: "Witch", available: witchHexSelection.includes("hex-protective-luck"), level: witchClassLevel },
              ] as const).map(({ caster, available, level: hexLevel }) => available && <ProtectiveLuckHex key={caster}
                caster={caster} level={hexLevel} characterName={name} effects={activeEffects}
                restriction={animistConditions.actionRestriction ?? possessionAttackRestriction} onEffectsChange={setActiveEffects} />)}
              {([
                { caster: "Shaman", available: normalShamanHexIds.has("hex-no-place-like-home"), level: shamanClassLevel, modifier: combat.abilityModifiers.wisdom },
                { caster: "Witch", available: witchHexSelection.includes("hex-no-place-like-home"), level: witchClassLevel, modifier: witchHexIntelligence },
              ] as const).map(({ caster, available, level: hexLevel, modifier }) => available && <NoPlaceLikeHomeHex key={caster}
                caster={caster} level={hexLevel} abilityModifier={modifier} effects={activeEffects}
                restriction={animistConditions.actionRestriction ?? possessionAttackRestriction} onEffectsChange={setActiveEffects} />)}
              {([
                { caster: "Shaman", available: normalShamanHexIds.has("hex-summers-heat"), level: shamanClassLevel, modifier: combat.abilityModifiers.wisdom },
                { caster: "Witch", available: witchHexSelection.includes("hex-summers-heat"), level: witchClassLevel, modifier: witchHexIntelligence },
              ] as const).map(({ caster, available, level: hexLevel, modifier }) => available && <SummersHeatHex key={caster}
                caster={caster} level={hexLevel} abilityModifier={modifier} effects={activeEffects}
                restriction={animistConditions.actionRestriction ?? possessionAttackRestriction} onEffectsChange={setActiveEffects} />)}
              {activeTab === "actions" && <>{conduitSurge?.panel}{conduitSurge?.feedback}{jinxEating?.panel}</>}
              {witchHexSelection.includes("witch-winter-frostfoot") && <Frostfoot casterLevel={spellCasterLevel("witch", witchClassLevel)}
                landSpeed={landSpeed.speed} effects={activeEffects} restriction={unconsciousFromNonlethal
                  ? "You are unconscious from nonlethal damage." : animistConditions.actionRestriction ?? possessionAttackRestriction}
                onEffects={setActiveEffects} />}
              {progression.features.some(({ id }) => id === "witch-rhetorician-debater-ex-1") && <Rhetorician
                publicSpeakerBonus={Math.max(0, witchClassLevel + combat.abilityModifiers.intelligence)}
                diplomacy={skillEntries.find(({ name }) => name === "Diplomacy")?.total ?? combat.abilityModifiers.charisma}
                effects={activeEffects} restriction={unconsciousFromNonlethal ? "You are unconscious from nonlethal damage."
                  : animistConditions.actionRestriction ?? possessionAttackRestriction}
                onEffects={setActiveEffects} />}
              {witchCovenant && <CovenantAlly level={witchClassLevel} casterLevel={spellCasterLevel("witch", witchClassLevel)}
                intelligence={combat.abilityModifiers.intelligence} resource={witchCovenant}
                choices={selectedOptions} effects={activeEffects} restriction={unconsciousFromNonlethal
                  ? "You are unconscious from nonlethal damage." : animistConditions.actionRestriction ?? possessionAttackRestriction}
                onChoices={setSelectedOptions} onEffects={setActiveEffects} />}
              {hasHerbLore && <HerbLore level={witchClassLevel} capacity={herbalRemedyCapacity} characterName={name}
                options={selectedOptions} practice={skillEntries.find(({ name }) => name === herbalistSkill)}
                effects={activeEffects} restriction={unconsciousFromNonlethal ? "You are unconscious from nonlethal damage."
                  : animistConditions.actionRestriction ?? possessionAttackRestriction}
                onOptions={setSelectedOptions} onEffects={setActiveEffects} />}
              {progression.features.some(({ id }) => id === "witch-hedge-witch-empathic-healing-su-8") && <EmpathicHealing effects={activeEffects} immuneConditions={rageConditionImmunities}
                diseaseImmune={selectedArchetypeDefenses.some(({ kind, qualifier }) => kind === "immunity" && /\bdisease\b/i.test(qualifier))}
                poisonImmune={selectedArchetypeDefenses.some(({ kind, qualifier }) => kind === "immunity" && /\bpoison\b/i.test(qualifier))}
                restriction={animistConditions.actionRestriction ?? possessionAttackRestriction} longRestriction={animistConditions.fullRoundRestriction}
                onEffectsChange={setActiveEffects} onDamage={(amount) => updateCurrentHitPoints((hp) => hp - amount, "damage")} />}
              {witchHexSelection.includes("major-hex-major-healing") && <HealingHex caster="Witch" major classLevel={witchClassLevel}
                casterLevel={spellCasterLevel("witch", witchClassLevel)} effects={activeEffects}
                restriction={animistConditions.actionRestriction ?? possessionAttackRestriction}
                onAddEffect={addActiveEffect} onHealSelf={restoreSelfHitPoints} />}
              {([
                { caster: "Shaman", available: normalShamanHexIds.has("hex-disguise"), level: shamanClassLevel, modifier: combat.abilityModifiers.wisdom },
                { caster: "Witch", available: witchHexSelection.includes("hex-disguise"), level: witchClassLevel, modifier: witchHexIntelligence },
              ] as const).map(({ caster, available, level: hexLevel, modifier }) => {
                const effect = activeEffects.find(({ id }) => id === disguiseEffectId(caster));
                return (available || effect) && <DisguiseHex key={caster} caster={caster} level={hexLevel} abilityModifier={modifier}
                  used={recordedDailyUses(selectedOptions[disguiseHoursId(caster)])} effect={effect}
                  restriction={!available ? "Disguise hex unavailable." : animistConditions.actionRestriction ?? possessionAttackRestriction}
                  onUse={(next, hours) => {
                    const usedId = disguiseHoursId(caster);
                    setSelectedOptions((current) => ({ ...current, [usedId]: String(recordedDailyUses(current[usedId]) + hours) }));
                    addActiveEffect(next);
                  }} onEnd={() => setActiveEffects((current) => current.filter(({ id }) => id !== disguiseEffectId(caster)))} />;
              })}
              {([
                { caster: "Shaman", available: normalShamanHexIds.has("hex-blight"), level: shamanClassLevel, modifier: combat.abilityModifiers.wisdom },
                { caster: "Witch", available: witchHexSelection.includes("hex-blight"), level: witchClassLevel, modifier: witchHexIntelligence },
              ] as const).map(({ caster, available, level: hexLevel, modifier }) =>
                (available || activeBlight(activeEffects, caster)) && <BlightHex key={caster} caster={caster} level={hexLevel}
                  abilityModifier={modifier} touchModifier={speakerTouchModifier} effects={activeEffects}
                  restriction={!available ? "Blight hex unavailable." : animistConditions.actionRestriction ?? possessionAttackRestriction}
                  longActionRestriction={animistConditions.fullRoundRestriction} onEffectsChange={setActiveEffects} />)}
              {witchHexSelection.includes("major-hex-hoarfrost") && <HoarfrostHex level={witchClassLevel}
                intelligenceModifier={witchHexIntelligence} effects={activeEffects}
                restriction={animistConditions.actionRestriction ?? possessionAttackRestriction} onEffectsChange={setActiveEffects} />}
              {witchHexSelection.includes("grand-hex-eternal-slumber") && <EternalSlumberHex level={witchClassLevel}
                intelligenceModifier={witchHexIntelligence} touchModifier={speakerTouchModifier} effects={activeEffects}
                restriction={animistConditions.actionRestriction ?? possessionAttackRestriction} onEffectsChange={setActiveEffects} />}
              {witchHexSelection.includes("grand-hex-forced-reincarnation") && <ForcedReincarnationHex level={witchClassLevel}
                intelligenceModifier={witchHexIntelligence} effects={activeEffects}
                restriction={animistConditions.actionRestriction ?? possessionAttackRestriction} onEffectsChange={setActiveEffects} />}
              {witchHexSelection.includes("grand-hex-dire-prophecy") && <DireProphecy level={witchClassLevel}
                casterLevel={spellCasterLevel("witch", witchClassLevel)} intelligenceModifier={witchHexIntelligence}
                effects={activeEffects} restriction={animistConditions.actionRestriction ?? possessionAttackRestriction}
                onEffectsChange={setActiveEffects} />}
              {witchHexSelection.includes("grand-hex-curse-nonviolence") && <CurseNonviolenceHex level={witchClassLevel}
                intelligenceModifier={witchHexIntelligence} effects={activeEffects}
                restriction={animistConditions.actionRestriction ?? possessionAttackRestriction} onEffectsChange={setActiveEffects} />}
              {(["abominate", "animal-servant"] as const).map((mode) => witchHexSelection.includes(`grand-hex-${mode}`) &&
                <HostilePolymorphHex key={mode} mode={mode} level={witchClassLevel} casterLevel={spellCasterLevel("witch", witchClassLevel)}
                  intelligenceModifier={witchHexIntelligence} effects={activeEffects}
                  restriction={animistConditions.actionRestriction ?? possessionAttackRestriction} onEffectsChange={setActiveEffects} />)}
              {witchHexSelection.includes("grand-hex-lay-to-rest") && <LayToRestHex level={witchClassLevel}
                casterLevel={spellCasterLevel("witch", witchClassLevel)} intelligenceModifier={witchHexIntelligence}
                effects={activeEffects} restriction={animistConditions.actionRestriction ?? possessionAttackRestriction}
                onEffectsChange={setActiveEffects} />}
              {witchHexSelection.includes("grand-hex-death-curse") && <DeathCurseHex level={witchClassLevel}
                intelligenceModifier={witchHexIntelligence} effects={activeEffects}
                restriction={animistConditions.actionRestriction ?? possessionAttackRestriction} onEffectsChange={setActiveEffects} />}
              {witchHexSelection.includes("grand-hex-death-interrupted") && <DeathInterruptedHex level={witchClassLevel}
                casterLevel={spellCasterLevel("witch", witchClassLevel)} familiarName={companionDescriptors.find(({ id }) => id === "witch-familiar")?.label}
                effects={activeEffects} restriction={animistConditions.actionRestriction ?? possessionAttackRestriction}
                onEffectsChange={setActiveEffects} />}
              {witchHexSelection.includes("grand-hex-summon-spirit") && <SummonSpiritHex
                casterLevel={spellCasterLevel("witch", witchClassLevel)} characterLevel={level} effects={activeEffects}
                restriction={animistConditions.actionRestriction ?? possessionAttackRestriction}
                longActionRestriction={animistConditions.fullRoundRestriction} onEffectsChange={setActiveEffects} />}
              {witchHexSelection.includes("grand-hex-witchs-hut") && <WitchHutHex level={witchClassLevel}
                intelligenceModifier={witchHexIntelligence} perception={skillEntries.find(({ name }) => name === "Perception")?.total ?? combat.abilityModifiers.wisdom}
                effects={activeEffects} restriction={animistConditions.actionRestriction ?? possessionAttackRestriction}
                onEffectsChange={setActiveEffects} />}
              {witchHexSelection.includes("grand-hex-natural-disaster") && <NaturalDisasterHex level={witchClassLevel}
                casterLevel={spellCasterLevel("witch", witchClassLevel)} intelligenceModifier={witchHexIntelligence} effects={activeEffects}
                restriction={animistConditions.actionRestriction ?? possessionAttackRestriction} onEffectsChange={setActiveEffects} />}
              {witchHexSelection.includes("grand-hex-life-giver") && <LifeGiverHex casterLevel={spellCasterLevel("witch", witchClassLevel)}
                use={activeEffects.find(({ id }) => id === lifeGiverUseId)}
                restriction={animistConditions.actionRestriction ?? animistConditions.fullRoundRestriction ?? possessionAttackRestriction} onUse={addActiveEffect} />}
              {([
                { caster: "Witch", available: witchCoven, level: spellCasterLevel("witch", witchClassLevel) },
                { caster: "Shaman", available: shamanCoven, level: spellCasterLevel("shaman", shamanCastingLevel) },
              ] as const).map(({ caster, available, level: casterLevel }) => available && <CovenHex key={caster}
                caster={caster} casterLevel={casterLevel} characterName={name} effects={activeEffects} aidBlocked={aidBlockedByPatron}
                restriction={animistConditions.actionRestriction ?? possessionAttackRestriction} onEffectsChange={setActiveEffects} />)}
              {specificPatron && <SpecificPatronPlay key={specificPatron.id} patron={specificPatron} choices={selectedOptions}
                effects={activeEffects} saves={combat.saves} suspension={witchPatronSuspension}
                onChoicesChange={setSelectedOptions} onEffectsChange={setActiveEffects} />}
              {witchHexSelection.includes("hex-feral-speech") && <FeralSpeechHex level={witchClassLevel}
                casterLevel={spellCasterLevel("witch", witchClassLevel)} effect={activeEffects.find(({ id }) => id === feralSpeechId)}
                restriction={animistConditions.actionRestriction ?? possessionAttackRestriction} onEffectsChange={setActiveEffects} />}
              {witchHexSelection.includes("hex-scar") && <ScarHex level={witchClassLevel}
                intelligenceModifier={witchHexIntelligence} touchModifier={speakerTouchModifier} effects={activeEffects}
                restriction={animistConditions.actionRestriction ?? possessionAttackRestriction} onEffectsChange={setActiveEffects} />}
              {witchHexSelection.includes("hex-unnerve-beasts") && <UnnerveBeastsHex level={witchClassLevel}
                intelligenceModifier={witchHexIntelligence} effects={activeEffects}
                restriction={animistConditions.actionRestriction ?? possessionAttackRestriction} onEffectsChange={setActiveEffects} />}
              {hagboundArchetype && level >= 4 && <VainGlamour level={level} charismaModifier={combat.abilityModifiers.charisma}
                ancestries={ancestries} effect={vainGlamourEffect}
                restriction={animistConditions.actionRestriction ?? possessionAttackRestriction}
                onUse={(effect) => setActiveEffects((current) => [...current.filter((entry) => !isVainGlamour(entry)), effect].slice(-20))}
                onEnd={() => setActiveEffects((current) => current.filter((entry) => !isVainGlamour(entry)))} />}
              {hagboundArchetype && level >= 10 && <VileCurse casterLevel={level} charismaModifier={combat.abilityModifiers.charisma}
                touchModifier={speakerTouchModifier} effects={activeEffects}
                restriction={animistConditions.actionRestriction ?? possessionAttackRestriction} onEffectsChange={setActiveEffects} />}
              {hagboundArchetype && <section className="class-options" aria-label="Witch Hagbound">
                <article>
                  <h3>Hagbound</h3>
                  {hagboundStrength > 0 && <p>Hunched Muscle grants +{hagboundStrength} size bonus to Strength.</p>}
                  {hagboundTransformed && <HagboundCoven characterName={name} membership={hagboundCoven}
                    onJoin={(effect) => setActiveEffects((current) => [...current.filter(({ id }) => id !== hagboundCovenId), effect].slice(-20))}
                    onLeave={() => setActiveEffects((current) => current.filter(({ id }) => id !== hagboundCovenId))} />}
                  <button type="button" onClick={() => {
                    const remaining = primaryArchetypeIds.filter((id) => id !== hagboundArchetype.id);
                    setArchetypeId(remaining[0] ?? "");
                    setArchetypeStacksByClass((current) => ({ ...current, [classId]: remaining }));
                  }}>Record release from the hag</button>
                </article>
              </section>}
              {witchHexSelection.includes("major-hex-hags-eye") && <HagsEyeHex level={witchClassLevel} coven={witchCoven}
                used={recordedDailyUses(selectedOptions[hagsEyeMinutesUsedId])} effect={activeEffects.find(({ id }) => id === hagsEyeId)}
                restriction={animistConditions.actionRestriction ?? possessionAttackRestriction}
                onEffectsChange={setActiveEffects} onCreate={(effect, minutes) => {
                  setSelectedOptions((current) => ({ ...current, [hagsEyeMinutesUsedId]: String(recordedDailyUses(current[hagsEyeMinutesUsedId]) + minutes) }));
                  addActiveEffect(effect);
                }} />}
              {witchHexSelection.includes("major-hex-retribution") && <RetributionHex level={witchClassLevel}
                intelligenceModifier={witchHexIntelligence} effects={activeEffects}
                restriction={animistConditions.actionRestriction ?? possessionAttackRestriction} onEffectsChange={setActiveEffects} />}
              {witchHexSelection.includes("major-hex-vision") && <WitchVisionHex level={witchClassLevel} characterName={name}
                intelligenceModifier={witchHexIntelligence} effects={activeEffects}
                restriction={animistConditions.actionRestriction ?? animistConditions.fullRoundRestriction ?? possessionAttackRestriction}
                onEffectsChange={setActiveEffects} />}
              {witchHexSelection.includes("major-hex-weather-control") && <WeatherControlHex effects={activeEffects}
                restriction={animistConditions.actionRestriction ?? possessionAttackRestriction}
                ceremonyRestriction={animistConditions.fullRoundRestriction} onEffectsChange={setActiveEffects} />}
              {witchHexSelection.includes("major-hex-nightmares") && <NightmaresHex level={witchClassLevel}
                intelligenceModifier={witchHexIntelligence} effects={activeEffects}
                restriction={animistConditions.actionRestriction ?? possessionAttackRestriction} onEffectsChange={setActiveEffects} />}
              {witchHexSelection.includes("major-hex-waxen-image") && <WaxenImageHex level={witchClassLevel}
                intelligenceModifier={witchHexIntelligence} effects={activeEffects}
                restriction={animistConditions.actionRestriction ?? possessionAttackRestriction}
                creationRestriction={animistConditions.fullRoundRestriction} onEffectsChange={setActiveEffects} />}
              {witchHexSelection.includes("major-hex-agony") && <AgonyHex level={witchClassLevel}
                intelligenceModifier={witchHexIntelligence} effects={activeEffects}
                restriction={animistConditions.actionRestriction ?? possessionAttackRestriction} onEffectsChange={setActiveEffects} />}
              {witchHexSelection.includes("hex-misfortune") && <MisfortuneHex caster="Witch" level={classLevelMap.witch ?? 0}
                abilityModifier={witchHexIntelligence}
                effects={activeEffects} restriction={animistConditions.actionRestriction ?? possessionAttackRestriction} onEffectsChange={setActiveEffects} />}
              {([
                { caster: "Shaman", available: shamanPassives.tongues, level: shamanClassLevel,
                  usedId: unswornTonguesUsedId, effectId: unswornTonguesEffectId },
                { caster: "Witch", available: witchHexSelection.includes("hex-tongues"), level: classLevelMap.witch ?? 0,
                  usedId: witchTonguesUsedId, effectId: witchTonguesEffectId },
              ] as const).map(({ caster, available, level: hexLevel, usedId, effectId }) => available &&
                <TonguesHex key={caster} caster={caster} level={hexLevel}
                  used={Math.max(0, Number.parseInt(selectedOptions[usedId] ?? "", 10) || 0)}
                  restriction={animistConditions.actionRestriction ?? possessionAttackRestriction}
                  effect={activeEffects.find(({ id }) => id === effectId)}
                  onUse={(used, effect) => {
                    setSelectedOptions((current) => ({ ...current, [usedId]: String(used) }));
                    addActiveEffect(effect);
                  }} onEnd={() => setActiveEffects((current) => current.filter(({ id }) => id !== effectId))} />)}
              {([
                { caster: "Shaman", available: shamanPassives.flight, level: shamanClassLevel, casterLevel: spellCasterLevel("shaman", shamanCastingLevel) },
                { caster: "Witch", available: witchFlight, level: witchClassLevel, casterLevel: spellCasterLevel("witch", witchClassLevel) },
              ] as const).map(({ caster, available, level: hexLevel, casterLevel: hexCasterLevel }) => available &&
                <FlightHex key={caster} caster={caster} level={hexLevel} casterLevel={hexCasterLevel}
                  effects={activeEffects} flySpeed={flightHexSpeed} restriction={animistConditions.actionRestriction ?? possessionAttackRestriction}
                  levitateUsed={selectedOptions[flightHexIds[caster].levitateUsed] === "yes"}
                  minutesUsed={Math.max(0, Number.parseInt(selectedOptions[flightHexIds[caster].minutesUsed] ?? "", 10) || 0)}
                  onActivate={(effect, use) => {
                    if (use) setSelectedOptions((current) => ({ ...current, [use.id]: use.value }));
                    addActiveEffect(effect);
                  }} onEnd={(id) => setActiveEffects((current) => current.filter((effect) => effect.id !== id))} />)}
              {([
                { caster: "Shaman", prepared: shamanPassives.ward, level: shamanClassLevel, id: unswornWardRecipientId },
                { caster: "Witch", prepared: witchHexSelection.includes("hex-ward"), level: classLevelMap.witch ?? 0,
                  id: witchWardRecipientId },
              ] as const).map(({ caster, prepared, level: hexLevel, id }) =>
                hexLevel > 0 && (prepared || selectedOptions[id]) &&
                <WardHex key={caster} caster={caster} level={hexLevel} prepared={prepared} casterName={name}
                  recipient={selectedOptions[id] ?? ""} restriction={animistConditions.actionRestriction ?? possessionAttackRestriction}
                  onChange={(recipient) => setSelectedOptions((current) => ({ ...current, [id]: recipient }))} />)}
              {spiritTouches.map((power) => {
                const usedId = spiritTouchUsedPrefix + power.key;
                const used = Math.max(0, Number.parseInt(selectedOptions[usedId] ?? "", 10) || 0);
                return <SpiritTouchControls key={power.key} power={power} used={used}
                  touchModifier={speakerTouchModifier}
                  confirmsCriticals={heavensManifestation}
                  onUse={() => setSelectedOptions((current) => ({ ...current, [usedId]: String(used + 1) }))} />;
              })}
              {greaterSpirits.powers.map((power) => <SpiritBurstControls key={power.key}
                power={power}
                effects={activeEffects}
                selections={selectedOptions}
                onSpend={(id, value) => setSelectedOptions((current) => ({ ...current, [id]: value }))}
                onAddEffect={addActiveEffect}
              />)}
              {progression.features.some(({ id }) => id === "shaman-witch-doctor-countering-hex-su-10") && <WitchDoctorCounteringHex
                shamanLevel={shamanClassLevel} effects={activeEffects} onEffectsChange={setActiveEffects} />}
              {progression.features.some(({ id }) => id === "shaman-visionary-discern-magical-expertise-ex-4") && <VisionaryExpertise
                shamanLevel={shamanClassLevel} wisdomModifier={combat.abilityModifiers.wisdom} effects={activeEffects} onEffectsChange={setActiveEffects} />}
              {progression.features.some(({ id }) => id === "shaman-possessed-shaman-crowded-vessel-su-2") && <CrowdedVessel
                effects={activeEffects} saveModifiers={combat.saves} onEffectsChange={setActiveEffects} />}
              {greentongueSpeak && greentongueSuggest && <Greentongue casterLevel={shamanClassLevel + casterLevelBonus} charismaModifier={combat.abilityModifiers.charisma}
                speak={greentongueSpeak} suggestion={greentongueSuggest} effects={activeEffects} onEffectsChange={setActiveEffects} />}
              {flowerMinutes && <FlowersForm level={shamanClassLevel} resource={flowerMinutes} effects={activeEffects}
                otherFormActive={felineFormActive || brineDragonActive || Boolean(activeShapeshift)} onEffectsChange={setActiveEffects} />}
              {brineDragonHours && <BrineDragonForm level={brineDragonLevel} active={brineDragon} resource={brineDragonHours}
                unavailable={felineFormActive || flowerFormActive || Boolean(activeShapeshift) || immobilizedOrHelpless || pinned}
                submerged={deepSubmerged} onEffectsChange={setActiveEffects}
                onEnvironmentChange={(mode) => setSelectedOptions((current) => ({
                  ...current, "shaman-deep-environment": mode === "submerged" ? "submerged" : "dry",
                }))} />}
              {brineDragon && <BrineDragonBreath key={brineDragon.size} size={brineDragon.size} wisdomModifier={combat.abilityModifiers.wisdom}
                used={Math.max(0, Number.parseInt(selectedOptions[brineBreathUsedId] ?? "", 10) || 0)}
                cooldown={activeEffects.find(({ id }) => id === brineBreathCooldownId)?.roundsRemaining ?? 0}
                unavailable={immobilizedOrHelpless} onBreath={(wait) => {
                  setSelectedOptions((current) => ({ ...current, [brineBreathUsedId]: String((Number(current[brineBreathUsedId]) || 0) + 1) }));
                  if (wait) addActiveEffect({ id: brineBreathCooldownId, name: "Brine Dragon Breath cooldown",
                    target: "self", bonus: 0, roundsRemaining: wait, description: "Rounds until you can breathe acid again." });
                }} />}
              {brineDragon?.size === "huge" && <BrineFrightfulPresence hitDice={level} wisdomModifier={combat.abilityModifiers.wisdom}
                effects={activeEffects} onEffectsChange={setActiveEffects} />}
              {animistConditions.frightened && <p role="status">While frightened, flee from the source of fear if you can.</p>}
              {animistWrangle && <WrangleCondition level={shamanClassLevel} restriction={animistConditions.actionRestriction} immuneConditions={rageConditionImmunities}
                adjustSelfDuration={(condition, rounds) => scarredToleranceConditions(scarredRagerLevel).includes(condition)
                  ? shortenScarredDuration(rounds) : rounds}
                diplomacy={skillEntries.find(({ name }) => name === "Diplomacy")?.total ?? 0}
                resource={animistWrangle} effects={activeEffects} onEffectsChange={setActiveEffects} />}
              {serendipityFortune && <LuckFortune resource={serendipityFortune} />}
              {effectiveSelectedOptionIds.includes("shaman-serendipity-hex-misfortune") && <LuckMisfortune
                effects={activeEffects} onEffectsChange={setActiveEffects} />}
              {serendipityTweak && <TweakTheOdds level={shamanClassLevel} resource={serendipityTweak} />}
              {serendipityChannel && <ChannelLuck level={shamanClassLevel} charismaModifier={combat.abilityModifiers.charisma}
                alignment={alignment} polarity={selectedOptions["shaman-serendipity-channel-polarity"]}
                selective={maneuverFeatIds.has("selective-channeling") && abilities.charisma >= 13}
                resource={serendipityChannel} effects={activeEffects} onEffectsChange={setActiveEffects}
                onPolarityChange={(polarity) => setSelectedOptions((current) => ({ ...current, "shaman-serendipity-channel-polarity": polarity }))} />}
              {benefactorBoon && <BoonReservoir level={shamanClassLevel} resource={benefactorBoon}
                hexIds={effectiveSelectedOptionIds} effects={activeEffects} onEffectsChange={setActiveEffects} />}
              {effectiveSelectedOptionIds.includes("shaman-benefactor-hex-suppress-curse") && <SuppressCurse
                level={shamanClassLevel} onEffectsChange={setActiveEffects} />}
              {benefactorEthos && <BenefactorCurseDevice spells={benefactorCurseSpells}
                skill={skillEntries.find(({ name }) => name === "Use Magic Device")} abilities={abilities}
                effects={activeEffects} gearMelded={gearMelded} onEffectsChange={setActiveEffects} />}
              {deepHeart && <DeepHeart level={shamanClassLevel} fortitude={combat.saves.fortitude}
                exposure={selectedOptions["shaman-deep-pressure-exposure"]}
                onExposureChange={(exposure) => setSelectedOptions((current) => ({ ...current, "shaman-deep-pressure-exposure": exposure }))} />}
              {effectiveSelectedOptionIds.includes("shaman-deep-hex-buoyancy-control") && <BuoyancyControl
                neutral={selectedOptions["shaman-deep-neutral-buoyancy"] !== "suspended"}
                effects={activeEffects} onEffectsChange={setActiveEffects}
                onNeutralChange={(neutral) => setSelectedOptions((current) => ({
                  ...current, "shaman-deep-neutral-buoyancy": neutral ? "maintained" : "suspended",
                }))} />}
              {wavesHexSources.map(({ caster, level: hexLevel, deep, hexes, ability }) => <Fragment key={caster}>
                {hexes.includes("shaman-spirit-hex-beckoning-chill") && <BeckoningChill caster={caster} deep={deep}
                  effects={activeEffects} onEffectsChange={setActiveEffects} restriction={animistConditions.actionRestriction ?? possessionAttackRestriction} />}
                {hexes.includes("shaman-spirit-hex-mists-shroud") && <MistShroud caster={caster} level={hexLevel}
                  effects={activeEffects} onEffectsChange={setActiveEffects} restriction={animistConditions.actionRestriction ?? possessionAttackRestriction} />}
                {hexes.includes(waterSightHexId) && <WaterSight caster={caster} level={hexLevel}
                  modifier={caster === "Witch" ? witchHexIntelligence : combat.abilityModifiers[ability]}
                  effects={activeEffects} onEffectsChange={setActiveEffects} restriction={animistConditions.actionRestriction ?? possessionAttackRestriction} />}
              </Fragment>)}
              {progression.features.some(({ id }) => id === "shaman-animist-exorcism-su-8") && <AnimistExorcism
                restriction={animistConditions.fullRoundRestriction}
                level={shamanClassLevel} wisdomModifier={combat.abilityModifiers.wisdom} effects={activeEffects} onEffectsChange={setActiveEffects} />}
              {communitySpiritResource && <CommunityGuardianControls
                oracleLevel={classLevelMap.oracle ?? 0}
                charismaModifier={combat.abilityModifiers.charisma}
                spirit={communitySpiritResource}
                radiance={communityRadianceResource}
                selections={selectedOptions}
                effects={activeEffects}
                onSelectionChange={(id, value) => setSelectedOptions((current) => ({ ...current, [id]: value }))}
                onAddEffect={addActiveEffect}
              />}
              {ancestrySpellLikeAbilities.length > 0 && <RacialSpellLikePanel
                abilities={ancestrySpellLikeAbilities}
                used={racialSpellLikeUses}
                onSpend={(id, amount = 1) => setRacialSpellLikeUses((current) => {
                  const ability = ancestrySpellLikeAbilities.find((entry) => entry.id === id);
                  if (!ability || ability.usesPerDay === null || (current[id] ?? 0) + amount > ability.usesPerDay) return current;
                  return { ...current, [id]: (current[id] ?? 0) + amount };
                })}
                onRefresh={() => setRacialSpellLikeUses({})}
              />}
            </div>
          )}
          {activeTab === "storage" && (
            <div className="storage-workspace">
              <CharacterLibrary
                library={characterLibrary}
                classNames={Object.fromEntries(
                  classes.map((item) => [item.id, item.name]),
                )}
                ancestryNames={Object.fromEntries(
                  ancestries.map((item) => [item.id, item.name]),
                )}
                onOpen={openLibraryCharacter}
                onRestoreVersion={restoreCharacterVersion}
                onDelete={deleteLibraryCharacter}
                onNew={newCharacter}
              />
              <EquipmentPanel
                strength={abilities.strength}
                strengthModifier={combat.abilityModifiers.strength}
                dexterityModifier={combat.abilityModifiers.dexterity}
                baseAttackBonus={progression.baseAttackBonus}
                size={ancestry.size}
                wornArmorWeightMultiplier={wornArmorWeightMultiplier}
                equipmentAttackPenalty={equipmentAttackPenalty + grappleAttackPenalty + tenetPenalty + brightLightAttackPenalty + crowdControlAttackBonus}
                grappled={grappled}
                weaponBonuses={equipmentWeaponBonuses}
                finesse={finesse}
                minimumWeaponEnhancements={intrinsicWeaponEnhancements}
                proficiencyRules={selectedArchetypeWeaponProficiencyRules}
                nonproficientWeaponIds={nonproficientWeaponIds}
                ratedWeaponTraining={ratedWeaponTraining}
                titanMaulerLevel={titanMaulerLevel}
                combatWeaponSize={titanMaulerLevel ? combatSize : ancestry.size}
                projectileSize={titanicEnlargement ? ancestry.size : undefined}
                inventory={inventory}
                temporarilySoundItemIds={temporarilySoundItemIds}
                coins={coins}
                onInventoryChange={setInventory}
                onCoinsChange={setCoins}
              />
            </div>
          )}
          {activeTab === "spells" &&
            (spellcastingClassIds.length > 0 ? (
              <div className="spell-workspace">
                {spellCatalogueLoading && (
                  <p className="catalogue-loading" role="status">
                    Loading full spell rules…
                  </p>
                )}
                {spellcastingClassIds.length > 1 && (
                  <label className="spell-class-selector">
                    Spellcasting class
                    <select
                      aria-label="Spellcasting class"
                      value={activeSpellClassId}
                      onChange={(event) =>
                        setActiveSpellClassId(event.target.value)
                      }
                    >
                      {spellcastingClassIds.map((castingClassId) => (
                        <option key={castingClassId} value={castingClassId}>
                          {classes.find((item) => item.id === castingClassId)
                            ?.name ?? castingClassId}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
                {unconsciousFromNonlethal && <p className="nonlethal-warning" role="alert">You are unconscious from nonlethal damage and cannot cast spells.</p>}
                {speakerForThePast && activeSpellClassId === "shaman" && <SpeakerContemplation time={speakerContemplationTime}
                  onChange={changeSpeakerContemplationTime} completed={speakerContemplationComplete}
                  onCompletionChange={(completed) => setCompletedSpeakerContemplationTime(completed ? speakerContemplationTime : "")} />}
                {activeSpellClassId === "shaman" && unswornPreparation}
                {activeSpellClassId === "witch" && hasWitchBondedItem && <BondedItemAvailability choices={selectedOptions}
                  witchLevel={witchClassLevel} casterLevel={effectiveSpellcastingLevelMap.witch ?? witchClassLevel}
                  spellcraft={skillEntries.find(({ name, effectiveRanks }) => name === "Spellcraft" && effectiveRanks > 0)?.total}
                  coins={coins} onCoins={setCoins} onChoices={setSelectedOptions} />}
                {activeSpellClassId === "witch" && hasProtectingVeil && <ProtectingVeil worn={veilWorn} onWornChange={(worn) => {
                  setSelectedOptions((options) => ({ ...options, [veilWornId]: worn ? "yes" : "no" }));
                  if (!worn) setActiveEffects((effects) => effects.filter(({ id }) => id !== veilChargeId));
                }} />}
                {activeSpellClassId === "witch" && hasCartomancerDeck && <CartomancerSpellDeck missing={missingDeckCards} inFlight={returningDeckCards}
                  onMissingChange={(missing) => setSelectedOptions((options) => ({ ...options, [deckMissingCardsId]: String(missing) }))} />}
                {activeSpellClassId === "witch" && hasWyrmHoard && <WyrmHoard required={wyrmHoardRequired} value={wyrmHoardValue}
                  pendingRest={selectedOptions[wyrmHoardPendingRestId] === "yes"} rested={wyrmHoardRested}
                  onValueChange={(value) => setSelectedOptions((options) => ({ ...options, [wyrmHoardValueId]: value,
                    ...(Number(value) < wyrmHoardRequired ? { [wyrmHoardPendingRestId]: "no" } : {}),
                  }))}
                  onRestChange={(rested) => setSelectedOptions((options) => ({ ...options, [wyrmHoardPendingRestId]: rested ? "yes" : "no" }))} />}
                {activeSpellClassId === "witch" && hasWyrmHoard && <WyrmSpellbookStudy funded={wyrmHoardFunded} spells={spells}
                  knownSpellIds={[...(knownPreparedSpellsByClass.witch ?? []), ...wyrmCopiedSpellIds]}
                  records={wyrmStudies} spellcraft={wyrmStudySkill?.total ?? 0} trained={(wyrmStudySkill?.effectiveRanks ?? 0) > 0}
                  onChange={(update) => setSelectedOptions((options) => ({
                    ...options, [wyrmStudyId]: JSON.stringify(update(readWyrmStudy(options[wyrmStudyId]))),
                  }))} />}
                {dimensionalWaypoints.panel}
                {rapture.panel}
                {reckoning.panel(speakerTouchModifier, rangedTouchModifier)}
                {soulWalkerActive && <p role="status">Soul Walker halves your spell damage to corporeal targets. Calculate damage in Actions.</p>}
                {activeSpellClassId === "witch" && coralFluidMagic && <p aria-label="Fluid Magic status">
                  {additionalShamanSpells.some(({ id }) => id.startsWith(fluidMagicSpellPrefix)) ? "Prepare these Spirit Magic spells in ordinary Shaman slots." : "Fluid Magic requires Spirit Magic spells. This character has none available."}
                </p>}
                {crashingWavesFor(activeSpellClassId || characterClass.id) && <CrashingWaves
                  key={`${activeSpellClassId || characterClass.id}-${crashingCasts[activeSpellClassId || characterClass.id]?.sequence ?? 0}`}
                  cast={crashingCasts[activeSpellClassId || characterClass.id]} onAddEffect={addActiveEffect} />}
                {activeSpellClassId === characterClass.id
                  ? primarySpellbook
                  : activeSpellClassId === secondaryCharacterClass?.id
                    ? secondarySpellbook
                    : extraSpellbook}
                {spiritMagic && spiritShaman && (unstableCasting ? <UnstableSpiritMagic
                  spells={spellCatalogue}
                  slots={spiritMagic.slots}
                  slotUses={shamanSpiritMagicUses}
                  onSpendSlot={(level) => setShamanSpiritMagicUses((current) => ({ ...current, [level]: (current[level] ?? 0) + 1 }))}
                  pendingValue={selectedOptions[unstablePendingOptionId]}
                  onPendingChange={(value) => setSelectedOptions((current) => ({ ...current, [unstablePendingOptionId]: value }))}
                  casterLevel={spellCasterLevel("shaman", shamanCastingLevel)}
                  wisdom={abilities.wisdom}
                  grappleCasting={grappleCastingRules(spiritShaman, shamanCastingLevel, "wisdom")}
                  unconscious={unconsciousFromNonlethal}
                  spellCastRestriction={formSpellCastRestriction(spiritShaman)}
                  conduitSurge={conduitCastingFor(spiritShaman)}
                  crashingWaves={crashingWavesFor("shaman")}
                  castingEnhancement={castingEnhancementFor(spiritShaman)}
                  rapture={raptureFor(spiritShaman)}
                  reckoning={reckoningFor(spiritShaman)}
                  onDivinationCast={recordDivination}
                  ritualSpellFailure={ritualSpellFailure}
                  onAddEffect={addActiveEffect}
                  blockedReason={grimoireBlockReason}
                  rerolls={unstableRerolls && {
                    remaining: Math.max(0, (unstableRerolls.maximum ?? 0) - unstableRerolls.used),
                    maximum: unstableRerolls.maximum ?? 0,
                    usedThisRound: activeEffects.some(({ id }) => id === unstableRerollMarkerId),
                    onUse: () => {
                      unstableRerolls.onUsedChange(unstableRerolls.used + 1);
                      addActiveEffect({ id: unstableRerollMarkerId, name: "Unstable Spellcasting reroll",
                        target: "self", bonus: 0, roundsRemaining: 1, description: "You used your free-action reroll this round." });
                    },
                  }}
                /> : <SpontaneousSpellbook
                  classId="shaman"
                  className="Spirit Magic"
                  fixedSpellListTitle="Spirit Magic"
                  castingAbilityName="Wisdom"
                  spells={spiritMagic.spells}
                  knownLimits={[]}
                  knownSpellIds={[]}
                  grantedSpellIds={spiritMagic.spells.map(({ id }) => id)}
                  maximumSpellLevel={spiritMagic.slots.length}
                  spellDcs={Object.fromEntries(spiritMagic.slots.map(({ level }) => [
                    level, spellSaveDC(abilities.wisdom, level) + activeEffects.filter(({ target }) => target === "spellSaveDc").reduce((total, effect) => total + effect.bonus, 0),
                  ]))}
                  slots={spiritMagic.slots}
                  slotUses={shamanSpiritMagicUses}
                  onSlotUsesChange={setShamanSpiritMagicUses}
                  onKnownSpellIdsChange={() => {}}
                  onRefreshDay={speakerForThePast || minorSpiritSlots.length ? undefined : () => refreshTrackedClassResources("shaman")}
                  spellTraitBonuses={selectedTraitBonuses.spellBonuses}
                  casterLevel={spellCasterLevel("shaman", shamanCastingLevel)}
                  grappleCasting={grappleCastingRules(spiritShaman, shamanCastingLevel, "wisdom")}
                  unconsciousFromNonlethal={unconsciousFromNonlethal}
                  deafened={deafenedCastingFor(spiritShaman)}
                  spellCastRestriction={grimoireBlockReason ? () => grimoireBlockReason : formSpellCastRestriction(spiritShaman)}
                  conduitSurge={conduitCastingFor(spiritShaman)}
                  crashingWaves={crashingWavesFor("shaman")}
                  castingEnhancement={castingEnhancementFor(spiritShaman)}
                  rapture={raptureFor(spiritShaman)}
                  reckoning={reckoningFor(spiritShaman)}
                  onDivinationCast={recordDivination}
                  ritualSpellFailure={ritualSpellFailure}
                  touchSpellCasting={touchSpellCastingFor("shaman")}
                  onAddEffect={addActiveEffect}
                />)}
                {spiritMagic && progression.features.some(({ id }) => id === "shaman-witch-doctor-counter-curse-su-8") && <WitchDoctorCounterCurse
                  casterLevel={spellCasterLevel("shaman", shamanCastingLevel)} availableSlots={counterCurseSlots}
                  onSpend={(spellLevel) => {
                    clearHeldTouchCharges();
                    setShamanSpiritMagicUses((current) => ({ ...current, [spellLevel]: (current[spellLevel] ?? 0) + 1 }));
                  }}
                />}
              </div>
            ) : (
              <p className="empty-tab">These classes do not cast spells.</p>
            ))}
          {activeTab === "skills" && (<>
            {iounTrainingStones.length > 0 && <IounSkillTrainingControls stones={iounTrainingStones}
              skills={displayedSkills.map(({ name }) => name)} level={level} shared={sharesIounStones} onChange={updateIounTraining} />}
            {possessedChoices && <PossessedShamanSkills skills={displayedSkills} choices={possessedChoices} shamanLevel={shamanClassLevel}
              hasWanderingSkillFeature={hasWanderingSkills} hasWanderingSpirit={hasWanderingSkillSpirit} onChoose={setSelectedOptions} />}
            <SkillAllocation
              skills={skillEntries}
              allocatedRanks={allocatedSkillRanks}
              totalRanks={progression.skillRanks}
              maximumRanksPerSkill={level}
              armorCheckPenalty={armorLimits.armorCheckPenalty}
              onRankChange={updateSkill}
            />
          </>)}
          {activeTab === "feats" && (
            <>
              {featCatalogueLoading && (
                <p className="catalogue-loading" role="status">
                  Loading feat details…
                </p>
              )}
              <FeatChoices
                feats={displayFeats}
                choices={featChoices}
                level={level}
                selectedFeatIds={selectedFeatIds}
                selectedFeatChoices={selectedFeatChoices}
                repeatableFeatIds={repeatableFeatIds}
                onFeatChange={updateFeat}
                onFeatChoiceChange={updateFeatChoice}
              />
            </>
          )}
          {activeTab === "features" && (
            <div className="feature-workspace">
              {canSelectSpecificPatron && selectedOptions["witch-patron-1"] && <SpecificPatronChoice
                theme={selectedOptions["witch-patron-1"]} alignment={alignment} patron={specificPatron}
                choices={selectedOptions} suspension={witchPatronSuspension} onChoicesChange={setSelectedOptions} />}
              {archetypeCatalogueLoading && (
                <p className="catalogue-loading" role="status">
                  Loading complete archetype rules…
                </p>
              )}
              {animistDominate && <AnimistPossession resource={animistDominate} casterLevel={shamanClassLevel}
                charismaModifier={combat.abilityModifiers.charisma} effects={activeEffects} onEffectsChange={setActiveEffects}
                castingRestriction={animistConditions.castingRestriction}
                fullRoundRestriction={animistConditions.castingRestriction ?? (animistConditions.staggered ? animistConditions.fullRoundRestriction : undefined)} />}
              {etherealnessUse && <PlanarTravel level={shamanClassLevel} etherealness={etherealnessUse}
                astralProjection={astralProjectionUse} active={planarTravel}
                restriction={animistConditions.castingRestriction ?? possessionAttackRestriction}
                longCastRestriction={animistConditions.fullRoundRestriction}
                onAddEffect={addActiveEffect}
                onEnd={(id) => setActiveEffects((current) => current.filter((effect) => effect.id !== id))} />}
              {nameKeeper && shamanClassLevel >= 4 && <PathfindersPast
                level={shamanClassLevel} options={selectedOptions} spirits={spiritOptions} mysteries={pathfinderMysteries}
                onChange={(id, value) => setSelectedOptions((current) => ({ ...current, [id]: value }))}
              >
                {pastCombatFeatsAvailable && <PathfindersPastCombatFeats feats={feats} options={selectedOptions} context={pastCombatPrerequisites}
                  onChange={(id, value) => setSelectedOptions((current) => ({
                    ...current, [id]: value, ...(pastCombatFeatSlots.includes(id) ? { [pastCombatChoiceId(id)]: "" } : {}),
                  }))}
                />}
              </PathfindersPast>}
              {nameKeeper && <section className="class-options" aria-label="Inherited Wayfinder">
                <article>
                  <h3>Inherited Wayfinder</h3>
                  <label><input type="checkbox" checked={!wayfinderUnavailable} disabled={gearMelded}
                    onChange={(event) => setSelectedOptions((current) => ({ ...current, [wayfinderUnavailableId]: event.target.checked ? "" : "yes" }))}
                  /> Wayfinder is worn or held</label>
                  {wayfinderUnavailable && <p>Shaman spells require a concentration check while the wayfinder is unavailable.</p>}
                </article>
              </section>}
              {hasOccultGrimoire && <OccultGrimoire {...grimoire} melded={gearMelded} blocked={grimoireBlockReason}
                onChange={(missing, daysRemaining) => setSelectedOptions((current) => updateOccultGrimoire(current, missing, daysRemaining))}
              />}
              {primalWardenAnimal && <PrimalSpiritAnimal animalSelected={Boolean(selectedOptions["shaman-spirit-animal-1"])}
                resistance={primalAnimalResistance}
                onRoll={(resistance) => setSelectedOptions((current) => primalSpiritResistance(current[primalSpiritResistanceId])
                  ? current : { ...current, [primalSpiritResistanceId]: resistance })}
              />}
              {speakerForThePast && <SpeakerContemplation time={speakerContemplationTime} onChange={changeSpeakerContemplationTime} />}
              {unswornPreparation}
              {hasSecretHex && <section className="class-options" aria-label="Shaman Secret">
                <article>
                  <h3>Secret</h3>
                  <label>Bonus metamagic feat<select value={secretFeat?.id ?? ""}
                    onChange={(event) => updateClassOption(secretFeatOptionId, event.target.value)}>
                    <option value="">Choose a metamagic feat</option>
                    {secretFeats.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
                  </select></label>
                  {secretFeatBenefit && <p>{secretFeatBenefit}</p>}
                  {!secretFeat && selectedOptions[secretFeatOptionId] && <p>The previous feat no longer meets the requirements.</p>}
                </article>
              </section>}
              {scarab && <SecondThroneScarab scarab={scarab} maximumHp={scarabMaximumHp} melded={gearMelded}
                canPay={Boolean(scarabReplacementPayment)}
                onChange={(next) => setSelectedOptions((current) => writeSecondThroneScarab(current, next))}
                onReplace={(next) => {
                  if (!scarabReplacementPayment) return;
                  setCoins(scarabReplacementPayment);
                  setSelectedOptions((current) => writeSecondThroneScarab(current, next));
                }}
              />}
              {hasRitualHex && <RitualHex eligibleHexes={eligibleRitualHexes} skills={skillEntries} casterLevel={casterLevel}
                insightBonus={selectedArchetypeConditionalModifiers.find(({ label }) => label === "Esoteric Rites (skill checks)")?.bonus ?? 0}
                effects={activeEffects} onEffectsChange={setActiveEffects}
              />}
              {wanderingRitualUses && <WanderingRitual spirits={spiritOptions} primary={selectedShamanSpirits.primary}
                active={wanderingRitual} resource={wanderingRitualUses}
                onStart={(spirit) => {
                  if (wanderingRitual || wanderingRitualUses.used >= (wanderingRitualUses.maximum ?? 0)) return;
                  wanderingRitualUses.onUsedChange(wanderingRitualUses.used + 1);
                  addActiveEffect({ id: wanderingRitualPrefix + spirit.id, name: `${spirit.name} wandering spirit`,
                    target: "self", bonus: 0, roundsRemaining: 600, description: "Grants this spirit’s powers and Spirit Magic spells until the bond ends." });
                }}
                onEnd={() => setActiveEffects((current) => current.filter(({ id }) => !id.startsWith(wanderingRitualPrefix)))}
                onAdvance={(rounds) => setActiveEffects((current) => current.flatMap((effect) => {
                  if (!effect.id.startsWith(wanderingRitualPrefix)) return [effect];
                  const roundsRemaining = effect.roundsRemaining - rounds;
                  return roundsRemaining > 0 ? [{ ...effect, roundsRemaining }] : [];
                }))}
              />}
              <ClassFeatures
                level={level}
                className={
                  additionalClassLevels.length > 0
                    ? classLevels
                        .map(
                          (entry) =>
                            `${classes.find((item) => item.id === entry.classId)?.name ?? entry.classId} ${entry.level}`,
                        )
                        .join(" / ")
                    : characterClass.name
                }
                features={progression.features.map((feature) => feature.id === treetopFreedomFeatureId || animistPlanarFeatures.has(feature.id)
                  || (barbarianRagePool && (feature.id === sympatheticRageFeature || (ragingTactician && feature.id === ragingTacticianFeatureId)))
                  ? { ...feature, resourceActions: [] }
                  : feature)}
                dailyResources={classDailyResources}
                abilityModifiers={combat.abilityModifiers}
                saveModifiers={combat.saves}
                skills={Object.fromEntries(skillEntries.map((skill) => [skill.name, { total: skill.total, ranks: skill.ranks }]))}
                baseAttackBonus={progression.baseAttackBonus}
                sizeModifier={combatSizeModifier(ancestry.size)}
                equipmentAttackPenalty={equipmentAttackPenalty}
                staticAttackBonus={iounCompetence + furyBonus + brightLightAttackPenalty + crowdControlAttackBonus}
                classLevels={classLevelMap}
                casterLevels={casterLevelsForActions}
                selectedOptionIds={effectiveSelectedOptionIds}
                selectedOptions={selectedOptions}
                selectedFeats={knownFeatureFeats}
                featCatalogue={feats}
                featEligibility={(featId, additionallySelectedIds) => { const feat = feats.find((candidate) => candidate.id === featId); return Boolean(feat && prerequisitesMet(feat.prerequisites, { ...featContext, candidateId: feat.id, selectedIds: [...selectedFeatIds, ...selectedClassFeatIds, ...additionallySelectedIds] })); }}
                activeEffects={activeEffects}
                equippedWeapons={combatAttacks.map(({ id, name }) => ({ id, name }))}
                onAddEffect={addActiveEffect}
                onRemoveEffectByName={(name) => setActiveEffects((current) => current.filter((effect) => effect.name !== name))}
                onTemporaryHitPointsChange={setTemporaryHitPoints}
                onHealSelf={restoreSelfHitPoints}
              />
              {progression.features.some((feature) => feature.id === "arcanist-twilight-sage-consume-life-su-1") && reservoir && <TwilightSageControls
                characterLevel={level}
                arcanistLevel={classLevelMap.arcanist ?? 0}
                charismaModifier={combat.abilityModifiers.charisma}
                reservoirPoints={reservoirPoints}
                reservoirMaximum={reservoir.maximum}
                onReservoirPointsChange={setReservoirPoints}
                barrierUses={classDailyResources.find((resource) => resource.id === "twilightBarrierActivations")}
                transferResource={classDailyResources.find((resource) => resource.id === "twilightTransfer")}
                activeEffects={activeEffects}
                temporaryHitPoints={temporaryHitPoints}
                onTemporaryHitPointsChange={setTemporaryHitPoints}
                onAddEffect={addActiveEffect}
                onRemoveEffectByName={(name) => setActiveEffects((current) => current.filter((effect) => effect.name !== name))}
              />}
              <FavoredClassBenefits allocations={favoredClassAlternateBonuses} />
              <ArchetypeAutomationStatus archetypes={selectedArchetypes} feats={feats} spells={spells} />
              {classOptionChoices.length > 0 && (
                <ClassOptions
                  choices={classOptionChoices.map((choice) => ({ ...choice, options: choice.options.filter((option) => !allSelectedArchetypes.some((archetype) => archetype.prohibitedOptionIds?.includes(option.id))) }))}
                  selectedOptions={selectedOptions}
                  classLevel={primaryClassLevel + activeEffects.filter((effect) => effect.target === "exploitEffectiveLevel").reduce((total, effect) => total + effect.bonus, 0)}
                  charismaModifier={combat.abilityModifiers.charisma}
                  abilityModifiers={combat.abilityModifiers}
                  dailyResources={classDailyResources}
                  archetypeReplacesText={
                    selectedArchetypeReplacesText || undefined
                  }
                  choiceChangeRules={signatureSpellChoiceChangeRules}
                  onOptionChange={updateClassOption}
                  onAddEffect={addActiveEffect}
                />
              )}
              <HatefulRagerEnemies {...hatefulEnemies} onChange={updateClassOption} />
              {summonerClassLevel > 0 && (
                <EidolonBuilder
                  level={summonerClassLevel}
                  baseFormId={eidolonBaseFormId}
                  size={eidolonSize}
                  evolutionIds={eidolonEvolutionIds}
                  evolutions={eidolonEvolutions}
                  bonusEvolutionPoints={bonusEidolonEvolutionPoints}
                  onSizeChange={setEidolonSize}
                  onEvolutionIdsChange={setEidolonEvolutionIds}
                />
              )}
              {natureFastHealing > 0 && <section className="class-options" aria-label="Spirit of Nature">
                <article><h3>Spirit of Nature</h3><p>When damage brings you below 0 HP and you survive, stabilize and gain fast healing {natureFastHealing} for 1d4 rounds.</p></article>
              </section>}
              {lifeSpiritSources.flatMap(({ title, progression, channelKey, quickKey }) => progression ? [<ShamanLifeSpirit
                key={channelKey}
                title={title}
                progression={progression}
                channelUsed={recordedDailyUses(selectedOptions[channelKey])}
                quickUsed={quickKey ? recordedDailyUses(selectedOptions[quickKey]) : 0}
                onSpend={(channels, quick) => setSelectedOptions((current) => ({
                  ...current,
                  ...(channels ? { [channelKey]: String(recordedDailyUses(current[channelKey]) + channels) } : {}),
                  ...(quick && quickKey ? { [quickKey]: String(recordedDailyUses(current[quickKey]) + quick) } : {}),
                }))}
              />] : [])}
              <CompanionManager
                companions={companionsWithRage}
                states={companions}
                meldedWitchFamiliar={meldedFamiliar}
                masterHitPoints={combat.averageHitPoints}
                onChange={setCompanions}
                coralFamiliar={hasCoralFamiliar ? {
                  dead: selectedOptions[coralFamiliarDeadId] === "yes",
                  onDeathChange: (dead) => setSelectedOptions((options) => ({ ...options, [coralFamiliarDeadId]: dead ? "yes" : "no" })),
                } : undefined}
              />
            </div>
          )}
          {activeTab === "options" && (
            <TraitChoices
              traits={traits}
              spells={spells}
              classes={classes}
              classId={characterClass.id}
              selectedTraitIds={selectedTraitIds}
              selectedTraitChoices={selectedTraitChoices}
              onChange={updateTrait}
              onChoiceChange={updateTraitChoice}
            />
          )}
        </section>
      </CharacterWorkspace>
    </main>
    </WitchHexDcBonus.Provider>
  );
}
