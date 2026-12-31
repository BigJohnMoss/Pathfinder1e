import { useState } from "react";
import { rollD20Check } from "../../../packages/engine/src/index.js";
import { roundsPerMinute } from "../../../packages/engine/src/resist-energy.js";
import type { ActiveEffect } from "../../../packages/types/src/index.js";
import type { DailyResource } from "./class-features";

export const invokePatronArchetypeId = "witch-invoker";
export const invokePatronResourceId = "invokePatronMinutes";
export const invokePatronActionId = "witch-invoke-patron-action";
const invocationPrefix = "witch-invoke-patron:";
const facets = {
  bondage: "Bondage", bridge: "Bridge", crisis: "Crisis", curiosity: "Curiosity", decisions: "Decisions",
  fortune: "Fortune", paradise: "Paradise", rapture: "Rapture", reckoning: "Reckoning", revelation: "Revelation",
};
type Facet = keyof typeof facets;
const facetIds = Object.keys(facets) as Facet[];
const validFacet = (id: string): id is Facet => Object.hasOwn(facets, id);
export const isPatronInvocation = ({ id }: ActiveEffect) => id.startsWith(invocationPrefix);

function invokedFacets(effect: ActiveEffect | undefined, level: number) {
  return effect ? effect.id.slice(invocationPrefix.length).split(",").filter(validFacet).slice(0, level >= 10 ? 2 : 1) : [];
}

export function patronInvocationBonuses(effect: ActiveEffect | undefined, level: number) {
  const active = invokedFacets(effect, level);
  const tier = (level >= 8 ? 1 : 0) + (level >= 16 ? 1 : 0);
  const abilityBonus = 2 + tier * 2;
  return {
    strength: active.includes("bondage") ? abilityBonus : 0,
    constitution: active.includes("crisis") ? abilityBonus : 0,
    dexterity: active.includes("decisions") ? abilityBonus : 0,
    resistance: active.includes("fortune") ? 1 + tier * 2 : 0,
    competence: active.includes("paradise") ? 3 + tier * 3 : 0,
    revelation: active.includes("revelation") ? 1 + tier : 0,
    curiosity: active.includes("curiosity") ? 1 + tier : 0,
    rapture: active.includes("rapture") ? 1 + tier : 0,
  };
}

const description = (facet: Facet, level: number) => {
  const tier = (level >= 8 ? 1 : 0) + (level >= 16 ? 1 : 0);
  const abilityBonus = 2 + tier * 2;
  switch (facet) {
    case "bondage": return `+${abilityBonus} enhancement to Strength`;
    case "bridge": return `Treat others’ DR and SR as ${[2, 5, 10][tier]} lower`;
    case "crisis": return `+${abilityBonus} enhancement to Constitution`;
    case "curiosity": return `+${1 + tier} to Witch hex and patron spell DCs`;
    case "decisions": return `+${abilityBonus} enhancement to Dexterity`;
    case "fortune": return `+${1 + tier * 2} resistance on saves`;
    case "paradise": return `+${3 + tier * 3} competence on Acrobatics and concentration`;
    case "rapture": return `Your noninstantaneous spells on yourself last ${1 + tier} extra ${tier === 0 ? "round" : "rounds"}`;
    case "reckoning": return "+1 insight per damage die with spells and natural attacks"
      + (tier >= 1 ? " · +4 to confirm their critical hits" : "") + (tier >= 2 ? " · doubled threat range" : "");
    case "revelation": return `+${1 + tier} insight on weapon attack rolls`;
  }
};

const tracked = new Set<Facet>(["bondage", "bridge", "crisis", "curiosity", "decisions", "fortune", "paradise", "rapture", "revelation"]);

type Caster = { id: string; name: string; level: number };

