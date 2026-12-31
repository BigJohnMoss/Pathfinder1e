import { useState } from "react";
import type { HatefulRage } from "../../../packages/types/src/index.js";
import type { FavoredEnemy } from "./hateful-rager-enemies";

export type HatefulRageControls = {
  rage?: HatefulRage;
  remaining: number;
  canFeed: boolean;
  startRestriction?: string;
  onStart: () => void;
  onEnd: () => void;
  onFeed: (defeated: string) => void;
};

export function HatefulRagerRage({ rage, remaining, canFeed, startRestriction, onStart, onEnd, onFeed, enemy }: HatefulRageControls & {
  enemy?: FavoredEnemy;
}) {
  const [defeated, setDefeated] = useState("");
  const creature = defeated.trim().toLowerCase();
  const alreadyDefeated = rage?.defeated.includes(creature);
  return <fieldset>
    <legend>Hateful Rager Rage</legend>
    <p>Daily Rage rounds remaining <output aria-label="Daily Rage rounds remaining">{remaining}</output></p>
    {!rage ? <>
      <button type="button" disabled={Boolean(startRestriction) || remaining < 1} onClick={onStart}>Start Hateful Rage</button>
      {startRestriction && <p className="hint">{startRestriction}</p>}
    </> : <>
      <p>Rounds spent in this Rage <output aria-label="Rounds spent in this Rage">{rage.roundsSpent}</output></p>
      <button type="button" onClick={() => { setDefeated(""); onEnd(); }}>End Hateful Rage</button>
      {canFeed && <>
        <p>Feed the Rage rounds remaining <output aria-label="Feed the Rage rounds remaining">{rage.extraRounds}</output></p>
        {enemy && <div className="effect-form">
          <label>Defeated favored enemy name<input maxLength={60} value={defeated}
            onChange={(event) => setDefeated(event.currentTarget.value)} /></label>
          <button type="button" disabled={!creature || alreadyDefeated || rage.defeated.length >= 250} onClick={() => {
            onFeed(creature);
            setDefeated("");
          }}>Record defeated favored enemy</button>
        </div>}
      </>}
    </>}
  </fieldset>;
}
