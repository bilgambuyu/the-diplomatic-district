// The whole catalogue lives here. Edit prices, names and text, then upload the file again.
// photos: add file paths such as ["img/products/TDD-101.jpg"] and they replace the drawing.
// facts:  only details you have confirmed with the supplier.
// maker / responsible: shown on the product page. Both are needed before selling in the EU.
const SAMPLE_DELIVERY = { standard: 4.9, express: 12.9, freeFrom: 80 };

const CATEGORIES = [
  { id: "ties", name: "Ties & sets", note: "Ties with matching squares", tile: "#1f6f63", ink: "#fff" },
  { id: "squares", name: "Pocket squares", note: "One pack, eight looks", tile: "#f3b8b0", ink: "#12204a" },
  { id: "watches", name: "Watches", note: "Automatic and quartz", tile: "#12204a", ink: "#fff" },
  { id: "scarves", name: "Scarves", note: "Silk and patterned", tile: "#6b1028", ink: "#fff" },
  { id: "eyewear", name: "Glasses", note: "Light, frameless", tile: "#c9d6e6", ink: "#12204a" },
  { id: "suits", name: "Suits", note: "Coming next", tile: "#e7e2d6", ink: "#12204a", soon: true },
  { id: "shoes", name: "Classic shoes", note: "Coming next", tile: "#d9b08c", ink: "#12204a", soon: true },
  { id: "bowties", name: "Bow ties", note: "Coming next", tile: "#e9b24a", ink: "#12204a", soon: true }
];

