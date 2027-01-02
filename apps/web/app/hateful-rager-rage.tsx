import { useState } from "react";
import { barbarianRageRoundCost, controlledRageAbilities, controlledRageAllocations } from "../../../packages/engine/src/barbarian-rage.js";
import type { BarbarianRage, ControlledRageAllocation } from "../../../packages/types/src/index.js";
import type { FavoredEnemy } from "./hateful-rager-enemies";

export type BarbarianRageControls = {
  label: string;
  rage?: BarbarianRage;
  remaining: number;
  reserve?: number;
  canFeed: boolean;
  hasAmplifiedByHate: boolean;
  deadCalm?: boolean;
  allowsStealth?: boolean;
  controlled?: { bonus: number; allocation?: ControlledRageAllocation };
  startRestriction?: string;
  tactician?: { feats: { id: string; name: string }[]; count: number; range: number };
  offLeashWeapons?: { id: string; name: string }[];
  titanicAvailable?: boolean;
  ferociousBeasts?: { id: string; name: string }[];
  onBeastAdjacencyChange?: (adjacent: boolean) => void;
  onStart: (feats: string[], allocation?: ControlledRageAllocation, drawnWeaponId?: string, titanic?: boolean,
    ferociousBeast?: BarbarianRage["ferociousBeast"]) => void;
  onEnd: () => void;
  onSympathyChange?: (confirmed: boolean) => void;
  onFeed: (defeated: string) => void;
  onWillOutcome: (success: boolean) => void;
};

