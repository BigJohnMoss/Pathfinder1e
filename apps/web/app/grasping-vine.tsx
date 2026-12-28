import { useState, type Dispatch, type SetStateAction } from "react";
import { resolveAttackRoll, rollD20Check } from "../../../packages/engine/src/index.js";
import { roundsPerMinute } from "../../../packages/engine/src/resist-energy.js";
import type { ActiveEffect, EnergyType } from "../../../packages/types/src/index.js";
import type { WeaponDamageReduction } from "./active-play-panel";

type EffectsUpdater = Dispatch<SetStateAction<ActiveEffect[]>>;
type Resource = { used: number; maximum: number | null; onUsedChange: (used: number) => void };
const roundsPerHour = 60 * roundsPerMinute;
const speakEffectId = "greentongue-speak-with-plants";
const suggestionPrefix = "greentongue-suggestion-";
export const flowerFormPrefix = "flowers-form-";

const forms = [
  { size: "small", level: 8, strength: 0, dexterity: 0, constitution: 2, naturalArmor: 2 },
  { size: "medium", level: 8, strength: 2, dexterity: 0, constitution: 2, naturalArmor: 2 },
  { size: "large", level: 12, strength: 4, dexterity: 0, constitution: 2, naturalArmor: 4 },
  { size: "huge", level: 16, strength: 8, dexterity: -2, constitution: 4, naturalArmor: 6 },
] as const;

type PlantPreset = {
  id: string;
  name: string;
  size: typeof forms[number]["size"];
  landSpeed: number;
  reach: number;
  darkvision?: number;
  lowLightVision: boolean;
  attack: { kind: "claw" | "slam"; damage: string; count: number };
  elements?: EnergyType[];
  vulnerability?: EnergyType;
  damageReduction?: WeaponDamageReduction;
  trample?: string;
  constrict?: string;
};

const plantPresets: PlantPreset[] = [
  { id: "vegepygmy", name: "Vegepygmy", size: "small", landSpeed: 30, reach: 5, darkvision: 60, lowLightVision: true,
    attack: { kind: "claw", damage: "1d4", count: 2 }, elements: ["electricity"],
    damageReduction: { value: 5, bypass: ["slashing", "bludgeoning"] } },
  { id: "basidirond", name: "Basidirond", size: "medium", landSpeed: 20, reach: 5, lowLightVision: true,
    attack: { kind: "slam", damage: "1d8", count: 1 }, elements: ["cold"] },
  { id: "shambling-mound", name: "Shambling mound", size: "large", landSpeed: 20, reach: 10, darkvision: 60, lowLightVision: true,
    attack: { kind: "slam", damage: "2d6", count: 2 }, elements: ["electricity", "fire"], constrict: "2d6" },
  { id: "treant", name: "Treant", size: "huge", landSpeed: 30, reach: 15, lowLightVision: true,
    attack: { kind: "slam", damage: "2d6", count: 2 }, vulnerability: "fire",
    damageReduction: { value: 10, bypass: ["slashing"] }, trample: "2d6" },
];

const available = ({ maximum, used }: Resource) => Math.max(0, (maximum ?? 0) - used);
const isIntegerBetween = (value: number, minimum: number, maximum: number) =>
  Number.isInteger(value) && value >= minimum && value <= maximum;

export function activeFlowerForm(effects: ActiveEffect[], level: number) {
  const effect = effects.find(({ id }) => id.startsWith(flowerFormPrefix));
  if (!effect) return undefined;
  const formKey = effect.id.slice(flowerFormPrefix.length);
  const preset = plantPresets.find(({ id }) => formKey === `creature-${id}`);
  const [size, speedText] = formKey.split("-");
  const form = forms.find((entry) => entry.size === (preset?.size ?? size) && entry.level <= level);
  const speed = preset?.landSpeed ?? Number(speedText);
  return form && isIntegerBetween(speed, 5, 200) ? {
    ...form, speed, effect, preset,
    resistedElements: level >= 12 ? preset?.elements ?? [] : [],
    damageReduction: level >= 16 ? preset?.damageReduction : undefined,
    trample: level >= 16 ? preset?.trample : undefined,
  } : undefined;
}

