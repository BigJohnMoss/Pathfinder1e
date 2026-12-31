import { useHexSaveDc } from "./hex-save-dc";
import { useState, type Dispatch, type SetStateAction } from "react";
import { characterLandSpeed, rollD20Check } from "../../../packages/engine/src/index.js";
import type { ActiveEffect } from "../../../packages/types/src/index.js";
import { witchHexRange } from "./witch-scar-range";

const prefix = "stone-spirit-";
const cooldownPrefix = prefix + "cooldown-";
const usedPrefix = prefix + "crystal-sight-";
const wardPrefix = prefix + "ward-";
export const selfStoneWardId = wardPrefix + "self";
export const stoneWardDr = 5;
export const crystalSightUsedId = (classId: string) => usedPrefix + classId;
export const isStoneSpiritEffect = ({ id }: ActiveEffect) => id.startsWith(prefix);

const stoneHexIds = {
  "crystal-sight": "shaman-spirit-hex-crystal-sight",
  lodestone: "shaman-spirit-hex-lodestone",
  "metal-curse": "shaman-spirit-hex-metal-curse",
  ward: "shaman-spirit-hex-ward-of-stone",
};
type Caster = "Witch" | "Shaman" | "Oracle";
type EffectsSetter = Dispatch<SetStateAction<ActiveEffect[]>>;
type HexProps = {
  caster: Caster; level: number; abilityModifier: number; effects: ActiveEffect[]; restriction?: string; onEffectsChange: EffectsSetter;
};
const normalizeTarget = (name: string) => name.trim().replace(/\s+/g, " ");
const roundsFor = (rounds: number) => `${rounds} round${rounds === 1 ? "" : "s"}`;
const saveSucceeded = (natural: number, total: number, dc: number) => natural === 20 || (natural !== 1 && total >= dc);
const validInteger = (input: string, minimum: number, maximum: number) => Boolean(input.trim()) && Number.isInteger(Number(input))
  && Number(input) >= minimum && Number(input) <= maximum;

const cooldownEffect = (id: string, hex: string, name: string): ActiveEffect => ({
  id, name: `${hex} cooldown · ${name}`, target: "enemy", bonus: 0,
  roundsRemaining: 1, daysRemaining: 1, description: `${name} can receive this hex again after 24 hours.`,
});

const wardDisplay = (hits: number) => `DR ${stoneWardDr}/adamantine for ${hits} more melee hit${hits === 1 ? "" : "s"}.`;
export function consumeStoneWard(effects: ActiveEffect[], id: string): ActiveEffect[] {
  return effects.flatMap((effect) => {
    if (effect.id !== id) return [effect];
    const remaining = effect.bonus - 1;
    return remaining > 0 ? [{ ...effect, bonus: remaining, description: wardDisplay(remaining) }] : [];
  });
}

function CrystalSight({ caster, level, effects, restriction, onEffectsChange }: HexProps) {
  const id = crystalSightUsedId(caster.toLowerCase());
  const used = effects.find((effect) => effect.id === id)?.bonus ?? 0;
  const spendRound = () => {
    if (restriction) return;
    onEffectsChange((current) => {
      const spent = current.find((effect) => effect.id === id)?.bonus ?? 0;
      if (spent >= level) return current;
      const use: ActiveEffect = {
        id, name: `${caster} Crystal Sight daily use`, target: "self",
        bonus: spent + 1, roundsRemaining: 1, daysRemaining: 1,
        description: `${spent + 1} of ${level} rounds used today.`,
      };
      return [...current.filter((effect) => effect.id !== id), use].slice(-20);
    });
  };
  return <article>
    <h3>Crystal Sight</h3>
    <p>See through up to {level} ft. of earth, stone, or sand, or {level} in. of metal.</p>
    <output aria-label="Crystal Sight daily rounds">{Math.max(0, level - used)} of {level} rounds available today</output>
    <button type="button" disabled={Boolean(restriction) || used >= level} title={restriction} onClick={spendRound}>Use one round of Crystal Sight</button>
  </article>;
}

