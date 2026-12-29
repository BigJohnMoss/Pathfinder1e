export const visionaryWanderingSpiritId = "shaman-visionary-wandering-spirit-su-12";
export const reciprocalResonanceFeatureId = "shaman-crystal-tender-reciprocal-resonance-su-4";
export const wanderingRitualFeatureId = "shaman-true-silvered-throne-wandering-ritual-su-6";
export const unswornWanderingSpiritId = "shaman-unsworn-shaman-wandering-spirit-su-2";
export const unswornSecondSpiritId = "shaman-unsworn-shaman-second-wandering-spirit-6";
export const unswornAnimalBonusId = "shaman-unsworn-shaman-spirit-animal-2";
export const unswornMinorSpiritId = "shaman-unsworn-shaman-minor-spirit-su-1";
export const unswornBondIds = [unswornWanderingSpiritId, unswornSecondSpiritId, unswornAnimalBonusId];
const pendingBondPrefix = "unsworn-pending-bond-";
const minorHexPrefix = "unsworn-minor-hex-";
const pendingMinorHexPrefix = "unsworn-pending-minor-hex-";
const benefactorHexFeatureId = "shaman-benefactor-benefactor-hexes-1";
const primalWardenHexFeatureId = "shaman-primal-warden-hexes-4";
const chantId = "shaman-hex-chant";
const cackleId = "hex-cackle";
const witchHexId = "shaman-hex-witch";
export const shamanWitchHexChoiceKey = "borrowed-hex";
export const shamanWitchHexChoiceId = (slotId) => `${slotId}-${shamanWitchHexChoiceKey}`;
const primalWardenProhibitedHexes = new Set(["shaman-hex-chant", "shaman-hex-evil-eye", "shaman-hex-misfortune", "shaman-hex-witch"]);
export const deepSpiritFeatureId = "shaman-deep-shaman-deep-spirit-1";
export const wavesSpiritId = "shaman-spirit-waves";
export const deepShamanAnimalIds = new Set(["witch-familiar-crab", "witch-familiar-octopus"]);

export function shamanSpirits(shaman, classLevel, selectedOptions) {
  const hasFeature = (id) => shaman?.features.some((entry) => entry.id === id && entry.level <= classLevel);
  const visionary = hasFeature(visionaryWanderingSpiritId);
  const activeWanderingId = visionary ? visionaryWanderingSpiritId : "shaman-wandering-spirit-4";
  const primary = hasFeature("shaman-spirit-1") ? selectedOptions["shaman-spirit-1"] : undefined;
  if (hasFeature(unswornWanderingSpiritId)) {
    const wandering = selectedOptions[unswornWanderingSpiritId] || undefined;
    const second = hasFeature(unswornSecondSpiritId) && selectedOptions[unswornSecondSpiritId];
    return {
      wandering,
      wanderingSecond: second && second !== wandering ? second : undefined,
      wanderingStartAt: 2,
      wanderingGreaterAt: 10,
      wanderingTrueAt: 18,
      wanderingSecondGreaterAt: 14,
      wanderingSecondTrueAt: 20,
    };
  }
  const ritualSpirit = hasFeature(wanderingRitualFeatureId) ? selectedOptions[wanderingRitualFeatureId] : undefined;
  const wandering = hasFeature(activeWanderingId) ? selectedOptions[activeWanderingId] : ritualSpirit === primary ? undefined : ritualSpirit;
  const suppressWanderingAbility = wandering && hasFeature(reciprocalResonanceFeatureId) &&
    selectedOptions[reciprocalResonanceFeatureId] === "resonance";
  return {
    primary,
    wandering,
    ...(suppressWanderingAbility ? { suppressWanderingAbility: true } : {}),
    ...(visionary ? { wanderingGreaterAt: 20, wanderingTrueAt: Infinity } : {}),
  };
}

export function shamanHexMatchesSpirit(option, spirits, wanderingHex) {
  const required = option.shamanHexSpiritIds ?? [];
  if (!required.length) return !wanderingHex;
  return required.includes(spirits.primary) || (wanderingHex && required.includes(spirits.wandering));
}

const benefactorProhibitsHex = (shaman, option) => (option.shamanHexCurseEffect || /\bcurse\b/i.test(option.name))
  && shaman?.features.some(({ id }) => id === benefactorHexFeatureId);

