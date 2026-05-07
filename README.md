# Yu-Gi-Oh Scanner

A browser-based web app that scans physical Yu-Gi-Oh cards using a webcam, identifies them via OCR, and displays their details and market prices.

## Features

- **Card Scanner** — points the webcam at a physical card, detects and warps the card region using OpenCV, then reads the title with Tesseract.js OCR
- **Fuzzy Matching** — matches the raw OCR text against a local dictionary of card names using Fuse.js to correct misreads
- **Card Search** — manual search with autocomplete powered by the same fuzzy-matching engine
- **Card Detail View** — shows card type, description, ATK/DEF/Level, attribute, archetype, ban-list status, and available card sets
- **Price List** — a persistent list where you can add cards, set quantities, and see Cardmarket prices fetched live from the YGOPRODeck API

## Technologies

| Layer | Library / Tool |
|---|---|
| Framework | React 19 + TypeScript |
| Build tool | Vite |
| Styling | Tailwind CSS v4 |
| UI components | shadcn/ui (Radix UI) + custom retro components |
| Animations | Framer Motion |
| Image processing | OpenCV.js (`@techstark/opencv-js`) |
| OCR | Tesseract.js |
| Fuzzy search | Fuse.js |
| Routing | React Router DOM v7 |
| Camera access | react-webcam |
| Toasts | Sonner |
| Card data & prices | [YGOPRODeck REST API](https://ygoprodeck.com/api-guide/) |

## Requirements

- Node.js 18 or later
- npm 9 or later
- A browser with webcam access (HTTPS or localhost required for camera permissions)

## Getting Started

### 1. Install dependencies

```bash
npm install
```

### 2. Start the development server

```bash
npm run dev
```

The app will be available at `http://localhost:5173`.

> Because the browser requires a secure context for camera access, use `localhost` directly. If you need to test on another device on the same network, Vite is configured with `host: true`, so you can access it at your machine's local IP — but you may need to accept a self-signed certificate or configure HTTPS via `@vitejs/plugin-basic-ssl`.

### 3. Other scripts

| Command | Description |
|---|---|
| `npm run build` | Type-check and produce a production build in `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run lint` | Run ESLint |
| `npm run typecheck` | Run the TypeScript compiler without emitting files |
| `npm run format` | Format all `.ts`/`.tsx` files with Prettier |

## Project Structure

```
src/
  App.tsx                  # Root component with routing
  useOpencv.ts             # Hook that loads and exposes the OpenCV WASM module
  components/
    retroui/               # Custom retro-styled UI primitives (Button, Drawer, Input, ...)
    ui/                    # shadcn/ui generated components
    userComponents/
      Home.tsx             # Main layout with tabs
      Scanner.tsx          # Webcam capture, OpenCV detection, Tesseract OCR pipeline
      CardSearch.tsx       # Search bar with fuzzy-match suggestions
      CardDetail.tsx       # Card info and price display
      PriceListDrawer.tsx  # Slide-in drawer with the tracked price list
  lib/
    cardDetection.ts       # OpenCV contour detection and card warping
    titleExtractor.ts      # Post-processes the OCR output to extract the card title
    cardMatcher.ts         # Fuse.js wrapper for fuzzy card-name matching
    priceListStore.ts      # In-memory store for the price list
  assets/
    public/
      dizionario_nomi.txt  # Newline-separated list of all Yu-Gi-Oh card names used for matching
```
