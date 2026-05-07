import { useState, useRef, useEffect } from 'react';
import { Input } from '../retroui/Input';
import { searchCardNames } from '@/lib/cardMatcher';
import type { YgoCard } from './CardDetail';

interface Props {
  initialQuery?: string;
  onCardSelect: (card: YgoCard) => void;
}

export default function CardSearch({ initialQuery, onCardSelect }: Props) {
  const [query, setQuery] = useState(initialQuery ?? '');
  const [suggestions, setSuggestions] = useState<{ name: string; score: number }[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (initialQuery && initialQuery.trim()) {
      fetchCard(initialQuery);
    }
  }, [initialQuery]);

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const val = e.target.value;
    setQuery(val);
    setError(null);
    if (val.trim().length >= 2) {
      setSuggestions(searchCardNames(val));
      setShowSuggestions(true);
    } else {
      setSuggestions([]);
      setShowSuggestions(false);
    }
  }

  async function fetchCard(name: string) {
    setQuery(name);
    setShowSuggestions(false);
    setSuggestions([]);
    setError(null);
    setLoading(true);
    try {
      const res = await fetch(
        `https://db.ygoprodeck.com/api/v7/cardinfo.php?name=${encodeURIComponent(name)}`
      );
      if (!res.ok) throw new Error();
      const json = await res.json();
      onCardSelect(json.data[0] as YgoCard);
    } catch {
      setError('Impossibile caricare i dati della carta.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-col items-center gap-4 w-full">
      <div ref={wrapperRef} className="relative w-full max-w-2xl">
        <Input
          placeholder="Nome della carta..."
          value={query}
          onChange={handleChange}
          onBlur={() => setTimeout(() => setShowSuggestions(false), 150)}
          onFocus={() => suggestions.length > 0 && setShowSuggestions(true)}
        />
        {showSuggestions && suggestions.length > 0 && (
          <ul className="absolute z-20 top-full left-0 w-full border-2 border-yellow-400 rounded bg-gray-900 shadow-lg mt-1">
            {suggestions.map((r) => (
              <li
                key={r.name}
                onMouseDown={() => fetchCard(r.name)}
                className="flex justify-between px-4 py-2 cursor-pointer hover:bg-gray-700 border-b border-gray-700 last:border-0"
              >
                <span className="text-white">{r.name}</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {loading && <p className="text-cyan-400 animate-pulse">Caricamento carta...</p>}
      {error && <p className="text-red-400">{error}</p>}
      
    </div>
  );
}