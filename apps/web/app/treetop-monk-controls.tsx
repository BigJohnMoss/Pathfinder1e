import { useState } from "react";

export const woodAffinityItemPrefix = "treetop-wood-affinity-item-";
export const woodLungePenaltyId = "treetop-wood-lunge-ac";
export const woodLungeReachId = "treetop-wood-lunge-reach";
export const treetopFreedomFeatureId = "monk-treetop-monk-freedom-of-movement-su-12";
export const treetopFreedomEffectId = "treetop-freedom-of-movement";

export function WoodAffinityControls({ brokenItems, remaining, canLunge, lunging, onRestore, onLunge, onEndLunge }: {
  brokenItems: Array<{ id: string; name: string }>;
  remaining: number;
  canLunge: boolean;
  lunging: boolean;
  onRestore: (item: { id?: string; name: string }) => void;
  onLunge?: () => void;
  onEndLunge: () => void;
}) {
  const [selectedId, setSelectedId] = useState("");
  const [other, setOther] = useState("");
  const selected = brokenItems.find(({ id }) => id === selectedId);
  const item = selectedId === "other" ? { name: other.trim() } : selected;
  return <fieldset className="precision-damage-controls">
    <legend>Wood Affinity</legend>
    <label>Broken wooden object<select value={selected ? selectedId : selectedId === "other" ? "other" : ""} onChange={(event) => setSelectedId(event.target.value)}>
      <option value="">Choose an object</option>
      {brokenItems.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
      <option value="other">Other broken wooden object</option>
    </select></label>
    {selectedId === "other" && <label>Other broken wooden object name<input maxLength={54} value={other} onChange={(event) => setOther(event.target.value)} /></label>}
    <button type="button" disabled={remaining < 1 || !item?.name}
      onClick={() => item?.name && onRestore(item)}>Suppress broken for 1 minute (1 ki, free)</button>
    {onLunge && <button type="button" disabled={remaining < 1 || !canLunge} onClick={onLunge}>
      Use Wood Affinity Lunge (1 ki, free)
    </button>}
    {lunging && <button type="button" className="secondary-button" onClick={onEndLunge}>End Lunge reach for this turn</button>}
  </fieldset>;
}
