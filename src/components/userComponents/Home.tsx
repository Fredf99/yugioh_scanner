import { useState } from "react";
import { Tabs, TabsTriggerList, TabsTrigger, TabsPanels, TabsContent } from "../retroui/Tab";
import CardSearch from "./CardSearch";
import CardDetail, { type YgoCard } from "./CardDetail";
import ScannerView from "./Scanner";
import PriceListDrawer from "./PriceListDrawer";
import { addToList } from "@/lib/priceListStore";

export default function Home() {
  const [activeTab, setActiveTab] = useState(0);
  const [card, setCard] = useState<YgoCard | null>(null);
  const [scannerQuery, setScannerQuery] = useState("");
  const [listRefreshKey, setListRefreshKey] = useState(0);

  function handleAddToList(name: string) {
    addToList(name);
    setListRefreshKey((k) => k + 1);
  }

  function handleCardScanned(name: string) {
    setScannerQuery(name);
    setCard(null);
    setActiveTab(0);
  }

  return (
    <div className="h-screen flex flex-col overflow-hidden">
      <header className="shrink-0 px-6 py-3 bg-gray-900 border-b-2 border-yellow-400 flex items-center justify-between">
        <h1 className="text-xl font-bold tracking-widest text-yellow-400">YU-GI-OH SCANNER</h1>
        <PriceListDrawer refreshKey={listRefreshKey} />
      </header>

      <Tabs selectedIndex={activeTab} onChange={setActiveTab} className="flex-1 flex flex-col min-h-0 ">
        <TabsTriggerList className="shrink-0 px-6 pt-3 bg-gray-900 border-b border-gray-700 text-white">
          <TabsTrigger className="hover:text-yellow-400">Cerca</TabsTrigger>
          <TabsTrigger className="hover:text-yellow-400">Scanner</TabsTrigger>
        </TabsTriggerList>

        <TabsPanels className="flex-1 min-h-0 overflow-y-auto">
          <TabsContent className="h-full border-0 p-0">
            <div className="flex flex-col items-center gap-6 px-4 pt-6 pb-8">
              <CardSearch
                initialQuery={scannerQuery}
                onCardSelect={setCard}
              />
              {card && (
                <CardDetail card={card} onAddToList={handleAddToList} />
              )}
            </div>
          </TabsContent>

          <TabsContent className="h-full border-0 p-0" unmount={false}>
            
            <div className="flex justify-center items-center h-full px-4 pb-8 max-w-4xl mx-auto">
              <ScannerView onCardScanned={handleCardScanned} />
            </div>
          </TabsContent>
        </TabsPanels>
      </Tabs>
    </div>
  );
}
