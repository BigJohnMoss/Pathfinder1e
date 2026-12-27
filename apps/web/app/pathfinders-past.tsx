import { pastPathfinderFocusId, pastPathfinderSpiritIds } from "../../../packages/engine/src/shaman-spirit-magic.js";
import type { CharacterOption } from "../../../packages/types/src/index.js";
import { weaponOptionsForCategories } from "./weapon-proficiencies";
import { pastCombatChoiceId, pastCombatFeatSlots } from "./pathfinders-past-combat-feats";
import type { ReactNode } from "react";

const pastMysteryId = "shaman-name-keeper-past-mystery";
const pastSkillFocusIds = ["shaman-name-keeper-past-skill-first", "shaman-name-keeper-past-skill-second"];
export const pastPathfinderWeaponId = "shaman-name-keeper-past-weapon";
export const pastPathfinderChoiceIds = [pastPathfinderFocusId, ...pastPathfinderSpiritIds, pastMysteryId, ...pastSkillFocusIds, pastPathfinderWeaponId,
  ...pastCombatFeatSlots.flatMap((id) => [id, pastCombatChoiceId(id)])];
const exoticWeapons = weaponOptionsForCategories(["exotic"]);
const martialWeaponIds = weaponOptionsForCategories(["martial"]).map(({ id }) => id);

export function pathfindersPastWeaponProficiencies(options: Record<string, string>) {
  const exotic = exoticWeapons.find(({ id }) => id === options[pastPathfinderWeaponId]);
  return exotic ? [...martialWeaponIds, exotic.id] : martialWeaponIds;
}

export function pathfindersPastScrolls(level: number, options: Record<string, string>, mysteries: CharacterOption[]) {
  const mystery = level >= 4 && options[pastPathfinderFocusId] === "scrolls"
    ? mysteries.find(({ id }) => id === options[pastMysteryId]) : undefined;
  const skills = mystery?.classSkills ?? [];
  const skillFocusIds = pastSkillFocusIds.slice(0, level >= 20 ? 2 : level >= 12 ? 1 : 0);
  const focusedSkills = new Set(skillFocusIds.map((id) => options[id]).filter((skill) => skills.includes(skill)));
  return { mystery, skills, skillFocusIds, focusedSkills };
}

export function PathfindersPast({ level, options, spirits, mysteries, onChange, children }: {
  level: number;
  options: Record<string, string>;
  spirits: CharacterOption[];
  mysteries: CharacterOption[];
  onChange: (id: string, value: string) => void;
  children?: ReactNode;
}) {
  const focus = options[pastPathfinderFocusId] ?? "";
  const primary = options["shaman-spirit-1"];
  const choiceIds = pastPathfinderSpiritIds.slice(0, level >= 12 ? 2 : 1);
  const scrolls = pathfindersPastScrolls(level, options, mysteries);
  return <section className="class-options" aria-label="Pathfinders Past">
    <article>
    <h3>Pathfinders Past</h3>
    <label>
      Pathfinder focus
      <select value={focus} onChange={(event) => onChange(pastPathfinderFocusId, event.target.value)}>
        <option value="">Choose a daily focus</option>
        <option value="scrolls">Scrolls</option>
        <option value="spells">Spells</option>
        <option value="swords">Swords</option>
      </select>
    </label>
    {focus === "spells" && choiceIds.map((id, index) => {
      const available = spirits.filter((spirit) => spirit.id !== primary
        && !choiceIds.some((other) => other !== id && options[other] === spirit.id));
      const value = available.some((spirit) => spirit.id === options[id]) ? options[id] : "";
      return <label key={id}>
        {`Pathfinders Past spirit ${index + 1}`}
        <select value={value} onChange={(event) => onChange(id, event.target.value)}>
          <option value="">Choose a spirit spell list</option>
          {available.map((spirit) => <option value={spirit.id} key={spirit.id}>{spirit.name}</option>)}
        </select>
      </label>;
    })}
    {focus === "scrolls" && <>
      <label>
        Pathfinder mystery
        <select value={scrolls.mystery?.id ?? ""} onChange={(event) => onChange(pastMysteryId, event.target.value)}>
          <option value="">Choose an oracle mystery</option>
          {mysteries.map(({ id, name }) => <option value={id} key={id}>{name}</option>)}
        </select>
      </label>
      {scrolls.mystery && scrolls.skillFocusIds.map((id, index) => {
        const available = scrolls.skills.filter((skill) => !scrolls.skillFocusIds.some((other) => other !== id && options[other] === skill));
        return <label key={id}>
          {`Pathfinders Past Skill Focus ${index + 1}`}
          <select value={available.includes(options[id]) ? options[id] : ""} onChange={(event) => onChange(id, event.target.value)}>
            <option value="">Choose a mystery skill</option>
            {available.map((skill) => <option key={skill}>{skill}</option>)}
          </select>
        </label>;
      })}
    </>}
    {focus === "swords" && <label>
      Pathfinder exotic weapon
      <select value={options[pastPathfinderWeaponId] ?? ""} onChange={(event) => onChange(pastPathfinderWeaponId, event.target.value)}>
        <option value="">Choose an exotic weapon</option>
        {exoticWeapons.map(({ id, name }) => <option value={id} key={id}>{name}</option>)}
      </select>
    </label>}
    {focus === "swords" && children}
    </article>
  </section>;
}
