import { useState, useMemo } from 'react';
import { toast } from 'sonner';
import { Button } from '../retroui/Button';
import { Input } from '../retroui/Input';
import { Select } from '../retroui/Select';

export interface CardSet {
  set_name: string;
  set_code: string;
  set_rarity: string;
  set_rarity_code: string;
  set_price: string;
}

export interface CardImage {
  id: number;
  image_url: string;
  image_url_small: string;
}

export interface YgoCard {
  id: number;
  name: string;
  type: string;
  frameType: string;
  desc: string;
  atk?: number;
  def?: number;
  level?: number;
  linkval?: number;
  scale?: number;
  race: string;
  attribute?: string;
  archetype?: string;
  card_sets?: CardSet[];
  card_images: CardImage[];
  card_prices?: {
    cardmarket_price: string;
    tcgplayer_price: string;
    ebay_price: string;
    amazon_price: string;
    coolstuffinc_price: string;
  }[];
  banlist_info?: {
    ban_tcg?: string;
    ban_ocg?: string;
    ban_goat?: string;
  };
}

interface Props {
  card: YgoCard;
  onAddToList: (name: string) => void;
}

const BAN_COLOR: Record<string, string> = {
  Banned: 'text-red-400',
  Limited: 'text-orange-400',
  'Semi-Limited': 'text-yellow-400',
  Unlimited: 'text-green-400',
};

