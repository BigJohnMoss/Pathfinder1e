import { useState } from "react";
import { rollD20Check } from "../../../packages/engine/src/index.js";
import type { CharacterSpell } from "../../../packages/types/src/index.js";

export const wyrmStudyId = "wyrm-witch-spellbook-study";
type StudyRecord = {
  book: string;
  spellId: string;
  nights: number;
  result?: "copied" | "erased";
};

export function readWyrmStudy(value?: string): StudyRecord[] {
  try {
    const records: unknown = JSON.parse(value ?? "[]");
    if (!Array.isArray(records)) return [];
    return records.filter((row): row is StudyRecord => row && typeof row.book === "string" && Boolean(row.book.trim())
      && typeof row.spellId === "string" && Number.isInteger(row.nights) && row.nights >= 0 && row.nights <= 9
      && (row.result === undefined || row.result === "copied" || row.result === "erased"));
  } catch {
    return [];
  }
}

const normalizeBook = (name: string) => name.trim().replace(/\s+/g, " ").toLowerCase();
const sameStudy = (left: StudyRecord, right: Pick<StudyRecord, "book" | "spellId">) =>
  left.spellId === right.spellId && normalizeBook(left.book) === normalizeBook(right.book);

export function WyrmSpellbookStudy({ funded, spells, knownSpellIds, records, spellcraft, trained, onChange }: {
  funded: boolean; spells: CharacterSpell[]; knownSpellIds: readonly string[];
  records: StudyRecord[]; spellcraft: number; trained: boolean;
  onChange: (update: (records: StudyRecord[]) => StudyRecord[]) => void;
}) {
  const [book, setBook] = useState("");
  const [query, setQuery] = useState("");
  const [spellId, setSpellId] = useState("");
  const [storedInHoard, setStoredInHoard] = useState(false);
  const [result, setResult] = useState("");
  const [open, setOpen] = useState(false);
  const name = book.trim().replace(/\s+/g, " ");
  const known = new Set(knownSpellIds);
  const eligible = open ? spells.filter((spell) => (spell.levelByClass.witch ?? 0) > 0
    && spell.levelByClass.wizard !== undefined && !known.has(spell.id)) : [];
  const matches = eligible.filter(({ name }) => name.toLowerCase().includes(query.trim().toLowerCase()));
  const selectedSpell = matches.find(({ id }) => id === spellId);
  const proposed = { book: name, spellId };
  const existing = records.find((row) => sameStudy(row, proposed));
  const ready = Boolean(funded && storedInHoard && name && selectedSpell && !existing);
  const bookStudy = (record: StudyRecord, update: (entry: StudyRecord) => StudyRecord) => onChange((current) =>
    current.map((entry) => sameStudy(entry, record) && !entry.result ? update(entry) : entry));
  const rollCopy = (record: StudyRecord, spell: CharacterSpell, spellLevel: number) => {
    if (!funded || !trained || record.result || record.nights < spellLevel) return;
    const dc = 15 + spellLevel;
    const roll = rollD20Check(spellcraft);
    const success = roll.total >= dc;
    bookStudy(record, (entry) => ({ ...entry, result: success ? "copied" : "erased" }));
    setResult(`${spell.name} · Spellcraft ${roll.total} (rolled ${roll.natural}) vs. DC ${dc}. ${success
      ? "Added to the hoard and erased from the wizard’s spellbook." : "Erased from the wizard’s spellbook."}`);
  };

  return <details className="archetype-spell-controls" onToggle={(event) => setOpen(event.currentTarget.open)}>
    <summary>Study a wizard’s spellbook</summary>
    {open && <>
      <p>Keep the book in your hoard during study. Sleep on it for one night per Witch spell level, then attempt Spellcraft.</p>
      <label>Wizard spellbook name<input maxLength={54} value={book} onChange={(event) => { setBook(event.target.value); setStoredInHoard(false); }} /></label>
      <label>Find a spell in the wizard’s book<input type="search" value={query} onChange={(event) => {
        setQuery(event.target.value);
        setSpellId("");
      }} /></label>
      <label>Spell to study<select value={spellId} onChange={(event) => setSpellId(event.target.value)}>
        <option value="">Select a spell</option>
        {matches.map((spell) => <option value={spell.id} key={spell.id}>{spell.name} (Witch {spell.levelByClass.witch})</option>)}
      </select></label>
      <label><input type="checkbox" checked={storedInHoard} onChange={(event) => setStoredInHoard(event.target.checked)} /> The spellbook is in the hoard</label>
      {existing?.result && <p>This spell entry has been erased from {name}.</p>}
      <button type="button" disabled={!ready} onClick={() => {
        if (!ready) return;
        onChange((current) => current.some((row) => sameStudy(row, proposed)) ? current : [...current, { ...proposed, nights: 0 }]);
      }}>Start spellbook study</button>
      {records.flatMap((record) => {
        const spell = spells.find(({ id }) => id === record.spellId);
        if (!spell) return [];
        const spellLevel = spell.levelByClass.witch ?? 0;
        return [<article key={`${normalizeBook(record.book)}-${record.spellId}`}>
          <h4>{spell.name} · {record.book}</h4>
          {record.result
            ? <p>{record.result === "copied" ? "Copied into your hoard and erased from the book." : "Erased from the book."}</p>
            : <>
              <output aria-label={`Study nights for ${spell.name} in ${record.book}`}>{record.nights} of {spellLevel} nights recorded</output>
              <button type="button" disabled={!funded || record.nights >= spellLevel}
                onClick={() => bookStudy(record, (entry) => ({ ...entry, nights: Math.min(spellLevel, entry.nights + 1) }))}>Record a night on this spellbook</button>
              <button type="button" disabled={!funded || !trained || record.nights < spellLevel} onClick={() => rollCopy(record, spell, spellLevel)}>
                Roll Spellcraft (DC {15 + spellLevel})
              </button>
              {!trained && <p>You need a Spellcraft rank to attempt to copy this spell.</p>}
            </>}
        </article>];
      })}
      {result && <output aria-label="Spellbook study result">{result}</output>}
    </>}
  </details>;
}
