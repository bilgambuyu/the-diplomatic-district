// The whole catalogue lives here. Edit prices, names and text, then upload the file again.
// photos: file paths, first one is the main picture.
// facts:  only details you have confirmed with the supplier.
// maker / responsible: shown on the product page. Both are needed before selling in the EU.
const SAMPLE_DELIVERY = { standard: 4.9, express: 12.9, freeFrom: 80 };

const CATEGORIES = [
  { id: "ties", name: "Ties & sets", note: "Ties with matching squares" },
  { id: "squares", name: "Pocket squares", note: "One pack, eight looks" },
  { id: "watches", name: "Watches", note: "Automatic and quartz" },
  { id: "scarves", name: "Scarves", note: "Silk and patterned" },
  { id: "eyewear", name: "Glasses", note: "Light, frameless" }
];

const PRODUCTS = [
  { sku: "TDD-101", slug: "mint-tie-set", name: "Mint tie & pocket square set", cat: "ties", price: 24, colour: "Green",
    line: "A fresh, light set for daytime receptions and weddings.", codes: ["lounge", "cocktail"],
    facts: [["In the set", "Necktie and matching pocket square"], ["Colour", "Mint"]],
    photos: ["img/products/TDD-101.jpg"] },
  { sku: "TDD-102", slug: "blue-grey-tie-set", name: "Blue-grey jacquard tie & pocket square set", cat: "ties", price: 26, colour: "Grey",
    line: "Plain from a distance, a woven zigzag up close. The easiest set to wear to work.", codes: ["business", "lounge"],
    facts: [["In the set", "Necktie and matching pocket square"], ["Weave", "Jacquard"], ["Colour", "Blue-grey"]],
    photos: ["img/products/TDD-102.jpg"] },
  { sku: "TDD-103", slug: "green-dotted-tie-set", name: "Green dotted tie set with boutonniere", cat: "ties", price: 32, colour: "Green",
    line: "Tie, square and lapel flower that match, so the evening is one decision.", codes: ["lounge", "cocktail"],
    facts: [["In the set", "Necktie, pocket square and boutonniere"], ["Pattern", "Woven ground with small dots"]],
    photos: ["img/products/TDD-103.jpg"] },
  { sku: "TDD-104", slug: "burgundy-medallion-tie-set", name: "Burgundy medallion tie & pocket square set", cat: "ties", price: 28, colour: "Burgundy",
    line: "A vintage-style woven pattern with enough character for a dark suit.", codes: ["business", "smart"],
    facts: [["In the set", "Necktie and matching pocket square"], ["Tie width", "8 cm (3.15 in)"], ["Pattern", "Woven medallions"]],
    photos: ["img/products/TDD-104.jpg"] },
  { sku: "TDD-201", slug: "eight-pocket-squares", name: "Eight pocket squares", cat: "squares", price: 29, colour: "Mixed",
    line: "Eight squares in one pack. Leave one in each jacket and you are never caught without.", codes: ["business", "lounge", "cocktail"],
    facts: [["In the pack", "8 pocket squares"], ["Colours", "Assorted"]],
    photos: ["img/products/TDD-201.jpg"] },
  { sku: "TDD-301", slug: "calendar-automatic-watch", name: "Calendar automatic watch", cat: "watches", price: 129, colour: "White",
    line: "Day, week, month and year on one dial, kept running by the movement of your wrist.", codes: ["business", "lounge"],
    facts: [["Movement", "Automatic mechanical"], ["Displays", "Day, week, month and year"], ["Brand on dial", "Glenaw"], ["Strap", "Brown, leather look"], ["Battery", "None needed"]],
    photos: ["img/products/TDD-301.jpg"] },
  { sku: "TDD-302", slug: "two-tone-automatic-watch", name: "Two-tone dial automatic watch", cat: "watches", price: 119, colour: "Beige",
    line: "A vintage-look dial with clear numerals that are easy to read.", codes: ["business", "smart"],
    facts: [["Movement", "Automatic mechanical"], ["Strap", "Black, leather look in the photo"], ["Battery", "None needed"]],
    photos: ["img/products/TDD-302.jpg"] },
  { sku: "TDD-303", slug: "black-open-dial-watch", name: "Black open-dial automatic watch", cat: "watches", price: 89, colour: "Black",
    line: "A window in the dial shows the movement at work.", codes: ["business", "lounge", "blacktie"],
    facts: [["Movement", "Automatic mechanical"], ["Case", "4.1 cm wide"], ["Strap length", "24 cm"], ["Brand on dial", "Winner"], ["Battery", "None needed"]],
    photos: ["img/products/TDD-303.jpg"] },
  { sku: "TDD-304", slug: "skeleton-quartz-watch", name: "Skeleton quartz watch", cat: "watches", price: 69, colour: "Gold",
    line: "An open dial that shows the works from both sides, with luminous hands.", codes: ["smart", "cocktail"],
    facts: [["Movement", "Quartz"], ["Dial", "Double-sided skeleton"], ["Hands", "Luminous"], ["Brand on dial", "Louisifs"]],
    photos: ["img/products/TDD-304.jpg"] },
  { sku: "TDD-305", slug: "gold-skeleton-automatic-watch", name: "Gold skeleton automatic watch", cat: "watches", price: 109, colour: "Gold",
    line: "A gold-tone openwork dial on a black strap.", codes: ["business", "lounge", "smart"],
    facts: [["Movement", "Automatic mechanical"], ["Case", "Stainless steel"], ["Brand on dial", "Winner"], ["Battery", "None needed"]],
    photos: ["img/products/TDD-305.jpg"] },
  { sku: "TDD-401", slug: "red-silk-scarf", name: "Red geometric silk necktie scarf", cat: "scarves", price: 45, colour: "Red",
    line: "Circles on red, reversible, and already in a gift box.", codes: ["cocktail", "smart"],
    facts: [["Material", "Silk, to be confirmed"], ["Design", "Reversible, circular geometric pattern"], ["Packaging", "Gift box"]],
    photos: ["img/products/TDD-401.jpg"] },
  { sku: "TDD-402", slug: "copper-cravat", name: "Copper patterned cravat", cat: "scarves", price: 19, colour: "Copper",
    line: "Worn inside an open collar, it dresses up a jacket on days without a tie.", codes: ["smart"],
    facts: [["Material", "Polyester"], ["Sold as", "One scarf"]],
    photos: ["img/products/TDD-402.jpg"] },
  { sku: "TDD-501", slug: "frameless-glasses", name: "Frameless glasses", cat: "eyewear", price: 22, colour: "Clear",
    line: "Rimless lenses with gold-tone and tortoiseshell-look arms. A style accessory, not prescription glasses.", codes: ["business", "smart"],
    facts: [["Style", "Frameless"], ["Lenses", "Non-prescription"], ["Fit", "Women and men"]],
    photos: ["img/products/TDD-501.jpg"] }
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
    wear: [["Suit", "Dinner jacket, matching trousers"], ["Shirt", "White dress shirt"], ["Tie", "Black bow tie"], ["Watch", "Slim and plain"]] }
];
