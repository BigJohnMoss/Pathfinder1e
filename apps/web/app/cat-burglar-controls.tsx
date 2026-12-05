import { useState } from "react";

const lockDcs = { simple: 20, average: 25, good: 30, superior: 40 };
export const trapSaboteurPrefix = "trap-saboteur-";
export type SaboteurCheck = { name: string; dc: number; tools: "improvised" | "standard" | "masterwork" } & (
  | { kind: "lock" }
  | { kind: "trap"; roundsDice: number; bypass: boolean; coverTampering: boolean }
);

export function PhantomPresenceControls() {
  const [place, setPlace] = useState<"dungeon" | "urban" | "other">("dungeon");
  const [leaveTrail, setLeaveTrail] = useState(false);
  return <section className="combat-roller" aria-labelledby="phantom-presence-heading">
    <div><h4 id="phantom-presence-heading">Phantom Presence</h4></div>
    <div className="quick-hp-controls">
      <label>Environment<select value={place} onChange={(event) => {
        const value = event.target.value;
        setPlace(value === "dungeon" || value === "urban" ? value : "other");
      }}>
        <option value="dungeon">Dungeon</option><option value="urban">Urban</option><option value="other">Other</option>
      </select></label>
      {place !== "other" && <label className="attack-damage-toggle">
        <input type="checkbox" checked={leaveTrail} onChange={(event) => setLeaveTrail(event.target.checked)} />Choose to leave a trail
      </label>}
    </div>
    <p role="status">{place === "other" ? "Use the normal tracking rules in this environment."
      : leaveTrail ? "You are leaving a trail and can be tracked." : "You leave no trail and cannot be tracked here."}</p>
  </section>;
}

export function TrapSaboteurControls({ trained, hasTools, canDisableMagicalTraps, pendingTrap, onRoll, onSuppress, onLeaveActive }: {
  trained: boolean;
  hasTools: boolean;
  canDisableMagicalTraps: boolean;
  pendingTrap?: string;
  onRoll: (input: SaboteurCheck) => void;
  onSuppress: (rounds: number) => void;
  onLeaveActive: () => void;
}) {
  const [kind, setKind] = useState<SaboteurCheck["kind"]>("lock");
  const [name, setName] = useState("");
  const [quality, setQuality] = useState<keyof typeof lockDcs>("simple");
  const [trapDc, setTrapDc] = useState("20");
  const [difficulty, setDifficulty] = useState("2");
  const [toolSelection, setToolSelection] = useState<SaboteurCheck["tools"]>();
  const [bypass, setBypass] = useState(false);
  const [magical, setMagical] = useState(false);
  const [coverTampering, setCoverTampering] = useState(false);
  const [rounds, setRounds] = useState("10");
  const tools = toolSelection ?? (hasTools ? "standard" : "improvised");
  const dc = kind === "lock" ? lockDcs[quality] : Number(trapDc);
  const blockedMagic = kind === "trap" && magical && !canDisableMagicalTraps;
  const validDc = Number.isInteger(dc) && dc > 0 && dc <= 999;
  const duration = Number(rounds);
  const validDuration = Number.isInteger(duration) && duration >= 1 && duration <= 10;

  return <section className="combat-roller" aria-labelledby="trap-saboteur-heading">
    <div><h4 id="trap-saboteur-heading">Trap Saboteur</h4>
      <p>Open locks as a standard action. Disable or bypass traps in half the normal time, to a minimum of one round.</p>
    </div>
    <div className="quick-hp-controls">
      <label>Device<select value={kind} onChange={(event) => setKind(event.target.value === "trap" ? "trap" : "lock")}>
        <option value="lock">Lock</option><option value="trap">Trap</option>
      </select></label>
      <label>Device name<input maxLength={50} value={name} onChange={(event) => setName(event.target.value)} /></label>
      <label>Tools<select value={tools} onChange={(event) => setToolSelection(event.target.value as SaboteurCheck["tools"])}>
        <option value="improvised">Improvised</option><option value="standard">Thieves' tools</option><option value="masterwork">Masterwork thieves' tools</option>
      </select></label>
      {kind === "lock" ? <label>Lock quality<select value={quality} onChange={(event) => setQuality(event.target.value as keyof typeof lockDcs)}>
        {Object.keys(lockDcs).map((value) => <option key={value} value={value}>{value}</option>)}
      </select></label> : <>
        <label>Trap Disable Device DC<input type="number" min={1} max={999} value={trapDc} onChange={(event) => setTrapDc(event.target.value)} /></label>
        <label>Normal disable timing<select value={difficulty} onChange={(event) => setDifficulty(event.target.value)}>
          <option value="0">Simple (1 round)</option><option value="1">Tricky (1d4 rounds)</option>
          <option value="2">Difficult or extreme (2d4 rounds)</option>
        </select></label>
        <label className="attack-damage-toggle"><input type="checkbox" checked={magical} onChange={(event) => setMagical(event.target.checked)} />
          Magical trap</label>
        <label className="attack-damage-toggle"><input type="checkbox" checked={bypass} onChange={(event) => setBypass(event.target.checked)} />
          Bypass the trap without disarming it</label>
        <label className="attack-damage-toggle"><input type="checkbox" checked={coverTampering} onChange={(event) => setCoverTampering(event.target.checked)} />
          Conceal tampering (+5 DC)</label>
      </>}
      <button type="button" disabled={!trained || blockedMagic || !validDc || !name.trim() || Boolean(pendingTrap)} onClick={() => {
        const common = { name: name.trim(), dc, tools };
        onRoll(kind === "lock" ? { ...common, kind } : { ...common, kind, roundsDice: Number(difficulty), bypass, coverTampering });
      }}>{kind === "lock" ? "Roll open lock (standard)" : "Resolve trap check"}</button>
    </div>
    {!trained && <p className="hint">Disable Device requires at least one rank.</p>}
    {blockedMagic && <p className="hint">Disabling or bypassing a magical trap requires Trapfinding.</p>}
    {pendingTrap && <div>
      <p role="status">{pendingTrap} was bypassed. You can now suppress its trigger.</p>
      <div className="quick-hp-controls">
        <label>Suppress for rounds<input type="number" min={1} max={10} value={rounds} onChange={(event) => setRounds(event.target.value)} /></label>
        <button type="button" disabled={!validDuration} onClick={() => onSuppress(duration)}>Suppress trap trigger</button>
        <button type="button" className="secondary-button" onClick={onLeaveActive}>Leave trigger active</button>
      </div>
    </div>}
  </section>;
}