export function Greentongue({ casterLevel, charismaModifier, speak, suggestion, effects, onEffectsChange }: {
  casterLevel: number;
  charismaModifier: number;
  speak: Resource;
  suggestion: Resource;
  effects: ActiveEffect[];
  onEffectsChange: EffectsUpdater;
}) {
  const [externalSpell, setExternalSpell] = useState(false);
  const [target, setTarget] = useState("");
  const [saveBonusInput, setSaveBonusInput] = useState("0");
  const [resistanceInput, setResistanceInput] = useState("0");
  const [result, setResult] = useState("");
  const speaking = effects.find(({ id }) => id === speakEffectId);
  const targetName = target.trim().replace(/\s+/g, " ");
  const resistance = Number(resistanceInput);
  const saveBonus = Number(saveBonusInput);
  const dc = 13 + charismaModifier;
  const canSuggest = available(suggestion) > 0 && Boolean(speaking || externalSpell) && Boolean(targetName)
    && isIntegerBetween(resistance, 0, 999) && isIntegerBetween(saveBonus, -999, 999);

  const speakWithPlants = () => {
    if (!available(speak)) return;
    speak.onUsedChange(speak.used + 1);
    onEffectsChange((current) => [...current.filter(({ id }) => id !== speakEffectId), {
      id: speakEffectId,
      target: "self",
      name: "Greentongue: Speak with Plants",
      description: "You can converse with plants and plant creatures.",
      bonus: 0,
      roundsRemaining: casterLevel * roundsPerMinute,
    }]);
  };
  const suggest = () => {
    if (!canSuggest) return;
    suggestion.onUsedChange(suggestion.used + 1);
    if (resistance > 0) {
      const check = rollD20Check(casterLevel);
      if (check.total < resistance) {
        setResult(`Caster level check ${check.total} vs. spell resistance ${resistance}. The target resists.`);
        return;
      }
    }
    const save = rollD20Check(saveBonus);
    const saved = resolveAttackRoll(save, dc).hit;
    setResult(`${targetName} rolled Will ${save.total} vs. DC ${dc}. ${saved ? "The suggestion fails." : "The suggestion takes effect."}`);
    if (!saved) onEffectsChange((current) => [...current, {
      id: suggestionPrefix + Date.now(),
      target: "enemy",
      name: `Suggestion on ${targetName}`,
      description: "The suggestion ends when the plant creature finishes the task or the spell expires.",
      bonus: 0,
      roundsRemaining: casterLevel * roundsPerHour,
    }]);
  };

  return <section className="class-options" aria-label="Greentongue">
    <article>
      <h3>Greentongue</h3>
      <p>Speak with Plants · {available(speak)} of {speak.maximum} uses remaining</p>
      {speaking && <output aria-label="Speak with Plants duration">{speaking.roundsRemaining} rounds remaining</output>}
      <button type="button" disabled={!available(speak)} onClick={speakWithPlants}>Use Speak with Plants</button>
      <p>Suggestion · {available(suggestion)} of {suggestion.maximum} uses remaining · one plant creature within 30 feet · Will DC {dc}</p>
      <label><input type="checkbox" checked={externalSpell} onChange={(event) => setExternalSpell(event.target.checked)} />
        Speak with Plants is active from another source</label>
      <label>Plant creature<input maxLength={54} value={target} onChange={(event) => setTarget(event.target.value)} /></label>
      <label>Target Will modifier<input type="number" min={-999} max={999} value={saveBonusInput} onChange={(event) => setSaveBonusInput(event.target.value)} /></label>
      <label>Target spell resistance<input type="number" min={0} max={999} value={resistanceInput} onChange={(event) => setResistanceInput(event.target.value)} /></label>
      <button type="button" disabled={!canSuggest} onClick={suggest}>Use Greentongue Suggestion</button>
      {result && <output aria-label="Greentongue result">{result}</output>}
    </article>
  </section>;
}