const PRODUCTS = [
  { sku: "TDD-101", slug: "mint-tie-set", name: "Mint tie & pocket square set", cat: "ties", price: 24, colour: "Green", bg: "#17574d",
    line: "A fresh, light set for daytime receptions and weddings.", codes: ["lounge", "cocktail"],
    facts: [["In the set", "Necktie and matching pocket square"], ["Colour", "Mint"]],
    art: { kind: "tie", pat: "solid", c: ["#a9dcc6", "#8fcdb4", "#d6f1e5"] }, photos: ["img/products/temu-606771687067988.jpg"], source: { label: "Temu", url: "https://www.temu.com/at-en/mens-mint--tie-pocket-square-set-formal-wedding--necktie-handkerchief-suit-accessories-g-606771687067988.html" } },
  { sku: "TDD-102", slug: "grey-jacquard-tie-set", name: "Grey jacquard tie & pocket square set", cat: "ties", price: 26, colour: "Grey", bg: "#f3b8b0",
    line: "Plain grey from a distance, a woven pattern up close. The easiest set to wear to work.", codes: ["business", "lounge"],
    facts: [["In the set", "Necktie and matching pocket square"], ["Weave", "Jacquard"], ["Colour", "Solid grey"]],
    art: { kind: "tie", pat: "jacq", c: ["#8a909c", "#a3a9b4", "#c8ccd4"] }, photos: ["img/products/temu-607299397611648.jpg"], source: { label: "Temu", url: "https://www.temu.com/at-en/mens-grey-solid--jacquard-tie-and-handkerchief-set-business-wedding-party-best-for-man-groom-accessories-christmas-gift-g-607299397611648.html" } },
  { sku: "TDD-103", slug: "stripe-dot-tie-set", name: "Stripe & dot tie set with boutonniere", cat: "ties", price: 32, colour: "Navy", bg: "#e9b24a",
    line: "Tie, square and lapel flower that match, so the evening is one decision.", codes: ["lounge", "cocktail"],
    facts: [["In the set", "Necktie, pocket square and boutonniere"], ["Pattern", "Dark stripe with polka dots"]],
    art: { kind: "tie", pat: "stripedot", c: ["#1a2550", "#33447e", "#e7ecf8"], flower: true }, photos: ["img/products/temu-607237120576020.jpg"], source: { label: "Temu", url: "https://www.temu.com/at-en/dark-striped-polka-dot-pattern-mens-necktie-pocket-square-and-boutonniere-set-essential-suit-additions-for-business-attire-and-formal-occasions-valentines-day-gift-g-607237120576020.html" } },
  { sku: "TDD-104", slug: "plaid-tie-set", name: "Woven plaid tie & pocket square set", cat: "ties", price: 28, colour: "Burgundy", bg: "#c9d6e6",
    line: "A vintage check with enough character for a grey or navy suit.", codes: ["business", "smart"],
    facts: [["In the set", "Necktie and matching pocket square"], ["Tie width", "8 cm (3.15 in)"], ["Weave", "Woven plaid"]],
    art: { kind: "tie", pat: "plaid", c: ["#7a2438", "#1d2c55", "#e4c58a"] }, photos: ["img/products/temu-601104317272555.jpeg"], source: { label: "Temu", url: "https://www.temu.com/at-en/mens-vintage-plaid-tie-and-pocket-square-suit-3-15-inch-designer-woven-tie-set-suitable-for-weddings-business-and-banquets-g-601104317272555.html" } },
  { sku: "TDD-201", slug: "eight-pocket-squares", name: "Eight pocket squares", cat: "squares", price: 29, colour: "Mixed", bg: "#1b2d63",
    line: "Eight squares in one pack. Leave one in each jacket and you are never caught without.", codes: ["business", "lounge", "cocktail"],
    facts: [["In the pack", "8 pocket squares"], ["Colours", "Assorted"]],
    art: { kind: "squares" }, photos: ["img/products/temu-601100557614681.jpg"], source: { label: "Temu", url: "https://www.temu.com/at-en/set-of-8-mens-pocket-towels-small-decorative-square-handkerchiefs-stylish-squares-suitable-for-weddings-and-banquets-christmas-g-601100557614681.html" } },
  { sku: "TDD-301", slug: "calendar-automatic-watch", name: "Calendar automatic watch", cat: "watches", price: 129, colour: "Black", bg: "#d9b08c",
    line: "Day, week, month and year on one dial, kept running by the movement of your wrist.", codes: ["business", "lounge"],
    facts: [["Movement", "Automatic mechanical"], ["Displays", "Day, week, month and year"], ["Battery", "None needed"]],
    art: { kind: "watch", dial: "#15171d", strap: "leather", strapC: "#4a2a1d", metal: "gold", sub: 3 }, photos: ["img/products/temu-601099923107815.jpg"], source: { label: "Temu", url: "https://www.temu.com/at-en/-automatic-watches-for-men-multi-function-multi-dial-mens-mechanical-watch-with-year-month-day-and-week-display-g-601099923107815.html" } },
  { sku: "TDD-302", slug: "sport-automatic-watch", name: "Sport automatic watch, steel bracelet", cat: "watches", price: 119, colour: "Blue", bg: "#e9b24a",
    line: "A sturdier watch for travel days that still sits well under a cuff.", codes: ["business", "smart"],
    facts: [["Movement", "Automatic mechanical"], ["Strap", "Stainless steel"], ["Displays", "Date"], ["Battery", "None needed"]],
    art: { kind: "watch", dial: "#173a7a", strap: "steel", metal: "steel", bezel: true, date: true }, photos: ["img/products/temu-607116626634962.jpeg"], source: { label: "Temu", url: "https://www.temu.com/at-en/-2026-new-mens-waterproof-watch-mechanical-movement-automatic-luxury-sports-watch-mens-fashion-casual-dress-timing-designer-watch-with-date-stainless-steel-strap-battery-free-without-battery-g-607116626634962.html" } },
  { sku: "TDD-303", slug: "classic-automatic-watch", name: "Classic automatic watch", cat: "watches", price: 89, colour: "White", bg: "#1f6f63",
    line: "A clean dress watch, and an easy gift.", codes: ["business", "lounge", "blacktie"],
    facts: [["Movement", "Automatic mechanical"], ["Battery", "None needed"]],
    art: { kind: "watch", dial: "#f6f4ee", strap: "leather", strapC: "#17181d", metal: "steel" }, photos: ["img/products/temu-607048980873832.jpg"], source: { label: "Temu", url: "https://www.temu.com/at-en/automatic-mechanical-watch-fashion-wristwatch--gift-idea-without-battery-g-607048980873832.html" } },
  { sku: "TDD-304", slug: "skeleton-quartz-watch", name: "Skeleton quartz watch", cat: "watches", price: 69, colour: "Black", bg: "#f3b8b0",
    line: "An open dial that shows the works from both sides, with luminous hands.", codes: ["smart", "cocktail"],
    facts: [["Movement", "Quartz"], ["Dial", "Double-sided skeleton"], ["Hands", "Luminous"]],
    art: { kind: "watch", dial: "#23262e", strap: "leather", strapC: "#23262e", metal: "gold", skeleton: true }, photos: ["img/products/temu-607541828417991.jpg"], source: { label: "Temu", url: "https://www.temu.com/at-en/2026-new-genuine-mens-quartz-watch-double-sided-skeleton-quartz-mens-watch-mens-business-watch-luminous-watch-g-607541828417991.html" } },
  { sku: "TDD-305", slug: "steel-automatic-watch", name: "Steel automatic watch", cat: "watches", price: 109, colour: "Grey", bg: "#6b1028",
    line: "Steel on steel, for every day of the week.", codes: ["business", "lounge", "smart"],
    facts: [["Movement", "Automatic mechanical"], ["Material", "Stainless steel"], ["Battery", "None needed"]],
    art: { kind: "watch", dial: "#d5d9e0", strap: "steel", metal: "steel", date: true }, photos: ["img/products/temu-607124511928270.jpeg"], source: { label: "Temu", url: "https://www.temu.com/at-en/automatic-mechanical-watch-for-men-stainless-steel-wristwatch-luxury---durable-daily-wear-mens-watch-business-casual-wear-without-battery-g-607124511928270.html" } },
  { sku: "TDD-401", slug: "red-silk-scarf", name: "Red geometric silk necktie scarf", cat: "scarves", price: 45, colour: "Red", bg: "#c9d6e6",
    line: "Circles on red, reversible, and already in a gift box.", codes: ["cocktail", "smart"],
    facts: [["Material", "Silk, to be confirmed"], ["Design", "Reversible, circular geometric pattern"], ["Packaging", "Gift box"]],
    art: { kind: "scarf", pat: "circles", c: ["#b01e2f", "#f4d9a6", "#7a0f1f"] }, photos: ["img/products/temu-601105129812322.jpeg"], source: { label: "Temu", url: "https://www.temu.com/at-en/100-silk-mens-necktie-scarf-red-circular-geometric-pattern-reversible-design-fashionable-and-classic-elegant-and--suitable-for--for-business-and-casual-occasions-perfectly-showcasing-gentleman-style-gift-box-packaging-g-601105129812322.html" } },
  { sku: "TDD-402", slug: "vintage-cravat", name: "Vintage-style cravat scarf", cat: "scarves", price: 19, colour: "Navy", bg: "#d9b08c",
    line: "Worn inside an open collar, it dresses up a jacket on days without a tie.", codes: ["smart"],
    facts: [["Material", "Polyester"], ["Sold as", "One scarf"]], options: ["Paisley", "Geometric", "Floral"],
    art: { kind: "scarf", pat: "paisley", c: ["#1b2d63", "#e9b24a", "#8fa6dc"] }, photos: ["img/products/temu-601101236013567.jpg"], source: { label: "Temu", url: "https://www.temu.com/at-en/1pc-mens-vintage-inspired-polyester-scarf-elegant-neck-tie-for-formal-casual-wear-warm-stylish--only-multi-color-patterns-paisley-geometric-floral-formal--vintageinspired-design-polyester-fabric-scarves-for-neck-g-601101236013567.html" } },
  { sku: "TDD-501", slug: "frameless-glasses", name: "Frameless glasses", cat: "eyewear", price: 22, colour: "Clear", bg: "#a9dcc6",
    line: "Almost invisible lenses on a fine metal bridge. A style accessory, not prescription glasses.", codes: ["business", "smart"],
    facts: [["Style", "Frameless"], ["Lenses", "Non-prescription"], ["Fit", "Women and men"]],
    art: { kind: "glasses" }, photos: ["img/products/temu-607012440089319.jpeg"], source: { label: "Temu", url: "https://www.temu.com/at-en/1-lens-frameless-glasses-for-women-and-men-reduce-eye-fatigue-and-glare-from-computer-tv-phone-gaming-decorative-glasses-y2k-cheap-stylish-eyewear--suitable-for-gaming-rooms-and-offices-eyeglasses-g-607012440089319.html" } }
];

