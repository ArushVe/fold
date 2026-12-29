# Fold

A local wardrobe planner for macOS. Organize clothing photos, build layered outfits and compare possible purchases with what you own.

## Getting started

Use macOS 14 or newer with Python 3 and the Xcode Command Line Tools. Clone this repository, enter its directory and run the launcher.

```sh
./Open\ Closet.command
```

The launcher builds the Swift image processor on first use, starts a local Python server and opens Fold. New closets start empty. You can also double-click **Open Closet.command** in Finder. Keep Terminal open and use one tab at [Fold](http://127.0.0.1:8791/) so another tab cannot overwrite changes.

## Closet

Choose **Add clothes** for pieces you own. Select one or several photos, ideally one garment or pair of shoes per photo. Filenames are optional. Apple Vision runs locally to isolate the foreground, read labels and compare visual features with owned items. Check the category, main color and brand before saving. Use **•••** to edit later. Generic labels and similar silhouettes can cause errors, especially with layered clothing or busy screenshots.

## Outfits

Select pieces directly, or choose **Suggest outfit**. For three layers, pin a tee and the gray hoodie, choose **All 3 layers**, and suggest again to cycle jackets. Pins override the layering menu. Mix layers occasionally includes headwear. **Color pairings** finds owned pieces close to six palettes inspired by Sanzo Wada. The optional skin swatch controls a lightness preference. **Save look** keeps the combination in Outfits.

## Shopping

Choose **Upload item** to review a product photo and try it with your clothes. The potential piece stays pinned for repeat suggestions. Use **Bought it** to move it into the closet. **Save & try** adds an illustrated shopping idea based on missing colors and matching owned pieces. Ideas come from a small curated list. Fold does not check store inventory, prices or physical fit.

## Storage

Back up the whole Wardrobe folder, including catalog.json and the PNGs. Removing an item or skipping an import leaves processed files on disk. Photo sync depends on your Mac's Documents settings. Keep original photos separately.

## Tests

Run `node test.cjs` with Node.js 18 or newer. The tests use a synthetic wardrobe and do not need personal photos. The app itself does not require Node.
