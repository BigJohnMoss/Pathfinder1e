import { useState } from "react";
import type { ActiveEffect, CharacterClass, CharacterOption } from "../../../packages/types/src/index.js";
import { resolveAttackRoll, resolveCombatManeuver, rollD20Check, rollDice } from "../../../packages/engine/src/index.js";
import { roundsPerMinute } from "../../../packages/engine/src/resist-energy.js";
import type { DailyResource } from "./class-features";
import { hasteAttackEffect } from "./haste-effect";

export const speakerMysteriesFeatureId = "shaman-speaker-for-the-past-mysteries-of-the-past-1";
export const speakerRevelationGroupId = "shaman-speaker-revelations";
export const speakerContemplationOptionId = "shaman-speaker-contemplation-time";
const revelationSlotPrefix = "shaman-speaker-revelation-slot-";

export function normalizeSpeakerRevelations(shaman: CharacterClass | undefined, classLevel: number,
  selections: Record<string, string>, options: CharacterOption[]) {
  const keys = Object.keys(selections).filter((key) => key.startsWith(revelationSlotPrefix));
  if (!keys.length) return selections;
  const slots = (shaman?.features ?? []).filter(({ optionGroupId, level }) =>
    optionGroupId === speakerRevelationGroupId && level <= classLevel).sort((left, right) => left.level - right.level);
  const validKeys = new Set<string>();
  const taken = new Set<string>();
  for (const slot of slots) {
    const option = options.find(({ id, minimumLevel }) => id === selections[slot.id] && minimumLevel <= slot.level);
    if (!option || taken.has(option.id)) continue;
    validKeys.add(slot.id);
    taken.add(option.id);
  }
  return keys.every((key) => validKeys.has(key)) ? selections
    : Object.fromEntries(Object.entries(selections).filter(([key]) => !key.startsWith(revelationSlotPrefix) || validKeys.has(key)));
}

export function SpeakerContemplation({ time, onChange, completed, onCompletionChange }: {
  time?: string;
  onChange: (time: string) => void;
  completed?: boolean;
  onCompletionChange?: (completed: boolean) => void;
}) {
  return <section className="class-options" aria-label="Daily contemplation">
    <article>
      <h3>Daily contemplation</h3>
      <label>Contemplation start time<input type="time" value={time ?? ""} onChange={(event) => onChange(event.target.value)} /></label>
      <p>Spend one hour in quiet contemplation at the chosen time to prepare Shaman spells for the day.</p>
      {onCompletionChange && <label><input type="checkbox" checked={Boolean(completed)} disabled={!time}
        onChange={(event) => onCompletionChange(event.target.checked)} /> Completed the daily hour of contemplation</label>}
    </article>
  </section>;
}