export function BarbarianRageTracker({ label, rage, remaining, reserve = 0, canFeed, startRestriction, deadCalm, controlled, tactician, offLeashWeapons = [], titanicAvailable, ferociousBeasts = [], onBeastAdjacencyChange, onStart, onEnd, onSympathyChange, onFeed, enemy }: BarbarianRageControls & {
  enemy?: FavoredEnemy;
}) {
  const [defeated, setDefeated] = useState("");
  const [chosenFeats, setChosenFeats] = useState<string[]>([]);
  const [chosenAllocation, setChosenAllocation] = useState("");
  const [weaponToDraw, setWeaponToDraw] = useState("");
  const [chooseTitanic, setChooseTitanic] = useState(false);
  const [chosenBeast, setChosenBeast] = useState("");
  const [beastAdjacent, setBeastAdjacent] = useState(true);
  const beast = ferociousBeasts.find(({ id }) => id === chosenBeast) ?? ferociousBeasts[0];
  const ferociousBeast = beast ? { companionId: beast.id, adjacent: beastAdjacent } : undefined;
  const titanic = Boolean(titanicAvailable && chooseTitanic);
  const activeLabel = rage?.titanic ? "Titanic Rage" : label;
  const drawnWeaponId = offLeashWeapons.find(({ id }) => id === weaponToDraw)?.id;
  const allocations = controlled && !rage ? controlledRageAllocations(controlled.bonus) : [];
  const allocation = allocations.find((candidate) => controlledAllocationKey(candidate) === chosenAllocation) ?? allocations[0];
  const eligibleFeats = tactician?.feats ?? [];
  const featIds = eligibleFeats.map(({ id }) => id);
  const planned = [...new Set([...chosenFeats.filter((id) => featIds.includes(id)), ...featIds])].slice(0, tactician?.count ?? 0);
  const shared = (rage?.tacticianFeats ?? []).flatMap((id) => eligibleFeats.find((feat) => feat.id === id)?.name ?? []);
  const creature = defeated.trim().toLowerCase();
  const alreadyDefeated = rage?.defeated.includes(creature);
  return <fieldset>
    <legend>{activeLabel}</legend>
    <p>Daily Rage rounds remaining <output aria-label="Daily Rage rounds remaining">{remaining}</output></p>
    {!rage ? <>
      {planned.length > 0 && <fieldset>
        <legend>Raging Tactician</legend>
        {planned.map((id, index) => <label key={index}>Raging Tactician feat {index + 1}
          <select value={id} onChange={(event) => {
            const value = event.currentTarget.value;
            setChosenFeats(planned.map((current, position) => position === index ? value : current));
          }}>
            {eligibleFeats.map((feat) => <option key={feat.id} value={feat.id} disabled={feat.id !== id && planned.includes(feat.id)}>{feat.name}</option>)}
          </select>
        </label>)}
      </fieldset>}
      {allocation && <label>Controlled Rage allocation
        <select value={controlledAllocationKey(allocation)} onChange={(event) => setChosenAllocation(event.currentTarget.value)}>
          {allocations.map((option) => <option key={controlledAllocationKey(option)} value={controlledAllocationKey(option)}>
            {describeControlledAllocation(option)}
          </option>)}
        </select>
      </label>}
      {offLeashWeapons.length > 0 && <label>Off the Leash weapon draw
        <select aria-label="Off the Leash weapon draw" value={drawnWeaponId ?? ""}
          onChange={(event) => setWeaponToDraw(event.currentTarget.value)}>
          <option value="">Start without drawing a weapon</option>
          {offLeashWeapons.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
        </select>
        <small>Choose an unconcealed weapon you can draw as you start Rage.</small>
      </label>}
      {titanicAvailable && <label><input type="checkbox" checked={titanic}
        onChange={(event) => setChooseTitanic(event.currentTarget.checked)} />Use Titanic Rage</label>}
      {beast && <fieldset className="precision-damage-controls">
        <legend>Ferocious Beast</legend>
        <label>Raging animal companion
          <select value={beast.id} onChange={(event) => setChosenBeast(event.currentTarget.value)}>
            {ferociousBeasts.map(({ id, name }) => <option value={id} key={id}>{name}</option>)}
          </select>
        </label>
        <label><input type="checkbox" checked={beastAdjacent} onChange={(event) => setBeastAdjacent(event.currentTarget.checked)} />
          Companion begins or ends its turn adjacent to you
        </label>
      </fieldset>}
      <button type="button" disabled={Boolean(startRestriction) || remaining + reserve < barbarianRageRoundCost({ titanic, ferociousBeast })} onClick={() => {
        onStart(planned, allocation, drawnWeaponId, titanic, ferociousBeast);
        setWeaponToDraw("");
      }}>Start {titanic ? "Titanic Rage" : label}</button>
      {startRestriction && <p className="hint">{startRestriction}</p>}
    </> : <>
      {deadCalm && <p>During Dead Calm you can use skills and concentrate. Running and charging are unavailable.</p>}
      {controlled?.allocation && <p>Active bonuses <output aria-label="Controlled Rage active bonuses">{describeControlledAllocation(controlled.allocation)}</output></p>}
      <p>Rounds spent in this Rage <output aria-label="Rounds spent in this Rage">{rage.roundsSpent}</output></p>
      {rage.titanic && <p>Titanic Rage spends two daily rounds per round and leaves you exhausted when it ends.</p>}
      {rage.ferociousBeast && <fieldset className="precision-damage-controls">
        <legend>Ferocious Beast</legend>
        <p>Rage is shared with {ferociousBeasts.find(({ id }) => id === rage.ferociousBeast?.companionId)?.name ?? "your animal companion"}.</p>
        <label><input type="checkbox" checked={rage.ferociousBeast.adjacent} onChange={(event) => onBeastAdjacencyChange?.(event.currentTarget.checked)} />
          Companion begins or ends its turn adjacent to you
        </label>
      </fieldset>}
      <button type="button" onClick={() => { setDefeated(""); onEnd(); }}>End {activeLabel}</button>
      {tactician && shared.length > 0 && <TacticianSharing feats={shared} range={tactician.range} />}
      {onSympathyChange && <label>
        <input type="checkbox" checked={rage.sympathetic === true} onChange={(event) => onSympathyChange(event.currentTarget.checked)} />
        An ally within 30 feet is raging or bloodraging
      </label>}
      {canFeed && <>
        <p>Feed the Rage rounds remaining <output aria-label="Feed the Rage rounds remaining">{rage.extraRounds}</output></p>
        {enemy && <div className="effect-form">
          <label>Defeated favored enemy name<input maxLength={60} value={defeated}
            onChange={(event) => setDefeated(event.currentTarget.value)} /></label>
          <button type="button" disabled={!creature || alreadyDefeated || rage.defeated.length >= 250} onClick={() => {
            onFeed(creature);
            setDefeated("");
          }}>Record defeated favored enemy</button>
        </div>}
      </>}
    </>}
  </fieldset>;
}

function controlledAllocationKey(allocation: ControlledRageAllocation) {
  return controlledRageAbilities.map((ability) => allocation[ability]).join("-");
}

function describeControlledAllocation(allocation: ControlledRageAllocation) {
  return controlledRageAbilities.filter((ability) => allocation[ability] > 0)
    .map((ability) => ability[0].toUpperCase() + ability.slice(1) + " +" + allocation[ability]).join(" · ");
}

function TacticianSharing({ feats, range }: { feats: string[]; range: number }) {
  const [distance, setDistance] = useState("30");
  const [canSeeHear, setCanSeeHear] = useState(false);
  const withinRange = distance !== "" && Number(distance) >= 0 && Number(distance) <= range;
  return <fieldset>
    <legend>Raging Tactician</legend>
    <p>Shared within {range} ft. <output aria-label="Raging Tactician shared feats">{feats.join(", ")}</output></p>
    <label>Ally distance in feet<input type="number" min="0" max="9999" value={distance}
      onChange={(event) => setDistance(event.currentTarget.value)} /></label>
    <label><input type="checkbox" checked={canSeeHear} onChange={(event) => setCanSeeHear(event.currentTarget.checked)} />
      This ally can see and hear you
    </label>
    <output aria-label="Raging Tactician ally feats">{!withinRange ? "Outside sharing range" : canSeeHear
      ? feats.join(", ") : "Awaiting sight and hearing confirmation"}</output>
  </fieldset>;
}

export function AmplifiedByHate({ enemyBonus, onSave }: {
  enemyBonus: number;
  onSave: (dc: number, modifier: number) => void;
}) {
  const [base, setBase] = useState("");
  const [modifier, setModifier] = useState("0");
  const baseDc = Number(base);
  const saveModifier = Number(modifier);
  const validBase = Number.isSafeInteger(baseDc) && baseDc > 0 && baseDc <= 999;
  const validSave = Number.isSafeInteger(saveModifier) && Math.abs(saveModifier) <= 99;
  const bonus = Math.floor(enemyBonus / 2);
  const dc = baseDc + bonus;
  return <fieldset>
    <legend>Amplified by Hate</legend>
    <div className="effect-form">
      <label>Rage power base save DC<input type="number" min="1" max="999" step="1" value={base}
        onChange={(event) => setBase(event.currentTarget.value)} /></label>
      <label>Rage power target save modifier<input type="number" min="-99" max="99" step="1" value={modifier}
        onChange={(event) => setModifier(event.currentTarget.value)} /></label>
      <button type="button" disabled={!validBase || !validSave} onClick={() => onSave(dc, saveModifier)}>
        Roll rage power target save
      </button>
    </div>
    {validBase && <p>Favored enemy adds +{bonus}. Save DC <output aria-label="Amplified Rage power save DC">{dc}</output></p>}
  </fieldset>;
}
