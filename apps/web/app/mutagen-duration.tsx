import { useState, type Dispatch, type SetStateAction } from "react";
import { roundsPerMinute } from "../../../packages/engine/src/resist-energy.js";
import type { ActiveEffect } from "../../../packages/types/src/index.js";

const timerId = "alchemist-mutagen-duration";

export function MutagenDuration({ durationMinutes, effects, onEffectsChange }: {
  durationMinutes: number;
  effects: ActiveEffect[];
  onEffectsChange: Dispatch<SetStateAction<ActiveEffect[]>>;
}) {
  const [elapsed, setElapsed] = useState("");
  const timer = effects.find(({ id }) => id === timerId);
  const remainingRounds = timer?.roundsRemaining ?? 0;
  const remainingMinutes = Math.floor(remainingRounds / roundsPerMinute);
  const partialMinuteRounds = remainingRounds % roundsPerMinute;
  const elapsedMinutes = Number(elapsed);
  const validElapsed = Number.isSafeInteger(elapsedMinutes) && elapsedMinutes > 0;
  const start = () => {
    setElapsed("");
    onEffectsChange((current) => [...current.filter(({ id }) => id !== timerId), {
      id: timerId, name: "Mutagen duration timer", description: "Alchemist mutagen duration", target: "self",
      bonus: 0, roundsRemaining: durationMinutes * roundsPerMinute,
    }]);
  };
  const advance = () => {
    if (!validElapsed) return;
    setElapsed("");
    onEffectsChange((current) => current.flatMap((effect) => {
      if (effect.id !== timerId) return [effect];
      const roundsRemaining = effect.roundsRemaining - elapsedMinutes * roundsPerMinute;
      return roundsRemaining > 0 ? [{ ...effect, roundsRemaining }] : [];
    }));
  };
  return <fieldset>
    <legend>Mutagen duration</legend>
    <p>New doses last {durationMinutes} minutes.</p>
    <button type="button" onClick={start}>{timer ? "Start new mutagen timer" : "Start mutagen timer"}</button>
    {timer && <>
      <p>Remaining <output aria-label="Mutagen time remaining">
        {remainingMinutes} min{partialMinuteRounds > 0 ? ` ${partialMinuteRounds} rounds` : ""}
      </output></p>
      <div className="effect-form">
        <label>Minutes elapsed for mutagen<input type="number" min="1" step="1" value={elapsed}
          onChange={(event) => setElapsed(event.currentTarget.value)} /></label>
        <button type="button" disabled={!validElapsed} onClick={advance}>Deduct mutagen time</button>
      </div>
    </>}
  </fieldset>;
}
