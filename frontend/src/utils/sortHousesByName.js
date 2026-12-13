const houseNameCollator = new Intl.Collator('vi', { numeric: true, sensitivity: 'base' });

export function sortHousesByName(houses) {
  return [...houses].sort((a, b) => houseNameCollator.compare(a.name, b.name));
}
