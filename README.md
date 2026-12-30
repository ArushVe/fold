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

1. Open **Closet** and click **Add clothes**. Drag photos into the upload area or click **Choose photos**. Each file can be up to 40 MB. Everything happens inside Fold on your Mac. Keep your photos out of the public repository.
2. Review each photo. Fold uses Apple Vision locally to separate the garment from its background, read labels and compare it with pieces you own. Check the suggested category, color and brand. Review the prefilled fields and correct anything you need to change.
3. Click **Add & next** to continue through a batch or **Add piece** to finish. Use **•••** on a closet item to edit it later.

Start with a top, bottoms and shoes, then click **Suggest outfit**. You can add the rest of your wardrobe over time.

## My colors

**Explore** works immediately without a portrait or a profile. It uses Wada palettes and wardrobe compatibility across all seasons. **Personal** adds a preference for your colors, especially the outer layer and hats. Any piece can still appear in either mode.

Open **My colors** and choose one of three paths.

- **Know your season?** Select a system and season. Fold offers Classic 12, Japanese 16, Expanded 16, Korean 8 and a custom Neutral Autumn option.
- **Want an estimate?** Click **Choose portrait**. Use a close, front-facing photo of one person in even daylight. Apple Vision locates the eyes. Fold samples nearby cheek colors and eye shadows, then estimates warmth and contrast and uses those to suggest a starting palette. Lighting, makeup, glasses and camera processing can shift the result. The estimates and numeric presets are styling heuristics.
- **Prefer to compare colors?** Open **Guided comparisons & fine tuning**. Adjust the five sliders, then choose **Match sliders to a season** to find the nearest label in your selected system.

Review your swatches and click **Save & use Personal**. Portrait processing uses a temporary file on your Mac. Fold saves no portrait or face landmarks. Saving a profile stores your chosen settings and optional skin swatch in the local catalog. **Clear profile** removes them. Switching to Explore keeps the profile available for later.

## Outfits

Select pieces directly, or choose **Suggest outfit**. For three layers, pin a tee and the gray hoodie, choose **All 3 layers**, and suggest again to cycle jackets. Pins override the layering menu. Mix layers occasionally includes headwear. **Save look** keeps the combination in Outfits.

Open **Wada palettes** to search by color name or palette number and filter by size. Choosing a palette replaces pins and builds a look in Explore. The studio compares the reference swatches with the colors you own and flags loose matches. A new suggestion returns to searching all palettes.

Fold ranks candidates using up to 25 points for color harmony, 20 for layering, 10 for proportions, 10 for rotation and 5 for footwear. Personal adds up to 30 for palette preferences. Recency, pins and the layering menu also affect which outfits compete. Fit hints rely on descriptive words such as “boxy” or “slim” in the catalog. Each mode keeps separate suggestion history in your browser.

### Palette data

The library includes the 348 numbered combinations of Sanzo Wada’s [A Dictionary of Color Combinations](https://en.seigensha.com/books/978-4-86152-247-5/). These comprise 120 pairs, 120 trios and 108 quartets. Fold uses digital approximations of 159 colors from [Matt DesLauriers’ dataset](https://github.com/mattdesl/dictionary-of-colour-combinations), based on work by Dain M. Blodorn Kim. See the [MIT license](WADA-LICENSE.md). Printed colors may differ.

The seasonal settings are Fold’s own approximations informed by the [12-season framework](https://theconceptwardrobe.com/colour-analysis-comprehensive-guides/complete-seasonal-guides), [Japanese 16 types](https://www.lapis234.com/16type-personal-color/), [Korean training examples](https://www.kmaa.or.kr/main/qexa/down/Personal_Color_Consultant_Level_2.pdf#page=29) and [expanded seasonal labels](https://stylewithdc.com/blogs/blog/the-16-season-color-analysis-system-i-use).

## Shopping

Choose **Upload item** to review a product photo and try it with your clothes. The potential piece stays pinned for repeat suggestions. Use **Bought it** to move it into the closet. **Save & try** adds an illustrated shopping idea based on missing colors and matching owned pieces. The shopping report flags similar colors in the same category and counts close matches with owned pieces. Core looks combine the candidate with a top, bottoms and shoes, skipping redundant slots. A one-piece replaces the top and bottoms. Counts use the first 600 combinations at most and show a plus sign when more exist. Personal also checks profile compatibility. Ideas come from a small curated list. Fold does not check store inventory, prices or physical fit.

## Storage

Back up the whole Wardrobe folder, including catalog.json and the PNGs. Removing an item or skipping an import leaves processed files on disk. Photo sync depends on your Mac's Documents settings. Keep original photos separately.

## Tests

Run `node test.cjs` with Node.js 18 or newer. The tests use a synthetic wardrobe and do not need personal photos. The app itself does not require Node.
