import { useState, type Dispatch, type SetStateAction } from "react";
import { rollD20Check } from "../../../packages/engine/src/index.js";
import type { ActiveEffect } from "../../../packages/types/src/index.js";

const prefix = "silkstring-snare-";
const cooldownPrefix = "silkstring-cooldown-";
const validModifier = (value: string) => Boolean(value.trim()) && Number.isInteger(Number(value)) && Math.abs(Number(value)) <= 99;

export function SilkstringSnare({ level, wisdomModifier, effects, restriction, onEffectsChange }: {
  level: number;
  wisdomModifier: number;
  effects: ActiveEffect[];
  restriction?: string;
  onEffectsChange: Dispatch<SetStateAction<ActiveEffect[]>>;
}) {
  const [target, setTarget] = useState("");
  const [reflex, setReflex] = useState("0");
  const [escapeType, setEscapeType] = useState("Escape Artist");
  const [escapeModifier, setEscapeModifier] = useState("0");
  const [damage, setDamage] = useState("1");
  const [result, setResult] = useState("");
  const name = target.trim().replace(/\s+/g, " ");
  const key = name.toLowerCase();
  const id = prefix + key;
  const cooldown = cooldownPrefix + key;
  const active = effects.find((effect) => effect.id === id);
  const snare = active?.silkstring;
  const locked = effects.some((effect) => effect.id === cooldown);
  const dc = 10 + Math.floor(level / 2) + wisdomModifier;
  const duration = Math.max(0, 3 + wisdomModifier);
  const hitPoints = 2 * level;
  const canUse = !restriction && !locked && Boolean(name) && validModifier(reflex);
  const remove = () => onEffectsChange((current) => current.filter((entry) => entry.id !== id));

  const use = () => {
    if (!canUse) return;
    const save = rollD20Check(Number(reflex));
    const negated = save.natural === 20 || (save.natural !== 1 && save.total >= dc);
    const summary = `${name} · Reflex ${save.total} (rolled ${save.natural}) vs. DC ${dc}.`;
    if (negated || !duration) {
      setResult(`${summary} ${negated ? "Silkstring Snare negated." : "The snare ends immediately."}`);
      return;
    }
    const effect: ActiveEffect = {
      id, name: `Silkstring Snare · ${name}`, target: "enemy", bonus: 0, roundsRemaining: duration,
      silkstring: { escapeDc: dc, hitPoints },
      description: "Anchored in place and entangled. −2 to attacks and −4 Dexterity. Casting requires concentration.",
    };
    const lock: ActiveEffect = {
      id: cooldown, name: `Silkstring cooldown · ${name}`, target: "enemy", bonus: 0, roundsRemaining: 1,
      daysRemaining: 1, description: "Silkstring Snare can affect this creature again after 24 hours.",
    };
    onEffectsChange((current) => current.some((entry) => entry.id === cooldown) ? current
      : [...current.filter((entry) => entry.id !== id), lock, effect].slice(-20));
    setResult(`${summary} Entangled and anchored for ${duration} round${duration === 1 ? "" : "s"}.`);
  };

  const escape = () => {
    if (!snare || !validModifier(escapeModifier)) return;
    const check = rollD20Check(Number(escapeModifier));
    const escaped = check.total >= snare.escapeDc;
    if (escaped) remove();
    setResult(`${name} · ${escapeType} ${check.total} vs. DC ${snare.escapeDc}. ${escaped ? "Escaped the snare." : "The snare holds."}`);
  };

  const appliedDamage = Number(damage);
  const canDealDamage = Boolean(damage.trim()) && Number.isSafeInteger(appliedDamage) && appliedDamage > 0;
  const damageSnare = () => {
    if (!snare || !canDealDamage) return;
    const remaining = Math.max(0, snare.hitPoints - appliedDamage);
    onEffectsChange((current) => current.flatMap((entry) => {
      if (entry.id !== id || !entry.silkstring) return [entry];
      const next = entry.silkstring.hitPoints - appliedDamage;
      return next > 0 ? [{ ...entry, silkstring: { ...entry.silkstring, hitPoints: next } }] : [];
    }));
    setResult(remaining ? `The snare has ${remaining} HP remaining.` : `The silk breaks and ${name} is free.`);
  };

  return <section className="class-options" aria-label="Silkstring Snare">
    <article>
      <h3>Silkstring Snare</h3>
      <p>Standard action · one creature · Reflex DC {dc} negates</p>
      <label>Snare target<input maxLength={46} value={target} onChange={(event) => {
        setTarget(event.target.value);
        setResult("");
      }} /></label>
      <label>Target Reflex save modifier<input type="number" min="-99" max="99" value={reflex}
        onChange={(event) => setReflex(event.target.value)} /></label>
      <button type="button" disabled={!canUse} title={restriction} onClick={use}>Use Silkstring Snare</button>
      {active && snare && <fieldset>
        <legend>Active silkstring</legend>
        <output aria-label="Silkstring status">{name} · entangled and anchored · {active.roundsRemaining} round{active.roundsRemaining === 1 ? "" : "s"} · {snare.hitPoints} HP · hardness 0</output>
        <p>Attacks −2, Dexterity −4, and concentration DC 15 + spell level to cast.</p>
        <label>Escape method<select value={escapeType} onChange={(event) => setEscapeType(event.target.value)}>
          <option value="Escape Artist">Escape Artist</option><option value="Strength">Strength</option>
        </select></label>
        <label>Escape check modifier<input type="number" min="-99" max="99" value={escapeModifier}
          onChange={(event) => setEscapeModifier(event.target.value)} /></label>
        <button type="button" disabled={!validModifier(escapeModifier)} onClick={escape}>Attempt escape (standard action, DC {snare.escapeDc})</button>
        <label>Damage dealt to the silk<input type="number" min="1" value={damage} onChange={(event) => setDamage(event.target.value)} /></label>
        <button type="button" disabled={!canDealDamage} onClick={damageSnare}>Apply damage to silk</button>
      </fieldset>}
      {result && <output aria-label="Silkstring result">{result}</output>}
      {locked && <p>This creature can be affected again after 24 hours.</p>}
    </article>
  </section>;
}
