import { useState, type Dispatch, type SetStateAction } from "react";
import { roundsPerMinute } from "../../../packages/engine/src/resist-energy.js";
import type { ActiveEffect } from "../../../packages/types/src/index.js";
import { ashiftahFogPrefix, ashiftahFogRadius } from "./witch-scar-range";

export const ghostwalkFeatureId = "witch-ashiftah-ghostwalk-su-2";
export const fogOfWarFeatureId = "witch-ashiftah-fog-of-war-sp-6";
export const ghostwalkEffectId = "ashiftah-ghostwalk";
const ghostwalkMoveId = "ashiftah-ghostwalk-move";
export const isAshiftahBattleEffect = ({ id }: ActiveEffect) => id === ghostwalkEffectId || id === ghostwalkMoveId || id.startsWith(ashiftahFogPrefix);

type EffectsSetter = Dispatch<SetStateAction<ActiveEffect[]>>;
type BattleProps = { casterLevel: number; effects: ActiveEffect[]; restriction?: string; onEffectsChange: EffectsSetter };
const numberWithin = (value: string, maximum: number) => Boolean(value.trim()) && Number.isInteger(Number(value))
  && Number(value) >= 0 && Number(value) <= maximum;

export function Ghostwalk({ casterLevel, effects, restriction, onEffectsChange }: BattleProps) {
  const invisibility = effects.find(({ id }) => id === ghostwalkEffectId);
  const move = effects.find(({ id }) => id === ghostwalkMoveId);
  const activate = () => {
    if (move || restriction || casterLevel < 1) return;
    onEffectsChange((current) => {
      if (current.some(({ id }) => id === ghostwalkMoveId)) return current;
      const invisibility: ActiveEffect = {
        id: ghostwalkEffectId, name: "Ghostwalk", target: "concealment", bonus: 50,
        roundsRemaining: Math.min(5, casterLevel),
        description: "Invisible as Vanish. Hostile actions end Ghostwalk.",
      };
      const move: ActiveEffect = {
        id: ghostwalkMoveId, name: "Ghostwalk move action", target: "self",
        bonus: 0, roundsRemaining: 1, description: "You can take a 5-foot step as part of Ghostwalk.",
      };
      return [...current.filter(({ id }) => id !== ghostwalkEffectId), invisibility, move].slice(-20);
    });
  };
  return <section className="class-options" aria-label="Ashiftah Ghostwalk"><article>
    <h3>Ghostwalk</h3>
    <button type="button" disabled={Boolean(move || restriction) || casterLevel < 1} title={restriction} onClick={activate}>Use Ghostwalk after using a hex (move action)</button>
    <p>Ghostwalk and its optional 5-foot step do not provoke attacks of opportunity.</p>
    {invisibility && <output aria-label="Ghostwalk duration">Invisible for {invisibility.roundsRemaining} more round{invisibility.roundsRemaining === 1 ? "" : "s"}</output>}
    {invisibility && move && <button type="button" disabled={Boolean(move.bonus)} onClick={() =>
      onEffectsChange((current) => current.map((effect) => effect.id === ghostwalkMoveId
        ? { ...effect, bonus: 1, description: "Took your 5-foot Ghostwalk step." } : effect))
    }>Record Ghostwalk 5-foot step</button>}
    {invisibility && <button type="button" onClick={() => onEffectsChange((current) => current.filter(({ id }) => id !== ghostwalkEffectId))}>
      End Ghostwalk
    </button>}
  </article></section>;
}

export function FogOfWar({ casterLevel, effects, restriction, onEffectsChange }: BattleProps) {
  const [area, setArea] = useState("");
  const [center, setCenter] = useState("45");
  const [activeId, setActiveId] = useState("");
  const maxRange = 100 + 10 * casterLevel;
  const clouds = effects.filter(({ ashiftahFog }) => ashiftahFog);
  const active = clouds.find(({ id }) => id === activeId) ?? clouds[0];
  const text = area.trim().replace(/\s+/g, " ");
  const canCast = Boolean(text) && numberWithin(center, maxRange) && !restriction && casterLevel > 0;
  const cast = () => {
    if (!canCast) return;
    const id = ashiftahFogPrefix + text.toLowerCase();
    const effect: ActiveEffect = {
      id, name: `Fog of War · ${text}`, target: "area", bonus: 0, roundsRemaining: casterLevel * roundsPerMinute,
      description: "20-foot-radius bank of mist. The caster can see through the fog.",
      ashiftahFog: { nearEdge: Math.max(0, Number(center) - ashiftahFogRadius), targets: "" },
    };
    onEffectsChange((current) => [...current.filter((entry) => entry.id !== id), effect].slice(-20));
    setActiveId(id);
  };
  const update = (patch: Partial<NonNullable<ActiveEffect["ashiftahFog"]>>) => {
    if (!active) return;
    onEffectsChange((current) => current.map((effect) => effect.id === active.id && effect.ashiftahFog
      ? { ...effect, ashiftahFog: { ...effect.ashiftahFog, ...patch } } : effect));
  };
  return <section className="class-options" aria-label="Ashiftah Fog of War"><article>
    <h3>Fog of War</h3>
    <p>Standard action · center within {maxRange} ft. · 20-ft. radius and height</p>
    <label>Fog area name<input maxLength={54} value={area} onChange={(event) => setArea(event.target.value)} /></label>
    <label>Distance to fog center when cast<input type="number" min={0} max={maxRange} value={center}
      onChange={(event) => setCenter(event.target.value)} /></label>
    <button type="button" disabled={!canCast} title={restriction} onClick={cast}>Cast Fog of War</button>
    {active?.ashiftahFog && <>
      {clouds.length > 1 && <label>Fog area to track<select value={active.id} onChange={(event) => setActiveId(event.target.value)}>
        {clouds.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
      </select></label>}
      <output aria-label="Fog of War duration">{active.roundsRemaining} rounds remaining</output>
      <label>Current distance to the nearest fog edge<input type="number" min={0} max={9999} value={active.ashiftahFog.nearEdge}
        onChange={(event) => { if (numberWithin(event.target.value, 9999)) update({ nearEdge: Number(event.target.value) }); }} /></label>
      <label>Targets in the fog, one per line<textarea maxLength={504} value={active.ashiftahFog.targets}
        onChange={(event) => update({ targets: event.target.value })} /></label>
      <output aria-label="Fog of War hex range">{active.ashiftahFog.nearEdge <= 30
        ? "Listed targets in the fog count as within 30 feet for your 30-foot hexes."
        : "Move within 30 feet of the fog edge to reach listed targets with your hexes."}</output>
      <p>You can see through the fog. To others it gives concealment within 5 feet and total concealment beyond 5 feet.</p>
      <label>Wind dispersal<select aria-label="Fog wind dispersal" value="" onChange={(event) => {
        if (!event.target.value) return;
        const rounds = Number(event.target.value);
        onEffectsChange((current) => current.map((effect) => effect.id === active.id
          ? { ...effect, roundsRemaining: Math.min(effect.roundsRemaining, rounds) } : effect));
      }}><option value="">Record wind dispersal</option><option value="4">Moderate wind · 4 rounds</option>
        <option value="1">Strong wind · 1 round</option></select></label>
      <button type="button" onClick={() => onEffectsChange((current) => current.filter(({ id }) => id !== active.id))}>Disperse tracked fog</button>
    </>}
  </article></section>;
}