export function SpeakerSpeedOrSlowTime({ level, wisdomModifier, resource, onAddEffect }: {
  level: number;
  wisdomModifier: number;
  resource: DailyResource;
  onAddEffect: (effect: ActiveEffect) => void;
}) {
  const [includeSelf, setIncludeSelf] = useState(true);
  const [result, setResult] = useState("");
  const [slowCast, setSlowCast] = useState<{ casterLevel: number; dc: number; targets: string[] }>();
  const [targetName, setTargetName] = useState("");
  const [targetWill, setTargetWill] = useState("0");
  const [targetResistance, setTargetResistance] = useState("0");
  const [slowResult, setSlowResult] = useState("");
  const maximum = resource.maximum ?? 0;
  const remaining = Math.max(0, maximum - resource.used);
  const range = 25 + 5 * Math.floor(level / 2);
  const dc = 13 + wisdomModifier;
  const cast = (spell: "Haste" | "Slow") => {
    if (remaining === 0) return;
    resource.onUsedChange(resource.used + 1);
    if (spell === "Haste" && includeSelf) onAddEffect(hasteAttackEffect(level));
    setSlowCast(spell === "Slow" ? { casterLevel: level, dc, targets: [] } : undefined);
    setSlowResult("");
    setResult(spell === "Slow"
      ? `Used Slow for ${level} rounds at Will DC ${dc} (spell resistance applies).`
      : `Used Haste for ${level} rounds.`);
  };

  const target = targetName.trim();
  const targetKey = target.toLowerCase();
  const will = Number(targetWill);
  const resistance = Number(targetResistance);
  const canResolve = slowCast && target && !slowCast.targets.includes(targetKey) && slowCast.targets.length < slowCast.casterLevel
    && targetWill.trim() && Number.isInteger(will) && Math.abs(will) <= 999
    && targetResistance.trim() && Number.isInteger(resistance) && resistance >= 0 && resistance <= 999;
  const resolveTarget = () => {
    if (!canResolve || !slowCast) return;
    setSlowCast({ ...slowCast, targets: [...slowCast.targets, targetKey] });
    const check = resistance ? rollD20Check(slowCast.casterLevel).total : undefined;
    if (check !== undefined && check < resistance) {
      setSlowResult(`${target} resists Slow. Caster level check ${check} against spell resistance ${resistance}.`);
      return;
    }
    const save = rollD20Check(will);
    const saved = resolveAttackRoll(save, Math.max(1, slowCast.dc)).hit;
    if (!saved) onAddEffect({
      id: `speaker-slow-${targetKey}`, name: `Slow · ${target}`, target: "enemy", bonus: 0,
      roundsRemaining: slowCast.casterLevel,
      description: "Staggered. Half speed, rounded down to a 5-foot increment. −1 to attacks, AC, and Reflex saves.",
    });
    setSlowResult(`${target}: Will ${save.total} against DC ${slowCast.dc}. ${saved ? "Saved." : `Slowed for ${slowCast.casterLevel} rounds.`}`);
  };

  return <section className="class-options" aria-label="Speed or Slow Time">
    <article>
      <h3>Speed or Slow Time</h3>
      <p>{remaining} of {maximum} uses remaining · Standard action</p>
      <p>Range {range} ft. · {level} rounds · Up to {level} creatures within 30 ft. of one another</p>
      <p>Haste: Fortitude DC {dc} (harmless). Slow: Will DC {dc}.</p>
      <label><input type="checkbox" checked={includeSelf} onChange={(event) => setIncludeSelf(event.target.checked)} /> Include yourself in Haste</label>
      <button type="button" disabled={remaining === 0} onClick={() => cast("Haste")}>Use Haste</button>
      <button type="button" disabled={remaining === 0} onClick={() => cast("Slow")}>Use Slow</button>
      {result && <output aria-label="Speed or Slow Time result">{result}</output>}
      {slowCast && <fieldset>
        <legend>Slow targets</legend>
        <p>{slowCast.casterLevel - slowCast.targets.length} targets remaining in this casting</p>
        <label>Slow target name<input maxLength={54} value={targetName} onChange={(event) => setTargetName(event.target.value)} /></label>
        <label>Slow target Will modifier<input type="number" min={-999} max={999} value={targetWill} onChange={(event) => setTargetWill(event.target.value)} /></label>
        <label>Slow target spell resistance<input type="number" min={0} max={999} value={targetResistance} onChange={(event) => setTargetResistance(event.target.value)} /></label>
        <button type="button" disabled={!canResolve} onClick={resolveTarget}>Resolve Slow target</button>
        {slowResult && <output aria-label="Slow target result">{slowResult}</output>}
      </fieldset>}
    </article>
  </section>;
}

export function SpeakerTimeHop({ resource }: { resource: DailyResource }) {
  const [distance, setDistance] = useState("5");
  const [passengers, setPassengers] = useState("0");
  const [inSight, setInSight] = useState(false);
  const [result, setResult] = useState("");
  const maximum = resource.maximum ?? 0;
  const remaining = Math.max(0, maximum - resource.used);
  const feet = Number(distance);
  const companionCount = Number(passengers);
  const validTrip = Number.isSafeInteger(feet) && feet >= 5 && feet % 5 === 0
    && passengers.trim() !== "" && Number.isSafeInteger(companionCount) && companionCount >= 0;
  const cost = feet * (1 + companionCount);
  const canHop = inSight && validTrip && cost <= remaining;
  const hop = () => {
    if (!canHop) return;
    resource.onUsedChange(resource.used + cost);
    setResult(`Teleported ${feet} ft. with ${companionCount} willing passengers. Spent ${cost} ft.`);
    setInSight(false);
  };

  return <section className="class-options" aria-label="Time Hop">
    <article>
      <h3>Time Hop</h3>
      <p>{remaining} of {maximum} ft. remaining · Move action · No attack of opportunity</p>
      <label>Teleport distance (ft.)<input type="number" min={5} step={5} value={distance} onChange={(event) => setDistance(event.target.value)} /></label>
      <label>Willing passengers<input type="number" min={0} step={1} value={passengers} onChange={(event) => setPassengers(event.target.value)} /></label>
      <label><input type="checkbox" checked={inSight} onChange={(event) => setInSight(event.target.checked)} /> Destination is in sight</label>
      <p>{validTrip ? `Distance cost: ${cost} ft.` : "Use 5-foot increments and enter the number of willing passengers."}</p>
      <button type="button" disabled={!canHop} onClick={hop}>Use Time Hop</button>
      {result && <output aria-label="Time Hop result">{result}</output>}
    </article>
  </section>;
}

