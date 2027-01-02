import { useId, useState } from "react";
import { creatureSizes, type CreatureSize } from "../../../packages/engine/src/index.js";
import type { EquipmentAttack } from "./equipment-panel";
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

export function FormCombatControls({ title, form, landSpeed = 0, canCharge, canRake, riders, maximumGrabSizeIncrease = 0, allowOneLimb = true, onPounce, onRake, onRider }: {
  title: string;
  form: { size: CreatureSize; pounce?: boolean; rake?: string };
  landSpeed?: number;
  canCharge?: boolean;
  canRake?: boolean;
  riders: EquipmentAttack[];
  maximumGrabSizeIncrease?: number;
  allowOneLimb?: boolean;
  onPounce?: (distance: number) => void;
  onRake?: () => void;
  onRider: (attack: EquipmentAttack, targetSize: CreatureSize, cmd: number, oneLimb: boolean) => void;
}) {
  const headingId = useId();
  const [chargeDistance, setChargeDistance] = useState("10");
  const [clearPath, setClearPath] = useState(false);
  const [targetSize, setTargetSize] = useState<CreatureSize>("medium");
  const [targetCmd, setTargetCmd] = useState("15");
  const [oneLimb, setOneLimb] = useState(false);
  const width = Number(chargeDistance);
  const cmd = Number(targetCmd);
  const validCmd = Number.isInteger(cmd) && cmd >= 1 && cmd <= 999;
  const sizeDifference = creatureSizes.indexOf(targetSize) - creatureSizes.indexOf(form.size);
  if (!form.pounce && !form.rake && !riders.length) return null;

  return <section className="combat-roller" aria-labelledby={headingId}>
    <div><h4 id={headingId}>{title} combat</h4></div>
    {form.pounce && <div className="quick-hp-controls">
      <label>Pounce movement in feet<input type="number" min={10} max={landSpeed * 2} value={chargeDistance}
        onChange={(event) => setChargeDistance(event.target.value)} /></label>
      <label className="attack-damage-toggle"><input type="checkbox" checked={clearPath} onChange={(event) => setClearPath(event.target.checked)} />
        Clear charge path to the target</label>
      <button type="button" disabled={!canCharge || !clearPath || !Number.isInteger(width) || width < 10 || width > landSpeed * 2}
        onClick={() => onPounce?.(width)}>Pounce with natural attacks</button>
    </div>}
    {form.rake && <button type="button" disabled={!canRake} onClick={onRake}>Rake the held opponent</button>}
    {riders.length > 0 && <div className="quick-hp-controls">
      <label>{title} maneuver target size<select value={targetSize} onChange={(event) => setTargetSize(event.target.value as CreatureSize)}>
        {creatureSizes.map((size) => <option key={size} value={size}>{size}</option>)}
      </select></label>
      <label>{title} maneuver target CMD<input type="number" min={1} max={999} value={targetCmd}
        onChange={(event) => setTargetCmd(event.target.value)} /></label>
      {allowOneLimb && riders.some(({ naturalRider }) => naturalRider === "grab") && <label className="attack-damage-toggle">
        <input type="checkbox" checked={oneLimb} onChange={(event) => setOneLimb(event.target.checked)} />Hold with one limb (-20 CMB)
      </label>}
      {riders.map((attack) => <button key={attack.id} type="button"
        disabled={!validCmd || sizeDifference > (attack.naturalRider === "grab" ? maximumGrabSizeIncrease : 1)}
        onClick={() => onRider(attack, targetSize, cmd, allowOneLimb && oneLimb)}>
          {attack.naturalRider === "grab" ? "Grab" : "Trip"} after {attack.name.toLowerCase()}
        </button>)}
    </div>}
  </section>;
}

export type TrampleTarget = { id: number; name: string; size: CreatureSize; reflex: string; opportunity: boolean };

const newTrampleTarget = (id: number): TrampleTarget => ({ id, name: "", size: "medium", reflex: "0", opportunity: false });

export function TrampleControls({ title, size, dc, blocked, onTrample }: {
  title: string;
  size: CreatureSize;
  dc: number;
  blocked: boolean;
  onTrample: (targets: TrampleTarget[], dc: number) => void;
}) {
  const [targets, setTargets] = useState<TrampleTarget[]>([newTrampleTarget(1)]);
  const [enteredDc, setEnteredDc] = useState<string>();
  const saveDc = enteredDc ?? String(dc);
  const names = targets.map((target) => target.name.trim().replace(/\s+/g, " ").toLowerCase());
  const validTargets = names.every(Boolean) && new Set(names).size === targets.length
    && targets.every((target) => creatureSizes.indexOf(target.size) < creatureSizes.indexOf(size)
      && (target.opportunity || (target.reflex.trim() !== "" && Number.isInteger(Number(target.reflex)) && Math.abs(Number(target.reflex)) <= 99)));
  const validDc = Number.isInteger(Number(saveDc)) && Number(saveDc) >= 1 && Number(saveDc) <= 999;
  const change = (id: number, patch: Partial<TrampleTarget>) => setTargets((current) =>
    current.map((target) => target.id === id ? { ...target, ...patch } : target));

  return <section className="combat-roller" aria-labelledby="trample-heading">
    <div><h4 id="trample-heading">{title}</h4>
      <p>Enter the smaller creatures in your path. Each can take one attack of opportunity at -4 or attempt a Reflex save for half damage.</p>
    </div>
    <div className="quick-hp-controls">
      <label>Trample Reflex DC<input type="number" min={1} max={999} value={saveDc} onChange={(event) => setEnteredDc(event.target.value)} /></label>
    </div>
    {targets.map((target, index) => <fieldset className="precision-damage-controls" key={target.id}>
      <legend>Trample target {index + 1}</legend>
      <div className="quick-hp-controls">
        <label>Name<input aria-label={`Trample target ${index + 1} name`} maxLength={60}
          value={target.name} onChange={(event) => change(target.id, { name: event.target.value })} /></label>
        <label>Size<select aria-label={`Trample target ${index + 1} size`} value={target.size}
          onChange={(event) => change(target.id, { size: event.target.value as CreatureSize })}>
          {creatureSizes.map((candidate) => <option key={candidate} value={candidate}>{candidate}</option>)}
        </select></label>
        <label>Reaction<select aria-label={`Trample target ${index + 1} reaction`} value={target.opportunity ? "attack" : "save"}
          onChange={(event) => change(target.id, { opportunity: event.target.value === "attack" })}>
          <option value="save">Reflex save</option><option value="attack">Attack of opportunity</option>
        </select></label>
        {!target.opportunity && <label>Reflex modifier<input aria-label={`Trample target ${index + 1} Reflex modifier`} type="number"
          min={-99} max={99} value={target.reflex} onChange={(event) => change(target.id, { reflex: event.target.value })} /></label>}
        {targets.length > 1 && <button type="button" className="secondary-button"
          onClick={() => setTargets((current) => current.filter(({ id }) => id !== target.id))}>Remove target {index + 1}</button>}
      </div>
    </fieldset>)}
    <div className="quick-rolls">
      <button type="button" className="secondary-button" onClick={() => setTargets((current) =>
        [...current, newTrampleTarget(Math.max(...current.map(({ id }) => id)) + 1)])}>Add trample target</button>
      <button type="button" disabled={blocked || !validTargets || !validDc}
        onClick={() => onTrample(targets, Number(saveDc))}>Resolve trample (full-round)</button>
    </div>
  </section>;
}
