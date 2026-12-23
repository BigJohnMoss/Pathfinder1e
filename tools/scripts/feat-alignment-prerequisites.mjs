import { characterAlignments } from "../../packages/engine/src/archetype-alignment.js";

const components = new Set(["good", "evil", "lawful", "chaotic"]);
const hasComponent = (alignment, component) => alignment.split("-").includes(component);
const matchingComponent = (component) => characterAlignments.filter((alignment) => hasComponent(alignment, component));

export function parseAlignmentClause(description) {
  const clause = description.trim().toLowerCase().replace(/^must be /, "").replace(/\.$/, "");
  const names = clause.replace(/(?:\s+alignment)$/, "").split(/\s+or\s+/);
  const choices = names.map((value) => {
    const name = value.replace(/^any\s+/, "");
    const exact = name.replaceAll(" ", "-");
    if (characterAlignments.includes(exact) && exact !== "neutral") return [exact];
    if (name === "true neutral" || (name === "neutral" && !value.startsWith("any "))) return ["neutral"];
    if (name === "neutral" && value.startsWith("any ")) return matchingComponent("neutral");
    if (components.has(name)) return matchingComponent(name);
    const negative = name.match(/^non-?(good|evil|lawful|chaotic)$/)?.[1];
    if (negative) return characterAlignments.filter((alignment) => !hasComponent(alignment, negative));
    return [];
  });
  if (choices.some((allowed) => !allowed.length)) return undefined;
  return { type: "alignment", allowed: characterAlignments.filter((alignment) => choices.some((allowed) => allowed.includes(alignment))) };
}

// Some source prerequisites list alternatives as comma-separated imported rules.
// Merge the contiguous terms before parsing individual atomic rules.
export function mergeAlignmentAlternatives(prerequisites) {
  const result = [];
  for (const prerequisite of prerequisites) {
    const terminal = prerequisite.type === "rule" && /^or (.+)$/i.exec(prerequisite.description);
    if (!terminal) {
      result.push(prerequisite);
      continue;
    }
    const [clause, ...extraSentences] = terminal[1].split(/(?<=\.)\s+/);
    const final = parseAlignmentClause(clause);
    if (!final) {
      result.push(prerequisite);
      continue;
    }
    const priorTerms = [];
    while (result.at(-1)?.type === "rule" && parseAlignmentClause(result.at(-1).description)) {
      priorTerms.unshift(parseAlignmentClause(result.pop().description));
    }
    if (!priorTerms.length) {
      result.push(prerequisite);
      continue;
    }
    const allowed = characterAlignments.filter((alignment) => [...priorTerms, final].some((term) => term.allowed.includes(alignment)));
    result.push({ type: "alignment", allowed });
    if (extraSentences.length) result.push({ type: "rule", description: extraSentences.join(" ") });
  }
  return result;
}