export function SpeakerGraveVoice({ level, resource, onAddEffect }: {
  level: number;
  resource: DailyResource;
  onAddEffect: (effect: ActiveEffect) => void;
}) {
  const [corpse, setCorpse] = useState("");
  const [rounds, setRounds] = useState("1");
  const [lastTarget, setLastTarget] = useState("");
  const maximum = resource.maximum ?? 0;
  const remaining = Math.max(0, maximum - resource.used);
  const duration = Number(rounds);
  const target = corpse.trim();
  const canSpeak = target && Number.isInteger(duration) && duration >= 1 && duration <= remaining;
  const questionCount = Math.floor(level / 2);
  const willPenalty = 2 * Math.floor(level / 5);
  const targetSummary = willPenalty ? `A differently aligned corpse takes a −${willPenalty} penalty on its Will save.`
    : "A differently aligned corpse can attempt a Will save.";
  const speak = () => {
    if (!canSpeak) return;
    resource.onUsedChange(resource.used + duration);
    onAddEffect({
      id: `speaker-grave-voice-${target}`,
      name: `Voice of the Grave · ${target}`,
      target: "self",
      bonus: 0,
      roundsRemaining: duration,
      description: `Speak with the dead. Ask up to ${questionCount} questions. ${targetSummary}`,
    });
    setLastTarget(target);
  };

  return <section className="class-options" aria-label="Voice of the Grave">
    <article>
      <h3>Voice of the Grave</h3>
      <p>{remaining} of {maximum} rounds remaining · Up to {questionCount} questions</p>
      <p>{targetSummary}</p>
      <label>Corpse<input value={corpse} maxLength={54} onChange={(event) => setCorpse(event.target.value)} /></label>
      <label>Conversation rounds<input type="number" min={1} max={Math.max(1, remaining)} value={rounds} onChange={(event) => setRounds(event.target.value)} /></label>
      <button type="button" disabled={!canSpeak} onClick={speak}>Use Voice of the Grave</button>
      {lastTarget && <output aria-label="Voice of the Grave result">Questioning {lastTarget}.</output>}
    </article>
  </section>;
}

export function SpeakerAncestorWisdom({ level, resource }: { level: number; resource: DailyResource }) {
  const [completedTrance, setCompletedTrance] = useState(false);
  const [result, setResult] = useState("");
  const maximum = resource.maximum ?? 0;
  const remaining = Math.max(0, maximum - resource.used);
  const effect = level >= 8 ? "Commune" : level >= 5 ? "Divination (90% effective)" : "Augury (80% effective)";
  const consult = () => {
    if (!completedTrance || !remaining) return;
    resource.onUsedChange(resource.used + 1);
    setResult(effect);
    setCompletedTrance(false);
  };

  return <section className="class-options" aria-label="Wisdom of the Ancestors">
    <article>
      <h3>Wisdom of the Ancestors</h3>
      <p>{remaining} of {maximum} uses remaining · {effect} · No material components</p>
      <label><input type="checkbox" checked={completedTrance} disabled={!remaining}
        onChange={(event) => setCompletedTrance(event.target.checked)} /> Completed an uninterrupted 10-minute trance</label>
      <button type="button" disabled={!remaining || !completedTrance} onClick={consult}>Consult the ancestors</button>
      {result && <output aria-label="Wisdom of the Ancestors result">Use {result} to consult the ancestors.</output>}
    </article>
  </section>;
}

