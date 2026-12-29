import { useState, type Dispatch, type SetStateAction } from "react";
import { rollD20Check } from "../../../packages/engine/src/index.js";
import {
  eligibleSpecificPatrons, infernalPreparationKey, specificPatronAlignmentKey, specificPatronBrokenKey, specificPatronKey,
  specificPatronMetalArmorKey, type SpecificWitchPatron,
} from "../../../packages/engine/src/witch-specific-patrons.js";
import type { ActiveEffect } from "../../../packages/types/src/index.js";

export const greenWhispersContactKey = "witch-specific-patron-iron-contact";
export const shadowboundBrightLightKey = "witch-specific-patron-bright-light";
export const shadowboundBlindId = "witch-shadowbound-blinded";
export const feyGiftsUsedId = "witch-fey-gifts-used";

export function SpecificPatronChoice({ theme, alignment, patron, choices, suspension, onChoicesChange }: {
  theme: string; alignment: string; patron?: SpecificWitchPatron; choices: Record<string, string>; suspension?: string;
  onChoicesChange: Dispatch<SetStateAction<Record<string, string>>>;
}) {
  const available = eligibleSpecificPatrons(theme, alignment);
  if (!available.length && !patron) return null;
  const choicesForTheme = available.some(({ id }) => id === patron?.id) || !patron ? available : [...available, patron];
  return <section className="class-options" aria-label="Witch specific patron">
    <article>
      <h3>Specific patron</h3>
      <label>Specific patron<select value={patron?.id ?? ""} onChange={(event) => {
        const id = event.target.value;
        onChoicesChange((current) => ({ ...current, [specificPatronKey]: id, [specificPatronAlignmentKey]: id ? alignment : "",
          [specificPatronBrokenKey]: "", [specificPatronMetalArmorKey]: "", [greenWhispersContactKey]: "", [shadowboundBrightLightKey]: "" }));
      }}>
        <option value="">Standard patron</option>
        {choicesForTheme.map(({ id, name }) => <option value={id} key={id}>{name}</option>)}
      </select></label>
      {patron && <>
        <p>Granted hex · {patron.hexName}</p>
        <p>{patron.drawback}</p>
        <ul aria-label="Patron spell replacements">{Object.entries(patron.spells).map(([rank, spell]) =>
          <li key={rank}>Witch level {Number(rank) * 2} · {spell}</li>)}</ul>
        {suspension && <p role="status">{suspension}</p>}
        <p><a href="https://www.aonprd.com/UniquePatrons.aspx" target="_blank" rel="noreferrer">Published specific patron rules</a></p>
      </>}
    </article>
  </section>;
}

type Saves = { fortitude: number; reflex: number; will: number };
const valid = (input: string, minimum: number, maximum: number) =>
  Boolean(input.trim()) && Number.isInteger(Number(input)) && Number(input) >= minimum && Number(input) <= maximum;

