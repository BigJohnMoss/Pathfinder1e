import type { ActiveEffect } from "../../../packages/types/src/index.js";

export const symbiosisFlightId = "witch-symbiosis-flight";
export const symbiosisFlightMinutesId = "witch-symbiosis-flight-minutes";
export const symbiosisFeatureId = "witch-synergist-symbiosis-su-1";
export const symbiosisFamiliarKey = "witch-synergist-melded-familiar";

const darkvisionFamiliars = new Set(["witch-familiar-centipede", "witch-familiar-crab", "witch-familiar-scorpion", "witch-familiar-spider"]);
const lowLightFamiliars = new Set([
  "wizard-familiar-bat", "wizard-familiar-cat", "wizard-familiar-hawk", "wizard-familiar-lizard", "wizard-familiar-monkey",
  "wizard-familiar-owl", "wizard-familiar-rat", "wizard-familiar-raven", "wizard-familiar-viper", "wizard-familiar-toad",
  "wizard-familiar-weasel", "witch-familiar-fox", "witch-familiar-octopus",
]);

const climbers = new Set(["wizard-familiar-lizard", "wizard-familiar-monkey", "wizard-familiar-rat", "wizard-familiar-viper", "wizard-familiar-weasel", "witch-familiar-centipede", "witch-familiar-spider"]);
const swimmers = new Set(["wizard-familiar-rat", "wizard-familiar-viper", "witch-familiar-crab", "witch-familiar-octopus"]);
const flyers = new Set(["wizard-familiar-bat", "wizard-familiar-hawk", "wizard-familiar-owl", "wizard-familiar-raven"]);
const scentFamiliars = new Set(["wizard-familiar-cat", "wizard-familiar-rat", "wizard-familiar-toad", "wizard-familiar-viper", "wizard-familiar-weasel", "witch-familiar-fox"]);

export function symbiosisMovement(familiar: string, level: number) {
  const tier = (level >= 5 ? 1 : 0) + (level >= 8 ? 1 : 0) + (level >= 11 ? 1 : 0) + (level >= 14 ? 1 : 0);
  return {
    climb: tier > 0 && climbers.has(familiar) ? [0, 30, 60, 90, 90][tier] : undefined,
    swim: tier > 0 && swimmers.has(familiar) ? [0, 30, 60, 90, 120][tier] : undefined,
    fly: tier >= 2 && flyers.has(familiar) ? [0, 0, 60, 90, 120][tier] : undefined,
  };
}

export function symbiosisSenses(familiar: string, level: number) {
  const grant = { operation: "grant" as const, source: "Symbiosis" };
  return [
    ...(darkvisionFamiliars.has(familiar) ? [{ ...grant, sense: "darkvision", label: "Darkvision", range: level >= 14 ? 90 : 60 }] : []),
    ...(lowLightFamiliars.has(familiar) ? [{ ...grant, sense: "low-light-vision", label: "Low-Light Vision" }] : []),
    ...(level >= 5 && scentFamiliars.has(familiar) ? [{ ...grant, sense: "scent", label: "Scent" }] : []),
    ...(level >= 11 && familiar === "wizard-familiar-bat" ? [{ ...grant, sense: "blindsense", label: "Blindsense", range: level >= 14 ? 60 : 30 }] : []),
  ];
}

export const symbiosisFlight = (): ActiveEffect => ({
  id: symbiosisFlightId, name: "Symbiosis flight", target: "self", bonus: 0, roundsRemaining: 10,
  description: "One minute of familiar flight.",
});

export function SymbiosisFlight({ level, remaining, active, onStart, onEnd }: {
  level: number; remaining: number; active?: ActiveEffect; onStart: () => void; onEnd: () => void;
}) {
  return <section className="class-options" aria-label="Symbiosis flight">
    <article>
      <h3>Symbiosis flight</h3>
      {level >= 11 ? <p>You can fly while melded.</p> : <>
        <output aria-label="Symbiosis flight minutes">{remaining} of {level} minutes remaining</output>
        <button type="button" disabled={remaining <= 0 || Boolean(active)} onClick={onStart}>Fly for one minute</button>
        {active && <button type="button" onClick={onEnd}>End Symbiosis flight</button>}
      </>}
    </article>
  </section>;
}

export function Symbiosis({ familiarAvailable, melded, restriction, onMeld }: {
  familiarAvailable: boolean;
  melded: boolean;
  restriction?: string;
  onMeld: (melded: boolean) => void;
}) {
  return <section className="class-options" aria-label="Symbiosis">
    <article>
      <h3>Symbiosis</h3>
      <p>{melded ? "Your familiar is melded and retains its empathic link." : familiarAvailable ? "Your familiar is separate." : "Select your Witch familiar to meld."}</p>
      <button type="button" disabled={!familiarAvailable || Boolean(restriction)} onClick={() => onMeld(!melded)}>
        {melded ? "Unmeld familiar (standard action)" : "Meld with familiar (standard action)"}
      </button>
      {restriction && <p role="status">{restriction}</p>}
    </article>
  </section>;
}
