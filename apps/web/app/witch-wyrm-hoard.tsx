export const wyrmHoardFeature = "witch-wyrm-witch-wyrmwitch-s-hoard-1";
export const wyrmHoardValueId = "wyrm-witch-hoard-value";
export const wyrmHoardPendingRestId = "wyrm-witch-hoard-pending-rest";
export const wyrmHoardPreparedRestId = "wyrm-witch-hoard-prepared-rest";
export const wyrmHoardSpellUsedId = "wyrm-witch-hoard-spell-used";

export function WyrmHoard({ required, value, pendingRest, rested, onValueChange, onRestChange }: {
  required: number; value: string; pendingRest: boolean; rested: boolean;
  onValueChange: (value: string) => void; onRestChange: (rested: boolean) => void;
}) {
  const funded = Number(value) >= required;
  return <section className="class-options" aria-label="Wyrm Witch hoard"><article>
    <h3>Wyrmwitch’s Hoard</h3>
    <label>Eligible treasure value in gp<input type="number" min={0} step="0.01" value={value}
      onChange={(event) => onValueChange(event.target.value)} /></label>
    <output aria-label="Hoard value requirement">Required for this character level: {required.toLocaleString("en-US")} gp</output>
    <p>Count nonmagical valuables. Leave out alchemical items, weapons, armor, and useful tools.</p>
    <label><input type="checkbox" checked={funded && pendingRest} disabled={!funded}
      onChange={(event) => onRestChange(event.target.checked)} /> You rested eight hours atop the hoard before preparation</label>
    <p>{funded ? "Refresh your spells to record the rest and renew the hoard’s daily spell."
      : "Restore the required treasure to rest on the hoard or add spells."}</p>
    <output aria-label="Hoard spell preparation">{rested ? "Prepared after resting on the hoard." : "Prepared spells require concentration without a recorded rest."}</output>
  </article></section>;
}
