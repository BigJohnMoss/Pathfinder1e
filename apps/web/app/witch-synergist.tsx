export const symbiosisFeatureId = "witch-synergist-symbiosis-su-1";
export const symbiosisFamiliarKey = "witch-synergist-melded-familiar";

const darkvisionFamiliars = new Set(["witch-familiar-centipede", "witch-familiar-crab", "witch-familiar-scorpion", "witch-familiar-spider"]);
const lowLightFamiliars = new Set([
  "wizard-familiar-bat", "wizard-familiar-cat", "wizard-familiar-hawk", "wizard-familiar-lizard", "wizard-familiar-monkey",
  "wizard-familiar-owl", "wizard-familiar-rat", "wizard-familiar-raven", "wizard-familiar-viper", "wizard-familiar-toad",
  "wizard-familiar-weasel", "witch-familiar-fox", "witch-familiar-octopus",
]);

export function symbiosisSenses(familiar: string) {
  if (darkvisionFamiliars.has(familiar)) return [{ sense: "darkvision", label: "Darkvision", range: 60, operation: "grant" as const, source: "Symbiosis" }];
  if (lowLightFamiliars.has(familiar)) return [{ sense: "low-light-vision", label: "Low-Light Vision", operation: "grant" as const, source: "Symbiosis" }];
  return [];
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
