import { useState } from "react";
import type { IounSkillTraining } from "../../../packages/types/src/index.js";
import type { SkillIounStone } from "./ioun-stones";

export function IounSkillTrainingControls({ stones, skills, shared, level, onChange }: {
  stones: SkillIounStone[];
  skills: string[];
  shared: boolean;
  level: number;
  onChange: (stone: SkillIounStone, training: IounSkillTraining | undefined) => void;
}) {
  const [stoneKey, setStoneKey] = useState("");
  const stone = stones.find(({ key }) => key === stoneKey) ?? stones[0];
  if (!stone) return null;
  const skill = stone.training?.skill ?? "";
  const wornForDay = stone.training?.wornForDay === true;
  return <section className="class-options" aria-label="Ioun stone skill ranks">
    <article>
      <h3>Ioun stone skill ranks</h3>
      <label>Ioun training stone<select value={stone.key} onChange={(event) => setStoneKey(event.target.value)}>
        {stones.map(({ key, label }) => <option key={key} value={key}>{label}</option>)}
      </select></label>
      <label>Associated skill<select value={skill} onChange={(event) => {
        const selected = event.target.value;
        onChange(stone, selected ? { skill: selected, ...(wornForDay ? { wornForDay: true } : {}) } : undefined);
      }}>
        <option value="">Choose the stone’s skill</option>
        {skills.map((name) => <option key={name}>{name}</option>)}
      </select></label>
      <label><input type="checkbox" disabled={!skill} checked={wornForDay && Boolean(skill)}
        onChange={(event) => onChange(stone, { skill, ...(event.target.checked ? { wornForDay: true } : {}) })} />
        Stone has been worn for 24 hours</label>
      {wornForDay && skill && <p role="status">{stone.owner === "self" || shared
        ? `${skill} has ${level} effective ranks from this stone.`
        : "Move within 100 feet of your spirit animal to share this stone’s skill ranks."}</p>}
    </article>
  </section>;
}