const timeFlickerPrefix = "speaker-time-flicker-";
const timeFlickerBlinkId = timeFlickerPrefix + "blink";

export function SpeakerTimeFlicker({ level, resource, effects, onEffectsChange }: {
  level: number;
  resource: DailyResource;
  effects: ActiveEffect[];
  onEffectsChange: (update: (effects: ActiveEffect[]) => ActiveEffect[]) => void;
}) {
  const [mode, setMode] = useState("blur");
  const [amount, setAmount] = useState("1");
  const maximum = resource.maximum ?? 0;
  const remaining = Math.max(0, maximum - resource.used);
  const isBlink = mode === "blink" && level >= 7;
  const active = effects.find(({ id }) => id.startsWith(timeFlickerPrefix));
  const units = Number(amount);
  const canActivate = Number.isInteger(units) && units > 0 && units <= remaining;
  const activate = () => {
    if (!canActivate) return;
    resource.onUsedChange(resource.used + units);
    const effect: ActiveEffect = {
      id: isBlink ? timeFlickerBlinkId : timeFlickerPrefix + "blur",
      name: isBlink ? "Time Flicker · Blink" : "Time Flicker · Blur",
      target: isBlink ? "self" : "concealment",
      bonus: isBlink ? 0 : 20,
      roundsRemaining: isBlink ? units : units * roundsPerMinute,
      description: isBlink ? "Resolve Blink checks against the specific attack or spell. Apply Blink's movement and damage adjustments at the table."
        : "Attacks against you have 20% concealment. An attacker using true seeing bypasses Blur.",
    };
    onEffectsChange((current) => [...current.filter(({ id }) => !id.startsWith(timeFlickerPrefix)), effect].slice(-20));
  };

  return <section className="class-options" aria-label="Time Flicker">
    <article>
      <h3>Time Flicker</h3>
      <p>{remaining} of {maximum} minutes remaining · Standard action</p>
      {level >= 7 && <label>Time Flicker form<select value={isBlink ? "blink" : "blur"} onChange={(event) => setMode(event.target.value)}>
        <option value="blur">Blur</option><option value="blink">Blink</option>
      </select></label>}
      <label>{isBlink ? "Blink rounds" : "Blur minutes"}
        <input type="number" min={1} max={Math.max(1, remaining)} value={amount} onChange={(event) => setAmount(event.target.value)} />
      </label>
      {isBlink && <p>Each round of Blink costs one minute from the daily pool.</p>}
      <button type="button" disabled={!canActivate} onClick={activate}>Activate Time Flicker</button>
      {active && <output aria-label="Time Flicker duration">{active.name} · {active.roundsRemaining} rounds remaining</output>}
      {active?.id === timeFlickerBlinkId && <SpeakerBlinkCheck />}
    </article>
  </section>;
}

function SpeakerBlinkCheck() {
  const [check, setCheck] = useState("incomingAttack");
  const [canSee, setCanSee] = useState(false);
  const [canStrike, setCanStrike] = useState(false);
  const [result, setResult] = useState("");
  const incoming = check === "incomingAttack" || check === "incomingSpell";
  const chance = !incoming ? 20
    : canSee && canStrike ? 0
    : check === "incomingAttack" && (canSee || canStrike) ? 20 : 50;
  const roll = () => {
    if (!chance) {
      setResult("No miss chance from Blink.");
      return;
    }
    const percentile = rollDice(1, 100).total;
    let outcome = "Blink does not interfere";
    if (percentile <= chance) outcome = check === "ownSpell" ? "The spell originates on the Ethereal Plane" : "Blink causes a miss";
    setResult(`d100 ${percentile} against ${chance}% · ${outcome}.`);
  };

  return <fieldset>
    <legend>Blink check</legend>
    <label>Attack or spell<select value={check} onChange={(event) => { setCheck(event.target.value); setResult(""); }}>
      <option value="incomingAttack">Incoming physical attack</option>
      <option value="incomingSpell">Incoming spell targeting you</option>
      <option value="ownAttack">Your attack</option>
      <option value="ownSpell">Your spell</option>
    </select></label>
    {incoming && <>
      <label><input type="checkbox" checked={canSee} onChange={(event) => { setCanSee(event.target.checked); setResult(""); }} /> Attacker can see invisible creatures</label>
      <label><input type="checkbox" checked={canStrike} onChange={(event) => { setCanStrike(event.target.checked); setResult(""); }} /> Attack or spell can affect ethereal creatures</label>
    </>}
    {check === "ownAttack" && <p>Gain +2 on the attack if the target cannot see invisible creatures.</p>}
    <p>{chance}% {check === "ownSpell" ? "chance to cast from the Ethereal Plane" : "miss chance from Blink"}</p>
    <button type="button" onClick={roll}>Resolve Blink check</button>
    {result && <output aria-label="Blink check result">{result}</output>}
  </fieldset>;
}

