import { useHexSaveDc } from "./hex-save-dc";
import { useState, type Dispatch, type SetStateAction } from "react";
import { rollD20Check } from "../../../packages/engine/src/index.js";
import type { ActiveEffect } from "../../../packages/types/src/index.js";
import { witchHexRange } from "./witch-scar-range";

type Mode = "abominate" | "animal-servant";
type Form = NonNullable<ActiveEffect["witchPolymorph"]>;
const labels = { abominate: "Abominate", "animal-servant": "Animal Servant" };
const sizeStats = {
  tiny: "Str −2, Dex +4, natural armor +1",
  small: "Dex +2, natural armor +1",
  medium: "Str +2, natural armor +2",
  large: "Str +4, Dex −2, natural armor +4",
};
const speedLimits = {
  abominate: { burrow: 60, climb: 90, fly: 120, swim: 120, darkvision: 90, blindsense: 60, tremorsense: 60 },
  "animal-servant": { burrow: 0, climb: 60, fly: 60, swim: 60, darkvision: 60, blindsense: 0, tremorsense: 0 },
};
const animalTraits = ["Low-light vision", "Scent", "Grab", "Pounce", "Trip"];
const aberrationTraits = [...animalTraits, "Aquatic and amphibious", "Blood frenzy", "Breath weapon", "Cold vigor",
  "Constrict", "Ferocity", "Freeze", "Horrific appearance", "Jet", "Leap attack", "Mimicry", "Natural cunning",
  "Overwhelming", "Poison", "Rake", "Rend", "Roar", "Sound mimicry", "Speak with sharks", "Spikes", "Trample",
  "Undersized weapons", "Web", "+8 on saves against poison"];
const energyTypes = ["Acid", "Cold", "Electricity", "Fire", "Sonic"];
const valid = (input: string, minimum: number, maximum: number) =>
  Boolean(input.trim()) && Number.isInteger(Number(input)) && Number(input) >= minimum && Number(input) <= maximum;

function save(modifier: number, dc: number) {
  const die = rollD20Check(modifier);
  return { success: die.natural === 20 || die.natural !== 1 && die.total >= dc, text: `${die.total} (rolled ${die.natural}) vs. DC ${dc}` };
}