export function shamanHexEligible(option, shaman, classLevel, spirits, wanderingHex, priorHexIds) {
  if ((option.minimumLevel ?? 2) > classLevel || (option.id === chantId && priorHexIds?.has(cackleId))) return false;
  if (option.shamanHexRequiresOptionId && !priorHexIds?.has(option.shamanHexRequiresOptionId)) return false;
  if (option.shamanHexArchetypeFeatureId)
    return (!wanderingHex || option.shamanHexCanWander === true) &&
      Boolean(shaman?.features.some(({ id, level }) => id === option.shamanHexArchetypeFeatureId && level <= classLevel));
  if (benefactorProhibitsHex(shaman, option)) return false;
  if (primalWardenProhibitedHexes.has(option.id) && shaman?.features.some(({ id }) => id === primalWardenHexFeatureId)) return false;
  if ((option.id === "shaman-spirit-hex-mists-shroud" || option.id === "shaman-spirit-hex-water-sight") &&
      shaman?.features.some(({ id }) => id === deepSpiritFeatureId)) return false;
  return shamanHexMatchesSpirit(option, spirits, wanderingHex);
}

export function normalizeShamanHexChoices(shaman, classLevel, selectedOptions, hexes) {
  const storedHexIds = Object.keys(selectedOptions).filter((id) => /^shaman-(?:wandering-)?hex-\d+$/.test(id));
  if (!storedHexIds.length) return selectedOptions;
  const spirits = shamanSpirits(shaman, classLevel, selectedOptions);
  const slots = (shaman?.features ?? [])
    .filter(({ optionGroupId, level }) => optionGroupId === "shaman-hexes" && level <= classLevel)
    .sort((left, right) => left.level - right.level);
  const options = new Map(hexes.map((option) => [option.id, option]));
  const valid = new Set();
  const taken = new Set();
  for (const slot of slots) {
    const option = options.get(selectedOptions[slot.id]);
    if (!option || (taken.has(option.id) && !option.repeatable)) continue;
    if (!shamanHexEligible(option, shaman, classLevel, spirits, slot.progressionKey === "shaman-wandering-hex", taken)) continue;
    valid.add(slot.id);
    taken.add(option.id);
  }
  return Object.fromEntries(Object.entries(selectedOptions).filter(([id]) => !storedHexIds.includes(id) || valid.has(id)));
}

export function shamanWitchHexOptions(classLevel, shamanHexes, witchHexes, hasChant, shaman) {
  const shamanNames = new Set(shamanHexes.map(({ name }) => name.toLowerCase()));
  return witchHexes.filter((option) => option.id.startsWith("hex-") && option.minimumLevel <= classLevel
    && !shamanNames.has(option.name.toLowerCase()) && !(hasChant && option.id === cackleId) && !benefactorProhibitsHex(shaman, option));
}

function normalizeShamanWitchHex(shaman, classLevel, selectedOptions, shamanHexes, witchHexes) {
  const slots = (shaman?.features ?? []).filter(({ optionGroupId, level }) => optionGroupId === "shaman-hexes" && level <= classLevel);
  const borrowed = slots.find(({ id }) => selectedOptions[id] === witchHexId);
  const key = borrowed && shamanWitchHexChoiceId(borrowed.id);
  const hasChant = slots.some(({ id }) => selectedOptions[id] === chantId);
  const keep = key && shamanWitchHexOptions(classLevel, shamanHexes, witchHexes, hasChant, shaman)
    .some(({ id }) => id === selectedOptions[key]);
  return Object.fromEntries(Object.entries(selectedOptions).filter(([id]) =>
    !id.startsWith("shaman-") || !id.endsWith(`-${shamanWitchHexChoiceKey}`) || keep && id === key));
}

export function minorHexesConflict(left, right) {
  return Boolean(left && right && (left.name.toLowerCase() === right.name.toLowerCase()
    || left.id === chantId && right.id === cackleId || left.id === cackleId && right.id === chantId));
}

export function unswornMinorHexSlots(shaman, classLevel) {
  if (!shaman?.features.some(({ id, level }) => id === unswornMinorSpiritId && level <= classLevel)) return [];
  return [1, 4, 8, 12, 16, 20].filter((level) => level <= classLevel).map((level) => ({
    level, id: `${minorHexPrefix}${level}`, pendingId: `${pendingMinorHexPrefix}${level}`,
  }));
}

export function unswornPendingBondId(id) {
  return `${pendingBondPrefix}${id}`;
}

