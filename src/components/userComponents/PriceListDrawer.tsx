import { useState, useEffect, useCallback } from 'react';
import { Drawer } from '../retroui/Drawer';
import { Button } from '../retroui/Button';
import {
  getList,
  addToList,
  removeFromList,
  setQuantity,
  clearList,
  type PriceListEntry,
} from '@/lib/priceListStore';

interface CardDetails {
  image_url_small: string;
  cardmarket_price: string;
}

interface Props {
  refreshKey?: number;
}

export default function PriceListDrawer({ refreshKey }: Props) {
  const [open, setOpen] = useState(false);
  const [entries, setEntries] = useState<PriceListEntry[]>(() => getList());
  const [details, setDetails] = useState<Record<string, CardDetails>>({});
  const [fetching, setFetching] = useState<Record<string, boolean>>({});

  useEffect(() => {
    setEntries(getList());
  }, [refreshKey]);

  const fetchMissing = useCallback(
    (list: PriceListEntry[]) => {
      list
        .filter((e) => !details[e.name] && !fetching[e.name])
        .forEach(async (entry) => {
          setFetching((f) => ({ ...f, [entry.name]: true }));
          try {
            const res = await fetch(
              `https://db.ygoprodeck.com/api/v7/cardinfo.php?name=${encodeURIComponent(entry.name)}`
            );
            if (!res.ok) return;
            const json = await res.json();
            const card = json.data[0];
            setDetails((d) => ({
              ...d,
              [entry.name]: {
                image_url_small: card.card_images[0].image_url_small,
                cardmarket_price: card.card_prices?.[0]?.cardmarket_price ?? '0.00',
              },
            }));
          } finally {
            setFetching((f) => ({ ...f, [entry.name]: false }));
          }
        });
    },
    [details, fetching]
  );

  useEffect(() => { fetchMissing(entries); }, [entries]);

  const grandTotal = entries.reduce((sum, e) => {
    const price = parseFloat(details[e.name]?.cardmarket_price ?? '0') || 0;
    return sum + price * e.quantity;
  }, 0);

  const totalCopies = entries.reduce((s, e) => s + e.quantity, 0);

  return (
    <Drawer direction="right" open={open} onOpenChange={setOpen}>
      <Drawer.Trigger asChild>
        <Button variant="default" size="sm" >
          LISTA {entries.length > 0 && <span className="ml-1 text-black">({entries.length})</span>}
        </Button>
      </Drawer.Trigger>

      <Drawer.Content className="bg-gray-950 border-l-2 border-yellow-400 flex flex-col">
        <Drawer.Header className="border-b border-gray-700">
          <Drawer.Title className="text-yellow-400 tracking-widest">PRICE LIST</Drawer.Title>
          <p className="text-gray-400 text-xs mt-0.5">
            {entries.length} carte · {totalCopies} copie · <span className="text-green-400 font-bold">€{grandTotal.toFixed(2)}</span>
          </p>
        </Drawer.Header>

        <div className="flex-1 overflow-y-auto">
          {entries.length === 0 ? (
            <p className="text-gray-500 text-sm text-center mt-12 px-4">
              Nessuna carta nella lista.<br />Cerca una carta e premi "+ Lista".
            </p>
          ) : (
            <ul className="divide-y divide-gray-800">
              {entries.map((entry) => {
                const det = details[entry.name];
                const isLoading = fetching[entry.name];
                const price = parseFloat(det?.cardmarket_price ?? '0') || 0;

                return (
                  <li key={entry.name} className="flex items-center gap-3 px-4 py-3 hover:bg-gray-900 transition-colors">
                    <div className="w-10 shrink-0">
                      {isLoading ? (
                        <div className="w-10 h-14 bg-gray-800 rounded animate-pulse" />
                      ) : det ? (
                        <img src={det.image_url_small} alt={entry.name} className="w-10 rounded" />
                      ) : (
                        <div className="w-10 h-14 bg-gray-800 rounded" />
                      )}
                    </div>

                    <div className="flex-1 min-w-0">
                      <p className="text-white text-sm font-medium truncate">{entry.name}</p>
                      {det && (
                        <p className="text-green-400 text-xs">
                          €{(price * entry.quantity).toFixed(2)}
                          <span className="text-gray-500 ml-1">(€{price.toFixed(2)} / cad.)</span>
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        onClick={() => setEntries(setQuantity(entry.name, entry.quantity - 1))}
                        className="w-7 h-7 rounded border border-gray-600 text-white hover:bg-gray-700 font-bold text-sm"
                      >−</button>
                      <span className="w-7 text-center text-white font-mono font-bold text-sm">{entry.quantity}</span>
                      <button
                        onClick={() => setEntries(addToList(entry.name))}
                        className="w-7 h-7 rounded border border-gray-600 text-white hover:bg-gray-700 font-bold text-sm"
                      >+</button>
                    </div>

                    <button
                      onClick={() => setEntries(removeFromList(entry.name))}
                      className="text-red-500 hover:text-red-400 font-bold shrink-0"
                      title="Rimuovi"
                    >✕</button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {entries.length > 0 && (
          <Drawer.Footer className="border-t border-gray-700">
            <button
              onClick={() => { clearList(); setEntries([]); }}
              className="text-xs text-gray-500 hover:text-red-400 transition-colors text-left"
            >
              Svuota lista
            </button>
          </Drawer.Footer>
        )}
      </Drawer.Content>
    </Drawer>
  );
}
