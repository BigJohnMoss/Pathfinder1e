import { useState, type Dispatch, type SetStateAction } from "react";
import { confirmCriticalThreat, resolveAttackRoll, rollD20Check, rollDiceExpression } from "../../../packages/engine/src/index.js";
import type { ActiveEffect, CharacterSpell } from "../../../packages/types/src/index.js";

export const cartomancerDeckFeature = "witch-cartomancer-spell-deck-1";
export const deadlyDealerFeature = "witch-cartomancer-deadly-dealer-2";
export const cartomancerDeliveryFeature = "witch-cartomancer-deliver-touch-spells-3";
export const deckMissingCardsId = "cartomancer-missing-cards";
export const cardChargeId = "cartomancer-touch-charge";
export const deckCardCount = 54;
const strikeId = "cartomancer-arcane-strike";
const returningCardsId = "cartomancer-returning-cards";

type EffectsSetter = Dispatch<SetStateAction<ActiveEffect[]>>;
const dartDamage: Record<string, string> = {
  fine: "1", diminutive: "1", tiny: "1d2", small: "1d3", medium: "1d4",
  large: "1d6", huge: "1d8", gargantuan: "2d6", colossal: "3d6",
};
const integerWithin = (value: string, minimum: number, maximum: number) => Boolean(value.trim()) && Number.isInteger(Number(value))
  && Number(value) >= minimum && Number(value) <= maximum;

export function cartomancerSpellCharge(spell: CharacterSpell, casterLevel: number, saveDc: number): ActiveEffect {
  const hasSave = spell.savingThrow && !/^none\b/i.test(spell.savingThrow);
  return {
    id: cardChargeId, name: spell.name, target: "self", bonus: 0, roundsRemaining: 1, untilEnded: true,
    description: `Caster level ${casterLevel}${hasSave ? ` · save DC ${saveDc}` : ""}.`,
  };
}

export const inFlightDeckCards = (effects: readonly ActiveEffect[]) => effects.find(({ id }) => id === returningCardsId)?.bonus ?? 0;

export function CartomancerSpellDeck({ missing, inFlight, onMissingChange }: {
  missing: number; inFlight: number; onMissingChange: (missing: number) => void;
}) {
  return <section className="class-options" aria-label="Cartomancer spell deck"><article>
    <h3>Spell Deck</h3>
    <label>Missing spell-deck cards<input type="number" min={0} max={deckCardCount} value={missing}
      onChange={(event) => { if (integerWithin(event.target.value, 0, deckCardCount)) onMissingChange(Number(event.target.value)); }} /></label>
    <output aria-label="Spell deck cards available">{Math.max(0, deckCardCount - missing - inFlight)} of {deckCardCount} cards available</output>
    <p>Consult the complete deck to prepare Witch spells stored in it.</p>
  </article></section>;
}

