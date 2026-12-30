import { useMemo, useState, type Dispatch, type SetStateAction } from "react";
import { rollDice } from "../../../packages/engine/src/index.js";
import type { CharacterSpell } from "../../../packages/types/src/index.js";

export const dimensionalWaypointFeatureId = "witch-dimensional-occultist-dimensional-waypoints-ex-12";
const waypointRecordId = "dimensional-waypoints";

type Waypoint = { pattern: number; place: string; plane: string; minutes: number };
type WaypointRecord = { sites: Waypoint[]; pending?: Waypoint };
export type DimensionalTravel = (spell: CharacterSpell, casterLevel: number) => void;

function validWaypoint(value: unknown): value is Waypoint {
  if (!value || typeof value !== "object") return false;
  const site = value as Waypoint;
  return Number.isInteger(site.pattern) && site.pattern >= 1 && site.pattern <= 5
    && typeof site.place === "string" && Boolean(site.place.trim())
    && typeof site.plane === "string" && Boolean(site.plane.trim())
    && Number.isInteger(site.minutes) && site.minutes >= 2 && site.minutes <= 8;
}

function readWaypoints(raw?: string): WaypointRecord {
  try {
    const record = JSON.parse(raw ?? "{}");
    const sites: Waypoint[] = Array.isArray(record?.sites) ? record.sites.filter(validWaypoint) : [];
    return {
      sites: [...new Map(sites.map((site) => [site.pattern, site])).values()],
      pending: validWaypoint(record?.pending) ? record.pending : undefined,
    };
  } catch {
    return { sites: [] };
  }
}

const milesToFeet = 5280;
const routes: Record<string, { samePlane?: boolean; maximumFeet?: (level: number) => number }> = {
  "dimension-door": { samePlane: true, maximumFeet: (level) => 400 + 40 * level },
  teleport: { samePlane: true, maximumFeet: (level) => 100 * level * milesToFeet },
  "teleport-greater": { samePlane: true },
  "plane-shift": { samePlane: false },
  gate: { samePlane: false },
  "shadow-walk": {},
};