export function SpeakerStormOfSouls({ level, wisdomModifier, resource }: {
  level: number;
  wisdomModifier: number;
  resource: DailyResource;
}) {
  const [burst, setBurst] = useState<{ dc: number; standardDamage: number; undeadDamage: number }>();
  const [isUndead, setIsUndead] = useState(false);
  const [modifierInput, setModifierInput] = useState("0");
  const [result, setResult] = useState("");
  const maximum = resource.maximum ?? 0;
  const remaining = Math.max(0, maximum - resource.used);
  const standardDice = Math.floor(level / 2);
  const dc = 10 + standardDice + wisdomModifier;
  const modifier = Number(modifierInput);
  const validSave = modifierInput.trim() && Number.isInteger(modifier) && Math.abs(modifier) <= 999;
  const summon = () => {
    if (!remaining) return;
    resource.onUsedChange(resource.used + 1);
    setBurst({ dc, standardDamage: rollDice(standardDice, 8).total, undeadDamage: rollDice(level, 8).total });
    setResult("");
  };
  const save = () => {
    if (!burst || !validSave) return;
    const roll = rollD20Check(modifier);
    const passed = resolveAttackRoll(roll, Math.max(1, burst.dc)).hit;
    const damage = isUndead ? burst.undeadDamage : burst.standardDamage;
    setResult(`Fortitude ${roll.total} vs. DC ${burst.dc}. ${passed ? "Saved" : "Failed"}. ${passed ? Math.floor(damage / 2) : damage} damage.`);
  };

  return <section className="class-options" aria-label="Storm of Souls">
    <article>
      <h3>Storm of Souls</h3>
      <p>{remaining} of {maximum} uses remaining · Standard action · 100 ft. range · 20 ft. radius</p>
      <p>{standardDice}d8 damage ({level}d8 against undead) · Fortitude DC {dc} for half</p>
      <button type="button" disabled={!remaining} onClick={summon}>Summon Storm of Souls</button>
      {burst && <>
        <output aria-label="Storm of Souls damage">Rolled {burst.standardDamage} damage ({burst.undeadDamage} against undead). Fortitude DC {burst.dc} for half.</output>
        <label><input type="checkbox" checked={isUndead} onChange={(event) => { setIsUndead(event.target.checked); setResult(""); }} /> Target is undead</label>
        <label>Target Fortitude modifier<input type="number" min={-999} max={999}
          value={modifierInput} onChange={(event) => setModifierInput(event.target.value)} /></label>
        <button type="button" disabled={!validSave} onClick={save}>Roll Storm of Souls target save</button>
        {result && <output aria-label="Storm of Souls save result">{result}</output>}
      </>}
    </article>
  </section>;
}

