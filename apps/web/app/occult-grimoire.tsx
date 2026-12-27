import { useState } from "react";

const grimoireMissingId = "shaman-true-silvered-throne-grimoire-missing";
const grimoireWorkDaysId = "shaman-true-silvered-throne-grimoire-work-days";
const replacementDays = 7;

export function occultGrimoireState(options: Record<string, string>) {
  const missing = options[grimoireMissingId] === "yes";
  const days = Number(options[grimoireWorkDaysId] ?? 0);
  return { missing, daysRemaining: missing && Number.isInteger(days) && days > 0 ? Math.min(days, replacementDays) : 0 };
}

export function updateOccultGrimoire(options: Record<string, string>, missing: boolean, daysRemaining: number) {
  return { ...options, [grimoireMissingId]: missing ? "yes" : "", [grimoireWorkDaysId]: missing && daysRemaining ? String(daysRemaining) : "" };
}

export function OccultGrimoire({ missing, daysRemaining, melded, blocked, onChange }: {
  missing: boolean;
  daysRemaining: number;
  melded: boolean;
  blocked?: string;
  onChange: (missing: boolean, daysRemaining: number) => void;
}) {
  const [daysInput, setDaysInput] = useState("1");
  const days = Number(daysInput);
  const canAdvance = Number.isSafeInteger(days) && days > 0;
  return <section className="class-options" aria-label="Occult Grimoire">
    <article>
      <h3>Occult Grimoire</h3>
      <label><input type="checkbox" checked={!missing && !melded} disabled={melded}
        onChange={(event) => onChange(!event.target.checked, 0)} /> Occult Grimoire available</label>
      {blocked && <p>{blocked}</p>}
      {missing && !daysRemaining && <button type="button" disabled={melded} onClick={() =>
        onChange(true, replacementDays)}>Begin grimoire replacement</button>}
      {missing && daysRemaining > 0 && <>
        <p>{daysRemaining} {daysRemaining === 1 ? "day of work remains" : "days of work remain"}.</p>
        <label>Grimoire replacement days worked<input type="number" min="1" max={daysRemaining} step="1" value={daysInput}
          onChange={(event) => setDaysInput(event.target.value)} /></label>
        <button type="button" disabled={!canAdvance || melded} onClick={() => {
          const remaining = Math.max(0, daysRemaining - days);
          onChange(remaining > 0, remaining);
        }}>Advance grimoire replacement</button>
      </>}
    </article>
  </section>;
}
