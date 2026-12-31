import { useState } from "react";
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

const tracked = new Set<Facet>(["bondage", "crisis", "decisions", "fortune", "paradise"]);

export function InvokePatron({ level, resource, effect, actionSpent, onEffect, onEnd, restriction }: {
  level: number;
  resource: DailyResource;
  effect?: ActiveEffect;
  actionSpent: boolean;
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
