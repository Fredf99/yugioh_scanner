export interface PriceListEntry {
  name: string;
  quantity: number;
}

const KEY = 'yugioh_price_list';

export function getList(): PriceListEntry[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '[]');
  } catch {
    return [];
  }
}

function saveList(list: PriceListEntry[]): void {
  localStorage.setItem(KEY, JSON.stringify(list));
}

export function addToList(name: string): PriceListEntry[] {
  const list = getList();
  const existing = list.find((e) => e.name === name);
  if (existing) {
    existing.quantity += 1;
  } else {
    list.push({ name, quantity: 1 });
  }
  saveList(list);
  return [...list];
}

export function removeFromList(name: string): PriceListEntry[] {
  const list = getList().filter((e) => e.name !== name);
  saveList(list);
  return list;
}

export function setQuantity(name: string, quantity: number): PriceListEntry[] {
  if (quantity <= 0) return removeFromList(name);
  const list = getList();
  const entry = list.find((e) => e.name === name);
  if (entry) {
    entry.quantity = quantity;
    saveList(list);
    return [...list];
  }
  return list;
}

export function clearList(): void {
  localStorage.removeItem(KEY);
}
