import { useState, type Dispatch, type SetStateAction } from "react";
import { resolveAttackRoll, rollD20Check } from "../../../packages/engine/src/index.js";
import type { AbilityName, ActiveEffect } from "../../../packages/types/src/index.js";

const firstSkillId = "possessed-shaman-shared-skill-first";
const secondSkillId = "possessed-shaman-shared-skill-second";
const wanderingSkillId = "possessed-shaman-wandering-skill";
export const crowdedVesselPrefix = "crowded-vessel-";
const saves = { fortitude: "Fortitude", reflex: "Reflex", will: "Will" } as const;
type Save = keyof typeof saves;
type Skill = { name: string; ability: AbilityName };
type SkillOptions = Record<string, string>;

export function possessedSkillChoices(skills: readonly Skill[], selected: SkillOptions, hasWanderingSkill: boolean) {
  const first = skills.find(({ name }) => name === selected[firstSkillId]);
  const secondChoices = first ? skills.filter(({ name, ability }) => name !== first.name && ability === first.ability) : [];
  return {
    first,
    secondChoices,
    second: secondChoices.find(({ name }) => name === selected[secondSkillId]),
    wandering: hasWanderingSkill ? skills.find(({ name }) => name === selected[wanderingSkillId]) : undefined,
  };
}

export function PossessedShamanSkills({ skills, choices, shamanLevel, hasWanderingSkillFeature, hasWanderingSpirit, onChoose }: {
  skills: readonly Skill[];
  choices: ReturnType<typeof possessedSkillChoices>;
  shamanLevel: number;
  hasWanderingSkillFeature: boolean;
  hasWanderingSpirit: boolean;
  onChoose: Dispatch<SetStateAction<SkillOptions>>;
}) {
  const options = (entries: readonly Skill[]) => entries.map(({ name }) => <option key={name}>{name}</option>);
  return <section className="class-options" aria-label="Possessed Shaman skills">
    <article>
      <h3>Shared Skill</h3>
      <p>Choose two skills with the same key ability. Each uses Wisdom and at least {shamanLevel} effective ranks.</p>
      <label>First shared skill<select value={choices.first?.name ?? ""} onChange={(event) => {
        const name = event.target.value;
        const first = skills.find((skill) => skill.name === name);
        onChoose((current) => ({ ...current, [firstSkillId]: name,
          [secondSkillId]: choices.second?.ability === first?.ability && choices.second?.name !== name ? choices.second?.name ?? "" : "" }));
      }}><option value="">Choose a skill</option>{options(skills)}</select></label>
      <label>Second shared skill<select value={choices.second?.name ?? ""} disabled={!choices.first} onChange={(event) => {
        const name = event.target.value;
        onChoose((current) => ({ ...current, [secondSkillId]: name }));
      }}><option value="">Choose a matching skill</option>{options(choices.secondChoices)}</select></label>
    </article>
    {hasWanderingSkillFeature && <article>
      <h3>Wandering Skills</h3>
      <label>Wandering skill<select value={choices.wandering?.name ?? ""} disabled={!hasWanderingSpirit} onChange={(event) => {
        const name = event.target.value;
        onChoose((current) => ({ ...current, [wanderingSkillId]: name }));
      }}><option value="">{hasWanderingSpirit ? "Choose a skill" : "Choose a wandering spirit first"}</option>{options(skills)}</select></label>
    </article>}
  </section>;
}

export function CrowdedVessel({ effects, saveModifiers, onEffectsChange }: {
  effects: ActiveEffect[];
  saveModifiers: Record<Save, number>;
  onEffectsChange: Dispatch<SetStateAction<ActiveEffect[]>>;
}) {
  const [save, setSave] = useState<Save>("will");
  const [dcInput, setDcInput] = useState("");
  const [effectType, setEffectType] = useState("charm");
  const [otherModifier, setOtherModifier] = useState(0);
  const [result, setResult] = useState("");
  const pending = effects.filter(({ id }) => id.startsWith(crowdedVesselPrefix));
  const dc = Number(dcInput);
  const canRecord = Number.isInteger(dc) && dc > 0 && dc <= 999;
  const recordFailure = () => {
    if (!canRecord) return;
    const effect: ActiveEffect = {
      id: `${crowdedVesselPrefix}${save}-${dc}-${Date.now()}`,
      name: `${saves[save]} save against ${effectType}`,
      target: "self",
      bonus: 0,
      roundsRemaining: 1,
      startsAfterRounds: 1,
      description: `Repeat this failed save at the end of your next turn against the original DC ${dc}.`,
    };
    onEffectsChange((current) => [...current, effect]);
    setDcInput("");
    setResult("");
  };
  const dismiss = (id: string) => onEffectsChange((current) => current.filter((entry) => entry.id !== id));
  const retry = (id: string, label: string, retrySave: Save, retryDc: number) => {
    const roll = rollD20Check(saveModifiers[retrySave] + otherModifier);
    const success = resolveAttackRoll(roll, retryDc).hit;
    setResult(`${label}: ${roll.total} vs. DC ${retryDc}. ${success ? "The effect ends." : "The effect continues."}`);
    dismiss(id);
  };
  return <section className="class-options" aria-label="Crowded Vessel">
    <article>
      <h3>Crowded Vessel</h3>
      <p>Record a failed save against a charm or compulsion. Advance to your next turn and roll again at the end of that turn.</p>
      <label>Effect type<select value={effectType} onChange={(event) => setEffectType(event.target.value)}>
        <option value="charm">Charm</option><option value="compulsion">Compulsion</option>
      </select></label>
      <label>Failed saving throw<select value={save} onChange={(event) => setSave(event.target.value as Save)}>
        {Object.entries(saves).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
      </select></label>
      <label>Original save DC<input type="number" min={1} max={999} value={dcInput} onChange={(event) => setDcInput(event.target.value)} /></label>
      <button type="button" disabled={!canRecord} onClick={recordFailure}>Record failed save</button>
      {pending.some(({ startsAfterRounds }) => !startsAfterRounds) && <label>Other save modifier
        <input type="number" value={otherModifier} onChange={(event) => setOtherModifier(Number(event.target.value) || 0)} />
      </label>}
      {pending.map(({ id, name, startsAfterRounds }) => {
        const [saveId, target] = id.slice(crowdedVesselPrefix.length).split("-");
        if (!(saveId in saves)) return null;
        const retrySave = saveId as Save;
        const retryDc = Number(target);
        return <div key={id}>
          <p>{name} · DC {retryDc} · {startsAfterRounds ? "Wait until next turn" : "Retry at end of this turn"}</p>
          <button type="button" disabled={Boolean(startsAfterRounds)} onClick={() => retry(id, name, retrySave, retryDc)}>Retry {name}</button>
          <button type="button" className="secondary-button" onClick={() => dismiss(id)}>Dismiss {name}</button>
        </div>;
      })}
      {result && <output aria-label="Crowded Vessel result">{result}</output>}
    </article>
  </section>;
}
