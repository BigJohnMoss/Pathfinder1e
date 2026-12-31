import { useHexSaveDc } from "./hex-save-dc";
import { useState, type Dispatch, type SetStateAction } from "react";
import { rollD20Check } from "../../../packages/engine/src/index.js";
import type { ActiveEffect } from "../../../packages/types/src/index.js";
import { DisguiseDisbelief } from "./disguise-hex";

export const witchHutId = "witch-animated-hut";
const forms = { tiny: 5, small: 21, medium: 36, large: 52, huge: 78 } as const;
type Size = keyof typeof forms;
type Hut = NonNullable<ActiveEffect["witchHut"]>;
const valid = (input: string, minimum: number, maximum: number) =>
  Boolean(input.trim()) && Number.isInteger(Number(input)) && Number(input) >= minimum && Number(input) <= maximum;

export function WitchHutHex({ level, intelligenceModifier, perception, effects, restriction, onEffectsChange }: {
  level: number;
  intelligenceModifier: number;
  perception: number;
  effects: ActiveEffect[];
  restriction?: string;
  onEffectsChange: Dispatch<SetStateAction<ActiveEffect[]>>;
}) {
  const [structure, setStructure] = useState("");
  const [size, setSize] = useState<Size>("medium");
  const [hardness, setHardness] = useState("5");
  const [baseHp, setBaseHp] = useState("36");
  const [destination, setDestination] = useState("");
  const [intruderDistance, setIntruderDistance] = useState("120");
  const [noticeDc, setNoticeDc] = useState("15");
  const [damage, setDamage] = useState("");
  const [bypassHardness, setBypassHardness] = useState(false);
  const [elapsed, setElapsed] = useState("1");
  const [result, setResult] = useState("");
  const active = effects.find(({ id }) => id === witchHutId);
  const hut = active?.witchHut;
  const name = structure.trim().replace(/\s+/g, " ");
  const canAnimate = !restriction && name && valid(hardness, 0, 99) && valid(baseHp, 1, 999);
  const dc = useHexSaveDc("Witch", level, intelligenceModifier);
  const animate = () => {
    if (!canAnimate) return;
    const hp = Number(baseHp) * 2;
    const data: Hut = { size, hardness: Number(hardness) + 4, hp, maximumHp: hp,
      dc, mode: "idle" };
    const effect: ActiveEffect = { id: witchHutId, name, target: "allies", bonus: 0, roundsRemaining: 14400,
      description: "Animated structure awaiting a command.", witchHut: data };
    onEffectsChange((current) => [...current.filter(({ id }) => id !== witchHutId), effect].slice(-20));
    setResult("");
  };

  const order = (mode: Hut["mode"]) => {
    const nextDestination = destination.trim();
    if (restriction || mode === "move" && !nextDestination) return;
    const description = mode === "guard" ? "Watching for trespassers within 120 feet."
      : mode === "hide" ? "Entrances masked by illusory walls and protected by arcane lock."
        : `Moving toward ${nextDestination} at 60 feet per move.`;
    onEffectsChange((current) => current.map((entry) => entry.id === witchHutId && entry.witchHut
      ? { ...entry, description, witchHut: { ...entry.witchHut, mode } } : entry));
    setResult(description);
  };

  return <section className="class-options" aria-label="Witch’s Hut">
    <article>
      <h3>Witch’s Hut</h3>
      <p>One animated structure up to Huge · 24 hours · +4 hardness and double hit points</p>
      <label>Structure name<input value={structure} maxLength={54} onChange={(event) => setStructure(event.target.value)} /></label>
      <label>Structure size<select value={size} onChange={(event) => {
        const chosen = event.target.value as Size;
        setSize(chosen);
        setBaseHp(String(forms[chosen]));
      }}>{Object.keys(forms).map((value) => <option key={value} value={value}>{value[0].toUpperCase() + value.slice(1)}</option>)}</select></label>
      <label>Base hit points<input type="number" min="1" max="999" value={baseHp} onChange={(event) => setBaseHp(event.target.value)} /></label>
      <label>Base hardness<input type="number" min="0" max="99" value={hardness} onChange={(event) => setHardness(event.target.value)} /></label>
      <button type="button" disabled={!canAnimate} title={restriction} onClick={animate}>{hut ? "Animate replacement structure" : "Animate structure"}</button>
      {active && hut && <fieldset>
        <legend>Animated hut</legend>
        <output aria-label="Animated hut status">{active.name} · {hut.size} · {hut.hp}/{hut.maximumHp} HP · hardness {hut.hardness} · {active.roundsRemaining} rounds remaining</output>
        <p aria-label="Animated hut order">{active.description}</p>
        <button type="button" disabled={Boolean(restriction)} title={restriction} onClick={() => order("guard")}>Command hut to guard</button>
        <button type="button" disabled={Boolean(restriction)} title={restriction} onClick={() => order("hide")}>Command hut to hide</button>
        <label>Movement destination<input value={destination} maxLength={54} onChange={(event) => setDestination(event.target.value)} /></label>
        <button type="button" disabled={Boolean(restriction) || !destination.trim()} title={restriction} onClick={() => order("move")}>Command hut to move</button>
        {hut.mode === "guard" && <>
          <label>Trespasser distance in feet<input type="number" min="0" max="120" value={intruderDistance}
            onChange={(event) => setIntruderDistance(event.target.value)} /></label>
          <label>Difficulty to notice the trespasser<input type="number" min="-99" max="999" value={noticeDc}
            onChange={(event) => setNoticeDc(event.target.value)} /></label>
          <button type="button" disabled={!valid(intruderDistance, 0, 120) || !valid(noticeDc, -99, 999)} onClick={() => {
            const check = rollD20Check(perception);
            setResult(`Perception ${check.total} vs. DC ${noticeDc}. ${check.total >= Number(noticeDc) ? "The hut screams an alarm." : "The hut does not notice the trespasser."}`);
          }}>Roll hut’s Perception</button>
        </>}
        {hut.mode === "hide" && <>
          <p>Interacting with a masked entrance allows Will disbelief. Arcane lock adds 10 to an existing lock’s opening DC and to the break DC. An entrance without a lock gains a DC 20 lock.</p>
          <DisguiseDisbelief dc={hut.dc} illusion="wall" />
        </>}
        <label>Damage to the hut<input type="number" min="0" max="9999" value={damage} onChange={(event) => setDamage(event.target.value)} /></label>
        <label><input type="checkbox" checked={bypassHardness} onChange={(event) => setBypassHardness(event.target.checked)} /> Damage bypasses hardness</label>
        <button type="button" disabled={!valid(damage, 0, 9999)} onClick={() => {
          const dealt = Math.max(0, Number(damage) - (bypassHardness ? 0 : hut.hardness));
          const hp = Math.max(0, hut.hp - dealt);
          onEffectsChange((current) => current.flatMap((entry) => entry.id !== witchHutId || !entry.witchHut
            ? [entry] : hp ? [{ ...entry, witchHut: { ...entry.witchHut, hp } }] : []));
          setResult(hp ? `${active.name} takes ${dealt} damage.` : `${active.name} is destroyed.`);
        }}>Apply damage to hut</button>
        <label>Hours of animation elapsed<input type="number" min="1" max="24" value={elapsed} onChange={(event) => setElapsed(event.target.value)} /></label>
        <button type="button" disabled={!valid(elapsed, 1, 24)} onClick={() => {
          const remaining = active.roundsRemaining - Number(elapsed) * 600;
          onEffectsChange((current) => current.flatMap((entry) => entry.id !== witchHutId ? [entry]
            : remaining > 0 ? [{ ...entry, roundsRemaining: remaining }] : []));
          setResult(remaining > 0 ? "" : `${active.name} returns to its inanimate state.`);
        }}>Advance hut time</button>
        <button type="button" disabled={Boolean(restriction)} title={restriction} onClick={() => {
          onEffectsChange((current) => current.filter(({ id }) => id !== witchHutId));
          setResult(`${active.name} returns to its inanimate state.`);
        }}>Dismiss animated hut</button>
      </fieldset>}
      {result && <output aria-label="Witch’s Hut result">{result}</output>}
    </article>
  </section>;
}