export function FlowersForm({ level, resource, effects, otherFormActive, onEffectsChange }: {
  level: number;
  resource: Resource;
  effects: ActiveEffect[];
  otherFormActive: boolean;
  onEffectsChange: EffectsUpdater;
}) {
  const [selectedSize, setSelectedSize] = useState("small");
  const [selectedPlantId, setSelectedPlantId] = useState("custom");
  const [selectedMinutes, setSelectedMinutes] = useState("1");
  const [selectedSpeed, setSelectedSpeed] = useState("30");
  const [formName, setFormName] = useState("");
  const tier = level >= 16 ? "III" : level >= 12 ? "II" : "I";
  const validForms = forms.filter((form) => form.level <= level);
  const validPresets = plantPresets.filter((plant) => validForms.some(({ size }) => size === plant.size));
  const preset = validPresets.find(({ id }) => id === selectedPlantId);
  const selected = validForms.find(({ size }) => size === (preset?.size ?? selectedSize)) ?? validForms[0];
  const currentForm = activeFlowerForm(effects, level);
  const minutes = Number(selectedMinutes);
  const speed = preset?.landSpeed ?? Number(selectedSpeed);
  const chosenName = preset?.name ?? formName.trim();
  const canAssume = !otherFormActive && Boolean(chosenName) && isIntegerBetween(minutes, 1, available(resource)) &&
    isIntegerBetween(speed, 5, 200);
  const end = () => onEffectsChange((current) => current.filter(({ id }) => !id.startsWith(flowerFormPrefix)));
  const assume = () => {
    if (!canAssume) return;
    resource.onUsedChange(resource.used + minutes);
    onEffectsChange((current) => [...current.filter(({ id }) => !id.startsWith(flowerFormPrefix)), {
      id: preset ? `${flowerFormPrefix}creature-${preset.id}` : `${flowerFormPrefix}${selected.size}-${speed}`,
      name: `Flower’s Form: ${chosenName}`,
      target: "self",
      bonus: 0,
      roundsRemaining: minutes * roundsPerMinute,
      description: `Plant Shape ${tier}. Resolve additional form-specific abilities at the table.`,
    }]);
  };
  return <section className="class-options" aria-label="Flower’s Form">
    <article>
      <h3>Flower’s Form</h3>
      <p>Plant Shape {tier} · {available(resource)} of {resource.maximum} minutes remaining</p>
      {otherFormActive && <p>End your current polymorph before adopting a plant form.</p>}
      {currentForm && <>
        <output aria-label="Flower’s Form duration">{currentForm.effect.name} · {currentForm.effect.roundsRemaining} rounds remaining</output>
        <button type="button" className="secondary-button" onClick={end}>End Flower’s Form</button>
      </>}
      <label>Plant creature<select value={preset?.id ?? "custom"} onChange={(event) => setSelectedPlantId(event.target.value)}>
        <option value="custom">Custom plant</option>
        {validPresets.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
      </select></label>
      {preset ? <p>{preset.size} · {preset.landSpeed} ft. land speed · {preset.reach} ft. reach</p> : <>
        <label>Plant form name<input value={formName} maxLength={54} onChange={(event) => setFormName(event.target.value)} /></label>
        <label>Plant form size<select value={selected.size} onChange={(event) => setSelectedSize(event.target.value)}>
          {validForms.map(({ size }) => <option key={size} value={size}>{size[0].toUpperCase() + size.slice(1)}</option>)}
        </select></label>
        <label>Plant land speed in feet<input type="number" min={5} max={200} value={selectedSpeed} onChange={(event) => setSelectedSpeed(event.target.value)} /></label>
        <p>Use 5 feet for an immobile plant.</p>
      </>}
      <label>Minutes to use<input type="number" min={1} max={Math.max(1, available(resource))} value={selectedMinutes}
        onChange={(event) => setSelectedMinutes(event.target.value)} /></label>
      <button type="button" disabled={!canAssume} onClick={assume}>Assume plant form</button>
    </article>
  </section>;
}
