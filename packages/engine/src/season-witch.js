export const seasonWitchFeatureId = "witch-season-witch-season-of-the-witch-su-1";
export const seasonWitchHexFeatureId = "witch-season-witch-bonus-hex-1";

const hexesBySeason = Object.freeze({
  "witch-season-spring": [
    "hex-charm",
    "hex-disguise"
  ],
  "witch-season-summer": [
    "hex-fortune",
    "hex-misfortune"
  ],
  "witch-season-autumn": [
    "hex-blight",
    "hex-slumber"
  ],
  "witch-season-winter": [
    "hex-healing",
    "hex-ward"
  ]
});

export const seasonWitchHexIds = (season) => Object.hasOwn(hexesBySeason, season) ? hexesBySeason[season] : [];

export function normalizeSeasonWitchChoices(witch, choices) {
  const hasSeason = witch?.features.some(({ id }) => id === seasonWitchFeatureId);
  const season = choices[seasonWitchFeatureId];
  const hexes = hasSeason ? seasonWitchHexIds(season) : [];
  const bonusHex = choices[seasonWitchHexFeatureId];
  const replacesBaseChoices = hasSeason && ("witch-patron-1" in choices || "witch-hex-1" in choices);
  const staleSeason = Boolean(season && !hexes.length);
  const staleHex = Boolean(bonusHex && !hexes.includes(bonusHex));
  if (!replacesBaseChoices && !staleSeason && !staleHex) return choices;
  const next = { ...choices };
  if (staleHex) delete next[seasonWitchHexFeatureId];
  if (staleSeason) delete next[seasonWitchFeatureId];
  if (replacesBaseChoices) {
    delete next["witch-patron-1"];
    delete next["witch-hex-1"];
  }
  return next;
}
