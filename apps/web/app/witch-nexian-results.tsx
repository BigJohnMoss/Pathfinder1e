import { useState, type Dispatch, type SetStateAction } from "react";
import { rollD20Check } from "../../../packages/engine/src/index.js";
import type { ActiveEffect, CharacterSpell } from "../../../packages/types/src/index.js";

export const prepareResultsFeatureId = "witch-nexian-spellspy-prepare-results-su-4";
const observedPrefix = "nexian-observed-";
const observedLabel = "Divination observed · ";
const storageId = "witch-nexian-stored-results";
type StoredResult = { id: string; name: string; level: number; result: string };

export const recentNexianDivination = (spell: CharacterSpell, level: number): ActiveEffect => ({
  id: observedPrefix + (spell.baseSpellId ?? spell.id), name: observedLabel + spell.name, target: "self",
  bonus: level, daysRemaining: 1, roundsRemaining: 1, description: "Available to Prepare Results for 24 hours.",
});

function readResults(raw?: string): StoredResult[] {
  try {
    const value = JSON.parse(raw ?? "[]");
    if (Array.isArray(value)) return value.filter((row): row is StoredResult => row && typeof row.id === "string"
      && typeof row.name === "string" && Number.isInteger(row.level) && row.level >= 0 && row.level <= 9 && typeof row.result === "string");
  } catch { return []; }
  return [];
}

export function PrepareResults({ level, modifier, maximum, effects, options, onOptions, restriction }: {
  level: number;
  modifier: number;
  maximum: number;
  effects: ActiveEffect[];
  options: Record<string, string>;
  onOptions: Dispatch<SetStateAction<Record<string, string>>>;
  restriction?: string;
}) {
  const [results, setResults] = useState<Record<string, string>>({});
  const [incoming, setIncoming] = useState("");
  const [will, setWill] = useState("0");
  const [obvious, setObvious] = useState(false);
  const [log, setLog] = useState("");
  const observed = effects.filter(({ id }) => id.startsWith(observedPrefix));
  const stored = readResults(options[storageId]);
  const drafts = observed.flatMap(({ id, bonus, name }) => results[id]?.trim()
    ? [{ id, level: bonus, name: name.slice(observedLabel.length), result: results[id].trim() }] : []);
  const merged = [...stored.filter(({ id }) => !drafts.some((spell) => spell.id === id)), ...drafts];
  const projected = merged.reduce((sum, item) => sum + item.level, 0);
  const canStore = drafts.length > 0 && projected <= maximum && !restriction;
  const incomingResult = stored.find(({ id }) => id === incoming);
  const dc = 10 + Math.floor(level / 2) + modifier;

  const store = () => {
    if (!canStore) return;
    onOptions((choices) => ({ ...choices, [storageId]: JSON.stringify(merged) }));
    setResults({});
    setLog(`Stored ${drafts.length} divination ${drafts.length === 1 ? "result" : "results"}.`);
  };
  const remove = (id: string) => onOptions((choices) => ({
    ...choices, [storageId]: JSON.stringify(readResults(choices[storageId]).filter((item) => item.id !== id)),
  }));
  const transmit = () => {
    if (!incomingResult || (!obvious && (!will.trim() || !Number.isInteger(Number(will))))) return;
    const save = obvious ? undefined : rollD20Check(Number(will));
    const recognized = !save || save.natural === 20 || (save.natural !== 1 && save.total >= dc);
    remove(incomingResult.id);
    setIncoming("");
    setLog(`${incomingResult.name} transmitted: ${incomingResult.result} ${save ? `Will ${save.total} (rolled ${save.natural}) vs. DC ${dc}. ` : ""}${recognized ? "The rival recognizes the falsification." : "The rival accepts the result."}`);
  };

  return <section className="class-options" aria-label="Prepare Results">
    <article>
      <h3>Prepare Results</h3>
      <p>Stored spell levels <output aria-label="Stored divination capacity">{stored.reduce((sum, item) => sum + item.level, 0)} of {maximum}</output></p>
      {observed.length ? observed.map(({ id, name, bonus }) => <label key={id}>{name.slice(observedLabel.length)} result (level {bonus})
        <input value={results[id] ?? ""} maxLength={300} onChange={(event) => {
          const value = event.target.value;
          setResults((current) => ({ ...current, [id]: value }));
        }} />
      </label>) : <p>Cast a divination to capture its result for the next 24 hours.</p>}
      <button type="button" disabled={!canStore} onClick={store}>Store results (standard action)</button>
      {restriction && <p role="status">{restriction}</p>}
      {stored.length > 0 && <>
        <ul>{stored.map((item) => <li key={item.id}>{item.name} · {item.result}
          <button type="button" onClick={() => remove(item.id)}>Discard {item.name} result</button>
        </li>)}</ul>
        <label>Rival’s matching divination <select value={incoming} onChange={(event) => setIncoming(event.target.value)}>
          <option value="">Choose a spell</option>
          {stored.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
        </select></label>
        <label><input type="checkbox" checked={obvious} onChange={(event) => setObvious(event.target.checked)} /> The falsification is obvious</label>
        {!obvious && <label>Rival Will modifier <input type="number" step={1} value={will} onChange={(event) => setWill(event.target.value)} /></label>}
        <button type="button" disabled={!incomingResult || (!obvious && (!will.trim() || !Number.isInteger(Number(will))))} onClick={transmit}>Transmit prepared result</button>
      </>}
      {log && <output aria-label="Prepare Results outcome" aria-live="polite">{log}</output>}
    </article>
  </section>;
}