const loads = {
  light: { label: "Medium load", dexterity: "+3", penalty: "−3", load: "medium" },
  medium: { label: "Heavy load", dexterity: "+1", penalty: "−6", load: "heavy" },
  heavy: { label: "Heavy load with further penalties", dexterity: "+0", penalty: "−9", load: "heavy" },
} as const;
type Load = keyof typeof loads;

function TargetedStoneHex({ hex, caster, level, abilityModifier, effects, restriction, onEffectsChange }: HexProps & { hex: "lodestone" | "metal-curse" }) {
  const lodestone = hex === "lodestone";
  const label = lodestone ? "Lodestone" : "Metal Curse";
  const [target, setTarget] = useState("");
  const [distance, setDistance] = useState("30");
  const [will, setWill] = useState("0");
  const [load, setLoad] = useState<Load>("light");
  const [baseSpeed, setBaseSpeed] = useState("30");
  const [armorClass, setArmorClass] = useState("");
  const [metal, setMetal] = useState(true);
  const [result, setResult] = useState("");
  const name = normalizeTarget(target);
  const key = name.toLowerCase();
  const cooldown = cooldownPrefix + hex + "-" + key;
  const id = prefix + hex + "-" + key;
  const locked = effects.some((effect) => effect.id === cooldown);
  const active = effects.find((effect) => effect.id === id);
  const range = caster === "Witch" ? witchHexRange(effects, name, 30) : 30;
  const dc = useHexSaveDc(caster, level, abilityModifier);
  const tier = 1 + Number(level >= 8) + Number(level >= 16);
  const rounds = lodestone ? level : tier + 1;
  const penalty = 2 * tier;
  const loadAfter = loads[load];
  const speed = validInteger(baseSpeed, 0, 1000)
    ? load === "heavy" ? 5 : characterLandSpeed(Number(baseSpeed), "none", loadAfter.load, [], {}).speed : undefined;
  const lodestoneResult = `${loadAfter.label} · max Dex ${loadAfter.dexterity} · armor check penalty ${loadAfter.penalty}${speed === undefined ? "" : ` · ${speed} ft.`}`;
  const ready = !restriction && !locked && name && validInteger(distance, 0, range)
    && (!lodestone || (validInteger(will, -99, 99) && speed !== undefined));
  const apply = () => {
    if (!ready) return;
    const save = lodestone ? rollD20Check(Number(will)) : undefined;
    const negated = save && saveSucceeded(save.natural, save.total, dc);
    const description = lodestone ? lodestoneResult : `−${penalty} AC against attacks with primarily metal weapons.`;
    onEffectsChange((current) => {
      if (current.some((effect) => effect.id === cooldown)) return current;
      const effect: ActiveEffect = {
        id, name: `${label} · ${name}`, target: "enemy", bonus: lodestone ? 0 : -penalty,
        roundsRemaining: rounds, description,
      };
      return [...current, cooldownEffect(cooldown, label, name), ...(negated ? [] : [effect])].slice(-20);
    });
    setResult(save ? `${name} · Will ${save.total} (rolled ${save.natural}) vs. DC ${dc}. ${negated ? "Lodestone negated." : lodestoneResult + "."}`
      : `${name} becomes magnetic. ${description}`);
  };
  return <article>
    <h3>{label}</h3>
    <p>Standard action · one creature within {range} feet{lodestone ? ` · Will DC ${dc} negates` : ""}</p>
    <label>{label} target<input maxLength={54} value={target} onChange={(event) => { setTarget(event.target.value); setResult(""); }} /></label>
    <label>{label} distance in feet<input type="number" min={0} max={range} value={distance} onChange={(event) => setDistance(event.target.value)} /></label>
    {lodestone && <>
      <label>Lodestone target Will modifier<input type="number" min={-99} max={99} value={will} onChange={(event) => setWill(event.target.value)} /></label>
      <label>Target’s current load<select value={load} onChange={(event) => setLoad(event.target.value as Load)}>
        <option value="light">Light or unencumbered</option><option value="medium">Medium</option><option value="heavy">Heavy</option>
      </select></label>
      <label>Target’s unencumbered land speed<input type="number" min={0} max={1000} value={baseSpeed} onChange={(event) => setBaseSpeed(event.target.value)} /></label>
    </>}
    <button type="button" disabled={!ready} title={restriction} onClick={apply}>Use {label}</button>
    {locked && <p>{name} can receive {label} again after 24 hours.</p>}
    {active && <p>{active.description} {roundsFor(active.roundsRemaining)} remaining.</p>}
    {!lodestone && active && <>
      <label>Target AC before Metal Curse<input type="number" min={0} max={999} value={armorClass} onChange={(event) => setArmorClass(event.target.value)} /></label>
      <label><input type="checkbox" checked={metal} onChange={(event) => setMetal(event.target.checked)} /> Weapon is primarily metal</label>
      {validInteger(armorClass, 0, 999) && <output aria-label="AC against this weapon">AC {Number(armorClass) + (metal ? active.bonus : 0)}</output>}
    </>}
    {result && <output aria-label={`${label} result`}>{result}</output>}
  </article>;
}

