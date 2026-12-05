import { useState } from "react";
import { felineFormsAtLevel, type ActiveGuardianFeline } from "./guardian-feline";

type DefensiveAidTiming = { ally: string; offTurn: boolean };
export type DefensiveAidInput = DefensiveAidTiming & (
  | { kind: "attack"; modifier: number; armorClass: number }
  | { kind: "reflex"; modifier: number; dc: number; damageOnSuccess: number }
);

export type DefensiveMasteryResult = { ally: string; damage: number };

export function DefensiveAidControls({ remaining, allowedArmor, canReact, swiftUsed, nextSwiftReserved, mastery,
  pendingDamage, canSpendKi, onAid, onNegate, onKeepDamage }: {
  remaining: number;
  allowedArmor: boolean;
  canReact: boolean;
  swiftUsed: boolean;
  nextSwiftReserved: boolean;
  mastery: boolean;
  pendingDamage?: DefensiveMasteryResult;
  canSpendKi: boolean;
  onAid: (input: DefensiveAidInput) => void;
  onNegate: () => void;
  onKeepDamage: () => void;
}) {
  const [ally, setAlly] = useState("");
  const [adjacent, setAdjacent] = useState(false);
  const [offTurn, setOffTurn] = useState(true);
  const [kind, setKind] = useState<DefensiveAidInput["kind"]>("attack");
  const [attack, setAttack] = useState("0");
  const [armorClass, setArmorClass] = useState("10");
  const [reflex, setReflex] = useState("0");
  const [dc, setDc] = useState("10");
  const [damage, setDamage] = useState("0");
  const actionBlocked = nextSwiftReserved || (!offTurn && swiftUsed);
  const blocked = !ally.trim() || !adjacent || !allowedArmor || !canReact || actionBlocked || remaining < 1 || Boolean(pendingDamage);
  const validNumber = (value: string, minimum: number, maximum: number) =>
    value.trim() !== "" && Number.isInteger(Number(value)) && Number(value) >= minimum && Number(value) <= maximum;
  const validRoll = kind === "attack"
    ? validNumber(attack, -99, 99) && validNumber(armorClass, 1, 995)
    : validNumber(reflex, -99, 99) && validNumber(dc, 1, 999) && (!mastery || validNumber(damage, 0, 9999));

  return <section className="combat-roller" aria-labelledby="defensive-aid-heading">
    <div><h4 id="defensive-aid-heading">Defensive Aid</h4>
      <p>{remaining} uses left today. Choose before the roll to give an adjacent ally a +4 circumstance bonus.</p>
    </div>
    <div className="quick-hp-controls">
      <label>Ally name<input maxLength={60} value={ally} onChange={(event) => setAlly(event.target.value)} /></label>
      <label>Incoming threat<select value={kind} onChange={(event) => setKind(event.target.value === "reflex" ? "reflex" : "attack")}>
        <option value="attack">Attack against the ally</option><option value="reflex">Damaging effect with a Reflex save</option>
      </select></label>
      {kind === "attack" ? <>
        <label>Enemy attack modifier<input type="number" min={-99} max={99} value={attack} onChange={(event) => setAttack(event.target.value)} /></label>
        <label>Ally AC before aid<input type="number" min={1} max={995} value={armorClass} onChange={(event) => setArmorClass(event.target.value)} /></label>
      </> : <>
        <label>Ally Reflex modifier before aid<input type="number" min={-99} max={99} value={reflex} onChange={(event) => setReflex(event.target.value)} /></label>
        <label>Reflex save DC against the ally<input type="number" min={1} max={999} value={dc} onChange={(event) => setDc(event.target.value)} /></label>
        {mastery && <label>Damage on a successful save<input type="number" min={0} max={9999} value={damage} onChange={(event) => setDamage(event.target.value)} /></label>}
      </>}
      <label className="attack-damage-toggle"><input type="checkbox" checked={adjacent} onChange={(event) => setAdjacent(event.target.checked)} />Ally is adjacent</label>
      <label className="attack-damage-toggle"><input type="checkbox" checked={offTurn} onChange={(event) => setOffTurn(event.target.checked)} />Outside your turn</label>
      <button type="button" disabled={blocked || !validRoll} onClick={() => {
        const timing = { ally: ally.trim(), offTurn };
        onAid(kind === "attack"
          ? { ...timing, kind, modifier: Number(attack), armorClass: Number(armorClass) }
          : { ...timing, kind, modifier: Number(reflex), dc: Number(dc), damageOnSuccess: mastery ? Number(damage) : 0 });
      }}>Use Defensive Aid and roll</button>
    </div>
    {!allowedArmor && <p className="hint">Defensive Aid requires light armor or no armor.</p>}
    {!canReact && <p className="hint">You cannot take an immediate action in your current condition.</p>}
    {actionBlocked && <p className="hint">Your swift action for this timing is already committed.</p>}
    {mastery && pendingDamage && <div>
      <p role="status">{pendingDamage.ally} succeeded and would take {pendingDamage.damage} damage.</p>
      <div className="quick-rolls">
        <button type="button" disabled={!canSpendKi} onClick={onNegate}>Negate damage with Defensive Mastery (1 ki)</button>
        <button type="button" className="secondary-button" onClick={onKeepDamage}>Keep remaining damage</button>
      </div>
    </div>}
  </section>;
}

