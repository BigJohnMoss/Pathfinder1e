import { useState } from "react";

export const unswornWardRecipientId = "unsworn-ward-recipient";
const cleanName = (name: string) => name.trim().replace(/\s+/g, " ");

export function UnswornWard({ prepared, casterName, recipient, onChange }: {
  prepared: boolean;
  casterName: string;
  recipient: string;
  onChange: (recipient: string) => void;
}) {
  const [target, setTarget] = useState("");
  const targetName = cleanName(target);
  const normalized = targetName.toLowerCase();
  const isCaster = ["self", "myself", cleanName(casterName).toLowerCase()].includes(normalized);
  return (
    <section className="class-options" aria-label="Ward hex">
      <article>
        <h3>Ward</h3>
        <p>One other creature gains +2 deflection to AC and +2 resistance on saving throws until hit or until it fails a save.</p>
        {prepared && <>
          <label>Ward recipient<input value={target} maxLength={54} onChange={(event) => setTarget(event.target.value)} /></label>
          <button type="button" disabled={!targetName || isCaster} onClick={() => onChange(targetName)}>
            {recipient ? "Replace ward" : "Place ward"}
          </button>
          {targetName && isCaster && <p>Choose a creature other than yourself.</p>}
        </>}
        <p role="status" aria-label="Ward recipient status">{recipient ? `Ward protects ${recipient}.` : "No creature warded."}</p>
        {recipient && <>
          <button type="button" onClick={() => onChange("")}>Record hit on warded creature</button>
          <button type="button" onClick={() => onChange("")}>Record failed save by warded creature</button>
        </>}
      </article>
    </section>
  );
}