export function SpeakerTouchRevelation({ revelation, level, wisdomModifier, touchModifier, resource, onAddEffect }: {
  revelation: "phantom" | "erase";
  level: number;
  wisdomModifier: number;
  touchModifier: number;
  resource: DailyResource;
  onAddEffect: (effect: ActiveEffect) => void;
}) {
  const [nameInput, setNameInput] = useState("");
  const [acInput, setAcInput] = useState("10");
  const [fortitudeInput, setFortitudeInput] = useState("0");
  const [eligibleTarget, setEligibleTarget] = useState(false);
  const [result, setResult] = useState("");
  const erase = revelation === "erase";
  const name = erase ? "Erase from Time" : "Phantom Touch";
  const target = nameInput.trim();
  const ac = Number(acInput);
  const fortitude = Number(fortitudeInput);
  const maximum = resource.maximum ?? 0;
  const remaining = Math.max(0, maximum - resource.used);
  const rounds = Math.max(1, Math.floor(level / 2));
  const dc = 10 + Math.floor(level / 2) + wisdomModifier;
  const validSave = fortitudeInput.trim() && Number.isInteger(fortitude) && Math.abs(fortitude) <= 999;
  const canUse = remaining > 0 && target && eligibleTarget && Number.isInteger(ac) && ac >= 1 && ac <= 999 && (!erase || validSave);
  const useTouch = () => {
    if (!canUse) return;
    resource.onUsedChange(resource.used + 1);
    const attack = rollD20Check(touchModifier);
    const summary = `Touch attack ${attack.total} vs. AC ${ac}.`;
    if (!resolveAttackRoll(attack, ac).hit) {
      setResult(`${summary} Miss.`);
      return;
    }
    let saveSummary = "";
    if (erase) {
      const save = rollD20Check(fortitude);
      saveSummary = ` Fortitude ${save.total} vs. DC ${dc}.`;
      if (resolveAttackRoll(save, Math.max(1, dc)).hit) {
        setResult(`${summary}${saveSummary} Saved.`);
        return;
      }
    }
    const effectName = erase ? "Erased from time" : "Shaken";
    onAddEffect({
      id: `speaker-${revelation}-${target}`,
      name: `${effectName} · ${target}`,
      target: "enemy",
      bonus: 0,
      roundsRemaining: rounds,
      description: erase ? "The creature disappears and cannot be detected. It returns unharmed to its space or the nearest available space."
        : "Apply a −2 penalty to the target’s attacks, saving throws, skill checks and ability checks.",
    });
    setResult(`${summary}${saveSummary} ${target} is ${effectName.toLowerCase()} for ${rounds} rounds.`);
  };

  return <section className="class-options" aria-label={name}>
    <article>
      <h3>{name}</h3>
      <p>{remaining} of {maximum} uses remaining · Standard action · Melee touch · {rounds} rounds</p>
      <label>Target name<input maxLength={54} value={nameInput} onChange={(event) => {
        setNameInput(event.target.value);
        setEligibleTarget(false);
      }} /></label>
      <label>Target touch AC<input type="number" min={1} max={999} value={acInput} onChange={(event) => setAcInput(event.target.value)} /></label>
      {erase && <label>Target Fortitude modifier (DC {dc})<input type="number" min={-999} max={999}
        value={fortitudeInput} onChange={(event) => setFortitudeInput(event.target.value)} /></label>}
      <label><input type="checkbox" checked={eligibleTarget} onChange={(event) => setEligibleTarget(event.target.checked)} />
        {erase ? "The target can be affected by this Fortitude effect" : "The target is living and can be shaken"}
      </label>
      <button type="button" disabled={!canUse} onClick={useTouch}>Use {name}</button>
      {result && <output aria-label={`${name} result`}>{result}</output>}
    </article>
  </section>;
}

export const speakerSpiritShieldId = "speaker-spirit-shield";
const roundsPerHour = 60 * roundsPerMinute;

export function spiritShieldArmorBonus(level: number) {
  return 4 + 2 * Math.max(0, Math.floor((level - 3) / 4));
}