export function unswornBondsForPreparation(shaman, classLevel, selectedOptions) {
  const choices = { ...selectedOptions };
  for (const id of unswornBondIds) {
    const pendingId = unswornPendingBondId(id);
    if (!shaman?.features.some((entry) => entry.id === id && entry.level <= classLevel)) {
      delete choices[id];
    } else if (pendingId in choices) {
      choices[id] = choices[pendingId];
    }
    delete choices[pendingId];
  }
  const { wandering, wanderingSecond } = shamanSpirits(shaman, classLevel, choices);
  if (!wanderingSecond) delete choices[unswornSecondSpiritId];
  if (!choices[unswornAnimalBonusId] || ![wandering, wanderingSecond].includes(choices[unswornAnimalBonusId]))
    delete choices[unswornAnimalBonusId];
  return choices;
}

export function unswornMinorHexOptions(shaman, classLevel, selectedOptions, shamanHexes, witchHexes, preparing = false) {
  const spirits = shamanSpirits(shaman, classLevel, selectedOptions);
  const boundHexes = new Set(unswornMinorHexSlots(shaman, classLevel).map(({ id, pendingId }) =>
    preparing && selectedOptions[pendingId] || selectedOptions[id]));
  const shamanOptions = shamanHexes.filter((option) => {
    if (option.id === "shaman-hex-witch" || (option.minimumLevel ?? 2) > Math.max(2, classLevel)) return false;
    if (option.shamanHexSpiritIds?.length) {
      return classLevel >= 2 && option.shamanHexSpiritIds.some((id) => id === spirits.wandering || id === spirits.wanderingSecond);
    }
    return shamanHexEligible(option, shaman, Math.max(2, classLevel), spirits, false, boundHexes);
  });
  const witchOptions = witchHexes.filter(({ id, minimumLevel }) => id.startsWith("hex-") && minimumLevel <= classLevel);
  return [...shamanOptions, ...witchOptions];
}

function normalizeUnswornMinorHexes(shaman, classLevel, selectedOptions, shamanHexes, witchHexes) {
  const minorChoiceIds = Object.keys(selectedOptions).filter((id) => id.startsWith(minorHexPrefix) || id.startsWith(pendingMinorHexPrefix));
  if (!minorChoiceIds.length) return selectedOptions;
  const slots = unswornMinorHexSlots(shaman, classLevel);
  const allowed = new Map(unswornMinorHexOptions(shaman, classLevel, selectedOptions, shamanHexes, witchHexes).map((hex) => [hex.id, hex]));
  const projected = unswornBondsForPreparation(shaman, classLevel, selectedOptions);
  const pendingAllowed = new Map(unswornMinorHexOptions(shaman, classLevel, projected, shamanHexes, witchHexes, true).map((hex) => [hex.id, hex]));
  const current = Object.fromEntries(Object.entries(selectedOptions).filter(([id]) => !minorChoiceIds.includes(id)));
  const active = [];
  const pending = new Map();
  for (const { id, pendingId } of slots) {
    const activeHex = allowed.get(selectedOptions[id]);
    if (activeHex && !active.some((chosen) => minorHexesConflict(activeHex, chosen))) {
      current[id] = activeHex.id;
      active.push(activeHex);
    }
    const pendingHex = pendingAllowed.get(selectedOptions[pendingId]);
    if (pendingHex) pending.set(pendingId, pendingHex);
  }
  // An invalid queued replacement falls back to its active hex. Recheck earlier
  // slots so the final projected preparation remains legal after that fallback.
  let removed;
  do {
    removed = false;
    for (const { id, pendingId, level } of slots) {
      const proposed = pending.get(pendingId);
      if (!proposed) continue;
      const conflicts = slots.some((other) => {
        if (other.id === id) return false;
        const queued = pending.get(other.pendingId);
        return queued ? other.level < level && minorHexesConflict(proposed, queued)
          : minorHexesConflict(proposed, pendingAllowed.get(current[other.id]));
      });
      const missingPrerequisite = proposed.shamanHexRequiresOptionId && !slots.some((other) => other.id !== id
        && (pending.get(other.pendingId)?.id ?? current[other.id]) === proposed.shamanHexRequiresOptionId);
      if (!conflicts && !missingPrerequisite) continue;
      pending.delete(pendingId);
      removed = true;
    }
  } while (removed);
  for (const [id, hex] of pending) current[id] = hex.id;
  return current;
}

