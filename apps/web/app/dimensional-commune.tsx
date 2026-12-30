import { useState, type Dispatch, type SetStateAction } from "react";
import { rollD20Check, rollDice } from "../../../packages/engine/src/index.js";
import type { ActiveEffect } from "../../../packages/types/src/index.js";

export const dimensionalCommuneFeatureId = "witch-dimensional-occultist-commune-with-familiar-sp-8";
export const dimensionalCommuneBacklashId = "dimensional-commune-backlash";
const cooldownId = "dimensional-commune-cooldown";
const questionId = "dimensional-commune-question";
const contactPrefix = "dimensional-commune-contact-";
export const isDimensionalContact = ({ id }: ActiveEffect) => id.startsWith(contactPrefix) || id === questionId;

const planes = [
  { label: "Elemental Plane", dc: 7, thresholds: [34, 62, 83] },
  { label: "Positive or Negative Energy Plane", dc: 8, thresholds: [39, 65, 86] },
  { label: "Astral Plane", dc: 9, thresholds: [44, 67, 88] },
  { label: "Outer Plane, demigod", dc: 10, thresholds: [49, 70, 91] },
  { label: "Outer Plane, lesser deity", dc: 12, thresholds: [60, 75, 95] },
  { label: "Outer Plane, intermediate deity", dc: 14, thresholds: [73, 81, 98] },
  { label: "Outer Plane, greater deity", dc: 16, thresholds: [88, 90, 99] },
];

export function DimensionalCommune({ level, familiar, intelligence, effects, restriction, onEffectsChange }: {
  level: number;
  familiar?: string;
  intelligence: number;
  effects: ActiveEffect[];
  restriction?: string;
  onEffectsChange: Dispatch<SetStateAction<ActiveEffect[]>>;
}) {
  const [planeChoice, setPlaneChoice] = useState(0);
  const [question, setQuestion] = useState("");
  const [checkText, setCheckText] = useState("");
  const [answer, setAnswer] = useState("");
  const cooldown = effects.find(({ id }) => id === cooldownId)?.daysRemaining ?? 0;
  const contact = effects.find(({ id }) => id.startsWith(contactPrefix));
  const contactMatch = contact?.id.match(/^dimensional-commune-contact-([0-6])-(pending|connected)$/);
  const planeNumber = contactMatch ? Number(contactMatch[1]) : planeChoice;
  const firstQuestion = contactMatch?.[2] === "pending";
  const plane = planes[planeNumber];
  const budget = Math.floor(level / 2);
  const askedThisRound = effects.some(({ id }) => id === questionId);
  const canBegin = Boolean(familiar && !restriction && !cooldown && !contact);
  const canAsk = Boolean(contact && familiar && !restriction && !askedThisRound && question.trim());

  const begin = () => {
    if (!canBegin) return;
    const week: ActiveEffect = {
      id: cooldownId, name: "Commune with Familiar use", target: "self",
      bonus: 0, roundsRemaining: 1, daysRemaining: 7, description: "Recovers after one week.",
    };
    const pending: ActiveEffect = {
      id: `${contactPrefix}${planeNumber}-pending`, name: `Commune with Familiar · ${plane.label}`,
      target: "self", bonus: budget, roundsRemaining: 2, description: "Concentrate to ask one question each round.",
    };
    onEffectsChange((current) => current.some(({ id }) => id === cooldownId) ? current : [...current, week, pending].slice(-20));
    setCheckText("");
    setAnswer("");
  };

  const ask = () => {
    if (!canAsk || !contact) return;
    const check = firstQuestion ? rollD20Check(intelligence + 4) : undefined;
    const failed = Boolean(check && check.total < plane.dc);
    if (check) setCheckText(`Intelligence check ${check.total} (rolled ${check.natural}, includes +4) vs. DC ${plane.dc}. ${failed
      ? "No answer. Intelligence and Charisma fall to 8, and arcane spellcasting is blocked for 24 hours."
      : "Contact established."}`);
    const marker: ActiveEffect = {
      id: questionId, name: "Familiar answered a question", target: "self",
      bonus: 0, roundsRemaining: 1, description: "A question takes one round of concentration.",
    };
    onEffectsChange((current) => {
      if (!current.some(({ id }) => id === contact.id) || current.some(({ id }) => id === questionId)) return current;
      const others = current.filter(({ id }) => id !== contact.id);
      if (failed) {
        const backlash: ActiveEffect = {
          id: dimensionalCommuneBacklashId, name: "Commune with Familiar backlash", target: "self",
          bonus: 0, roundsRemaining: 1, daysRemaining: 1, description: "Intelligence and Charisma are limited to 8. Arcane spells are unavailable.",
        };
        return [...others, backlash].slice(-20);
      }
      const remaining = contact.bonus - 1;
      const connected = { ...contact, id: `${contactPrefix}${planeNumber}-connected`, bonus: remaining, roundsRemaining: 2 };
      return [...others, marker, ...(remaining > 0 ? [connected] : [])].slice(-20);
    });
    if (failed) {
      setAnswer("");
      return;
    }
    const percentile = rollDice(1, 100).total;
    const [truth, ignorance, lie] = plane.thresholds;
    const category = percentile <= truth ? "True answer" : percentile <= ignorance ? "Doesn’t know"
      : percentile <= lie ? "Intentional lie" : "Random answer";
    setAnswer(`${question.trim()} — ${category} (rolled ${percentile}).`);
    setQuestion("");
  };

  return <section className="class-options" aria-label="Commune with Familiar">
    <article>
      <h3>Commune with Familiar</h3>
      <p>Contact Other Plane · 10 minutes · Witch caster level {level} · up to {budget} questions.</p>
      <label>Plane or power to contact<select value={planeNumber} disabled={Boolean(contact)} onChange={(event) => setPlaneChoice(Number(event.target.value))}>
        {planes.map(({ label }, index) => <option value={index} key={label}>{label}</option>)}
      </select></label>
      <p>Intelligence check +4 from your familiar · DC {plane.dc}.</p>
      {!familiar && <p>Choose your familiar in Features to use this ability.</p>}
      <button type="button" disabled={!canBegin} title={restriction} onClick={begin}>Begin contact through familiar</button>
      {cooldown > 0 && <output aria-label="Commune with Familiar cooldown">{cooldown} day{cooldown === 1 ? "" : "s"} until available</output>}
      {contact && <>
        <output aria-label="Familiar questions remaining">{contact.bonus} question{contact.bonus === 1 ? "" : "s"} remaining</output>
        <label>Question for the contacted power<input maxLength={120} value={question} onChange={(event) => setQuestion(event.target.value)} /></label>
        <button type="button" disabled={!canAsk} title={restriction} onClick={ask}>Ask question (standard action)</button>
        <button type="button" onClick={() => onEffectsChange((current) => current.filter(({ id }) => id !== contact.id))}>End contact</button>
      </>}
      {checkText && <output aria-label="Commune Intelligence check">{checkText}</output>}
      {answer && <details><summary>Reveal the answer category for the GM</summary><output aria-label="Familiar answer category">{answer}</output></details>}
    </article>
  </section>;
}
