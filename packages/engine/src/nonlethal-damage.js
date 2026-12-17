// Core Rulebook: Nonlethal Damage. Only new damage can overflow; a saved
// total may already be above the cap (for example after regeneration ended).
export function splitNonlethalDamage({ incoming, existing, maximumHp, regenerating = false }) {
  const capacity = regenerating ? incoming : Math.max(0, maximumHp - existing);
  const nonlethalAdded = Math.min(incoming, capacity);
  return { nonlethalAdded, lethalOverflow: incoming - nonlethalAdded };
}
