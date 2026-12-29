import { useState } from "react";
import type { ActiveEffect } from "../../../packages/types/src/index.js";

export const hagboundCovenId = "witch-hagbound-coven";
const memberName = (text: string) => text.trim().replace(/\s+/g, " ");

export function HagboundCoven({ characterName, membership, onJoin, onLeave }: {
  characterName: string;
  membership?: ActiveEffect;
  onJoin: (effect: ActiveEffect) => void;
  onLeave: () => void;
}) {
  const [first, setFirst] = useState("");
  const [second, setSecond] = useState("");
  const members = [memberName(first), memberName(second)];
  const keys = members.map((name) => name.toLowerCase());
  const self = memberName(characterName).toLowerCase();
  const canJoin = keys.every((name) => name && name !== self && name !== "self") && keys[0] !== keys[1];

  return <section aria-label="Hagbound coven">
    <h4>Coven</h4>
    <p>As a true hag, you can join a coven and share spell resistance 31 with its other members.</p>
    {membership ? <>
      <output aria-label="Coven spell resistance">{membership.description}</output>
      <button type="button" onClick={onLeave}>Leave recorded coven</button>
    </> : <>
      <label>First coven member<input value={first} maxLength={54} onChange={(event) => setFirst(event.target.value)} /></label>
      <label>Second coven member<input value={second} maxLength={54} onChange={(event) => setSecond(event.target.value)} /></label>
      <button type="button" disabled={!canJoin} onClick={() => {
        if (!canJoin) return;
        onJoin({
          id: hagboundCovenId, name: "Hagbound coven", target: "allies", bonus: 0, roundsRemaining: 1, untilEnded: true,
          description: `${members[0]} and ${members[1]} gain spell resistance 31 while in your coven.`,
        });
      }}>Record coven membership</button>
    </>}
  </section>;
}
