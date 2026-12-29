import { useState, type Dispatch, type SetStateAction } from "react";
import { rollDice } from "../../../packages/engine/src/index.js";
import type { ActiveEffect } from "../../../packages/types/src/index.js";

const prefix = "witch-weather-control-area-";
export const weatherControlUseId = "witch-weather-control-daily-use";
const roundsPerMinute = 10;
const ceremonyRounds = 60 * roundsPerMinute;
const manifestationRounds = 10 * roundsPerMinute;
const calmWeather = "Normal seasonal weather";
const choices = {
  Spring: ["Tornado", "Thunderstorm", "Sleet storm", "Hot weather"],
  Summer: ["Torrential rain", "Heat wave", "Hailstorm"],
  Autumn: ["Hot weather", "Cold weather", "Fog", "Sleet"],
  Winter: ["Frigid cold", "Blizzard", "Thaw"],
  "Late winter": ["Hurricane-force winds", "Early spring"],
};
type Season = keyof typeof choices;

function describe(weather: NonNullable<ActiveEffect["weatherControl"]>) {
  if (weather.ceremony) return `Ceremony · ${weather.ceremony} rounds remaining`;
  if (weather.delay) return `${weather.current || "Weather forming"} · ${weather.pending} in ${weather.delay} rounds`;
  return weather.current;
}

export function advanceWeatherControl(effect: ActiveEffect, rounds: number) {
  const weather = effect.weatherControl;
  const remaining = effect.roundsRemaining - rounds;
  if (!weather || remaining <= 0) return [];
  const ceremony = Math.max(0, weather.ceremony - rounds);
  const delay = Math.max(0, weather.delay - Math.max(0, rounds - weather.ceremony));
  const next = {
    ...weather, ceremony, delay,
    current: delay ? weather.current : weather.pending || weather.current,
    pending: delay ? weather.pending : "",
  };
  return [{ ...effect, weatherControl: next, description: describe(next), roundsRemaining: remaining }];
}

