import { useState } from "react";
import { consumeArcanistSlot } from "../../../packages/engine/src/arcanist-consume-spells.js";

export type ConsumeSpellsResource = {
  maximum: number;
  used: number;
  onUsedChange: (used: number) => void;
  canUseSwift: boolean;
};

export function ArcanistConsumeSpells({ resource, reservoir, availableSlots, onConsumeSlot, onReservoirChange, unconsciousFromNonlethal }: {
  resource: ConsumeSpellsResource;
  reservoir: { current: number; maximum: number };
  availableSlots: { level: number; remaining: number }[];
  onConsumeSlot: (level: number) => void;
  onReservoirChange: (value: number) => void;
  unconsciousFromNonlethal: boolean;
}) {
  const [pickedLevel, setPickedLevel] = useState<number>();
  const [useSwift, setUseSwift] = useState(false);
  const [resultMessage, setResultMessage] = useState("");
  const firstAvailable = availableSlots.find((slot) => slot.remaining > 0);
  const selected = availableSlots.find(({ level }) => level === pickedLevel) ?? firstAvailable ?? availableSlots[0];
  const result = selected && consumeArcanistSlot({
    level: selected.level,
    slotsAvailable: selected.remaining,
    usesSpent: resource.used,
    dailyLimit: resource.maximum,
    reservoirPoints: reservoir.current,
    reservoirMaximum: reservoir.maximum,
  });
  const action = resource.canUseSwift && useSwift ? "swift" : "move";
  const points = (count: number) => `${count} point${count === 1 ? "" : "s"}`;
  return (
    <details className="prepared-source-book">
      <summary><strong>Consume Spells</strong>{" "}<span>{Math.max(0, resource.maximum - resource.used)}/{resource.maximum} uses left</span></summary>
      <p className="hint">Expend an Arcanist spell slot for reservoir points. This does not cast a spell or change which spells are prepared.</p>
      {unconsciousFromNonlethal && <p className="hint">You are unconscious from nonlethal damage and cannot use Consume Spells.</p>}
      <div className="prepared-source-filters">
        <label>Slot to consume<select aria-label="Arcanist spell slot to consume" value={selected?.level ?? ""} onChange={(event) => {
          setPickedLevel(Number(event.target.value));
          setResultMessage("");
        }}>
          {!selected && <option value="">No spell slots</option>}
          {availableSlots.map(({ level, remaining }) => <option key={level} value={level} disabled={remaining < 1}>Level {level} ({remaining} left)</option>)}
        </select></label>
      </div>
      {resource.canUseSwift && <p><label><input type="checkbox" checked={useSwift} onChange={(event) => setUseSwift(event.target.checked)} /> Use Swift Consume</label></p>}
      {selected && result && result.pointsGained < selected.level && <p className="hint">Only {points(result.pointsGained)} fit in the reservoir. The rest will be lost.</p>}
      <button type="button" disabled={unconsciousFromNonlethal || !result} onClick={() => {
        if (unconsciousFromNonlethal || !selected || !result) return;
        onConsumeSlot(selected.level);
        onReservoirChange(result.reservoirPoints);
        resource.onUsedChange(result.usesSpent);
        setResultMessage(`Spent a level ${selected.level} slot and gained ${points(result.pointsGained)} (${action} action).`);
      }}>Consume slot ({action} action)</button>
      {resultMessage && <p role="status">{resultMessage}</p>}
    </details>
  );
}
