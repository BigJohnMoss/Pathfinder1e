import type { AvailableRacialSpellLikeAbility } from "../../../packages/engine/src/racial-spell-like-abilities.js";

export function RacialSpellLikePanel({ abilities, used, onSpend, onRefresh }: {
  abilities: AvailableRacialSpellLikeAbility[];
  used: Record<string, number>;
  onSpend: (id: string, amount?: number) => void;
  onRefresh: () => void;
}) {
  return <section className="active-play racial-spell-like" aria-label="Racial spell-like abilities">
    <h2>Racial spell-like abilities</h2>
    <ul className="active-effect-list">
      {abilities.map(ability => {
        const remaining = ability.usesPerDay === null ? null : Math.max(0, ability.usesPerDay - (used[ability.id] ?? 0));
        return <li key={ability.id}>
          <div>
            <strong>{ability.name}</strong>
            <span>Caster level {ability.casterLevel}{ability.saveDC !== undefined ? ` · DC ${ability.saveDC}` : ""}</span>
            <span aria-label={`${ability.name} uses`}>{remaining === null ? (ability.constant ? "Constant" : "At will") : `${remaining} / ${ability.usesPerDay} uses remaining`}</span>
            {ability.restriction && <span>{ability.restriction}</span>}
            {ability.specialSpend && <span>{ability.specialSpend.restriction}</span>}
          </div>
          {remaining !== null && <div>
            <button type="button" disabled={remaining === 0} onClick={() => onSpend(ability.id)}>Spend {ability.name} use</button>
            {ability.specialSpend && <button type="button" disabled={remaining < ability.specialSpend.amount}
              onClick={() => onSpend(ability.id, ability.specialSpend!.amount)}>
              Spend {ability.specialSpend.amount} uses for {ability.specialSpend.label}
            </button>}
          </div>}
        </li>;
      })}
    </ul>
    {abilities.some(ability => ability.usesPerDay !== null) && <button type="button" onClick={onRefresh}>Refresh racial spell-like uses</button>}
  </section>;
}

