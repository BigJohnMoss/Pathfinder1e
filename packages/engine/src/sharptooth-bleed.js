export const sharptoothBleedPrefix = "sharptooth-bleed-";

export function normalizeSharptoothBleed(value) {
  const target = typeof value?.target === "string" ? value.target.trim().slice(0, 50) : "";
  return target ? { target, ...(value.ticked === true ? { ticked: true } : {}) } : undefined;
}

export function applySharptoothBleed(effects, name, damage) {
  const target = name.trim().slice(0, 50);
  if (!target || !Number.isInteger(damage) || damage <= 0) return effects;
  const id = sharptoothBleedPrefix + target.toLowerCase();
  const previous = effects.find((effect) => effect.id === id);
  const bonus = Math.min(20, damage);
  if (previous && previous.bonus >= bonus) return effects;
  return [...effects.filter((effect) => effect.id !== id), {
    id, name: "Blood in the Water", target: "enemy", bonus, roundsRemaining: 1, untilEnded: true,
    sharptoothBleed: { target, ...(previous?.sharptoothBleed?.ticked ? { ticked: true } : {}) },
    description: "The target bleeds until it receives magical healing or successful first aid.",
  }];
}
