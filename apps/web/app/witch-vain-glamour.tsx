import { useState } from "react";
import type { ActiveEffect, CharacterAncestry } from "../../../packages/types/src/index.js";
import { DisguiseDisbelief } from "./disguise-hex";
import { activeHumanoidPolymorph, humanoidPolymorphForms } from "./shaman-shapeshift";

export const vainGlamourIllusionId = "witch-hagbound-disguise";
const formPrefix = "witch-hagbound-alter-self-";
export const isVainGlamour = ({ id }: ActiveEffect) => id === vainGlamourIllusionId || id.startsWith(formPrefix);
export const hagboundHumanoidForm = (effects: ActiveEffect[], ancestries: CharacterAncestry[]) =>
  activeHumanoidPolymorph(effects, ancestries, formPrefix);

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
  const alterSelf = level >= 12;
  const forms = humanoidPolymorphForms(ancestries);
  const form = forms.find(({ id }) => id === formId);
  const name = appearance.trim().replace(/\s+/g, " ");
  const dc = 11 + charismaModifier;
  const canUse = !restriction && (alterSelf ? Boolean(form) : Boolean(name));
  const duration = level * (alterSelf ? 1 : 10);
  return <section className="class-options" aria-label="Witch Vain Glamour">
    <article>
      <h3>Vain Glamour</h3>
      <p>{alterSelf ? "Alter Self" : "Disguise Self"} · standard action · at will · {duration} minutes</p>
      {alterSelf ? <label>Vain Glamour form<select value={formId} onChange={(event) => setFormId(event.target.value)}>
        <option value="">Choose a form</option>
        {forms.map(({ id, name: formName, size }) => <option value={id} key={id}>{formName} ({size})</option>)}
      </select></label> : <>
        <p>Visual change only · use your creature type and an apparent height within one foot of your own.</p>
        <label>Vain Glamour appearance<input maxLength={54} value={appearance} onChange={(event) => setAppearance(event.target.value)} /></label>
      </>}
      <button type="button" disabled={!canUse} title={restriction} onClick={() => {
        if (!canUse || alterSelf && !form) return;
        onUse({
          id: form && alterSelf ? formPrefix + form.id : vainGlamourIllusionId, target: "self",
          name: `Vain Glamour · ${alterSelf ? form?.name : name}`, bonus: 0, roundsRemaining: duration * 10,
          ...(alterSelf ? {} : { disguiseDc: dc }),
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
