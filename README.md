# Fold

Fold is a personal wardrobe planner for macOS. Photograph your clothes, build layered outfits, and see how a new purchase would work with what you own. Photo analysis runs on your Mac.

## Quick start

You'll need macOS 14 or newer, Python 3 and the Xcode Command Line Tools. For the first run, open Terminal and enter the following commands.

```sh
git clone https://github.com/ArushVe/fold.git
cd fold
./Open\ Closet.command
```

The launcher builds the Swift image processor, starts a local server and opens [Fold](http://127.0.0.1:8791/). Keep Terminal open. Refresh before editing if you changed the closet on another device. Next time, double-click **Open Closet.command** in Finder to reopen your closet.

Once Fold is running, open any of its four pages in the same tab.

| Page | What you can do |
| --- | --- |
| [Closet](http://127.0.0.1:8791/#closet) | Import photos, select a garment and search by style or category. |
| [Outfits](http://127.0.0.1:8791/#outfits) | Pin pieces, rotate layers, explore 348 Wada palettes and save looks. |
| [Shopping](http://127.0.0.1:8791/#shopping) | Compare a purchase with your closet and build looks around a favorite pairing. |
| [Color analysis](http://127.0.0.1:8791/#analysis) | Take a selfie, upload portraits or choose a palette manually. |

For a first outfit, add a top, bottoms and shoes in **Closet**, then open **Outfits** and click **Suggest outfit**. You can skip color analysis and use **Explore** right away.

### Private iPhone access

1. Install the standalone [Tailscale Mac app](https://tailscale.com/download/mac) and [Tailscale on iPhone](https://tailscale.com/docs/install/ios). Connect both using the same personal account.
2. Start Fold and double-click **Connect iPhone.command** on the Mac. Follow the one-time Tailscale Serve approval link if prompted. Use private Serve only. HTTPS certificates record the device hostname in public certificate transparency logs.
3. Open the printed HTTPS address in iPhone Safari. Use **Share → Add to Home Screen → Open as Web App** for a shortcut.

Keep the Mac awake, online and running Fold. The server listens on loopback only. Port 8791 serves local requests, and port 8792 expects the paired account identity from Tailscale Serve. The local pairing file `.env.fold` is ignored by Git. The Mac processes uploads. Both devices use the same catalog and separate browser suggestion histories. Reload before editing when switching devices. Fold rejects stale saves to avoid overwriting a newer catalog.

To turn off this private route, run `/Applications/Tailscale.app/Contents/MacOS/Tailscale serve --https=443 off` on the Mac if Fold is the only service on that port. Local access continues.

## Closet

1. Click **Add clothes**. Drag photos into the upload area or click **Choose photos**. Use JPEG, PNG or HEIC files up to 40 MB each.
2. Review each photo. Fold uses Apple Vision to separate clothing from the background, read labels and find visually similar items you own. Check the category, color and suggested details.
3. Click **Add & next** to continue through a batch or **Add piece** to finish. Use **•••** to edit a piece later.

### Local garment recognition

Fold uses Apple Vision and filenames by default. To add local recognition for 21 garment styles, install Python 3.12 and run this command once from the Fold directory.

```sh
./setup-fashion.sh
```

The installer downloads dependencies and a pinned [CLIP model and tokenizer](https://huggingface.co/Xenova/clip-vit-base-patch32), verifies the model files and prepares style prompts in `.env.vision/`. After setup, the model runs on your Mac, including for uploads from your iPhone. You can still select a style manually without installing the model.

1. Upload a product photo, screenshot or fitting-room photo in **Closet** or **Shopping**.
2. If the photo shows multiple pieces, choose **Select one garment**, drag around the entire piece and click **Analyze selection**.
3. Review the top three photo matches when available. Check **Garment style**, **Category** and **Main color** before saving. Similar collars and closures can lead to mistakes, especially on rugby polos and snap pullovers. A structured filename takes priority over the photo guess.

### Optional filename format

Take one photo per garment or pair of shoes. Lay the item flat against a plain, contrasting background in even light. Save the photos together in a folder on your Mac.

To prefill the review form, use `brand_item_size` or `brand_item_size_misc` for each filename. Keep the original file extension. Separate fields with underscores and use hyphens within a field. The optional `misc` field helps distinguish similar pieces by color, wash, fit or model.

| Example filename | Brand | Item | Size | Optional details |
| --- | --- | --- | --- | --- |
| `Uniqlo_tee_L.jpg` | Uniqlo | Tee | L | |
| `Wrangler_work-jacket_M_blue-gray.HEIC` | Wrangler | Work jacket | M | Blue-gray |
| `Levis_jeans_32x32_578-dark-wash.jpg` | Levi’s | Jeans | 32×32 | 578, dark wash |
| `Adidas_Samba_10.5_cream.png` | Adidas | Samba | 10.5 | Cream |

Fold fills in **Brand**, **Name**, **Size** and **Misc details** in both Closet and Shopping. Hyphens in a brand or item become spaces. Anything after the size stays together in Misc details. If a field is missing, use `unknown` or leave its position empty, as in `unknown_hoodie_L_gray.jpg` or `Uniqlo_tee__white.jpg`.

**No need to rename camera photos.** For a file like `IMG_1234.HEIC`, Fold estimates the main color and garment category locally to suggest a name like `white_tee`, `blue_sweatshirt` or `black_jacket`. It can suggest a brand from readable text and leaves an unspecified size blank. These guesses can be wrong. Changing the color or category during import updates the automatic name until you type your own.

## Outfits

Choose items on **Closet** and click **Style outfit**, or visit **Outfits** directly and click **Suggest outfit**. For three layers, pin a tee and a hoodie, choose **All 3 layers**, and suggest again to cycle jackets. Pins override the layering menu. Mix layers occasionally includes headwear. **Save look** keeps the combination in Outfits.

### How layers work

**Category** determines where a piece appears in Closet. **Garment style** helps Fold decide where it fits in an outfit.

| Garment style | Closet category | How to wear it |
| --- | --- | --- |
| Rugby polo | Tops | On its own, over a tee or under a jacket |
| Quarter-zip or pullover hoodie | Midlayers | Over a tee, with an optional jacket |
| Zip-up hoodie or overshirt | Jackets | As the outer layer or under a heavier jacket |
| Work jacket or bomber jacket | Jackets | Over a top or a top and midlayer |

For example, choose a white tee, a burgundy rugby polo and a black work jacket in Closet. Click **Style outfit** to preview all three. Swap the rugby for a quarter-zip to keep the tee and jacket in place.

### Outfit previews

**Mannequin** uses your saved skin swatch or a sample tone. Click the swatch to save a custom tone locally. Saving a new skin swatch in Color analysis replaces that override.

Fold preloads studio images and combines garment shapes with catalog colors in the browser. Manual selections and suggestions use the same renderer. Supported looks include distinct work, stand-collar and JWA jacket shapes, two denim cuts, caps and beanies. Neutral placeholders complete partial looks without adding pieces to your selection. Unsupported combinations use an illustration.

**Flat lay** shows individual items and accessories. When your closet already has a compatible studio image, Fold can recolor it for a new piece. Choose **Show my photos** to check the actual garment. Previews approximate the cut and color and cannot predict fit or reproduce every print, fabric or logo.

Open **Wada palettes** to search by color name or palette number and filter by size. Choosing a palette replaces pins and builds a look in Explore. The studio compares the reference swatches with the colors you own and flags loose matches. A new suggestion returns to searching all palettes.

Fold ranks candidates using up to 25 points for color harmony, 20 for layering, 10 for proportions, 10 for rotation and 5 for footwear. Personal adds up to 30 for palette preferences. Recency, pins and the layering menu also affect which outfits compete. Fit hints rely on descriptive words such as “boxy” or “slim” in the catalog. Each mode keeps separate suggestion history in your browser.

## Shopping

1. Choose **Upload item** and **Save & compare**, or save an illustrated idea from **What to buy next**. Potential purchases stay separate from your closet.
2. Compare the new piece with owned items in the same category, sorted by color similarity. The report flags similar colors and counts potential pairings.
3. Under **Try together**, choose a color-compatible piece you own. Fold pins both pieces and suggests the rest of the outfit.
4. Click **Try outfits** to open Outfits with the item pinned. Click **Bought it** in Shopping to move it into your closet.

Core outfit counts combine the candidate with a top, bottoms and shoes, skipping redundant slots. A one-piece replaces the top and bottoms. Fold checks up to 600 combinations and shows a plus sign if more exist. Personal also checks profile compatibility. Check availability, prices and physical fit separately.

### What to buy next

In **Shopping**, select a style under **Looking for** to compare up to three colors. Fold ranks 20 shades using Wada matches with your own pieces, color variety and your active Personal preferences. For a sweatshirt, the counts refer to matching bottoms. For jeans, they refer to tops and layers. **Save & compare** adds the idea to your shopping list so you can try outfits before buying.

**Surprise me** favors familiar styles and avoids similar colors in the same category. A specific request can reuse a color from another style, such as a navy sweatshirt when you own a navy hoodie. Uncheck styles under **Styles for automatic suggestions** to hide them from Surprise me. Dress shirts are available only on request. Flannel and heather overshirts can also sit under a jacket.

## Color analysis

**Explore** uses color harmony across all seasons. **Personal** adds your saved preferences, giving more weight to colors near the face. Both modes can suggest any piece. If you haven’t saved a profile, select **Personal** in Outfits to choose a season without leaving your look.

### Start with one portrait

Face a window in soft daylight. Keep both eyes and cheeks visible and avoid filters, hats and sunglasses.

- **Take a selfie** opens a live preview after you grant camera access. Click **Capture selfie** to analyze one frame. The camera stops on capture, cancellation or when the tab goes into the background. Fold never requests microphone access.
- **Upload photos** accepts an existing portrait if you prefer to skip the camera or your browser blocks access.

A single photo gets a quality check and retake guidance. Review the suggested palette and adjust it before saving.

### Compare several photos

Upload up to 50 portraits of the same person in one batch. Fold checks each photo for a single face, shows quality warnings and excludes photos with identical measurements by default. Uncheck a result to see how the combined estimate changes.

Fold compares cheek and eye lightness and uses near-neutral highlights to estimate a color correction. It reduces the weight of small faces, angled poses, uneven lighting and possible color casts. With four or more included photos, it also reduces the influence of outliers. Confidence reflects image quality, agreement and the gap between the closest seasons. It cannot establish your true season or guarantee accuracy across lighting conditions.

### Choose and save a palette

You can also set a season manually. Choose Classic 12, Japanese 16, Expanded 16, Korean 8 or the custom Neutral Autumn option. **Guided comparisons & fine tuning** lets you adjust temperature, value, chroma, contrast and clarity. Choose **Match sliders to a season** to find the closest label.

A secondary season contributes 30% of the seasonal color preference. Choose **None** for a single season. Click **Save & use Personal** to apply your settings. Switching back to Explore keeps your profile available.

## Privacy and storage

- Portrait analysis uses temporary files on your Mac. Fold clears individual results when you leave Color analysis or click **Clear photos**. The saved profile contains preferences and an optional skin swatch. **Clear profile** removes those settings.
- Clothing imports are stored separately. Back up the entire `Wardrobe/` directory, including `catalog.json` and processed PNGs. Skipping an import or removing a garment can leave processed files on disk. Keep your originals separately.
- Git ignores `Wardrobe/`, the compiled `processor`, the model environment `.env.vision/` and the phone pairing file `.env.fold`. Keep personal images outside the source tree. Your Mac’s folder sync settings may still apply.

## Palette data and sources

The library includes the 348 numbered combinations of Sanzo Wada’s [A Dictionary of Color Combinations](https://en.seigensha.com/books/978-4-86152-247-5/). These comprise 120 pairs, 120 trios and 108 quartets. Fold uses digital approximations of 159 colors from [Matt DesLauriers’ dataset](https://github.com/mattdesl/dictionary-of-colour-combinations), based on work by Dain M. Blodorn Kim. See the [MIT license](WADA-LICENSE.md). Printed colors may differ.

The seasonal settings are Fold’s own approximations informed by the [12-season framework](https://theconceptwardrobe.com/colour-analysis-comprehensive-guides/complete-seasonal-guides), [Japanese 16 types](https://www.lapis234.com/16type-personal-color/), [Korean training examples](https://www.kmaa.or.kr/main/qexa/down/Personal_Color_Consultant_Level_2.pdf#page=29) and [expanded seasonal labels](https://stylewithdc.com/blogs/blog/the-16-season-color-analysis-system-i-use).

## Tests

Node.js 18 or newer is only needed for the tests. Run the suites from the repository root.

```sh
node test.cjs
node camera.test.cjs
python3 test_phone.py
```

The first suite uses a synthetic closet to test imports, layering, shopping, color analysis and all 348 palettes. The second simulates capture, cancellation, permission denial, late camera access and switching tabs. The Python suite checks private phone access and stale saves using a temporary server. These tests require no personal photos or live camera.