export function SpecificPatronPlay({ patron, choices, effects, saves, suspension, onChoicesChange, onEffectsChange }: {
  patron: SpecificWitchPatron; choices: Record<string, string>; effects: ActiveEffect[]; saves: Saves; suspension?: string;
  onChoicesChange: Dispatch<SetStateAction<Record<string, string>>>; onEffectsChange: Dispatch<SetStateAction<ActiveEffect[]>>;
}) {
  const [modifier, setModifier] = useState("0");
  const [original, setOriginal] = useState("");
  const [saveType, setSaveType] = useState<keyof Saves>("will");
  const [saveDc, setSaveDc] = useState("15");
  const [result, setResult] = useState("");
  const pactBroken = choices[specificPatronBrokenKey] === "yes";
  const feyUse = effects.find(({ id }) => id === feyGiftsUsedId);
  const preparation = effects.find(({ id }) => id === infernalPreparationKey);
  const inBrightLight = choices[shadowboundBrightLightKey] === "yes";
  const blinded = effects.some(({ id }) => id === shadowboundBlindId);
  const savePenalty = patron.id === "empath" ? 5 : 2;
  const conditionSave = patron.id === "empath" || patron.id === "outer-gods";
  const toggle = (id: string, checked: boolean) => onChoicesChange((current) => ({ ...current, [id]: checked ? "yes" : "" }));

  return <section className="class-options" aria-label={`${patron.name} obligations`}>
    <article>
      <h3>{patron.name}</h3>
      {suspension && <p role="status">{suspension} Witch spells and hexes are unavailable.</p>}
      <p>{patron.drawback}</p>
      {conditionSave && <fieldset>
        <legend>{patron.id === "empath" ? "Save against emotion" : "Save against confusion or emotion"}</legend>
        <label>Saving throw<select value={saveType} onChange={(event) => setSaveType(event.target.value as keyof Saves)}>
          <option value="fortitude">Fortitude</option><option value="reflex">Reflex</option><option value="will">Will</option>
        </select></label>
        <label>Save DC<input type="number" min="1" max="999" value={saveDc} onChange={(event) => setSaveDc(event.target.value)} /></label>
        <button type="button" disabled={!valid(saveDc, 1, 999)} onClick={() => {
          const save = rollD20Check(saves[saveType] - savePenalty);
          const success = save.natural === 20 || save.natural !== 1 && save.total >= Number(saveDc);
          setResult(`Save ${save.total} (rolled ${save.natural}, −${savePenalty} from patron) vs. DC ${saveDc}. ${success
            ? "Success." + (patron.id === "outer-gods" ? " Apply the original effect for at least one round." : "") : "Failure."}`);
        }}>Roll patron-affected save</button>
      </fieldset>}
      {patron.id === "fey-gifts" && <fieldset>
        <legend>Daily jinx</legend>
        <label>Original natural d20<input type="number" min="1" max="20" value={original} onChange={(event) => setOriginal(event.target.value)} /></label>
        <label>Original roll modifier<input type="number" min="-99" max="99" value={modifier} onChange={(event) => setModifier(event.target.value)} /></label>
        <button type="button" disabled={Boolean(feyUse) || !valid(original, 1, 20) || !valid(modifier, -99, 99)} onClick={() => {
          const reroll = rollD20Check(Number(modifier));
          const use = Math.min(Number(original), reroll.natural);
          const text = `Original ${original} · reroll ${reroll.natural} · keep ${use} for a total of ${use + Number(modifier)}.`;
          onEffectsChange((current) => current.some(({ id }) => id === feyGiftsUsedId) ? current : [...current, {
            id: feyGiftsUsedId, name: "Fey Gifts jinx used", target: "self" as const, bonus: 0, roundsRemaining: 1, daysRemaining: 1,
            description: text,
          }].slice(-20));
        }}>Apply GM’s daily jinx</button>
        {feyUse && <output aria-label="Fey Gifts result">{feyUse.description}</output>}
      </fieldset>}
      {patron.id === "green-whispers" && <>
        <label><input type="checkbox" checked={choices[greenWhispersContactKey] === "yes"} onChange={(event) =>
          toggle(greenWhispersContactKey, event.target.checked)} /> In contact with iron or steel</label>
        <label><input type="checkbox" checked={choices[specificPatronMetalArmorKey] === "yes"} onChange={(event) =>
          toggle(specificPatronMetalArmorKey, event.target.checked)} /> Wearing metal armor</label>
      </>}
      {patron.id === "infernal-contract" && <p aria-label="Infernal preparation status">{preparation?.description ?? "Refresh your Witch spells to perform today’s infernal preparation."}</p>}
      {patron.id === "shadowbound" && <>
        <label><input type="checkbox" checked={inBrightLight} onChange={(event) => {
          const checked = event.target.checked;
          toggle(shadowboundBrightLightKey, checked);
          onEffectsChange((current) => [...current.filter(({ id }) => id !== shadowboundBlindId), ...(checked ? [{
            id: shadowboundBlindId, name: "Shadowbound light blindness", target: "self" as const, bonus: 0,
            roundsRemaining: 1, description: "Blinded for one round after entering bright light.",
          }] : [])].slice(-20));
        }} /> In bright light</label>
        {inBrightLight && <output aria-label="Shadowbound light effect">{blinded ? "Blinded for this round." : "Dazzled while in bright light."}</output>}
      </>}
      <button type="button" onClick={() => toggle(specificPatronBrokenKey, !pactBroken)}>
        {pactBroken ? "Record restoration of the pact" : "Record breaking the pact"}</button>
      {result && <output aria-label="Patron obligation result">{result}</output>}
    </article>
  </section>;
}