function Bridge({ reduction, casters, spellPenetration }: { reduction: number; casters: Caster[]; spellPenetration: number }) {
  const [dr, setDr] = useState("0");
  const [damage, setDamage] = useState("");
  const [bypass, setBypass] = useState(false);
  const [sr, setSr] = useState("0");
  const [casterId, setCasterId] = useState("");
  const [modifier, setModifier] = useState("0");
  const [result, setResult] = useState("");
  const caster = casters.find(({ id }) => id === casterId) ?? casters[0];
  const nonnegative = (value: string) => value.trim() && Number.isSafeInteger(Number(value)) && Number(value) >= 0;
  const effectiveDr = nonnegative(dr) ? Math.max(0, Number(dr) - reduction) : undefined;
  const effectiveSr = nonnegative(sr) ? Math.max(0, Number(sr) - reduction) : undefined;
  const validModifier = modifier.trim() && Number.isSafeInteger(Number(modifier));
  const resolveSpellResistance = () => {
    if (!caster || effectiveSr === undefined || !validModifier) return;
    if (effectiveSr === 0) {
      setResult("No spell resistance remains.");
      return;
    }
    const check = rollD20Check(caster.level + spellPenetration + Number(modifier));
    setResult(`${caster.name} caster-level check ${check.total} vs. SR ${effectiveSr}. ${check.total >= effectiveSr ? "Overcame spell resistance." : "Spell resistance holds."}`);
  };
  return <fieldset aria-label="Bridge against target defenses">
    <legend>Bridge against target defenses</legend>
    <label>Target damage reduction <input type="number" step={1} min={0} value={dr} onChange={(event) => setDr(event.target.value)} /></label>
    {effectiveDr !== undefined && <output aria-label="Bridge effective DR">DR {effectiveDr}</output>}
    <label>Physical damage before DR <input type="number" step={1} min={0} value={damage} onChange={(event) => setDamage(event.target.value)} /></label>
    <label><input type="checkbox" checked={bypass} onChange={(event) => setBypass(event.target.checked)} /> The attack bypasses this DR</label>
    {nonnegative(damage) && effectiveDr !== undefined && <output aria-label="Bridge damage after DR">
      {Math.max(0, Number(damage) - (bypass ? 0 : effectiveDr))} damage
    </output>}
    <label>Target spell resistance <input type="number" step={1} min={0} value={sr} onChange={(event) => {
      setSr(event.target.value);
      setResult("");
    }} /></label>
    {effectiveSr !== undefined && <output aria-label="Bridge effective SR">SR {effectiveSr}</output>}
    {casters.length > 1 && <label>Casting class <select value={caster?.id ?? ""} onChange={(event) => {
      setCasterId(event.target.value);
      setResult("");
    }}>
      {casters.map(({ id, name, level }) => <option key={id} value={id}>{name} (CL {level})</option>)}
    </select></label>}
    <label>Other spell penetration modifier <input type="number" step={1} value={modifier} onChange={(event) => {
      setModifier(event.target.value);
      setResult("");
    }} /></label>
    <button type="button" disabled={!caster || effectiveSr === undefined || !validModifier} onClick={resolveSpellResistance}>Check spell resistance with Bridge</button>
    {result && <output aria-label="Bridge spell resistance result">{result}</output>}
  </fieldset>;
}

export function InvokePatron({ level, resource, effect, actionSpent, casters, spellPenetration, onEffect, onEnd, restriction }: {
  level: number;
  resource: DailyResource;
  effect?: ActiveEffect;
  actionSpent: boolean;
  casters: Caster[];
  spellPenetration: number;
  onEffect: (effect: ActiveEffect) => void;
  onEnd: () => void;
  restriction?: string;
}) {
  const [first, setFirst] = useState<Facet | "">("");
  const [second, setSecond] = useState<Facet | "">("");
  const maximum = resource.maximum ?? 0;
  const remaining = Math.max(0, maximum - resource.used);
  const twoFacets = level >= 10;
  const selected: Facet[] = first ? [first, ...(twoFacets && second ? [second] : [])] : [];
  const active = invokedFacets(effect, level);
  const canInvoke = selected.length === (twoFacets ? 2 : 1) && new Set(selected).size === selected.length
    && remaining > 0 && !effect && !restriction && !actionSpent;
  const invoke = () => {
    if (!canInvoke) return;
    resource.onUsedChange(resource.used + 1);
    onEffect({
      id: invocationPrefix + selected.join(","), name: "Invoke Patron", target: "self",
      bonus: 0, roundsRemaining: roundsPerMinute, description: selected.map((facet) => facets[facet]).join(" and "),
    });
  };

  return <section className="class-options" aria-label="Invoke Patron"><article>
    <h3>Invoke Patron</h3>
    <output aria-label="Invoke Patron minutes">{remaining} of {maximum} minutes remaining</output>
    {effect ? <>
      <output aria-label="Invoke Patron duration">{effect.roundsRemaining} rounds remaining</output>
      <ul>{active.map((facet) => <li key={facet}><strong>{facets[facet]}</strong> · {description(facet, level)}
        {!tracked.has(facet) && " · resolve at the table"}</li>)}</ul>
      {active.includes("bridge") && <Bridge reduction={level >= 16 ? 10 : level >= 8 ? 5 : 2} casters={casters} spellPenetration={spellPenetration} />}
      <button type="button" onClick={onEnd}>End patron invocation</button>
    </> : <>
      <label>First patron facet <select value={first} onChange={(event) => {
        const value = event.target.value;
        if (value === second) setSecond("");
        setFirst(validFacet(value) ? value : "");
      }}>
        <option value="">Choose a facet</option>
        {facetIds.map((facet) => <option key={facet} value={facet}>{facets[facet]}</option>)}
      </select></label>
      {twoFacets && <label>Second patron facet <select value={second} onChange={(event) => {
        const value = event.target.value;
        setSecond(validFacet(value) ? value : "");
      }}>
        <option value="">Choose a different facet</option>
        {facetIds.filter((facet) => facet !== first).map((facet) => <option key={facet} value={facet}>{facets[facet]}</option>)}
      </select></label>}
      {actionSpent && <p>You used Invoke Patron this round.</p>}
      <button type="button" disabled={!canInvoke} title={restriction} onClick={invoke}>Invoke patron for one minute (swift action)</button>
    </>}
  </article></section>;
}