const CODES = [
  { id: "business", name: "Business attire", event: "a working lunch", means: "The normal office standard: a suit and tie, or an equally formal outfit.",
    wear: [["Suit", "Navy or charcoal, single-breasted"], ["Shirt", "White or pale blue"], ["Tie", "Quiet pattern or solid"], ["Shoes", "Polished dark leather"]] },
  { id: "lounge", name: "Lounge suit", event: "a National Day reception", means: "On diplomatic cards this is a dark suit and tie. “Informal” often means the same, not casual clothes.",
    wear: [["Suit", "Dark, matching jacket and trousers"], ["Shirt", "White, plain"], ["Tie", "Yes, with a pocket square"], ["Shoes", "Black lace-ups"]] },
  { id: "cocktail", name: "Cocktail", event: "an evening reception", means: "Smart evening clothes with a little more colour than the office.",
    wear: [["Suit", "Dark"], ["Shirt", "White or lightly patterned"], ["Tie", "Your most colourful, or silk at the collar"], ["Shoes", "Dark leather"]] },
  { id: "smart", name: "Smart casual", event: "a weekend garden party", means: "Tidy and relaxed. A jacket is safe, a tie is optional.",
    wear: [["Jacket", "Blazer or sports jacket"], ["Shirt", "Open collar"], ["Neck", "A cravat, or nothing"], ["Shoes", "Loafers or clean leather"]] },
  { id: "blacktie", name: "Black tie", event: "a gala dinner", means: "A dinner jacket with a black bow tie. A long tie is not a substitute. National dress is usually welcome too.",
    wear: [["Suit", "Dinner jacket, matching trousers"], ["Shirt", "White dress shirt"], ["Tie", "Black bow tie (ours arrive later)"], ["Watch", "Slim and plain"]] }
];