export default function CardDetail({ card, onAddToList }: Props) {
  const [selectedImage, setSelectedImage] = useState(0);
  const [setFilter, setSetFilter] = useState('');
  const [sortKey, setSortKey] = useState<'set_name' | 'set_rarity' | 'set_price'>('set_name');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');

  const filteredSets = useMemo(() => {
    if (!card.card_sets) return [];
    const q = setFilter.toLowerCase();
    const filtered = card.card_sets.filter(
      (s) =>
        s.set_name.toLowerCase().includes(q) ||
        s.set_rarity.toLowerCase().includes(q) ||
        s.set_code.toLowerCase().includes(q)
    );
    return [...filtered].sort((a, b) => {
      if (sortKey === 'set_price') {
        const va = parseFloat(a.set_price) || 0;
        const vb = parseFloat(b.set_price) || 0;
        return sortDir === 'asc' ? va - vb : vb - va;
      }
      return sortDir === 'asc'
        ? a[sortKey].localeCompare(b[sortKey])
        : b[sortKey].localeCompare(a[sortKey]);
    });
  }, [card, setFilter, sortKey, sortDir]);

  const prices = card.card_prices?.[0];

  return (
    <div className="w-full max-w-5xl mx-auto flex flex-col gap-4">
      {/* ── Card info ── */}
      <div className="border-2 border-yellow-400 rounded bg-gray-900 p-4 flex flex-col sm:flex-row gap-6">
        {/* Images */}
        <div className="flex flex-col items-center gap-2 shrink-0">
          <img
            src={card.card_images[selectedImage].image_url}
            alt={card.name}
            className="w-44 rounded border-2 border-gray-600 shadow-lg"
          />
          {card.card_images.length > 1 && (
            <div className="flex gap-1 flex-wrap justify-center">
              {card.card_images.map((img, i) => (
                <img
                  key={img.id}
                  src={img.image_url_small}
                  alt={`art ${i + 1}`}
                  onClick={() => setSelectedImage(i)}
                  className={`w-10 rounded cursor-pointer border-2 ${i === selectedImage ? 'border-yellow-400' : 'border-gray-600'}`}
                />
              ))}
            </div>
          )}
        </div>

        {/* Info */}
        <div className="flex flex-col gap-3 text-sm flex-1">
          <div className="flex items-center gap-3 flex-wrap">
            <h3 className="text-yellow-400 font-bold text-xl">{card.name}</h3>
            <Button
              size="sm"
              onClick={() => { onAddToList(card.name); toast.success(`${card.name} aggiunta alla lista!`); }}
            >
              + Lista
            </Button>
          </div>

          <div className="flex flex-wrap gap-2">
            <span className="bg-gray-700 px-2 py-0.5 rounded text-cyan-300">{card.type}</span>
            <span className="bg-gray-700 px-2 py-0.5 rounded text-purple-300">{card.race}</span>
            {card.attribute && <span className="bg-gray-700 px-2 py-0.5 rounded text-orange-300">{card.attribute}</span>}
            {card.level !== undefined && <span className="bg-gray-700 px-2 py-0.5 rounded text-yellow-300">⭐ LV {card.level}</span>}
            {card.linkval !== undefined && <span className="bg-gray-700 px-2 py-0.5 rounded text-blue-300">🔗 LINK {card.linkval}</span>}
            {card.scale !== undefined && <span className="bg-gray-700 px-2 py-0.5 rounded text-pink-300">◆ Scale {card.scale}</span>}
            {card.archetype && <span className="bg-gray-700 px-2 py-0.5 rounded text-green-300">Archetype: {card.archetype}</span>}
          </div>

          {(card.atk !== undefined || card.def !== undefined) && (
            <div className="flex gap-6 font-mono text-white text-base">
              {card.atk !== undefined && <span>ATK / <strong className="text-red-400">{card.atk}</strong></span>}
              {card.def !== undefined && <span>DEF / <strong className="text-blue-400">{card.def}</strong></span>}
            </div>
          )}

          <p className="text-gray-300 leading-relaxed whitespace-pre-line">{card.desc}</p>

          {card.banlist_info && Object.keys(card.banlist_info).length > 0 && (
            <div className="flex flex-wrap gap-3">
              {card.banlist_info.ban_tcg && (
                <span className={`font-bold ${BAN_COLOR[card.banlist_info.ban_tcg] ?? 'text-gray-400'}`}>TCG: {card.banlist_info.ban_tcg}</span>
              )}
              {card.banlist_info.ban_ocg && (
                <span className={`font-bold ${BAN_COLOR[card.banlist_info.ban_ocg] ?? 'text-gray-400'}`}>OCG: {card.banlist_info.ban_ocg}</span>
              )}
              {card.banlist_info.ban_goat && (
                <span className={`font-bold ${BAN_COLOR[card.banlist_info.ban_goat] ?? 'text-gray-400'}`}>GOAT: {card.banlist_info.ban_goat}</span>
              )}
            </div>
          )}

          {prices && (
            <div className="flex flex-wrap gap-3 text-xs">
              {prices.cardmarket_price !== '0.00' && (
                <span className="text-gray-400">Cardmarket: <strong className="text-white">€{prices.cardmarket_price}</strong></span>
              )}
              {prices.tcgplayer_price !== '0.00' && (
                <span className="text-gray-400">TCGPlayer: <strong className="text-white">${prices.tcgplayer_price}</strong></span>
              )}
              {prices.ebay_price !== '0.00' && (
                <span className="text-gray-400">eBay: <strong className="text-white">${prices.ebay_price}</strong></span>
              )}
            </div>
          )}
        </div>
      </div>

      {/* ── Sets table ── */}
      {card.card_sets && card.card_sets.length > 0 && (
        <div className="border-2 border-gray-600 rounded bg-gray-900">
          <div className="px-4 py-2 border-b border-gray-700 flex flex-col sm:flex-row sm:items-center gap-2 flex-wrap">
            <h4 className="text-cyan-300 font-bold tracking-wide shrink-0">
              Set ({filteredSets.length}/{card.card_sets.length})
            </h4>
            <div className="flex gap-2 sm:ml-auto flex-wrap items-center">
              <Input
                placeholder="Filtra nome, codice, rarità..."
                value={setFilter}
                onChange={(e) => setSetFilter(e.target.value)}
                className="text-sm py-1 bg-gray-800 border-gray-600 text-white w-52"
              />
              <Select value={sortKey} onValueChange={(v) => setSortKey(v as typeof sortKey)}>
                <Select.Trigger className="bg-gray-800 border-gray-600 text-white text-sm h-9 min-w-36">
                  <Select.Value />
                </Select.Trigger>
                <Select.Content>
                  <Select.Item value="set_name">Nome Set</Select.Item>
                  <Select.Item value="set_rarity">Rarità</Select.Item>
                  <Select.Item value="set_price">Prezzo</Select.Item>
                </Select.Content>
              </Select>
              <Select value={sortDir} onValueChange={(v) => setSortDir(v as 'asc' | 'desc')}>
                <Select.Trigger className="bg-gray-800 border-gray-600 text-white text-sm h-9 min-w-28">
                  <Select.Value />
                </Select.Trigger>
                <Select.Content>
                  <Select.Item value="asc">↑ Crescente</Select.Item>
                  <Select.Item value="desc">↓ Decrescente</Select.Item>
                </Select.Content>
              </Select>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-xs text-gray-400 bg-gray-800">
                <tr>
                  <th className="px-4 py-2">Nome Set {sortKey === 'set_name' && <span className="text-yellow-400">{sortDir === 'asc' ? '↑' : '↓'}</span>}</th>
                  <th className="px-4 py-2">Codice</th>
                  <th className="px-4 py-2">Rarità {sortKey === 'set_rarity' && <span className="text-yellow-400">{sortDir === 'asc' ? '↑' : '↓'}</span>}</th>
                  <th className="px-4 py-2 text-right">Prezzo {sortKey === 'set_price' && <span className="text-yellow-400">{sortDir === 'asc' ? '↑' : '↓'}</span>}</th>
                </tr>
              </thead>
              <tbody>
                {filteredSets.length === 0 ? (
                  <tr><td colSpan={4} className="px-4 py-4 text-center text-gray-500">Nessun set corrisponde al filtro.</td></tr>
                ) : (
                  filteredSets.map((s, i) => (
                    <tr key={i} className="border-t border-gray-700 hover:bg-gray-800">
                      <td className="px-4 py-2 text-white">{s.set_name}</td>
                      <td className="px-4 py-2 text-yellow-300 font-mono">{s.set_code}</td>
                      <td className="px-4 py-2 text-purple-300">{s.set_rarity} <span className="text-gray-500">({s.set_rarity_code})</span></td>
                      <td className="px-4 py-2 text-right text-green-400">${s.set_price}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
