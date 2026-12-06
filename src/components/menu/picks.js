/** Default picks for a dish: first option of each single-choice group. */
export function defaultPicks(groups = []) {
  const picks = {};
  groups.forEach((g) => {
    picks[g.id] =
      g.type === 'single'
        ? [g.options[g.id === 'spice' ? 1 : g.options.length - 1]?.id].filter(Boolean)
        : [];
  });
  return picks;
}

export function picksToOptions(groups, picks) {
  return groups.flatMap((g) =>
    (picks[g.id] || []).map((id) => {
      const o = g.options.find((x) => x.id === id);
      return { group: g.id, id, label: o.label, price: o.price || 0 };
    }),
  );
}
