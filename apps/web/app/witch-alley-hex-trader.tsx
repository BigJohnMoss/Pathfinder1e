import { useState, type Dispatch, type SetStateAction } from "react";
import type { CharacterOption } from "../../../packages/types/src/index.js";

export const alleyHexTraderId = "witch-alley-witch-hex-trader-6";
export const dailyHexTradeId = "witch-alley-hex-trader-used";
const tokenPrefix = "witch-alley-sealed-hex-";
const incrementalHexes: Record<string, string> = { "hex-disguise": "hours", "hex-flight": "minutes", "hex-tongues": "minutes" };
type SealedHex = { id: string; token: string; increments: number };

const readToken = (key: string, value: string): SealedHex | undefined => {
  try {
    const data = JSON.parse(value);
    if (!data || typeof data.token !== "string" || !data.token.trim() || !Number.isInteger(data.increments) || data.increments < 0 || data.increments > 20) return undefined;
    return { id: key.slice(tokenPrefix.length), token: data.token, increments: data.increments };
  } catch { return undefined; }
};
const tokensFrom = (options: Record<string, string>) => Object.entries(options)
  .filter(([key]) => key.startsWith(tokenPrefix))
  .flatMap(([key, value]) => readToken(key, value) ?? []);
export const tradedWitchHexIds = (options: Record<string, string>) => tokensFrom(options).map(({ id }) => id);

export function HexTrader({ level, options, hexes, restriction, onOptionsChange }: {
  level: number;
  options: Record<string, string>;
  hexes: CharacterOption[];
  restriction?: string;
  onOptionsChange: Dispatch<SetStateAction<Record<string, string>>>;
}) {
  const [hex, setHex] = useState("");
  const [token, setToken] = useState("");
  const [increments, setIncrements] = useState("1");
  const [holder, setHolder] = useState("");
  const [touched, setTouched] = useState(false);
  const [target, setTarget] = useState("");
  const [message, setMessage] = useState("");
  const tokens = tokensFrom(options);
  const available = hexes.filter(({ id }) => !tokens.some((entry) => entry.id === id));
  const unit = incrementalHexes[hex];
  const canBind = !restriction && options[dailyHexTradeId] !== "yes" && token.trim()
    && available.some(({ id }) => id === hex)
    && (!unit || (Number.isInteger(Number(increments)) && Number(increments) >= 1 && Number(increments) <= level));
  const bind = () => {
    if (!canBind) return;
    const key = tokenPrefix + hex;
    onOptionsChange((current) => current[dailyHexTradeId] === "yes" || current[key] ? current : {
      ...current, [dailyHexTradeId]: "yes", [key]: JSON.stringify({ token: token.trim(), increments: unit ? Number(increments) : 0 }),
    });
    setHex("");
    setToken("");
    setMessage("");
  };
  const remove = (entry: SealedHex, used: boolean) => {
    const key = tokenPrefix + entry.id;
    const name = hexes.find(({ id }) => id === entry.id)?.name ?? entry.id;
    if (used && (!holder.trim() || (touched && !target.trim()))) return;
    onOptionsChange((current) => {
      const updated = { ...current };
      delete updated[key];
      return updated;
    });
    const recipient = touched ? target.trim() : holder.trim();
    const duration = entry.increments ? `${entry.increments} ${incrementalHexes[entry.id]}` : "usual hex duration, or 1 minute for a hex with no set duration";
    setMessage(used ? `${holder.trim()} used ${name} on ${recipient} · ${duration}.` : `Recovered ${entry.token}. The Witch can use ${name} again.`);
  };

  return <section className="class-options" aria-label="Hex Trader">
    <article>
      <h3>Hex Trader</h3>
      <p>{options[dailyHexTradeId] === "yes" ? "Daily binding spent." : "One full-round binding available today."}</p>
      <label>Hex to seal <select value={hex} onChange={(event) => {
        setHex(event.target.value);
        setIncrements("1");
      }}><option value="">Choose a hex</option>{available.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}</select></label>
      <label>Token description <input maxLength={70} value={token} onChange={(event) => setToken(event.target.value)} /></label>
      {unit && <label>Sealed {unit} <input type="number" min={1} max={level} step={1} value={increments} onChange={(event) => setIncrements(event.target.value)} /></label>}
      <button type="button" disabled={!canBind} onClick={bind}>Seal hex into token</button>
      {restriction && <p role="status">{restriction}</p>}
      {tokens.length > 0 && <>
        <label>Token holder <input maxLength={70} value={holder} onChange={(event) => setHolder(event.target.value)} /></label>
        <label><input type="checkbox" checked={touched} onChange={(event) => setTouched(event.target.checked)} /> The holder touches another creature</label>
        {touched && <label>Touched creature <input maxLength={70} value={target} onChange={(event) => setTarget(event.target.value)} /></label>}
        <ul>{tokens.map((entry) => <li key={entry.id}>
          <strong>{entry.token} · {hexes.find(({ id }) => id === entry.id)?.name ?? entry.id}</strong>
          {entry.increments > 0 && <span> · {entry.increments} {incrementalHexes[entry.id]}</span>}
          <button type="button" disabled={!holder.trim() || (touched && !target.trim())} onClick={() => remove(entry, true)}>Activate {entry.token}</button>
          <button type="button" onClick={() => remove(entry, false)}>Recover {entry.token}</button>
        </li>)}</ul>
      </>}
      {message && <output aria-label="Hex Trader result" aria-live="polite">{message}</output>}
    </article>
  </section>;
}
