import type { ActiveEffect } from "../../../packages/types/src/index.js";

export const reliableManeuverId = "maneuver-master-reliable";
export const meditativeManeuverId = "maneuver-master-meditative";

export function ManeuverMasterFocusControls({ reliableAvailable, wisdomModifier, swiftUsed, pending, onPrepare }: {
  reliableAvailable: boolean;
  wisdomModifier?: number;
  swiftUsed: boolean;
  pending?: ActiveEffect;
  onPrepare: (focus: typeof reliableManeuverId | typeof meditativeManeuverId) => void;
}) {
  return <fieldset className="precision-damage-controls">
    <legend>Maneuver Master focus</legend>
    <button type="button" disabled={swiftUsed || !reliableAvailable} onClick={() => onPrepare(reliableManeuverId)}>
      Prepare Reliable Maneuver (1 ki, swift)
    </button>
    {wisdomModifier !== undefined && <button type="button" disabled={swiftUsed} onClick={() => onPrepare(meditativeManeuverId)}>
      Prepare Meditative Maneuver (swift)
    </button>}
    {pending && <p role="status">{pending.description}</p>}
  </fieldset>;
}
