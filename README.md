# Fold

A local wardrobe planner for macOS. Organize clothing photos, build layered outfits and compare possible purchases with what you own.

## Build your wardrobe

### 1. Photograph and name your clothes

Take one photo per garment or pair of shoes. Lay the item flat against a plain, contrasting background in even light. Save the photos together in a folder on your Mac.

Use `brand_item_size` or `brand_item_size_misc` for each filename. Keep the original file extension. Separate fields with underscores and use hyphens within a field. The optional `misc` field helps distinguish similar pieces by color, wash, fit or model.

| Example filename | Brand | Item | Size | Optional details |
| --- | --- | --- | --- | --- |
| `Uniqlo_tee_L.jpg` | Uniqlo | Tee | L | |
| `Wrangler_work-jacket_M_blue-gray.HEIC` | Wrangler | Work jacket | M | Blue-gray |
| `Levis_jeans_32x32_578-dark-wash.jpg` | Levi’s | Jeans | 32×32 | 578, dark wash |
| `Adidas_Samba_10.5_cream.png` | Adidas | Samba | 10.5 | Cream |

Fold fills in **Brand**, **Name**, **Size** and **Misc details** in both Closet and Shopping. Hyphens in a brand or item become spaces. Anything after the size stays together in Misc details. If a field is missing, use `unknown` or leave its position empty, as in `unknown_hoodie_L_gray.jpg` or `Uniqlo_tee__white.jpg`.

**No need to rename camera photos.** For a file like `IMG_1234.HEIC`, Fold estimates the main color and garment category locally to suggest a name like `white_tee`, `blue_sweatshirt` or `black_jacket`. It can suggest a brand from readable text and leaves an unspecified size blank. These guesses can be wrong. Changing the color or category during import updates the automatic name until you type your own.

### 2. Run Fold

You'll need macOS 14 or newer, Python 3 and the Xcode Command Line Tools. For the first run, open Terminal and enter the following commands.

```sh
git clone https://github.com/ArushVe/fold.git
cd fold
./Open\ Closet.command
```

The launcher builds the Swift image processor, starts a local server and opens [Fold](http://127.0.0.1:8791/). Keep Terminal open and use one browser tab. Next time, double-click **Open Closet.command** in Finder to reopen your closet.

### 3. Upload your photos

1. Open **Closet** and click **Add clothes**. Select one or more photos from your folder. Upload them here on your Mac, never to the public GitHub repository.
2. Review each photo. Fold uses Apple Vision locally to separate the garment from its background, read labels and compare it with pieces you own. Check the suggested category, color and brand. Review the prefilled fields and correct anything you need to change.
3. Click **Add & next** to continue through a batch or **Add piece** to finish. Use **•••** on a closet item to edit it later.

Start with a top, bottoms and shoes, then click **Suggest outfit**. You can add the rest of your wardrobe over time.

## Outfits

Select pieces directly, or choose **Suggest outfit**. For three layers, pin a tee and the gray hoodie, choose **All 3 layers**, and suggest again to cycle jackets. Pins override the layering menu. Mix layers occasionally includes headwear. **Color pairings** finds owned pieces close to six palettes inspired by Sanzo Wada. The optional skin swatch controls a lightness preference. **Save look** keeps the combination in Outfits.

## Shopping

Choose **Upload item** to review a product photo and try it with your clothes. The potential piece stays pinned for repeat suggestions. Use **Bought it** to move it into the closet. **Save & try** adds an illustrated shopping idea based on missing colors and matching owned pieces. Ideas come from a small curated list. Fold does not check store inventory, prices or physical fit.

## Storage

Back up the whole Wardrobe folder, including catalog.json and the PNGs. Removing an item or skipping an import leaves processed files on disk. Photo sync depends on your Mac's Documents settings. Keep original photos separately.

## Tests

Run `node test.cjs` with Node.js 18 or newer. The tests use a synthetic wardrobe and do not need personal photos. The app itself does not require Node.
