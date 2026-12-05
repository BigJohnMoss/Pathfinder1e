import { useState } from "react";

export const otherworldlyResilienceId = "monk-soul-shepherd-otherworldly-resilience-ex-2";
export const spiritSenseEffectId = "soul-shepherd-spirit-sense";
export const calmingHauntEffectPrefix = "soul-shepherd-haunt-";

export type CalmingStrikeInput = {
  name: string;
  offTurn: boolean;
} & (
  | { kind: "undead"; will: number }
  | { kind: "haunt"; challenge: number; rounds: number }
);

export type SoulJudgmentInput = {
  prisoner: string;
  rating: number;
  boost: boolean;
  ownSpell: boolean;
};

export function CalmingStrikeControls({ level, dc, remaining, swiftUsed, nextSwiftReserved, onCalm }: {
  level: number;
  dc: number;
  remaining: number;
  swiftUsed: boolean;
  nextSwiftReserved: boolean;
  onCalm: (input: CalmingStrikeInput) => void;
}) {
  const [name, setName] = useState("");
  const [haunt, setHaunt] = useState(false);
  const [offTurn, setOffTurn] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [will, setWill] = useState(0);
  const [challenge, setChallenge] = useState(1);
  const [concentration, setConcentration] = useState(0);
  const rounds = Math.min(level, concentration + 1);
  const valid = haunt
    ? Number.isFinite(challenge) && challenge > 0 && challenge <= 99 && Number.isInteger(concentration) && concentration >= 0
    : confirmed && Number.isInteger(will) && Math.abs(will) <= 99;
  const blocked = !name.trim() || !valid || remaining < 1 || nextSwiftReserved || (!offTurn && swiftUsed);
  return <fieldset className="precision-damage-controls">
    <legend>Calming Strike</legend>
    <p>{remaining} of {level} daily uses remaining</p>
    <label>Calming Strike target<select value={haunt ? "haunt" : "undead"} onChange={(event) => {
      setHaunt(event.target.value === "haunt");
      setConfirmed(false);
    }}>
      <option value="undead">Incorporeal undead</option><option value="haunt">Haunt</option>
    </select></label>
    <label>Calming Strike target name<input maxLength={60} value={name} onChange={(event) => {
      setName(event.target.value);
      setConfirmed(false);
    }} /></label>
    <label className="attack-damage-toggle"><input type="checkbox" checked={offTurn}
      onChange={(event) => setOffTurn(event.target.checked)} /> Use Calming Strike outside your turn</label>
    {haunt ? <>
      <label>Haunt CR<input type="number" step="any" min={0.125} max={99} value={Number.isNaN(challenge) ? "" : challenge}
        onChange={(event) => setChallenge(event.target.valueAsNumber)} /></label>
      <label>Rounds of concentration<input type="number" min={0} max={level - 1} value={Number.isNaN(concentration) ? "" : Math.min(level - 1, concentration)}
        onChange={(event) => setConcentration(event.target.valueAsNumber)} /></label>
      <p>The haunt stays calm for one round after concentration ends, up to {level} rounds total.</p>
      <button type="button" disabled={blocked}
        onClick={() => onCalm({ kind: "haunt", name: name.trim(), offTurn, challenge, rounds })}>
        Roll Calming Strike touch attack (AC {10 + (challenge || 0)}, immediate)
      </button>
    </> : <>
      <label className="attack-damage-toggle"><input type="checkbox" checked={confirmed}
        onChange={(event) => setConfirmed(event.target.checked)} /> Your unarmed strike just hit this incorporeal undead</label>
      <label>Target Will save modifier<input type="number" min={-99} max={99} value={Number.isNaN(will) ? "" : will}
        onChange={(event) => setWill(event.target.valueAsNumber)} /></label>
      <button type="button" disabled={blocked}
        onClick={() => {
          onCalm({ kind: "undead", name: name.trim(), offTurn, will });
          setConfirmed(false);
        }}>
        Roll Calming Strike Will save (DC {dc}, immediate)
      </button>
    </>}
  </fieldset>;
}

export function SoulJudgmentControls({ remaining, used, onJudge }: {
  remaining: number;
  used: boolean;
  onJudge: (input: SoulJudgmentInput) => void;
}) {
  const [prisoner, setPrisoner] = useState("");
  const [spell, setSpell] = useState(true);
  const [ownSpell, setOwnSpell] = useState(false);
  const [casterLevel, setCasterLevel] = useState(1);
  const [challenge, setChallenge] = useState(1);
  const rating = spell ? casterLevel : challenge;
  const validRating = (spell ? Number.isInteger(rating) : Number.isFinite(rating)) && rating > 0 && rating <= (spell ? 999 : 99);
  const automatic = spell && ownSpell;
  return <fieldset className="precision-damage-controls">
    <legend>Yamaraj&apos;s Judgment</legend>
    <label>Imprisoned soul name<input maxLength={60} value={prisoner} onChange={(event) => setPrisoner(event.target.value)} /></label>
    <label>What confines the soul?<select value={spell ? "spell" : "other"} onChange={(event) => setSpell(event.target.value === "spell")}>
      <option value="spell">Spell</option><option value="other">Creature or non-spell effect</option>
    </select></label>
    {spell ? <>
      <label>Imprisoning spell caster level<input type="number" min={1} max={999} value={Number.isNaN(casterLevel) ? "" : casterLevel}
        onChange={(event) => setCasterLevel(event.target.valueAsNumber)} /></label>
      <label className="attack-damage-toggle"><input type="checkbox" checked={ownSpell}
        onChange={(event) => setOwnSpell(event.target.checked)} /> You cast the imprisoning spell</label>
    </> : <label>Imprisoning creature or effect CR<input type="number" min={0.125} max={99} step="any"
      value={Number.isNaN(challenge) ? "" : challenge} onChange={(event) => setChallenge(event.target.valueAsNumber)} /></label>}
    <button type="button" disabled={used || remaining < 1 || !prisoner.trim() || !validRating}
      onClick={() => onJudge({ prisoner: prisoner.trim(), rating, ownSpell: automatic, boost: false })}>
      Use Yamaraj&apos;s Judgment (1 ki, standard)
    </button>
    {!automatic && <button type="button" disabled={used || remaining < 2 || !prisoner.trim() || !validRating}
      onClick={() => onJudge({ prisoner: prisoner.trim(), rating, ownSpell: false, boost: true })}>
      Use Yamaraj&apos;s Judgment with +4 (2 ki, standard)
    </button>}
  </fieldset>;
}
