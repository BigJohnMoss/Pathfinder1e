import { useState } from "react";

export type TightTunnelsMovement = { landSpeed: number; runningSpeed: number };

export function TightTunnels({ landSpeed, runningSpeed, moveBlocked, runBlocked }: TightTunnelsMovement & {
  moveBlocked: boolean;
  runBlocked: boolean;
}) {
  const [mode, setMode] = useState("squeeze");
  const [distance, setDistance] = useState("20");
  const [turn, setTurn] = useState("90");
  const running = mode === "run";
  const movement = running ? "run" : "move";
  const feet = Number(distance);
  const angle = Number(turn);
  const validDistance = Number.isSafeInteger(feet) && feet > 0 && feet <= 9999;
  const validTurn = turn.trim() !== "" && Number.isInteger(angle) && angle >= 0 && angle <= 180;
  const available = moveBlocked || (running && runBlocked) ? 0 : running ? runningSpeed : landSpeed;
  const result = available <= 0 ? "You cannot use this movement now."
    : running && angle > 90 ? "A turn greater than 90° exceeds Tight Tunnels."
    : `${feet} ft. ${feet <= available ? "within" : "exceeds"} one ${movement} (${available} ft. available)`;
  return <fieldset>
    <legend>Tight Tunnels</legend>
    <label>Movement through a tunnel<select value={mode} onChange={(event) => setMode(event.currentTarget.value)}>
      <option value="squeeze">Squeeze</option>
      <option value="run">Run with one turn</option>
    </select></label>
    <label>Tunnel distance in feet<input type="number" min="1" max="9999" value={distance}
      onChange={(event) => setDistance(event.currentTarget.value)} /></label>
    {running && <label>Turn angle in degrees<input type="number" min="0" max="180" value={turn}
      onChange={(event) => setTurn(event.currentTarget.value)} /></label>}
    {validDistance && (!running || validTurn) && <output aria-label="Tight Tunnels movement check">{result}</output>}
    <p className="hint">{running ? "Running allows one turn. Apply normal charge rules when charging."
      : "Squeezing uses your normal speed. The usual penalties to attack and AC still apply."}</p>
  </fieldset>;
}