export function WeatherControlHex({ effects, restriction, ceremonyRestriction, onEffectsChange }: {
  effects: ActiveEffect[];
  restriction?: string;
  ceremonyRestriction?: string;
  onEffectsChange: Dispatch<SetStateAction<ActiveEffect[]>>;
}) {
  const [area, setArea] = useState("");
  const [season, setSeason] = useState<Season>("Spring");
  const [weather, setWeather] = useState("");
  const [localWeather, setLocalWeather] = useState("");
  const [withFamiliar, setWithFamiliar] = useState(false);
  const [selectedId, setSelectedId] = useState("");
  const [replacement, setReplacement] = useState("");
  const [minutes, setMinutes] = useState("10");
  const areaName = area.trim().replace(/\s+/g, " ");
  const used = effects.some(({ id }) => id === weatherControlUseId);
  const areas = effects.filter(({ weatherControl }) => Boolean(weatherControl));
  const selected = areas.find(({ id }) => id === selectedId) ?? areas[0];
  const selectedWeather = selected?.weatherControl;
  const startBlocked = restriction ?? ceremonyRestriction;
  const canStart = !used && !startBlocked && areaName && weather && withFamiliar;
  const time = Number(minutes);
  const canAdvance = Boolean(minutes.trim()) && Number.isInteger(time) && time > 0 && time <= 1440;
  const seasonChoices = (value: string) => choices[value as Season] ?? [];
  const weatherOptions = (value: string) => [...seasonChoices(value), calmWeather]
    .map((option) => <option value={option} key={option}>{option}</option>);

  const begin = () => {
    if (!canStart) return;
    let id = prefix + areaName.toLowerCase();
    while (effects.some((entry) => entry.id === id)) id += "-";
    const weatherControl = { season, current: "", pending: weather, ceremony: ceremonyRounds, delay: manifestationRounds };
    const effect: ActiveEffect = {
      id, name: areaName, target: "area", bonus: 0, weatherControl, description: describe(weatherControl),
      roundsRemaining: ceremonyRounds + manifestationRounds + rollDice(4, 12, 0).total * 60 * roundsPerMinute,
    };
    const daily: ActiveEffect = {
      id: weatherControlUseId, name: "Weather Control used", target: "self", bonus: 0, roundsRemaining: 1, daysRemaining: 1,
      description: "Weather Control is available once per day.",
    };
    onEffectsChange((current) => current.some((entry) => entry.id === weatherControlUseId) ? current : [...current, daily, effect].slice(-20));
    setSelectedId(id);
    setReplacement("");
  };

  return <section className="class-options" aria-label="Witch Weather Control">
    <article>
      <h3>Weather Control</h3>
      <p>Once per day · one-hour ceremony with the familiar · 2-mile radius · manifests 10 minutes later and lasts 4d12 hours</p>
      <label>Ceremony location<input value={area} maxLength={40} onChange={(event) => setArea(event.target.value)} /></label>
      <label>Local season<select value={season} onChange={(event) => {
        setSeason(event.target.value as Season);
        setWeather("");
      }}>{Object.keys(choices).map((value) => <option key={value}>{value}</option>)}</select></label>
      <label>Desired weather<select value={weather} onChange={(event) => setWeather(event.target.value)}>
        <option value="">Choose locally appropriate weather</option>{weatherOptions(season)}
      </select></label>
      <label><input type="checkbox" checked={withFamiliar} onChange={(event) => setWithFamiliar(event.target.checked)} />
        Familiar is present for the ceremony</label>
      <button type="button" disabled={!canStart} title={startBlocked} onClick={begin}>Begin weather ceremony</button>
      {used && <p>Weather Control already used today.</p>}
      {selected && selectedWeather && <fieldset>
        <legend>Controlled weather</legend>
        <label>Weather area<select value={selected.id} onChange={(event) => {
          setSelectedId(event.target.value);
          setReplacement("");
          setLocalWeather("");
        }}>{areas.map((entry) => <option value={entry.id} key={entry.id}>{entry.name}</option>)}</select></label>
        <output aria-label="Weather Control status">{selected.name} · {describe(selectedWeather)}</output>
        <p>Weather duration remaining after manifestation · {Math.ceil((selected.roundsRemaining - (selectedWeather.current ? 0 : selectedWeather.ceremony + selectedWeather.delay)) / roundsPerMinute)} minutes</p>
        <label>Weather time to advance in minutes<input type="number" min="1" max="1440" value={minutes}
          onChange={(event) => setMinutes(event.target.value)} /></label>
        <button type="button" disabled={!canAdvance} onClick={() => onEffectsChange((current) =>
          current.flatMap((entry) => entry.weatherControl ? advanceWeatherControl(entry, time * roundsPerMinute) : [entry]))}>
          Advance weather time</button>
        {selectedWeather.ceremony > 0 && <button type="button" onClick={() =>
          onEffectsChange((current) => current.filter(({ id }) => id !== selected.id))}>Record ceremony interruption</button>}
        {selectedWeather.current && <>
          <label>Replacement weather<select value={replacement} onChange={(event) => setReplacement(event.target.value)}>
            <option value="">Choose locally appropriate weather</option>{weatherOptions(selectedWeather.season)}
          </select></label>
          <label>General direction or intensity<input value={localWeather} maxLength={80}
            onChange={(event) => setLocalWeather(event.target.value)} /></label>
          <button type="button" disabled={Boolean(restriction) || !replacement} title={restriction} onClick={() =>
            onEffectsChange((current) => current.map((entry) => {
              if (entry.id !== selected.id || !entry.weatherControl) return entry;
              const next = { ...entry.weatherControl, delay: manifestationRounds,
                pending: localWeather.trim() ? `${replacement} (${localWeather.trim()})` : replacement };
              return { ...entry, weatherControl: next, description: describe(next) };
            }))}>Designate weather change</button>
        </>}
      </fieldset>}
    </article>
  </section>;
}
