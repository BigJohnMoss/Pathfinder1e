export const giantBaiterEffectId = "barbarian-giant-baiter";

const emptyGiantBaiter = { targets: [], immune: [] };
const cleanName = (name) => typeof name === "string" ? name.trim().slice(0, 60) : "";
const targetKey = (name) => name.toLowerCase();

export function normalizeGiantBaiter(value) {
  if (!value || !Array.isArray(value.targets) || !Array.isArray(value.immune)) return undefined;
  const seen = new Set();
  const targets = value.targets.slice(0, 40).flatMap((target) => {
    const name = cleanName(target?.name);
    const key = targetKey(name);
    if (!name || seen.has(key) || !Number.isInteger(target.rounds) || target.rounds < 1
      || typeof target.giant !== "boolean") return [];
    seen.add(key);
    return [{ name, rounds: Math.min(99, target.rounds), giant: target.giant }];
  });
  const immune = [...new Set(value.immune.slice(0, 100).map((name) => targetKey(cleanName(name))).filter(Boolean))];
  const action = value.action === "move" || value.action === "swift" ? value.action : undefined;
  return { targets, immune, ...(action ? { action } : {}) };
}

export function readGiantBaiter(effects) {
  return effects.find(({ id }) => id === giantBaiterEffectId)?.giantBaiter ?? emptyGiantBaiter;
}

export function changeGiantBaiter(effects, update) {
  const next = update(readGiantBaiter(effects));
  const others = effects.filter(({ id }) => id !== giantBaiterEffectId);
  return next.targets.length || next.immune.length || next.action ? [...others, {
    id: giantBaiterEffectId, name: "Giant Baiter tracker", target: "self", bonus: 0,
    roundsRemaining: 1, untilEnded: true,
    description: "Tracks baited targets and 24-hour immunity after a successful save.",
    giantBaiter: next,
  }] : others;
}

export function advanceGiantBaiter(state) {
  return {
    targets: state.targets.filter(({ rounds }) => rounds > 1).map((target) => ({ ...target, rounds: target.rounds - 1 })),
    immune: state.immune,
  };
}

export function endGiantBaiterTargets(effects) {
  if (!effects.some(({ id }) => id === giantBaiterEffectId)) return effects;
  return changeGiantBaiter(effects, (state) => ({ ...state, targets: [] }));
}
