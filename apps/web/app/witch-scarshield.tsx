import { roundsPerMinute } from "../../../packages/engine/src/resist-energy.js";
import type { ActiveEffect } from "../../../packages/types/src/index.js";
import type { DailyResource } from "./class-features";

export const scarshieldFeatureId = "witch-scarred-witch-doctor-scarshield-su-1";
export const scarshieldEffectId = "witch-scarshield";
export const scarshieldResourceId = "scarshieldMinutes";
export const scarshieldEnhancement = (level: number) => Math.max(1, Math.floor(level / 2));

export function Scarshield({ level, resource, effect, onActivate, onEnd, restriction }: {
  level: number;
  resource: DailyResource;
  effect?: ActiveEffect;
  onActivate: (effect: ActiveEffect) => void;
  onEnd: () => void;
  restriction?: string;
}) {
  const maximum = resource.maximum ?? 0;
  const remaining = Math.max(0, maximum - resource.used);
  const enhancement = scarshieldEnhancement(level);
  const activate = () => {
    if (!remaining || effect || restriction) return;
    resource.onUsedChange(resource.used + 1);
    onActivate({ id: scarshieldEffectId, name: "Scarshield", target: "self", bonus: 0,
      description: "Enhances natural armor.", roundsRemaining: roundsPerMinute });
  };
  return <section className="class-options" aria-label="Scarshield"><article>
    <h3>Scarshield</h3>
    <p>+{enhancement} enhancement to natural armor</p>
    <output aria-label="Scarshield minutes">{remaining} of {maximum} minutes remaining</output>
    {effect ? <>
      <output aria-label="Scarshield duration">{effect.roundsRemaining} rounds remaining</output>
      <button type="button" onClick={onEnd}>End Scarshield</button>
    </> : <button type="button" disabled={!remaining || Boolean(restriction)} title={restriction} onClick={activate}>
      Activate Scarshield (standard action)
    </button>}
  </article></section>;
}
