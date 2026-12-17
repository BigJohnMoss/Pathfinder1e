export function splitNonlethalDamage(input: {
  incoming: number;
  existing: number;
  maximumHp: number;
  regenerating?: boolean;
}): { nonlethalAdded: number; lethalOverflow: number };