function WardOfStone({ level, effects, restriction, onEffectsChange }: HexProps) {
  const [self, setSelf] = useState(true);
  const [target, setTarget] = useState("");
  const [willAccept, setWillAccept] = useState(false);
  const [result, setResult] = useState("");
  const name = self ? "Self" : normalizeTarget(target);
  const key = self ? "self" : "ally-" + name.toLowerCase();
  const id = wardPrefix + key;
  const cooldown = cooldownPrefix + "ward-" + key;
  const locked = effects.some((effect) => effect.id === cooldown);
  const active = effects.find((effect) => effect.id === id);
  const hits = 1 + Number(level >= 8) + Number(level >= 16);
  const ready = !restriction && !locked && name && (self || willAccept);
  const apply = () => {
    if (!ready) return;
    onEffectsChange((current) => {
      if (current.some((effect) => effect.id === cooldown)) return current;
      const ward: ActiveEffect = {
        id, name: `Ward of Stone · ${name}`, target: self ? "self" : "allies",
        bonus: hits, roundsRemaining: 10, description: wardDisplay(hits),
      };
      return [...current, cooldownEffect(cooldown, "Ward of Stone", name), ward].slice(-20);
    });
    setResult("");
  };
  return <article>
    <h3>Ward of Stone</h3>
    <p>Standard action · touch a willing creature · one minute or {hits} melee hit{hits === 1 ? "" : "s"}</p>
    <label><input type="checkbox" checked={self} onChange={(event) => { setSelf(event.target.checked); setResult(""); }} /> Ward yourself</label>
    {!self && <>
      <label>Ward recipient<input maxLength={54} value={target} onChange={(event) => { setTarget(event.target.value); setResult(""); }} /></label>
      <label><input type="checkbox" checked={willAccept} onChange={(event) => setWillAccept(event.target.checked)} /> Recipient is willing and within touch range</label>
    </>}
    <button type="button" disabled={!ready} title={restriction} onClick={apply}>Apply Ward of Stone</button>
    {locked && <p>{self ? "You can" : `${name} can`} receive Ward of Stone again after 24 hours.</p>}
    {active && <>
      <output aria-label="Ward of Stone protection">{wardDisplay(active.bonus)} {roundsFor(active.roundsRemaining)} remaining.</output>
      {!self && <button type="button" onClick={() => {
        onEffectsChange((current) => consumeStoneWard(current, id));
        setResult(`Melee hit recorded for ${name}. Apply DR ${stoneWardDr}/adamantine to that hit.`);
      }}>Record recipient’s melee hit</button>}
    </>}
    {result && <output aria-label="Ward of Stone result">{result}</output>}
  </article>;
}

export function StoneSpiritHexes({ hexes, ...props }: HexProps & { hexes: readonly (string | undefined)[] }) {
  const has = (id: keyof typeof stoneHexIds) => hexes.includes(stoneHexIds[id]);
  if (!Object.values(stoneHexIds).some((id) => hexes.includes(id))) return null;
  return <section className="class-options" aria-label={`${props.caster} Stone spirit hexes`}>
    {has("crystal-sight") && <CrystalSight {...props} />}
    {has("lodestone") && <TargetedStoneHex {...props} hex="lodestone" />}
    {has("metal-curse") && <TargetedStoneHex {...props} hex="metal-curse" />}
    {has("ward") && <WardOfStone {...props} />}
  </section>;
}
