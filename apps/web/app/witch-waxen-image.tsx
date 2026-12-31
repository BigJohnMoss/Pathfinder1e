import { useHexSaveDc } from "./hex-save-dc";
import { useState, type Dispatch, type SetStateAction } from "react";
import { rollD20Check } from "../../../packages/engine/src/index.js";
import type { ActiveEffect } from "../../../packages/types/src/index.js";

const prefix = "witch-waxen-image-active-";
const immunePrefix = "witch-waxen-image-immune-";
const controlPrefix = "witch-waxen-image-control-";
const label = "Waxen Image · ";
const commands = {
  move: "Move up to the creature’s speed",
  strike: "Strike itself with a held weapon",
  prone: "Lie on the ground",
  drop: "Drop everything held",
  torment: "Become sickened and staggered on its turn",
} as const;
type Command = keyof typeof commands;
const subject = (entry: ActiveEffect) => entry.name.slice(label.length);

function validInteger(text: string, minimum: number, maximum: number) {
  const value = Number(text);
  return Boolean(text.trim()) && Number.isInteger(value) && value >= minimum && value <= maximum;
}

export function WaxenImageHex({ level, intelligenceModifier, effects, restriction, creationRestriction, onEffectsChange }: {
  level: number;
  intelligenceModifier: number;
  effects: ActiveEffect[];
  restriction?: string;
  creationRestriction?: string;
  onEffectsChange: Dispatch<SetStateAction<ActiveEffect[]>>;
}) {
  const [target, setTarget] = useState("");
  const [distance, setDistance] = useState("30");
  const [visible, setVisible] = useState(false);
  const [immune, setImmune] = useState(false);
  const [will, setWill] = useState("0");
  const [selectedId, setSelectedId] = useState("");
  const [retryWill, setRetryWill] = useState("0");
  const [command, setCommand] = useState<Command>("torment");
  const [speed, setSpeed] = useState("30");
  const [movement, setMovement] = useState("30");
  const [direction, setDirection] = useState("");
  const [weapon, setWeapon] = useState("");
  const [result, setResult] = useState("");
  const name = target.trim().replace(/\s+/g, " ");
  const key = name.toLowerCase();
  const id = prefix + key;
  const dc = useHexSaveDc("Witch", level, intelligenceModifier);
  const uses = Math.max(0, intelligenceModifier);
  const active = effects.filter(({ waxenImage }) => Boolean(waxenImage));
  const selected = active.find(({ id: effectId }) => effectId === selectedId) ?? active[0];
  const image = selected?.waxenImage;
  const protectedTarget = effects.some(({ id: effectId }) => effectId === immunePrefix + key);
  const canCreate = !restriction && !creationRestriction && uses > 0 && name && !immune && !protectedTarget
    && visible && validInteger(distance, 0, 30) && validInteger(will, -99, 99) && !active.some(({ id: effectId }) => effectId === id);
  const validMove = validInteger(speed, 1, 999) && validInteger(movement, 1, Number(speed)) && Boolean(direction.trim());
  const canCommand = !restriction && validInteger(retryWill, -99, 99) && (command !== "move" || validMove)
    && (command !== "strike" || Boolean(weapon.trim()));

  const rollWill = (modifier: string, effectiveDc: number) => {
    const save = rollD20Check(Number(modifier));
    return {
      saved: save.natural === 20 || (save.natural !== 1 && save.total >= effectiveDc),
      detail: `Will ${save.total} (rolled ${save.natural}) vs. DC ${effectiveDc}.`,
    };
  };
  const immunity = (name: string): ActiveEffect => ({
    id: immunePrefix + name.toLowerCase(), name: `Waxen Image immunity · ${name}`, target: "enemy", bonus: 0,
    daysRemaining: 1, roundsRemaining: 1, description: "Immune to Waxen Image for 24 hours after a successful save.",
  });
  const create = () => {
    if (!canCreate) return;
    const save = rollWill(will, dc);
    const effect: ActiveEffect = save.saved ? immunity(name) : {
      id, name: label + name, target: "enemy", bonus: 0, untilEnded: true, roundsRemaining: 1,
      description: `${uses} commands remaining.`, waxenImage: { dc, uses },
    };
    onEffectsChange((current) => current.some(({ id }) => id === effect.id) ? current : [...current, effect].slice(-20));
    if (!save.saved) setSelectedId(id);
    setResult(`${name} · ${save.detail} ${save.saved ? "Negates Waxen Image and gains 24-hour immunity." : "Waxen Image created."}`);
  };

  const control = (entry: ActiveEffect, data: NonNullable<ActiveEffect["waxenImage"]>) => {
    if (!canCommand) return;
    const name = subject(entry);
    const save = rollWill(retryWill, data.dc);
    if (save.saved) {
      onEffectsChange((current) => [...current.filter(({ id }) => id !== entry.id), immunity(name)].slice(-20));
      setResult(`${name} · ${save.detail} The image ends. Immune to Waxen Image for 24 hours.`);
      return;
    }
    const effectText = {
      move: `Moves ${movement} feet toward ${direction.trim()} on the witch’s turn.`,
      strike: `Hits itself once with ${weapon.trim()} on the witch’s turn. Roll damage normally.`,
      prone: "Lies down and becomes prone on the witch’s turn.",
      drop: "Drops everything it holds on the witch’s turn.",
      torment: "Sickened and staggered on its turn.",
    }[command];
    const remaining = data.uses - 1;
    const conditionId = controlPrefix + command + "-" + name.toLowerCase();
    const consequence: ActiveEffect[] = ["torment", "prone"].includes(command) ? [{
      id: conditionId, name: `Waxen Image command · ${name}`, target: "enemy", bonus: 0, roundsRemaining: 1,
      description: effectText,
      ...(command === "prone" ? { untilEnded: true } : {}),
    }] : [];
    onEffectsChange((current) => [...current.flatMap((effect) => {
      if (effect.id === conditionId && consequence.length) return [];
      if (effect.id !== entry.id) return [effect];
      return remaining ? [{ ...effect, waxenImage: { ...data, uses: remaining },
        description: `${remaining} command${remaining === 1 ? "" : "s"} remaining.` }] : [];
    }), ...consequence].slice(-20));
    setResult(`${name} · ${save.detail} ${effectText}${remaining ? "" : " The image melts."}`);
  };

  return <section className="class-options" aria-label="Witch Waxen Image">
    <article>
      <h3>Waxen Image</h3>
      <p>Full-round action to make the image · visible creature within 30 feet · Will DC {dc} · {uses} commands per image</p>
      <label>Waxen Image target<input value={target} maxLength={42} onChange={(event) => {
        setTarget(event.target.value);
        setVisible(false);
        setImmune(false);
        setResult("");
      }} /></label>
      <label>Target distance in feet<input type="number" min="0" max="30" value={distance} onChange={(event) => setDistance(event.target.value)} /></label>
      <label><input type="checkbox" checked={visible} onChange={(event) => setVisible(event.target.checked)} /> The witch can see the target</label>
      <label><input type="checkbox" checked={immune} onChange={(event) => setImmune(event.target.checked)} /> Target is immune to compulsion</label>
      <label>Initial Will save modifier<input type="number" min="-99" max="99" value={will} onChange={(event) => setWill(event.target.value)} /></label>
      <button type="button" disabled={!canCreate} title={restriction ?? creationRestriction} onClick={create}>Create Waxen Image</button>
      {protectedTarget && <p>This creature is immune to Waxen Image for 24 hours.</p>}
      {selected && image && <fieldset>
        <legend>Active Waxen Image</legend>
        <label>Image creature<select value={selected.id} onChange={(event) => {
          setSelectedId(event.target.value);
          setResult("");
        }}>{active.map((entry) => <option value={entry.id} key={entry.id}>{subject(entry)}</option>)}</select></label>
        <output aria-label="Waxen Image status">{subject(selected)} · {image.uses} remaining · Will DC {image.dc}</output>
        <label>Waxen Image command<select value={command} onChange={(event) => setCommand(event.target.value as Command)}>
          {Object.entries(commands).map(([id, name]) => <option value={id} key={id}>{name}</option>)}
        </select></label>
        {command === "move" && <>
          <label>Creature’s speed in feet<input type="number" min="1" value={speed} onChange={(event) => setSpeed(event.target.value)} /></label>
          <label>Compelled movement in feet<input type="number" min="1" value={movement} onChange={(event) => setMovement(event.target.value)} /></label>
          <label>Direction of movement<input value={direction} maxLength={54} onChange={(event) => setDirection(event.target.value)} /></label>
        </>}
        {command === "strike" && <label>Held weapon<input value={weapon} maxLength={54} onChange={(event) => setWeapon(event.target.value)} /></label>}
        <label>Command Will save modifier<input type="number" min="-99" max="99" value={retryWill} onChange={(event) => setRetryWill(event.target.value)} /></label>
        <button type="button" disabled={!canCommand} title={restriction} onClick={() => control(selected, image)}>Use command (standard action)</button>
      </fieldset>}
      {result && <output aria-label="Waxen Image result">{result}</output>}
    </article>
  </section>;
}
