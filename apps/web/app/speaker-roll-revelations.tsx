import type { ActiveEffect } from "../../../packages/types/src/index.js";
import type { DailyResource } from "./class-features";
import { timeSightPresciencePrefix } from "./speaker-time-sight";

const sacredCouncilReadyId = "speaker-sacred-council-ready";
const sacredCouncilArmedId = "speaker-sacred-council-armed";
const glimpsePrefix = "speaker-momentary-glimpse-";
const glimpsePendingId = glimpsePrefix + "pending";
export const momentaryGlimpseArmorId = glimpsePrefix + "armor";

export type SpeakerRollKind = "attack" | "save" | "skill" | "other";

export function speakerRollEffects(effects: ActiveEffect[], kind: SpeakerRollKind) {
  const council = effects.find(({ id }) => id === sacredCouncilArmedId);
  const glimpse = kind === "other" ? undefined : effects.find(({ id }) => id === glimpsePrefix + kind);
  const prescienceKind = kind === "skill" || kind === "other" ? "opposed" : kind;
  const prescience = effects.find(({ id }) => id === timeSightPresciencePrefix + prescienceKind);
  return { council, glimpse, prescience };
}

type RevelationProps = {
  resource: DailyResource;
  effects: ActiveEffect[];
  onEffectsChange: (update: (effects: ActiveEffect[]) => ActiveEffect[]) => void;
};

export function SpeakerSacredCouncil({ resource, effects, onEffectsChange }: RevelationProps) {
  const maximum = resource.maximum ?? 0;
  const remaining = Math.max(0, maximum - resource.used);
  const ready = effects.some(({ id }) => id === sacredCouncilReadyId);
  const armed = effects.some(({ id }) => id === sacredCouncilArmedId);
  const activate = () => {
    if (!remaining || ready || armed) return;
    resource.onUsedChange(resource.used + 1);
    const effect: ActiveEffect = {
      id: sacredCouncilReadyId, name: "Sacred Council", target: "self",
      bonus: 2, roundsRemaining: 1, description: "Apply +2 to one d20 roll before the round ends.",
    };
    onEffectsChange((current) => [...current, effect].slice(-20));
  };
  const toggleArmed = () => onEffectsChange((current) => current.map((effect) => {
    if (effect.id === sacredCouncilReadyId) return { ...effect, id: sacredCouncilArmedId };
    if (effect.id === sacredCouncilArmedId) return { ...effect, id: sacredCouncilReadyId };
    return effect;
  }));

  return <section className="class-options" aria-label="Sacred Council">
    <article>
      <h3>Sacred Council</h3>
      <p>{remaining} of {maximum} uses remaining · Move action · +2 to one d20 roll</p>
      <button type="button" disabled={!remaining || ready || armed} onClick={activate}>Call on Sacred Council</button>
      {ready && <button type="button" onClick={toggleArmed}>Apply Sacred Council to the next roll</button>}
      {armed && <>
        <p>+2 applies to your next attack, check, save, or single custom d20.</p>
        <button type="button" onClick={toggleArmed}>Hold Sacred Council bonus</button>
      </>}
    </article>
  </section>;
}

const glimpseOptions = [
  { id: "attack", label: "Attack roll" },
  { id: "save", label: "Saving throw" },
  { id: "skill", label: "Skill check" },
  { id: "armor", label: "Armor Class" },
];

export function SpeakerMomentaryGlimpse({ resource, effects, onEffectsChange }: RevelationProps) {
  const maximum = resource.maximum ?? 0;
  const remaining = Math.max(0, maximum - resource.used);
  const active = effects.find(({ id }) => id.startsWith(glimpsePrefix));
  const activate = () => {
    if (!remaining || active) return;
    resource.onUsedChange(resource.used + 1);
    const effect: ActiveEffect = {
      id: glimpsePendingId, name: "Momentary Glimpse", target: "self", bonus: 2,
      startsAfterRounds: 1, roundsRemaining: 1, description: "Choose your insight bonus next round.",
    };
    onEffectsChange((current) => [...current, effect].slice(-20));
  };
  const select = (choice: typeof glimpseOptions[number]) => onEffectsChange((current) => current.map((effect) =>
    effect.id === glimpsePendingId && !effect.startsAfterRounds
      ? { ...effect, id: glimpsePrefix + choice.id, description: `+2 insight to ${choice.label.toLowerCase()} this round.` }
      : effect));

  return <section className="class-options" aria-label="Momentary Glimpse">
    <article>
      <h3>Momentary Glimpse</h3>
      <p>{remaining} of {maximum} uses remaining · Standard action · +2 insight next round</p>
      <button type="button" disabled={!remaining || Boolean(active)} onClick={activate}>Activate Momentary Glimpse</button>
      {active?.startsAfterRounds ? <p>The insight becomes available next round.</p>
        : active?.id === glimpsePendingId ? <fieldset><legend>Apply Momentary Glimpse</legend>
          {glimpseOptions.map((choice) => <button key={choice.id} type="button" onClick={() => select(choice)}>{choice.label}</button>)}
        </fieldset>
        : active && <p>{active.description}</p>}
    </article>
  </section>;
}
