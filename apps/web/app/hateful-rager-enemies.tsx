export const hatefulRagerEnemyPrefix = "barbarian-hateful-rager-favored-enemy-";

type EnemyOption = { id: string; name: string };
export type FavoredEnemy = EnemyOption & { bonus: number };
type EnemyChoice = { id: string; level: number; selected?: EnemyOption };
type EnemyIncrease = { id: string; level: number; selected: string; options: EnemyOption[] };

export function hatefulRagerEnemies(choices: EnemyChoice[], selections: Readonly<Record<string, string>>) {
  const enemies = new Map<string, FavoredEnemy>();
  const increases: EnemyIncrease[] = [];
  const ordered = [...choices].sort((left, right) => left.level - right.level);
  for (const [index, choice] of ordered.entries()) {
    if (!choice.selected || enemies.has(choice.selected.id)) continue;
    enemies.set(choice.selected.id, { ...choice.selected, bonus: 2 });
    if (index === 0) continue;

    const id = `${choice.id}-increase`;
    const upgraded = enemies.get(selections[id] ?? "");
    if (upgraded) upgraded.bonus += 2;
    increases.push({
      id, level: choice.level, selected: upgraded?.id ?? "", options: [...enemies.values()],
    });
  }
  return { enemies: [...enemies.values()], increases };
}

export function HatefulRagerEnemies({ enemies, increases, onChange }: ReturnType<typeof hatefulRagerEnemies> & {
  onChange: (id: string, value: string) => void;
}) {
  if (!enemies.length) return null;
  return <section className="favored-terrain-summary" aria-label="Hateful Rager favored enemy bonuses">
    <strong>Hateful Rager favored enemy bonuses</strong>
    <ul>{enemies.map(({ id, name, bonus }) => <li key={id}><span>{name}</span><b>+{bonus}</b></li>)}</ul>
    {increases.map(({ id, level, selected, options }) => <label key={id}>Favored enemy increase at level {level}
      <select value={selected} onChange={(event) => onChange(id, event.currentTarget.value)}>
        <option value="">Choose a +2 increase</option>
        {options.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
      </select>
    </label>)}
  </section>;
}