export function useDimensionalWaypoints({ level, options, onOptions, restriction }: {
  level: number;
  options: Record<string, string>;
  onOptions: Dispatch<SetStateAction<Record<string, string>>>;
  restriction?: string;
}) {
  const capacity = level >= 12 ? Math.min(5, 1 + Math.floor((level - 12) / 2)) : 0;
  const saved = options[waypointRecordId];
  const { sites, pending } = useMemo(() => readWaypoints(saved), [saved]);
  const activeSites = sites.filter(({ pattern }) => pattern <= capacity);
  const [pattern, setPattern] = useState(1);
  const [place, setPlace] = useState("");
  const [plane, setPlane] = useState("");
  const [destinationPattern, setDestinationPattern] = useState(0);
  const [samePlane, setSamePlane] = useState(true);
  const [distance, setDistance] = useState("");
  const [unit, setUnit] = useState("feet");
  const [canReach, setCanReach] = useState(false);
  const [result, setResult] = useState("");
  const destination = activeSites.find(({ pattern }) => pattern === destinationPattern);
  const record = (update: (current: WaypointRecord) => WaypointRecord) => onOptions((current) => ({
    ...current, [waypointRecordId]: JSON.stringify(update(readWaypoints(current[waypointRecordId]))),
  }));
  const canInscribe = !restriction && !pending && pattern <= capacity && place.trim() && plane.trim();

  const begin = () => {
    if (!canInscribe) return;
    const site = { pattern, place: place.trim(), plane: plane.trim(), minutes: rollDice(2, 4).total };
    record((current) => current.pending ? current : { ...current, pending: site });
  };
  const complete = () => {
    if (!pending || restriction || pending.pattern > capacity) return;
    record((current) => ({
      sites: [...current.sites.filter(({ pattern }) => pattern !== pending.pattern), pending].sort((a, b) => a.pattern - b.pattern),
    }));
    setCanReach(false);
    setResult("");
  };

  const arrival = (name: string, isGate = false) => {
    if (!destination) return;
    setResult(isGate ? `${name} opens to ${destination.place} on ${destination.plane}. The waypoint fixes the destination.`
      : `${name} reaches ${destination.place} on ${destination.plane} precisely. No mishap roll.`);
    setDestinationPattern(0);
    setCanReach(false);
  };
  const onSpell: DimensionalTravel = (spell, casterLevel) => {
    if (!destination) return;
    const id = spell.baseSpellId ?? spell.id;
    const route = routes[id];
    if (!route) return;
    if (!canReach || (route.samePlane !== undefined && route.samePlane !== samePlane)) {
      setResult(`${spell.name} did not record an arrival. Check that the selected route can reach the waypoint.`);
      return;
    }
    const maximum = route.maximumFeet?.(casterLevel);
    if (maximum !== undefined && (!distance.trim() || Number(distance) < 0 || !Number.isFinite(Number(distance))
      || Number(distance) * (unit === "miles" ? milesToFeet : 1) > maximum)) {
      setResult(`${spell.name} did not record an arrival. Enter a waypoint distance within ${maximum.toLocaleString("en-US")} ft.`);
      return;
    }
    arrival(spell.name, id === "gate");
  };

  const panel = capacity > 0 && <section className="class-options" aria-label="Dimensional Waypoints">
    <article>
      <h3>Dimensional Waypoints</h3>
      <output aria-label="Dimensional waypoint capacity">{activeSites.length} of {capacity} waypoints set</output>
      <label>Waypoint equation<select value={pattern} onChange={(event) => setPattern(Number(event.target.value))}>
        {Array.from({ length: capacity }, (_, index) => {
          const slot = index + 1;
          const existing = activeSites.find(({ pattern }) => pattern === slot);
          return <option key={slot} value={slot}>{existing ? `Equation ${slot} · replace ${existing.place}` : `Equation ${slot} · unused`}</option>;
        })}
      </select></label>
      <label>Waypoint location<input maxLength={70} value={place} onChange={(event) => setPlace(event.target.value)} /></label>
      <label>Waypoint plane<input maxLength={54} value={plane} onChange={(event) => setPlane(event.target.value)} /></label>
      <button type="button" disabled={!canInscribe} title={restriction} onClick={begin}>Begin waypoint inscription (2d4 minutes)</button>
      {pending && <>
        <output aria-label="Waypoint inscription time">Equation {pending.pattern} at {pending.place} takes {pending.minutes} minutes to inscribe.</output>
        <button type="button" disabled={Boolean(restriction) || pending.pattern > capacity} onClick={complete}>Complete waypoint inscription</button>
        <button type="button" onClick={() => record((current) => ({ sites: current.sites }))}>Cancel inscription</button>
      </>}
      {activeSites.length > 0 && <label>Destination for the next dimensional spell<select value={destination?.pattern ?? 0}
        onChange={(event) => { setDestinationPattern(Number(event.target.value)); setCanReach(false); setResult(""); }}>
        <option value={0}>No waypoint selected</option>
        {activeSites.map(({ pattern, place, plane }) => <option value={pattern} key={pattern}>{place} · {plane}</option>)}
      </select></label>}
      {destination && <>
        <label><input type="checkbox" checked={samePlane} onChange={(event) => { setSamePlane(event.target.checked); setCanReach(false); }} /> The waypoint is on your current plane</label>
        <label>Distance to the waypoint for ranged travel<input type="number" min={0} step="any" value={distance}
          onChange={(event) => setDistance(event.target.value)} /></label>
        <label>Waypoint distance unit<select value={unit} onChange={(event) => setUnit(event.target.value)}><option value="feet">Feet</option><option value="miles">Miles</option></select></label>
        <label><input type="checkbox" checked={canReach} onChange={(event) => setCanReach(event.target.checked)} /> The destination is clear and the travel effect can reach it</label>
        <button type="button" disabled={!canReach} onClick={() => arrival("Dimensional travel")}>Record arrival using another travel effect</button>
      </>}
      {result && <output aria-label="Dimensional waypoint arrival">{result}</output>}
    </article>
  </section>;
  return { panel, onSpell: capacity > 0 ? onSpell : undefined };
}
