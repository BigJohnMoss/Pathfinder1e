import { useState } from "react";
import type { ActiveEffect, CharacterAncestry } from "../../../packages/types/src/index.js";
import { DisguiseDisbelief } from "./disguise-hex";
import { activeHumanoidPolymorph, humanoidPolymorphForms } from "./shaman-shapeshift";

export const vainGlamourIllusionId = "witch-hagbound-disguise";
const formPrefix = "witch-hagbound-alter-self-";
const customFormId = formPrefix + "custom";
type CustomForm = NonNullable<ActiveEffect["hagboundForm"]>;
const senses = [
  { key: "darkvision", label: "Darkvision", kind: "darkvision", range: 60 },
  { key: "lowLight", label: "Low-light vision", kind: "low-light-vision", range: undefined },
  { key: "scent", label: "Scent", kind: "scent", range: undefined },
] as const;
export const isVainGlamour = ({ id }: ActiveEffect) => id === vainGlamourIllusionId || id.startsWith(formPrefix);

export function hagboundHumanoidForm(effects: ActiveEffect[], ancestries: CharacterAncestry[]) {
  const effect = effects.find(({ id, target }) => id === customFormId && target === "self");
  const form = effect?.hagboundForm;
  if (!effect || !form) return activeHumanoidPolymorph(effects, ancestries, formPrefix);
  return {
    name: form.name, size: form.size, speed: form.speed, swim: form.swim ? Math.min(form.swimSpeed ?? 30, 30) : undefined,
    strength: form.size === "medium" ? 2 : 0, dexterity: form.size === "small" ? 2 : 0,
    senses: senses.filter(({ key }) => form[key]).map(({ kind, range }) => ({
      kind, range: kind === "darkvision" ? Math.min(form.darkvisionRange ?? 60, 60) : range,
    })),
    effect,
  };
}

export function VainGlamour({ level, charismaModifier, ancestries, effect, restriction, onUse, onEnd }: {
  level: number;
  charismaModifier: number;
  ancestries: CharacterAncestry[];
  effect?: ActiveEffect;
  restriction?: string;
  onUse: (effect: ActiveEffect) => void;
  onEnd: () => void;
}) {
  const [appearance, setAppearance] = useState("");
  const [formId, setFormId] = useState("");
  const [customForm, setCustomForm] = useState<CustomForm>({
    name: "", size: "medium", speed: 30, darkvision: false, lowLight: false, scent: false, swim: false,
  });
  const [customSpeed, setCustomSpeed] = useState("30");
  const [customDarkvision, setCustomDarkvision] = useState("60");
  const [customSwim, setCustomSwim] = useState("30");
  const alterSelf = level >= 12;
  const forms = humanoidPolymorphForms(ancestries);
  const form = forms.find(({ id }) => id === formId);
  const custom = alterSelf && formId === "custom";
  const customName = customForm.name.trim().replace(/\s+/g, " ");
  const speed = Number(customSpeed);
  const validDistance = (value: string, minimum: number) => Boolean(value.trim()) && Number.isInteger(Number(value))
    && Number(value) >= minimum && Number(value) <= 300;
  const validCustomForm = Boolean(customName) && validDistance(customSpeed, 0)
    && (!customForm.darkvision || validDistance(customDarkvision, 1)) && (!customForm.swim || validDistance(customSwim, 1));
  const name = alterSelf ? custom ? customName : form?.name : appearance.trim().replace(/\s+/g, " ");
  const dc = 11 + charismaModifier;
  const canUse = !restriction && Boolean(name) && (!custom || validCustomForm);
  const duration = level * (alterSelf ? 1 : 10);
  return <section className="class-options" aria-label="Witch Vain Glamour">
    <article>
      <h3>Vain Glamour</h3>
      <p>{alterSelf ? "Alter Self" : "Disguise Self"} · standard action · at will · {duration} minutes</p>
      {alterSelf ? <>
        <label>Vain Glamour form<select value={formId} onChange={(event) => setFormId(event.target.value)}>
          <option value="">Choose a form</option>
          {forms.map(({ id, name: formName, size }) => <option value={id} key={id}>{formName} ({size})</option>)}
          <option value="custom">Other humanoid form</option>
        </select></label>
        {custom && <fieldset>
          <legend>Humanoid form</legend>
          <label>Form name<input value={customForm.name} maxLength={54}
            onChange={(event) => setCustomForm({ ...customForm, name: event.target.value })} /></label>
          <label>Form size<select value={customForm.size}
            onChange={(event) => setCustomForm({ ...customForm, size: event.target.value === "small" ? "small" : "medium" })}>
            <option value="medium">Medium</option><option value="small">Small</option>
          </select></label>
          <label>Form land speed in feet<input type="number" min="0" max="300" value={customSpeed}
            onChange={(event) => setCustomSpeed(event.target.value)} /></label>
          {senses.map(({ key, label }) => <label key={key}><input type="checkbox" checked={customForm[key]}
            onChange={(event) => setCustomForm({ ...customForm, [key]: event.target.checked })} /> {label}</label>)}
          <label><input type="checkbox" checked={customForm.swim}
            onChange={(event) => setCustomForm({ ...customForm, swim: event.target.checked })} /> Swim speed</label>
          {customForm.darkvision && <label>Form darkvision range in feet (maximum 60)<input type="number" min="1" max="300" value={customDarkvision}
            onChange={(event) => setCustomDarkvision(event.target.value)} /></label>}
          {customForm.swim && <label>Form swim speed in feet (maximum 30)<input type="number" min="1" max="300" value={customSwim}
            onChange={(event) => setCustomSwim(event.target.value)} /></label>}
        </fieldset>}
      </> : <>
        <p>Visual change only · use your creature type and an apparent height within one foot of your own.</p>
        <label>Vain Glamour appearance<input maxLength={54} value={appearance} onChange={(event) => setAppearance(event.target.value)} /></label>
      </>}
      <button type="button" disabled={!canUse} title={restriction} onClick={() => {
        if (!canUse) return;
        onUse({
          id: alterSelf ? formPrefix + formId : vainGlamourIllusionId, target: "self",
          name: `Vain Glamour · ${name}`, bonus: 0, roundsRemaining: duration * 10,
          ...(alterSelf ? {} : { disguiseDc: dc }),
          ...(custom ? { hagboundForm: { ...customForm, name: customName, speed,
            darkvisionRange: customForm.darkvision ? Math.min(60, Number(customDarkvision)) : undefined,
            swimSpeed: customForm.swim ? Math.min(30, Number(customSwim)) : undefined,
          } } : {}),
          description: alterSelf ? "Alter Self polymorph." : "Visual illusion. An observer who interacts with it can try to disbelieve.",
        });
      }}>{alterSelf ? "Transform with Vain Glamour" : "Disguise with Vain Glamour"}</button>
      {effect && <>
        <output aria-label="Active Vain Glamour">{effect.name} · {effect.roundsRemaining} rounds remaining</output>
        <button type="button" onClick={onEnd} disabled={Boolean(restriction)} title={restriction}>Dismiss Vain Glamour</button>
        {!alterSelf && <DisguiseDisbelief key={effect.name} dc={effect.disguiseDc ?? dc} />}
      </>}
    </article>
  </section>;
}