export function SpeakerSpiritShield({ level, resource, effects, onEffectsChange }: {
  level: number;
  resource: DailyResource;
  effects: ActiveEffect[];
  onEffectsChange: (update: (effects: ActiveEffect[]) => ActiveEffect[]) => void;
}) {
  const [missResult, setMissResult] = useState("");
  const maximum = resource.maximum ?? 0;
  const remaining = Math.max(0, maximum - resource.used);
  const shield = effects.find(({ id }) => id === speakerSpiritShieldId);
  const activate = () => {
    if (!remaining) return;
    resource.onUsedChange(resource.used + 1);
    setMissResult("");
    onEffectsChange((current) => {
      const currentShield = current.find(({ id }) => id === speakerSpiritShieldId);
      const effect: ActiveEffect = {
        id: speakerSpiritShieldId,
        name: "Spirit Shield",
        target: "self",
        bonus: 0,
        roundsRemaining: (currentShield?.roundsRemaining ?? 0) + roundsPerHour,
        description: "Grants an armor bonus to normal and flat-footed Armor Class.",
      };
      return [...current.filter(({ id }) => id !== speakerSpiritShieldId), effect].slice(-20);
    });
  };
  const advanceHour = () => {
    onEffectsChange((current) => current.flatMap((effect) => {
      if (effect.id !== speakerSpiritShieldId) return [effect];
      const roundsRemaining = effect.roundsRemaining - roundsPerHour;
      return roundsRemaining > 0 ? [{ ...effect, roundsRemaining }] : [];
    }));
    setMissResult("");
  };
  const rollMiss = () => {
    if (!shield || level < 13) return;
    const roll = rollDice(1, 100).total;
    setMissResult(`d100 ${roll} against 50% · ${roll <= 50 ? "The shield deflects the attack" : "The attack passes the shield"}.`);
  };

  return <section className="class-options" aria-label="Spirit Shield">
    <article>
      <h3>Spirit Shield</h3>
      <p>+{spiritShieldArmorBonus(level)} armor bonus · {remaining} of {maximum} hours remaining</p>
      <button type="button" disabled={!remaining} onClick={activate}>{shield ? "Extend Spirit Shield by 1 hour" : "Activate Spirit Shield for 1 hour"}</button>
      {shield && <>
        <output aria-label="Spirit Shield duration">{shield.roundsRemaining} rounds remaining</output>
        <button type="button" onClick={advanceHour}>Advance Spirit Shield by 1 hour</button>
        {level >= 13 && <>
          <p>Ranged attacks that require an attack roll have a 50% miss chance.</p>
          <button type="button" onClick={rollMiss}>Roll Spirit Shield miss chance</button>
          {missResult && <output aria-label="Spirit Shield miss result">{missResult}</output>}
        </>}
      </>}
    </article>
  </section>;
}

export function SpeakerAgingTouch({ level, resource, touchModifier, sunderModifier }: {
  level: number;
  resource: DailyResource;
  touchModifier: number;
  sunderModifier: number;
}) {
  const [target, setTarget] = useState("living");
  const [defenseInput, setDefenseInput] = useState("10");
  const [hardnessInput, setHardnessInput] = useState("0");
  const [result, setResult] = useState("");
  const maximum = resource.maximum ?? 0;
  const remaining = Math.max(0, maximum - resource.used);
  const living = target === "living";
  const held = target === "held";
  const object = target === "object" || held;
  const defense = Number(defenseInput);
  const hardness = Number(hardnessInput);
  const strengthDamage = Math.floor(level / 2);
  const validHardness = hardnessInput.trim() && Number.isInteger(hardness) && hardness >= 0 && hardness <= 999;
  const canUse = remaining > 0 && Number.isInteger(defense) && defense >= 1 && defense <= 999 && (!object || validHardness);
  const touch = () => {
    if (!canUse) return;
    resource.onUsedChange(resource.used + 1);
    const roll = rollD20Check(held ? sunderModifier : touchModifier);
    const summary = held ? `Sunder ${roll.total} vs. CMD ${defense}.` : `Touch attack ${roll.total} vs. AC ${defense}.`;
    const success = held ? resolveCombatManeuver(roll, defense, "sunder").success : resolveAttackRoll(roll, defense).hit;
    if (!success) {
      setResult(`${summary} Miss.`);
      return;
    }
    if (living) {
      setResult(`${summary} ${strengthDamage} Strength damage.`);
      return;
    }
    const damage = rollDice(level, 6).total;
    setResult(object ? `${summary} ${Math.max(0, damage - hardness)} damage after hardness ${hardness} (rolled ${damage}).`
      : `${summary} ${damage} damage.`);
  };

  return <section className="class-options" aria-label="Aging Touch">
    <article>
      <h3>Aging Touch</h3>
      <p>{remaining} of {maximum} uses remaining · Standard action</p>
      <label>Aging Touch target<select value={target} onChange={(event) => {
        setTarget(event.target.value);
        setResult("");
      }}>
        <option value="living">Living creature</option>
        <option value="construct">Construct</option>
        <option value="object">Unattended object</option>
        <option value="held">Held or carried object</option>
      </select></label>
      <p>{living ? `${strengthDamage} Strength damage` : `${level}d6 damage`} · {held ? "Sunder" : "Melee touch attack"}</p>
      <label>{held ? "Holder CMD" : "Target touch AC"}
        <input type="number" min={1} max={999} value={defenseInput} onChange={(event) => setDefenseInput(event.target.value)} />
      </label>
      {object && <label>Object hardness<input type="number" min={0} max={999} value={hardnessInput}
        onChange={(event) => setHardnessInput(event.target.value)} /></label>}
      <button type="button" disabled={!canUse} onClick={touch}>Use Aging Touch</button>
      {result && <output aria-label="Aging Touch result">{result}</output>}
    </article>
  </section>;
}

