import { useState } from "react";
import { isPersonalRangeSpell } from "../../../packages/engine/src/index.js";
import type { ActiveEffect, CharacterSpell } from "../../../packages/types/src/index.js";
import { isResistEnergy } from "./resist-energy-cast";

type CastTarget = "tracked-self" | "others" | "unconfirmed";
type PendingCast = { spell: CharacterSpell; rounds: number };
const timerPrefix = "witch-rapture-timer:";
const maximumRounds = 99999;
export const isRaptureTimer = ({ id }: ActiveEffect) => id.startsWith(timerPrefix);

export type RaptureCasting = {
  extend: (effect: ActiveEffect) => ActiveEffect;
  record: (spell: CharacterSpell, casterLevel: number, target?: CastTarget, extendedDuration?: string | null) => void;
};

export function trackedRaptureTarget(spell: CharacterSpell, includesSelf: boolean): CastTarget {
  return spell.id === "haste" || isResistEnergy(spell) ? (includesSelf ? "tracked-self" : "others") : "unconfirmed";
}

function fixedDurationInRounds(duration: string, casterLevel: number) {
  const match = /^(\d+)\s+(round|minute|hour|day)s?(?:\s*\/\s*(level))?(?:\s*\(D\))?$/i.exec(duration);
  if (!match) return "";
  const units: Record<string, number> = { round: 1, minute: 10, hour: 600, day: 14400 };
  return String(Number(match[1]) * units[match[2].toLowerCase()] * (match[3] ? casterLevel : 1));
}

export function useRapture(bonus: number, onAddEffect: (effect: ActiveEffect) => void) {
  const [enabled, setEnabled] = useState(true);
  const [confirmed, setConfirmed] = useState(false);
  const [pending, setPending] = useState<PendingCast>();
  const [baseRounds, setBaseRounds] = useState("");
  const [result, setResult] = useState("");
  const extra = enabled ? bonus : 0;
  const rounds = Number(baseRounds);
  const ready = pending && confirmed && Number.isSafeInteger(rounds) && rounds >= 0 && rounds + pending.rounds <= maximumRounds;

  const casting: RaptureCasting = {
    extend(effect) {
      return extra ? { ...effect, roundsRemaining: Math.min(maximumRounds, effect.roundsRemaining + extra) } : effect;
    },
    record(spell, casterLevel, target = "unconfirmed", extendedDuration) {
      if (!extra) return;
      const duration = (extendedDuration ?? spell.duration ?? "").trim();
      const instantaneous = /^(?:instantaneous|permanent)\b/i.test(duration);
      setPending(undefined);
      if (target === "others" || instantaneous) {
        setResult("");
        return;
      }
      if (target === "tracked-self") {
        setResult(`${spell.name} lasts ${extra} extra ${extra === 1 ? "round" : "rounds"} on you.`);
        return;
      }
      setResult("");
      setPending({ spell, rounds: extra });
      setBaseRounds(fixedDurationInRounds(duration, casterLevel));
      setConfirmed(Boolean(duration) && (isPersonalRangeSpell(spell) || /^you[.]?$/i.test(spell.target?.trim() ?? "")));
    },
  };
  const panel = <fieldset className="archetype-spell-controls">
    <legend>Rapture</legend>
    {bonus > 0 && <label><input type="checkbox" checked={enabled} onChange={(event) => {
      setEnabled(event.target.checked);
      setPending(undefined);
      setResult("");
    }} /> Extend spells you cast on yourself by {bonus} {bonus === 1 ? "round" : "rounds"}</label>}
    {pending && <>
      <p>{pending.spell.name}{pending.spell.duration ? ` · ${pending.spell.duration}` : ""}</p>
      <label><input type="checkbox" checked={confirmed} onChange={(event) => setConfirmed(event.target.checked)} />
        This spell affected me and has a noninstantaneous duration</label>
      <label>Remaining spell rounds before Rapture <input type="number" step={1} min={0} value={baseRounds}
        onChange={(event) => setBaseRounds(event.target.value)} /></label>
      <button type="button" disabled={!ready || !baseRounds.trim()} onClick={() => {
        if (!ready || !baseRounds.trim()) return;
        const total = rounds + pending.rounds;
        onAddEffect({
          id: timerPrefix + pending.spell.id, name: `Rapture · ${pending.spell.name}`, target: "self",
          bonus: 0, roundsRemaining: total, description: `Self-cast spell timer with ${pending.rounds} extra rounds.`,
        });
        setResult(`${pending.spell.name} timer started for ${total} rounds.`);
        setPending(undefined);
      }}>Start extended self-spell timer</button>
    </>}
    {result && <output aria-label="Rapture result">{result}</output>}
  </fieldset>;
  return { casting: extra ? casting : undefined, panel: bonus || pending ? panel : undefined };
}