export function DeadlyDealer({ casterLevel, attackModifier, damageModifier, size, returns, missing, charge, effects, restriction, onEffectsChange, onLoseCard, onDischarge }: {
  casterLevel: number; attackModifier: number; damageModifier: number; size: string; returns: boolean; missing: number;
  charge?: ActiveEffect; effects: ActiveEffect[]; restriction?: string; onEffectsChange: EffectsSetter; onLoseCard: () => void; onDischarge: () => void;
}) {
  const [source, setSource] = useState("harrow");
  const [name, setName] = useState("");
  const [distance, setDistance] = useState("20");
  const [armorClass, setArmorClass] = useState("");
  const [enhancement, setEnhancement] = useState("0");
  const [result, setResult] = useState("");
  const strikeActive = effects.some(({ id }) => id === strikeId);
  const flying = inFlightDeckCards(effects);
  const spellDeck = source === "spell-deck";
  const usingSpell = Boolean(charge);
  const damageDice = dartDamage[size.toLowerCase()] ?? dartDamage.medium;
  const strikeBonus = Math.min(5, 1 + Math.floor(casterLevel / 5));
  const rangePenalty = Math.max(0, Math.ceil(Number(distance) / 20) - 1) * 2;
  const enhancementBonus = Number(enhancement);
  const attack = attackModifier + Math.max(source === "ordinary" ? 0 : 1, enhancementBonus) - rangePenalty;
  const canThrow = strikeActive && !restriction && name.trim() && integerWithin(distance, 0, 100)
    && integerWithin(armorClass, 0, 999) && integerWithin(enhancement, 0, 5) && (!spellDeck || missing + flying < deckCardCount);

  const updateReturning = (change: number) => onEffectsChange((current) => {
    const next = inFlightDeckCards(current) + change;
    const effect: ActiveEffect = {
      id: returningCardsId, name: "Returning spell-deck cards", target: "self", bonus: next,
      roundsRemaining: 1, description: `${next} card${next === 1 ? "" : "s"} return before your next turn.`,
    };
    return [...current.filter(({ id }) => id !== returningCardsId), ...(next > 0 ? [effect] : [])].slice(-20);
  });

  const throwCard = () => {
    if (!canThrow) return;
    if (spellDeck) {
      if (returns) updateReturning(1);
      else onLoseCard();
    }
    const roll = rollD20Check(attack);
    const critical = resolveAttackRoll(roll, Number(armorClass), "20/×2");
    const resolution = `${name.trim()} · ${usingSpell ? "ranged touch" : "attack"} ${roll.total} (rolled ${roll.natural}) vs. ${usingSpell ? "touch " : ""}AC ${armorClass}.`;
    const fate = spellDeck && returns ? "Returns before your next turn." : "The thrown card is destroyed.";
    const confirmed = critical.criticalThreat && confirmCriticalThreat(critical, rollD20Check(attack)).confirmed;
    if (charge && usingSpell) {
      onDischarge();
      setResult(`${resolution} ${charge.name} ${critical.hit ? `hits${confirmed ? " critically" : ""}. ${charge.description ?? ""}` : "misses."} ${fate}`);
      return;
    }
    const multiplier = confirmed ? critical.criticalMultiplier : 1;
    const flatDamage = damageModifier + strikeBonus + enhancementBonus;
    const damage = critical.hit ? Array.from({ length: multiplier }, () => damageDice === "1" ? 1 + flatDamage
      : rollDiceExpression(damageDice, flatDamage).total).reduce((total, roll) => total + roll, 0) : 0;
    const damageText = damage > 0 ? `${damage} piercing damage` : "1 nonlethal damage";
    setResult(`${resolution} ${critical.hit ? `${confirmed ? "Critical hit" : "Hit"} for ${damageText}.` : "Miss."} ${fate}`);
  };

  return <section className="class-options" aria-label="Cartomancer Deadly Dealer"><article>
    <h3>Deadly Dealer</h3>
    <p>Cards count as darts with a 20-ft. range increment. Arcane Strike grants +{strikeBonus} damage and makes card damage magical.</p>
    <button type="button" disabled={strikeActive || Boolean(restriction)} title={restriction} onClick={() =>
      onEffectsChange((current) => current.some(({ id }) => id === strikeId) ? current : [...current, {
        id: strikeId, name: "Arcane Strike (cards)", target: "self" as const, bonus: 0,
        roundsRemaining: 1, description: `Thrown cards gain +${strikeBonus} damage and count as magical.`,
      }].slice(-20))
    }>Activate Arcane Strike for cards (swift action)</button>
    <label>Card source<select value={source} onChange={(event) => setSource(event.target.value)}>
      <option value="harrow">Ordinary harrow deck</option><option value="ordinary">Mundane playing card</option><option value="spell-deck">Your spell deck</option>
    </select></label>
    {charge && <>
      <output aria-label="Charged card spell">{charge.name} · {charge.description}</output>
      <button type="button" onClick={onDischarge}>Release held card spell</button>
    </>}
    <label>Card attack target<input maxLength={54} value={name} onChange={(event) => setName(event.target.value)} /></label>
    <label>Card target distance in feet<input type="number" min={0} max={100} value={distance} onChange={(event) => setDistance(event.target.value)} /></label>
    <label>{usingSpell ? "Card target touch AC" : "Card target Armor Class"}<input type="number" min={0} max={999}
      value={armorClass} onChange={(event) => setArmorClass(event.target.value)} /></label>
    <label>Card enhancement bonus<input type="number" min={0} max={5} value={enhancement} onChange={(event) => setEnhancement(event.target.value)} /></label>
    <p>{usingSpell ? "Ranged touch" : "Ranged attack"} {attack >= 0 ? "+" : ""}{attack}{rangePenalty > 0 ? ` · −${rangePenalty} range` : ""}</p>
    <button type="button" disabled={!canThrow} onClick={throwCard}>{usingSpell ? "Deliver touch spell with card" : "Throw card"}</button>
    {flying > 0 && <>
      <output aria-label="Returning spell-deck cards">{flying} in flight</output>
      <button type="button" onClick={() => { updateReturning(-1); onLoseCard(); }}>Record a lost returning card</button>
    </>}
    {result && <output aria-label="Deadly Dealer result">{result}</output>}
  </article></section>;
}
