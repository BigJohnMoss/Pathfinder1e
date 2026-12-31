function randomDie(sides, random) {
  return Math.floor(random() * sides) + 1;
}

export function rollDice(count, sides, modifier = 0, random = Math.random) {
  if (!Number.isInteger(count) || count < 1 || count > 100)
    throw new RangeError("Dice count must be between 1 and 100.");
  if (!Number.isInteger(sides) || sides < 2 || sides > 1000)
    throw new RangeError("Die sides must be between 2 and 1000.");
  if (!Number.isInteger(modifier) || modifier < -999 || modifier > 999)
    throw new RangeError("Modifier must be between -999 and 999.");
  const rolls = Array.from({ length: count }, () => randomDie(sides, random));
  const subtotal = rolls.reduce((total, roll) => total + roll, 0);
  return { count, sides, modifier, rolls, subtotal, total: subtotal + modifier };
}

export function parseDiceExpression(expression) {
  const match = String(expression).trim().match(/^(\d+)d(\d+)(?:\s*([+-])\s*(\d+))?$/i);
  if (!match) throw new TypeError("Dice expression must look like 1d20 or 2d6+3.");
  const modifier = match[3] ? Number(match[4]) * (match[3] === "-" ? -1 : 1) : 0;
  const parsed = { count: Number(match[1]), sides: Number(match[2]), modifier };
  rollDice(parsed.count, parsed.sides, parsed.modifier, () => 0);
  return parsed;
}

export function rollDiceExpression(expression, extraModifier = 0, random = Math.random) {
  const parsed = parseDiceExpression(expression);
  return rollDice(parsed.count, parsed.sides, parsed.modifier + extraModifier, random);
}

export function rollD20Check(modifier = 0, random = Math.random) {
  const result = rollDice(1, 20, modifier, random);
  return {
    ...result,
    natural: result.rolls[0],
    outcome: result.rolls[0] === 20 ? "natural-20" : result.rolls[0] === 1 ? "natural-1" : "normal",
  };
}

export function parseCriticalThreatRange(critical) {
  const profile = String(critical).trim();
  const multiplierOnly = /^[x×](\d+)$/i.exec(profile);
  if (multiplierOnly) return { minimum: 20, multiplier: Number(multiplierOnly[1]) };
  const match = profile.match(/^(?:(\d{1,2})\s*[^0-9]\s*)?20\s*\/\s*[^0-9]?(\d+)$/i);
  if (!match) return { minimum: 20, multiplier: 2 };
  return { minimum: match[1] ? Number(match[1]) : 20, multiplier: Number(match[2]) };
}

export function resolveAttackRoll(roll, armorClass, critical = "20/x2") {
  if (!Number.isInteger(armorClass) || armorClass < 1 || armorClass > 999)
    throw new RangeError("Armor Class must be between 1 and 999.");
  const threat = parseCriticalThreatRange(critical);
  const hit = roll.natural === 20 || (roll.natural !== 1 && roll.total >= armorClass);
  return {
    hit,
    criticalThreat: hit && roll.natural >= threat.minimum,
    armorClass,
    threatMinimum: threat.minimum,
    criticalMultiplier: threat.multiplier,
  };
}

export function confirmCriticalThreat(attackResolution, confirmationRoll) {
  if (!attackResolution?.criticalThreat)
    return { attempted: false, confirmed: false, confirmation: null };
  const confirmation = resolveAttackRoll(confirmationRoll, attackResolution.armorClass);
  return { attempted: true, confirmed: confirmation.hit, confirmation };
}

const grappleConsequences = {
  start: "Both creatures become grappled.",
  maintain: "The hold continues.",
  move: "The hold continues. Move up to half your speed and place the target adjacent to you.",
  damage: "The hold continues and you can damage the target.",
  pin: "The hold continues and the target becomes pinned.",
  escape: "You can end the grapple or take control of it.",
};

export function resolveCombatManeuver(roll, targetDefense, maneuver, {
  armed = false, grappleAction = "start", escapeArtist = false, takeControl, greaterDirtyTrick = false, hurricanePunch, random = Math.random,
} = {}) {
  const skillEscape = maneuver === "grapple" && grappleAction === "escape" && escapeArtist;
  const success = skillEscape ? roll.total >= targetDefense : resolveAttackRoll(roll, targetDefense).hit;
  const margin = roll.total - targetDefense;
  if (!success) {
    if (margin <= -10 && maneuver === "trip") return { success, consequence: "You fall prone." };
    if (margin <= -10 && maneuver === "disarm" && armed) return { success, consequence: "You drop the weapon used in the attempt." };
    return { success };
  }

  const extraSteps = Math.max(0, Math.floor(margin / 5));
  const distance = 5 * (1 + extraSteps);
  let consequence;
  switch (maneuver) {
    case "grapple":
      consequence = grappleConsequences[grappleAction];
      if (grappleAction === "escape" && (skillEscape || takeControl !== undefined)) {
        consequence = takeControl && !skillEscape ? "You take control of the grapple." : "You escape the grapple.";
      }
      break;
    case "bull-rush":
      if (hurricanePunch) {
        const push = distance + hurricanePunch.extraDistance;
        const follow = Math.min(push, hurricanePunch.followLimit);
        consequence = `Push the target up to ${push} ft.${follow > 0 ? ` You can follow up to ${follow} ft. even with no movement remaining.` : ""}`;
      } else consequence = `Push the target up to ${distance} ft.`;
      break;
    case "drag":
      consequence = `Drag the target up to ${distance} ft., limited by your available movement.`;
      break;
    case "reposition":
      consequence = `Reposition the target up to ${distance} ft.`;
      break;
    case "overrun":
      consequence = margin >= 5 ? "Move through the target’s space and knock it prone." : "Move through the target’s space.";
      break;
    case "trip":
      consequence = "The target falls prone.";
      break;
    case "disarm":
      consequence = margin >= 10 ? "The target drops up to two held items." : "The target drops one held item.";
      break;
    case "dirty-trick": {
      const baseRounds = greaterDirtyTrick ? rollDice(1, 4, 0, random).total : 1;
      const rounds = baseRounds + extraSteps;
      const removal = greaterDirtyTrick ? "standard" : "move";
      const durationRoll = greaterDirtyTrick ? ` (d4 rolled ${baseRounds})` : "";
      return {
        success,
        consequence: `The condition lasts ${rounds} ${rounds === 1 ? "round" : "rounds"}${durationRoll}. Removing it takes a ${removal} action.`,
        dirtyTrick: { rounds, removal },
      };
    }
  }
  return { success, consequence };
}