export function HostilePolymorphHex({ mode, level, casterLevel, intelligenceModifier, effects, restriction, onEffectsChange }: {
  mode: Mode;
  level: number;
  casterLevel: number;
  intelligenceModifier: number;
  effects: ActiveEffect[];
  restriction?: string;
  onEffectsChange: Dispatch<SetStateAction<ActiveEffect[]>>;
}) {
  const [target, setTarget] = useState("");
  const [creatureEligible, setCreatureEligible] = useState(false);
  const [distance, setDistance] = useState("30");
  const [fortitude, setFortitude] = useState("0");
  const [will, setWill] = useState("0");
  const [spellResistance, setSpellResistance] = useState("0");
  const [fatalForm, setFatalForm] = useState(false);
  const [shapechanger, setShapechanger] = useState(false);
  const [formName, setFormName] = useState("");
  const [size, setSize] = useState<Form["size"]>("medium");
  const [baseSpeed, setBaseSpeed] = useState("30");
  const [capabilities, setCapabilities] = useState<Record<string, string>>({});
  const [traits, setTraits] = useState<string[]>([]);
  const [naturalAttacks, setNaturalAttacks] = useState("");
  const [mentality, setMentality] = useState("");
  const [picked, setPicked] = useState("");
  const [commonLanguage, setCommonLanguage] = useState(false);
  const [blockedOrder, setBlockedOrder] = useState(false);
  const [order, setOrder] = useState("");
  const [result, setResult] = useState("");
  const name = target.trim().replace(/\s+/g, " ");
  const form = formName.trim().replace(/\s+/g, " ");
  const label = labels[mode];
  const animal = mode === "animal-servant";
  const maxRange = witchHexRange(effects, name, 30);
  const prefix = `witch-${mode}-active-`;
  const limitPrefix = `witch-${mode}-limit-`;
  const id = prefix + name.toLowerCase();
  const lockId = limitPrefix + name.toLowerCase();
  const dc = useHexSaveDc("Witch", level, intelligenceModifier);
  const active = effects.filter(({ id }) => id.startsWith(prefix));
  const selected = active.find(({ id }) => id === picked) ?? active[0];
  const transformed = selected?.witchPolymorph;
  const spent = effects.some(({ id }) => id === lockId);
  const forbidden = active.some((entry) => entry.id === id);
  const allowedCapabilities = Object.entries(speedLimits[mode]).filter(([, limit]) => limit > 0);
  const hasValidForm = form && valid(baseSpeed, 0, 300) && allowedCapabilities.every(([key]) => valid(capabilities[key] ?? "0", 0, 999));
  const canUse = !restriction && name && creatureEligible && !spent && !forbidden && hasValidForm && valid(will, -99, 99)
    && (animal || valid(distance, 0, maxRange) && valid(fortitude, -99, 99) && valid(spellResistance, 0, 999));

  const updateForm = (entry: ActiveEffect, update: Partial<Form>) => onEffectsChange((current) => current.map((effect) =>
    effect.id === entry.id && effect.witchPolymorph ? { ...effect, witchPolymorph: { ...effect.witchPolymorph, ...update } } : effect));
  const removeForm = (entry: ActiveEffect, reason: string) => {
    onEffectsChange((current) => current.filter(({ id }) => id !== entry.id));
    setResult(reason);
  };
  const transform = () => {
    if (!canUse) return;
    const checks: string[] = [];
    let resisted = false;
    let lostMind = false;
    if (!animal) {
      const sr = Number(spellResistance);
      if (sr > 0) {
        const check = rollD20Check(casterLevel);
        checks.push(`Caster level ${check.total} vs. SR ${sr}.`);
        resisted = check.total < sr;
      }
      if (!resisted) {
        const physical = save(Number(fortitude) + (fatalForm ? 4 : 0), dc);
        checks.push(`Fortitude ${physical.text}${fatalForm ? " with +4 for a fatal form" : ""}.`);
        resisted = physical.success;
      }
    }
    if (!resisted) {
      const mental = save(Number(will), dc);
      checks.push(`Will ${mental.text}.`);
      resisted = animal && mental.success;
      lostMind = !animal && !mental.success;
    }
    const daily: ActiveEffect = {
      id: lockId, name: `${label} limit · ${name}`, target: "enemy", bonus: 0, roundsRemaining: 1, daysRemaining: 1,
      description: `Cannot be targeted by ${label} again for one day.`,
    };
    const effect: ActiveEffect | undefined = resisted ? undefined : {
      id, name, target: "enemy", bonus: 0, roundsRemaining: 1, untilEnded: true,
      description: `${label} · ${form} (${size}).`,
      witchPolymorph: {
        form, size, baseSpeed: Number(baseSpeed), lostMind, shapechanger: !animal && shapechanger, linkBlocked: false,
        capabilities: allowedCapabilities.map(([key, cap]) => ({ key, value: Math.min(cap, Number(capabilities[key] ?? 0)) }))
          .filter(({ value }) => value > 0).map(({ key, value }) => `${key} ${value} ft.`),
        traits, naturalAttacks: naturalAttacks.trim(), mentality: lostMind ? mentality.trim() : "",
      },
    };
    onEffectsChange((current) => current.some(({ id }) => id === lockId || id === effect?.id) ? current
      : [...current, daily, ...(effect ? [effect] : [])].slice(-20));
    if (effect) setPicked(id);
    setResult(`${name} · ${checks.join(" ")} ${resisted ? `Resists ${label}.` : `Transformed into ${form}.`}`);
  };

  return <section className="class-options" aria-label={`Witch ${label}`}>
    <article>
      <h3>{label}</h3>
      <p>{animal ? "Standard action · humanoid target · Will negates" : `Standard action · ${maxRange} feet · spell resistance · Fortitude negates, Will partial`} · DC {dc} · once per target per day</p>
      <label>Transform target<input value={target} maxLength={54} onChange={(event) => {
        setTarget(event.target.value);
        setCreatureEligible(false);
        setShapechanger(false);
        setFatalForm(false);
        setResult("");
      }} /></label>
      <label><input type="checkbox" checked={creatureEligible} onChange={(event) => setCreatureEligible(event.target.checked)} />
        {animal ? "Enemy is a humanoid susceptible to mind-affecting control" : "Target is neither incorporeal nor gaseous"}</label>
      {!animal && <>
        <label>Distance to target in feet<input type="number" min="0" max={maxRange} value={distance} onChange={(event) => setDistance(event.target.value)} /></label>
        <label>Target spell resistance<input type="number" min="0" max="999" value={spellResistance}
          onChange={(event) => setSpellResistance(event.target.value)} /></label>
        <label>Fortitude save modifier<input type="number" min="-99" max="99" value={fortitude} onChange={(event) => setFortitude(event.target.value)} /></label>
        <label><input type="checkbox" checked={fatalForm} onChange={(event) => setFatalForm(event.target.checked)} />
          The new form would be fatal in this environment (+4 Fortitude)</label>
        <label><input type="checkbox" checked={shapechanger} onChange={(event) => setShapechanger(event.target.checked)} />
          Target has the shapechanger subtype</label>
      </>}
      <label>Will save modifier<input type="number" min="-99" max="99" value={will} onChange={(event) => setWill(event.target.value)} /></label>
      <fieldset>
        <legend>{animal ? "Animal form" : "Aberration form"}</legend>
        <label>New form name<input value={formName} maxLength={54} onChange={(event) => setFormName(event.target.value)} /></label>
        <label>New form size<select value={size} onChange={(event) => setSize(event.target.value as Form["size"])}>
          {(["tiny", "small", "medium", "large"] as const).filter((value) => animal || value !== "tiny")
            .map((value) => <option value={value} key={value}>{value[0].toUpperCase() + value.slice(1)}</option>)}
        </select></label>
        <label>Form base land speed in feet<input type="number" min="0" max="300" value={baseSpeed} onChange={(event) => setBaseSpeed(event.target.value)} /></label>
        <label>Natural attacks from the form<input value={naturalAttacks} maxLength={160} onChange={(event) => setNaturalAttacks(event.target.value)} /></label>
        {!animal && <label>Form alignment and mental ability scores<input value={mentality} maxLength={100}
          onChange={(event) => setMentality(event.target.value)} /></label>}
        <details>
          <summary>Movement, senses, and special abilities</summary>
          {allowedCapabilities.map(([key, cap]) => <label key={key}>{key[0].toUpperCase() + key.slice(1)} in feet (maximum {cap})
            <input type="number" min="0" max="999" value={capabilities[key] ?? "0"}
              onChange={(event) => setCapabilities({ ...capabilities, [key]: event.target.value })} /></label>)}
          {(animal ? animalTraits : aberrationTraits).map((trait) => <label key={trait}>
            <input type="checkbox" checked={traits.includes(trait)} onChange={(event) =>
              setTraits(event.target.checked ? [...traits, trait] : traits.filter((value) => value !== trait))} /> {trait}</label>)}
          {!animal && energyTypes.flatMap((energy) => [`${energy} resistance 20`, `${energy} vulnerability`]).map((trait) => <label key={trait}>
            <input type="checkbox" checked={traits.includes(trait)} onChange={(event) =>
              setTraits(event.target.checked ? [...traits, trait] : traits.filter((value) => value !== trait))} /> {trait}</label>)}
        </details>
      </fieldset>
      <button type="button" disabled={!canUse} title={restriction} onClick={transform}>Use {label}</button>
      {spent && <p>This creature cannot be targeted again today.</p>}
      {result && <output aria-label={`${label} result`}>{result}</output>}
      {selected && transformed && <fieldset>
        <legend>Active transformation</legend>
        <label>Transformed creature<select value={selected.id} onChange={(event) => {
          setPicked(event.target.value);
          setOrder("");
          setResult("");
        }}>{active.map((entry) => <option key={entry.id} value={entry.id}>{entry.name}</option>)}</select></label>
        <output aria-label={`${label} form status`}>{selected.name} · {transformed.form} ({transformed.size}) · {sizeStats[transformed.size]} · land {transformed.baseSpeed} ft.</output>
        {transformed.capabilities.length > 0 && <p>{transformed.capabilities.join(" · ")}</p>}
        {transformed.traits.length > 0 && <p>{transformed.traits.join(" · ")}</p>}
        {transformed.naturalAttacks && <p>Natural attacks · {transformed.naturalAttacks}</p>}
        {animal ? <>
          <p>Equipment melds into the animal form. The servant keeps its Intelligence and known languages.</p>
          <label><input type="checkbox" checked={transformed.linkBlocked} onChange={(event) =>
            updateForm(selected, { linkBlocked: event.target.checked })} /> A ward or different plane blocks the link</label>
          <label><input type="checkbox" checked={commonLanguage} onChange={(event) => {
            setCommonLanguage(event.target.checked);
            setOrder("");
          }} /> You share a language</label>
          {commonLanguage ? <label>New order<input value={order} maxLength={120} onChange={(event) => setOrder(event.target.value)} /></label>
            : <label>Basic order<select value={order} onChange={(event) => setOrder(event.target.value)}>
              <option value="">Choose an order</option><option>Come here</option><option>Go there</option><option>Fight</option><option>Stand still</option>
            </select></label>}
          <label><input type="checkbox" checked={blockedOrder} onChange={(event) => setBlockedOrder(event.target.checked)} />
            Order is self-destructive or beyond the servant’s ability</label>
          <button type="button" disabled={!order.trim() || Boolean(restriction) || blockedOrder || transformed.linkBlocked} title={restriction}
            onClick={() => updateForm(selected, { order: order.trim() })}>Give order (move action)</button>
          {transformed.order && <output aria-label="Animal Servant current order">{transformed.order}</output>}
          <button type="button" disabled={Boolean(restriction) || transformed.linkBlocked} title={restriction}
            onClick={() => setResult(`Receive ${selected.name}’s interpreted senses this turn through the link.`)}>Concentrate on servant’s senses</button>
          <button type="button" onClick={() => {
            onEffectsChange((current) => current.filter(({ id }) => !id.startsWith(prefix)));
            setResult("The witch’s death ends her Animal Servant effects.");
          }}>Record witch’s death</button>
        </> : <>
          <p>{transformed.lostMind
            ? `Will failed. Replaces alignment and mental scores with the form’s, loses original extraordinary, supernatural, spell-like abilities, and spellcasting. ${transformed.mentality}`
            : "Will succeeded. Retains the original alignment and mental scores."}</p>
          <p>Existing polymorph effects end on transformation. The subject cannot assume another form while Abominate lasts.</p>
          {transformed.shapechanger && <button type="button" onClick={() => removeForm(selected, "Shapechanger returns to its natural form.")}>
            Record shapechanger reversion (standard action)</button>}
        </>}
        <button type="button" onClick={() => removeForm(selected, `${label} removed.`)}>{animal ? "Record Wish or similar removal" : "Record qualifying removal"}</button>
      </fieldset>}
    </article>
  </section>;
}