export const speakerBloodOfHeroesId = "speaker-blood-of-heroes";

export function bloodOfHeroesBonus(level: number) {
  return level >= 14 ? 3 : level >= 7 ? 2 : 1;
}

export function SpeakerBloodOfHeroes({ level, wisdomModifier, resource, effects, onEffectsChange }: {
  level: number;
  wisdomModifier: number;
  resource: DailyResource;
  effects: ActiveEffect[];
  onEffectsChange: (update: (effects: ActiveEffect[]) => ActiveEffect[]) => void;
}) {
  const maximum = resource.maximum ?? 0;
  const remaining = Math.max(0, maximum - resource.used);
  const rounds = Math.max(0, wisdomModifier);
  const active = effects.find(({ id }) => id === speakerBloodOfHeroesId);
  const activate = () => {
    if (!remaining || !rounds) return;
    resource.onUsedChange(resource.used + 1);
    onEffectsChange((current) => {
      const currentDuration = current.find(({ id }) => id === speakerBloodOfHeroesId)?.roundsRemaining ?? 0;
      const effect: ActiveEffect = {
        id: speakerBloodOfHeroesId,
        name: "Blood of Heroes",
        target: "self",
        bonus: 0,
        roundsRemaining: Math.max(rounds, currentDuration),
        description: "Morale bonus on attack rolls, damage rolls, and Will saves against fear.",
      };
      return [...current.filter(({ id }) => id !== speakerBloodOfHeroesId), effect].slice(-20);
    });
  };

  return <section className="class-options" aria-label="Blood of Heroes">
    <article>
      <h3>Blood of Heroes</h3>
      <p>{remaining} of {maximum} uses remaining · Move action · {rounds} rounds</p>
      <p>+{bloodOfHeroesBonus(level)} morale on attacks, damage, and Will saves against fear</p>
      <button type="button" disabled={!remaining || !rounds} onClick={activate}>Use Blood of Heroes</button>
      {active && <output aria-label="Blood of Heroes duration">{active.roundsRemaining} rounds remaining</output>}
    </article>
  </section>;
}

export const speakerSpiritWalkId = "speaker-spirit-walk";

export function SpeakerSpiritWalk({ level, resource, effects, onEffectsChange }: {
  level: number;
  resource: DailyResource;
  effects: ActiveEffect[];
  onEffectsChange: (update: (effects: ActiveEffect[]) => ActiveEffect[]) => void;
}) {
  const maximum = resource.maximum ?? 0;
  const remaining = Math.max(0, maximum - resource.used);
  const walk = effects.find(({ id }) => id === speakerSpiritWalkId);
  const activate = () => {
    if (!remaining || walk) return;
    resource.onUsedChange(resource.used + 1);
    const effect: ActiveEffect = {
      id: speakerSpiritWalkId, name: "Spirit Walk", target: "self", bonus: 0, roundsRemaining: level,
      description: "You are invisible and incorporeal. You can move in any direction and pass through solid objects. Movement is your only action in this form.",
    };
    onEffectsChange((current) => [...current.filter(({ id }) => id !== speakerSpiritWalkId), effect].slice(-20));
  };
  const end = () => onEffectsChange((current) => current.filter(({ id }) => id !== speakerSpiritWalkId));

  return <section className="class-options" aria-label="Spirit Walk">
    <article>
      <h3>Spirit Walk</h3>
      <p>{remaining} of {maximum} uses remaining · Standard action · {level} rounds</p>
      {!walk ? <button type="button" disabled={!remaining} onClick={activate}>Enter Spirit Walk</button> : <>
        <output aria-label="Spirit Walk duration">{walk.roundsRemaining} rounds remaining</output>
        <p>Invisible and incorporeal · Move in any direction and pass through solid objects.</p>
        <button type="button" onClick={end}>End Spirit Walk (standard action)</button>
      </>}
    </article>
  </section>;
}
