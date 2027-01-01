export const sunWalkerOptionIds = {
  attack: "cave-dweller-bright-light-attack",
  save: "cave-dweller-bright-light-save",
  skill: "cave-dweller-bright-light-skill",
} as const;

type LightPenalty = keyof typeof sunWalkerOptionIds;
const labels: Record<LightPenalty, string> = {
  attack: "Attack rolls",
  save: "Saving throws",
  skill: "Skill checks",
};
const maximumPenalty = 99;

function normalizePenalty(value: string) {
  const magnitude = Number(value);
  return Number.isSafeInteger(magnitude) ? Math.max(0, Math.min(maximumPenalty, magnitude)) : 0;
}

export function readBrightLightPenalty(options: Record<string, string>, kind: LightPenalty) {
  return normalizePenalty(options[sunWalkerOptionIds[kind]] ?? "");
}

export function SunWalker({ bonus, armorClass, dodgeAllowed, penalties, onPenaltyChange }: {
  bonus: number;
  armorClass: { normal: number; touch: number };
  dodgeAllowed: boolean;
  penalties: Record<LightPenalty, number>;
  onPenaltyChange: (kind: LightPenalty, value: number) => void;
}) {
  const dodgeBonus = dodgeAllowed ? bonus : 0;
  return <fieldset>
    <legend>Sun Walker</legend>
    <p>Against attacks with the light descriptor or that produce bright or sudden light,
      AC <output aria-label="AC against light effects">{armorClass.normal + dodgeBonus}</output>
      {" · "}touch AC <output aria-label="Touch AC against light effects">{armorClass.touch + dodgeBonus}</output>.
    </p>
    <p>In the saving throw controls, use the separate roll for light effects.</p>
    <p>Enter any additional bright-light penalties as positive numbers. Sun Walker reduces each penalty by {bonus}.</p>
    {(Object.keys(labels) as LightPenalty[]).map((kind) => <label key={kind}>
      {labels[kind]}<input aria-label={`Bright-light penalty on ${labels[kind].toLowerCase()}`}
        type="number" min="0" max={maximumPenalty} value={penalties[kind]}
        onChange={(event) => onPenaltyChange(kind, normalizePenalty(event.currentTarget.value))} />
    </label>)}
  </fieldset>;
}
