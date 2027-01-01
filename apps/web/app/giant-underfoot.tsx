import { useState } from "react";
import { creatureSizes, type CreatureSize } from "../../../packages/engine/src/index.js";

export function GiantUnderfoot({ size, unavailable, onEnter }: {
  size: CreatureSize;
  unavailable?: string;
  onEnter: (name: string, cmd: number, flatFootedArmorClass: number) => void;
}) {
  const [name, setName] = useState("");
  const [targetSize, setTargetSize] = useState<CreatureSize>("large");
  const [targetCmd, setTargetCmd] = useState("15");
  const [flatFootedAc, setFlatFootedAc] = useState("10");
  const [adjacent, setAdjacent] = useState(false);
  const larger = creatureSizes.indexOf(targetSize) > creatureSizes.indexOf(size);
  const cmd = Number(targetCmd);
  const ac = Number(flatFootedAc);
  const valid = name.trim() && larger && adjacent && Number.isInteger(cmd) && cmd >= 1 && cmd <= 999
    && Number.isInteger(ac) && ac >= 1 && ac <= 999;
  return <fieldset>
    <legend>Underfoot</legend>
    {unavailable && <p className="hint">{unavailable}</p>}
    <label>Underfoot target name<input maxLength={60} value={name} onChange={(event) => setName(event.currentTarget.value)} /></label>
    <label>Underfoot target size<select value={targetSize} onChange={(event) => setTargetSize(event.currentTarget.value as CreatureSize)}>
      {creatureSizes.map((option) => <option key={option} value={option}>{option}</option>)}
    </select></label>
    <label>Underfoot target CMD<input type="number" min="1" max="999" value={targetCmd}
      onChange={(event) => setTargetCmd(event.currentTarget.value)} /></label>
    <label>Underfoot target flat-footed AC<input type="number" min="1" max="999" value={flatFootedAc}
      onChange={(event) => setFlatFootedAc(event.currentTarget.value)} /></label>
    <label><input type="checkbox" checked={adjacent} onChange={(event) => setAdjacent(event.currentTarget.checked)} />
      This giant is adjacent and you can enter its space
    </label>
    {!larger && <p>Underfoot requires a giant at least one size category larger than you.</p>}
    <button type="button" disabled={!valid || Boolean(unavailable)} onClick={() => onEnter(name.trim(), cmd, ac)}>
      Enter giant’s space
    </button>
    <p>Entering takes a move action and does not provoke an attack of opportunity. Leave the space at the end of your turn.</p>
  </fieldset>;
}