export function normalizeShamanChoices(shaman, classLevel, selectedOptions, hexes, witchHexes = []) {
  if (unswornBondIds.some((id) => id in selectedOptions || unswornPendingBondId(id) in selectedOptions)) {
    const pending = new Set(unswornBondIds.map(unswornPendingBondId));
    const active = Object.fromEntries(Object.entries(selectedOptions).filter(([id]) => !pending.has(id)));
    const choices = unswornBondsForPreparation(shaman, classLevel, active);
    for (const id of unswornBondIds) {
      const pendingId = unswornPendingBondId(id);
      if (pendingId in selectedOptions && shaman?.features.some((entry) => entry.id === id && entry.level <= classLevel))
        choices[pendingId] = selectedOptions[pendingId];
    }
    selectedOptions = choices;
  }
  selectedOptions = normalizeUnswornMinorHexes(shaman, classLevel, selectedOptions, hexes, witchHexes);
  if (!classLevel || !shaman?.features.some(({ id }) => id === deepSpiritFeatureId)) {
    const normalized = normalizeShamanHexChoices(shaman, classLevel, selectedOptions, hexes);
    return normalizeShamanWitchHex(shaman, classLevel, normalized, hexes, witchHexes);
  }
  const choices = { ...selectedOptions, "shaman-spirit-1": wavesSpiritId };
  if (!deepShamanAnimalIds.has(choices["shaman-spirit-animal-1"])) delete choices["shaman-spirit-animal-1"];
  for (const id of ["shaman-wandering-spirit-4", visionaryWanderingSpiritId]) {
    if (choices[id] === wavesSpiritId) delete choices[id];
  }
  const normalized = normalizeShamanHexChoices(shaman, classLevel, choices, hexes);
  return normalizeShamanWitchHex(shaman, classLevel, normalized, hexes, witchHexes);
}

export function activeShamanHexIds(shaman, classLevel, selectedOptions) {
  const active = (shaman?.features ?? [])
    .filter(({ optionGroupId, level }) => optionGroupId === "shaman-hexes" && level <= classLevel)
    .flatMap(({ id }) => selectedOptions[id] === witchHexId
      ? [witchHexId, selectedOptions[shamanWitchHexChoiceId(id)]] : [selectedOptions[id]]);
  const minor = unswornMinorHexSlots(shaman, classLevel).map(({ id }) => selectedOptions[id]);
  return [...active, ...minor].filter(Boolean);
}

export function shamanPassiveHexes(shaman, classLevel, selectedOptions, additionalHexId) {
  const active = activeShamanHexIds(shaman, classLevel, selectedOptions);
  return spiritHexPassives(additionalHexId ? [...active, additionalHexId] : active, classLevel);
}

export function spiritHexPassives(activeHexIds, classLevel) {
  const active = new Set(activeHexIds);
  const cinderDance = active.has("shaman-spirit-hex-cinder-dance");
  const stoneStability = active.has("shaman-spirit-hex-stone-stability");
  const cauldron = active.has("hex-cauldron");
  const fetish = active.has("shaman-hex-fetish");
  const intimidatingDisplay = active.has("shaman-hex-intimidating-display");
  return {
    cinderDance,
    stoneStability,
    benefitOfWisdom: active.has("shaman-spirit-hex-benefit-of-wisdom"),
    healing: active.has("shaman-hex-healing") || active.has("hex-healing"),
    charm: active.has("shaman-hex-charm") || active.has("hex-charm"),
    charmMinimumRounds: active.has("shaman-hex-charm") ? 1 : 0,
    evilEye: active.has("shaman-hex-evil-eye") || active.has("hex-evil-eye"),
    fortune: active.has("shaman-hex-fortune") || active.has("hex-fortune"),
    fury: active.has("shaman-hex-fury"),
    misfortune: active.has("shaman-hex-misfortune") || active.has("hex-misfortune"),
    sustainHex: active.has("shaman-hex-chant") ? "Chant" : active.has("hex-cackle") ? "Cackle" : undefined,
    slumber: active.has("hex-slumber"),
    tongues: active.has("shaman-hex-tongues") || active.has("hex-tongues"),
    flight: active.has("hex-flight"),
    cauldron,
    fetish,
    draconicResilience: active.has("shaman-hex-draconic-resilience"),
    intimidatingDisplay,
    ward: active.has("shaman-hex-ward") || active.has("hex-ward"),
    featIds: [
      ...(cauldron ? ["brew-potion"] : []),
      ...(fetish ? ["craft-wondrous-item"] : []),
      ...(intimidatingDisplay ? ["dazzling-display"] : []),
      ...(cinderDance && classLevel >= 5 ? ["nimble-moves"] : []),
      ...(cinderDance && classLevel >= 10 ? ["acrobatic-steps"] : []),
      ...(stoneStability && classLevel >= 5 ? ["improved-trip"] : []),
      ...(stoneStability && classLevel >= 10 ? ["greater-trip"] : []),
    ],
  };
}
