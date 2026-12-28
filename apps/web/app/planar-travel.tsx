import { useState } from "react";
import type { ActiveEffect } from "../../../packages/types/src/index.js";

type DailyUse = { used: number; maximum: number | null; onUsedChange: (used: number) => void };
type TravelSpell = "etherealness" | "ethereal-jaunt" | "astral-projection";

export const animistPlanarFeatures = new Set([
  "shaman-animist-etherealness-sp-18", "shaman-animist-spirit-shaman-sp-20",
]);
export const animistEtherealnessResourceId = "archetype-shaman-animist-etherealness-sp-18-spell-like-etherealness";
export const animistAstralProjectionResourceId = "archetype-shaman-animist-spirit-shaman-sp-20-spell-like-astral-projection";

const spells = {
  etherealness: { name: "Etherealness", plane: "Ethereal", roundsPerLevel: 10, alliesDivisor: 3 },
  "ethereal-jaunt": { name: "Ethereal Jaunt", plane: "Ethereal", roundsPerLevel: 1, alliesDivisor: 0 },
  "astral-projection": { name: "Astral Projection", plane: "Astral", roundsPerLevel: 0, alliesDivisor: 2 },
} as const;

const effectPrefix = "planar-travel-";
export const planarTravelSpell = (effect: ActiveEffect): TravelSpell | undefined => {
  const spell = effect.id.slice(effectPrefix.length);
  return effect.id.startsWith(effectPrefix) && Object.hasOwn(spells, spell) ? spell as TravelSpell : undefined;
};
export const isEtherealTravel = (effect: ActiveEffect) => {
  const spell = planarTravelSpell(effect);
  return spell !== undefined && spells[spell].plane === "Ethereal";
};

function TravelAction({ spell, level, resource, restriction, active, onStart }: {
  spell: TravelSpell;
  level: number;
  resource?: DailyUse;
  restriction?: string;
  active?: ActiveEffect;
  onStart: (effect: ActiveEffect) => void;
}) {
  const [alliesInput, setAlliesInput] = useState("0");
  const [linked, setLinked] = useState(false);
  const { name, plane, roundsPerLevel, alliesDivisor } = spells[spell];
  const maximumAllies = alliesDivisor ? Math.floor(level / alliesDivisor) : 0;
  const allies = Number(alliesInput);
  const validGroup = !maximumAllies || (alliesInput !== "" && Number.isInteger(allies)
    && allies >= 0 && allies <= maximumAllies && (!allies || linked));
  const remaining = resource ? Math.max(0, (resource.maximum ?? 0) - resource.used) : undefined;
  const canStart = !restriction && !active && validGroup && remaining !== 0;
  const rounds = level * roundsPerLevel;
  const start = () => {
    if (!canStart) return;
    if (resource) resource.onUsedChange(resource.used + 1);
    const companions = maximumAllies && allies ? ` with ${allies} willing companion${allies === 1 ? "" : "s"}` : "";
    onStart({
      id: effectPrefix + spell, name, target: "self", bonus: 0, roundsRemaining: rounds || 1,
      ...(rounds ? {} : { untilEnded: true }),
      description: `On the ${plane} Plane${companions}.${plane === "Astral" ? " The physical bodies remain in suspended animation." : ""}`,
    });
    setLinked(false);
  };
  return <article>
    <h3>{name}</h3>
    <p>{remaining === undefined ? "At will" : `${remaining}/${resource?.maximum} uses remaining today`} · {
      spell === "astral-projection" ? "30-minute casting time · lasts until ended" :
        spell === "etherealness" ? `Standard action · ${level} minutes` : `Standard action · ${rounds} rounds`
    }</p>
    {maximumAllies > 0 && <fieldset disabled={Boolean(active)}>
      <legend>{name} companions</legend>
      <label>Willing companions (up to {maximumAllies})<input type="number" min="0" max={maximumAllies}
        value={alliesInput} onChange={(event) => {
          setAlliesInput(event.target.value);
          setLinked(false);
        }} /></label>
      {allies > 0 && <label><input type="checkbox" checked={linked} onChange={(event) => setLinked(event.target.checked)} />
        {spell === "astral-projection" ? "Everyone is linked in a circle" : "Everyone joins hands"} and any spell resistance is resolved
      </label>}
    </fieldset>}
    <button type="button" disabled={!canStart} title={restriction} onClick={start}>Cast {name}</button>
  </article>;
}

export function PlanarTravel({ level, etherealness, astralProjection, active, restriction, longCastRestriction, onAddEffect, onEnd }: {
  level: number;
  etherealness: DailyUse;
  astralProjection?: DailyUse;
  active?: ActiveEffect;
  restriction?: string;
  longCastRestriction?: string;
  onAddEffect: (effect: ActiveEffect) => void;
  onEnd: (effectId: string) => void;
}) {
  const astral = active?.untilEnded === true;
  return <section className="class-options" aria-label="Planar travel">
    <header><h2>Planar travel</h2></header>
    {active && <article>
      <h3>Current plane</h3>
      <p role="status">{active.description} {astral ? "The projection lasts until ended." :
        `${active.roundsRemaining} round${active.roundsRemaining === 1 ? "" : "s"} remaining.`}</p>
      <p>{astral
        ? "While astral, affect other astral creatures. Resolve silver cords, return from a slain projection, and travel to another plane at the table."
        : "Move through material objects in any direction at half speed. Resolve cross-plane spells and damage from materializing inside solid matter at the table."}</p>
      <button type="button" className="secondary-button" disabled={!astral && Boolean(restriction)}
        onClick={() => onEnd(active.id)}>{astral ? "End Astral Projection" : `Dismiss ${active.name} (standard)`}</button>
    </article>}
    <TravelAction spell="etherealness" level={level} resource={etherealness} active={active} restriction={restriction} onStart={onAddEffect} />
    {astralProjection && <>
      <TravelAction spell="ethereal-jaunt" level={level} active={active} restriction={restriction} onStart={onAddEffect} />
      <TravelAction spell="astral-projection" level={level} resource={astralProjection} active={active}
        restriction={longCastRestriction ?? restriction} onStart={onAddEffect} />
    </>}
  </section>;
}