export function GuardianFelineControls({ level, form, ki, spentStandard, cannotTransform, onTransform, onRevert }: {
  level: number;
  form?: ActiveGuardianFeline;
  ki: number;
  spentStandard: boolean;
  cannotTransform: boolean;
  onTransform: (formId: string) => void;
  onRevert: () => void;
}) {
  const available = felineFormsAtLevel(level);
  const [formId, setFormId] = useState("cheetah");
  const selected = available.find(({ id }) => id === formId) ?? available[0];
  const signed = (value: number) => value >= 0 ? "+" + value : String(value);

  return <section className="combat-roller" aria-labelledby="guardian-feline-heading">
    <div><h4 id="guardian-feline-heading">Guardian Feline</h4>
      <p>Beast Shape {level >= 9 ? "III" : "II"}. Changing form is a standard action and provokes no attacks of opportunity.</p>
    </div>
    {form ? <>
      <p role="status">{form.name} form, {form.roundsRemaining} rounds remaining.</p>
      <p>Strength {signed(form.strength)}, Dexterity {signed(form.dexterity)}, natural armor +{form.naturalArmor}.</p>
      <p>Weapons, armor, and shields meld into the form. Passive magic item bonuses still apply.</p>
      {(form.pounce || form.rake || form.trample) && <ul>
        {form.pounce && <li>Pounce allows a full attack after a charge.</li>}
        {form.rake && <li>Rake grants two extra claw attacks ({form.rake} each) when pouncing or starting a turn holding a foe.</li>}
        {form.trample && <li>Trample deals {form.trample} plus 1.5 times Strength modifier to smaller targets in your path.</li>}
      </ul>}
      <a href={"https://www.aonprd.com/MonsterDisplay.aspx?ItemName=" + encodeURIComponent(form.source)} target="_blank" rel="noreferrer">Feline stat block</a>
      <button type="button" disabled={spentStandard || cannotTransform} onClick={onRevert}>Return to Catfolk form (standard)</button>
    </> : selected && <div className="quick-hp-controls">
      <label>Feline form<select value={selected.id} onChange={(event) => setFormId(event.target.value)}>
        {available.map((entry) => <option key={entry.id} value={entry.id}>{entry.name}</option>)}
      </select></label>
      <button type="button" disabled={spentStandard || cannotTransform || ki < 2}
        onClick={() => onTransform(selected.id)}>Assume feline form (2 ki, standard)</button>
    </div>}
  </section>;
}
