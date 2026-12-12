import "./load-env";
import { db } from "./index";
import {
  authAccounts,
  authEvents,
  authSessions,
  batches,
  categories,
  freshnessWalks,
  inventoryEvents,
  orderEvents,
  orderItems,
  orders,
  orgs,
  products,
  staff,
  stockAuditItems,
  stockAudits,
  storeProducts,
  stores,
  supportRequests,
  type OrderStatus,
  type StockState,
} from "./schema";
import { publicOrderId } from "../lib/utils";
import { getDemoAccounts } from "../lib/auth/demo";
import { hashPin } from "../lib/auth/pin";

const NOW = Date.now();
const hoursAgo = (hours: number) => new Date(NOW - hours * 3_600_000);
const daysAfter = (date: Date, days: number) =>
  new Date(date.getTime() + days * 86_400_000);

function ean13(sequence: number): string {
  const base = `890${String(1_000_000_000 + sequence).slice(0, 10)}`;
  const digits = base.split("").map(Number);
  const sum = digits.reduce(
    (total, digit, index) => total + digit * (index % 2 === 0 ? 1 : 3),
    0,
  );
  const check = (10 - (sum % 10)) % 10;
  return `${base}${check}`;
}

type SeedProduct = {
  name: string;
  slug: string;
  unit: string;
  emoji: string;
  price: number;
  mrp?: number;
  aisle: string;
  shelf: string;
  description?: string;
  state?: StockState;
  qty?: number;
  ripeness?: string;
  condition?: string;
  batchReceivedHoursAgo?: number;
  batchExpiryDays?: number;
};

type SeedCategory = {
  slug: string;
  name: string;
  emoji: string;
  tint: string;
  isFresh: boolean;
  ttlHours: number;
  checkedHoursAgo: number;
  checkedBy: string;
  walkNote: string;
};

const categorySeed: SeedCategory[] = [
  {
    slug: "fruits-vegetables",
    name: "Fruits & Vegetables",
    emoji: "🥬",
    tint: "green",
    isFresh: true,
    ttlHours: 12,
    checkedHoursAgo: 1.4,
    checkedBy: "Ravi K.",
    walkNote: "Morning produce walk. Leafy greens crisp, tomatoes firm.",
  },
  {
    slug: "dairy-eggs",
    name: "Dairy & Eggs",
    emoji: "🥛",
    tint: "sky",
    isFresh: true,
    ttlHours: 24,
    checkedHoursAgo: 0.9,
    checkedBy: "Meera N.",
    walkNote: "Cold chain intact. Milk crates rotated with today's stock.",
  },
  {
    slug: "bakery",
    name: "Bakery",
    emoji: "🥖",
    tint: "amber",
    isFresh: true,
    ttlHours: 24,
    checkedHoursAgo: 2.8,
    checkedBy: "Ravi K.",
    walkNote: "Morning bake on shelf. Croissants from the 7 AM batch.",
  },
  {
    slug: "meat-seafood",
    name: "Meat & Seafood",
    emoji: "🐟",
    tint: "rose",
    isFresh: true,
    ttlHours: 8,
    checkedHoursAgo: 0.7,
    checkedBy: "Arjun R.",
    walkNote: "Fresh arrivals on ice. Temperature log signed off.",
  },
  {
    slug: "pantry-staples",
    name: "Pantry & Staples",
    emoji: "🫘",
    tint: "sand",
    isFresh: false,
    ttlHours: 72,
    checkedHoursAgo: 20,
    checkedBy: "Arjun R.",
    walkNote: "Aisle faced and gaps filled from back stock.",
  },
  {
    slug: "snacks-drinks",
    name: "Snacks & Drinks",
    emoji: "🥤",
    tint: "violet",
    isFresh: false,
    ttlHours: 72,
    checkedHoursAgo: 81,
    checkedBy: "Meera N.",
    walkNote: "Last full walk before the weekend rush.",
  },
  {
    slug: "home-cleaning",
    name: "Home & Cleaning",
    emoji: "🧼",
    tint: "slate",
    isFresh: false,
    ttlHours: 96,
    checkedHoursAgo: 112,
    checkedBy: "Arjun R.",
    walkNote: "Monthly aisle count. Recheck after the next delivery.",
  },
  {
    slug: "personal-care",
    name: "Personal Care",
    emoji: "🧴",
    tint: "teal",
    isFresh: false,
    ttlHours: 96,
    checkedHoursAgo: 50,
    checkedBy: "Meera N.",
    walkNote: "Facing done. Shampoo shelf restocked.",
  },
];

const productSeed: Record<string, SeedProduct[]> = {
  "fruits-vegetables": [
    {
      name: "Tomatoes",
      slug: "tomatoes",
      unit: "500 g",
      emoji: "🍅",
      price: 24,
      aisle: "A1",
      shelf: "1",
      description:
        "Firm, deep-red hybrid tomatoes from the morning mandi run. Good for curries and salads.",
      ripeness: "ripe",
      batchReceivedHoursAgo: 5,
      batchExpiryDays: 3,
    },
    {
      name: "Onions",
      slug: "onions",
      unit: "1 kg",
      emoji: "🧅",
      price: 38,
      aisle: "A1",
      shelf: "2",
      description: "Everyday red onions, hand-sorted for firmness.",
    },
    {
      name: "Potatoes",
      slug: "potatoes",
      unit: "1 kg",
      emoji: "🥔",
      price: 32,
      aisle: "A1",
      shelf: "2",
      description: "Smooth-skinned potatoes that hold their shape.",
    },
    {
      name: "Baby Spinach",
      slug: "baby-spinach",
      unit: "250 g",
      emoji: "🥬",
      price: 28,
      aisle: "A1",
      shelf: "3",
      description: "Tender baby spinach, cut this morning. Best used in 2 days.",
      state: "low",
      qty: 2,
      ripeness: "ripe",
      batchReceivedHoursAgo: 4,
      batchExpiryDays: 2,
    },
    {
      name: "Coriander",
      slug: "coriander",
      unit: "1 bunch",
      emoji: "🌿",
      price: 15,
      aisle: "A1",
      shelf: "3",
      description: "Fragrant coriander with roots on, for fresh chutney.",
      batchReceivedHoursAgo: 5,
      batchExpiryDays: 2,
    },
    {
      name: "Robusta Bananas",
      slug: "bananas",
      unit: "6 pcs",
      emoji: "🍌",
      price: 42,
      aisle: "A2",
      shelf: "1",
      description: "Sweet Robusta bananas. Ripening on the shelf, ready in a day.",
      ripeness: "ripening",
      batchReceivedHoursAgo: 8,
      batchExpiryDays: 4,
    },
    {
      name: "Alphonso Mangoes",
      slug: "alphonso-mangoes",
      unit: "1 kg",
      emoji: "🥭",
      price: 349,
      mrp: 399,
      aisle: "A2",
      shelf: "1",
      description: "Ratnagiri Alphonso, aromatic and ripe. A short-season treat.",
      state: "low",
      qty: 3,
      ripeness: "ripe",
      batchReceivedHoursAgo: 6,
      batchExpiryDays: 3,
    },
    {
      name: "Green Capsicum",
      slug: "green-capsicum",
      unit: "250 g",
      emoji: "🫑",
      price: 22,
      aisle: "A1",
      shelf: "4",
      description: "Crisp capsicum, thick-walled and glossy.",
      ripeness: "ripe",
      batchReceivedHoursAgo: 5,
      batchExpiryDays: 4,
    },
    {
      name: "Cucumber",
      slug: "cucumber",
      unit: "500 g",
      emoji: "🥒",
      price: 18,
      aisle: "A1",
      shelf: "4",
      description: "Cool, seedless-style cucumbers for salads and raita.",
      batchReceivedHoursAgo: 5,
      batchExpiryDays: 3,
    },
    {
      name: "Lemons",
      slug: "lemons",
      unit: "4 pcs",
      emoji: "🍋",
      price: 20,
      aisle: "A2",
      shelf: "2",
      description: "Juicy lemons with thin skins.",
      batchReceivedHoursAgo: 7,
      batchExpiryDays: 6,
    },
    {
      name: "Shimla Apples",
      slug: "shimla-apples",
      unit: "4 pcs",
      emoji: "🍎",
      price: 149,
      aisle: "A2",
      shelf: "2",
      description: "Crisp Shimla apples, graded for size and colour.",
      state: "low",
      qty: 2,
      ripeness: "ripe",
      batchReceivedHoursAgo: 12,
      batchExpiryDays: 8,
    },
    {
      name: "Pomegranate",
      slug: "pomegranate",
      unit: "2 pcs",
      emoji: "🍎",
      price: 89,
      aisle: "A2",
      shelf: "3",
      description: "Deep-red pomegranates, heavy for their size.",
      ripeness: "ripe",
      batchReceivedHoursAgo: 10,
      batchExpiryDays: 7,
    },
    {
      name: "Ginger",
      slug: "ginger",
      unit: "100 g",
      emoji: "🫚",
      price: 12,
      aisle: "A1",
      shelf: "5",
      description: "Plump ginger with a sharp, clean bite.",
      batchReceivedHoursAgo: 6,
      batchExpiryDays: 10,
    },
    {
      name: "Garlic",
      slug: "garlic",
      unit: "250 g",
      emoji: "🧄",
      price: 35,
      aisle: "A1",
      shelf: "5",
      description: "Tight, firm garlic bulbs.",
      batchReceivedHoursAgo: 6,
      batchExpiryDays: 14,
    },
    {
      name: "Carrots",
      slug: "carrots",
      unit: "500 g",
      emoji: "🥕",
      price: 30,
      aisle: "A1",
      shelf: "6",
      description: "Sweet, snappy carrots for sabzi and slaw.",
      batchReceivedHoursAgo: 5,
      batchExpiryDays: 6,
    },
    {
      name: "Broccoli",
      slug: "broccoli",
      unit: "1 pc",
      emoji: "🥦",
      price: 45,
      aisle: "A1",
      shelf: "6",
      description: "Compact broccoli florets, tight and deep green.",
      state: "out",
      qty: 0,
      ripeness: "ripe",
      batchReceivedHoursAgo: 26,
      batchExpiryDays: 3,
    },
  ],
  "dairy-eggs": [
    {
      name: "Amul Taaza Toned Milk",
      slug: "amul-taaza-milk",
      unit: "500 ml",
      emoji: "🥛",
      price: 27,
      aisle: "A3",
      shelf: "1",
      description: "Pasteurised toned milk. Best before date printed on the pack.",
      batchReceivedHoursAgo: 3,
      batchExpiryDays: 2,
    },
    {
      name: "Amul Butter",
      slug: "amul-butter",
      unit: "100 g",
      emoji: "🧈",
      price: 62,
      aisle: "A3",
      shelf: "2",
      description: "Salted table butter, cold-chain stored.",
    },
    {
      name: "Farm Eggs",
      slug: "farm-eggs",
      unit: "6 pcs",
      emoji: "🥚",
      price: 48,
      aisle: "A3",
      shelf: "3",
      description: "Free-range eggs, candled and date-stamped.",
      batchReceivedHoursAgo: 9,
      batchExpiryDays: 10,
    },
    {
      name: "Fresh Curd",
      slug: "fresh-curd",
      unit: "500 g",
      emoji: "🥣",
      price: 35,
      aisle: "A3",
      shelf: "3",
      description: "Thick set curd from this morning's batch.",
      state: "low",
      qty: 2,
      batchReceivedHoursAgo: 4,
      batchExpiryDays: 3,
    },
    {
      name: "Malai Paneer",
      slug: "malai-paneer",
      unit: "200 g",
      emoji: "🧀",
      price: 95,
      aisle: "A3",
      shelf: "4",
      description: "Soft, creamy paneer made today.",
      batchReceivedHoursAgo: 4,
      batchExpiryDays: 3,
    },
    {
      name: "Desi Ghee",
      slug: "desi-ghee",
      unit: "500 ml",
      emoji: "🫙",
      price: 329,
      mrp: 355,
      aisle: "A3",
      shelf: "5",
      description: "Slow-cooked cow ghee with a nutty aroma.",
    },
    {
      name: "Cheese Slices",
      slug: "cheese-slices",
      unit: "200 g",
      emoji: "🧀",
      price: 135,
      aisle: "A3",
      shelf: "5",
      description: "Processed cheese slices for sandwiches.",
      state: "out",
      qty: 0,
    },
  ],
  bakery: [
    {
      name: "Sourdough Loaf",
      slug: "sourdough-loaf",
      unit: "1 loaf",
      emoji: "🍞",
      price: 180,
      aisle: "B1",
      shelf: "1",
      description: "Naturally leavened, baked at 6:30 AM. Crackly crust, open crumb.",
      batchReceivedHoursAgo: 3,
      batchExpiryDays: 2,
    },
    {
      name: "Whole Wheat Bread",
      slug: "whole-wheat-bread",
      unit: "400 g",
      emoji: "🍞",
      price: 45,
      aisle: "B1",
      shelf: "2",
      description: "Soft whole wheat sandwich bread, no maida.",
      batchReceivedHoursAgo: 3,
      batchExpiryDays: 2,
    },
    {
      name: "Butter Croissants",
      slug: "butter-croissants",
      unit: "2 pcs",
      emoji: "🥐",
      price: 90,
      aisle: "B1",
      shelf: "2",
      description: "Flaky, all-butter croissants from the morning bake.",
      state: "low",
      qty: 2,
      batchReceivedHoursAgo: 3,
      batchExpiryDays: 1,
    },
    {
      name: "Multigrain Buns",
      slug: "multigrain-buns",
      unit: "4 pcs",
      emoji: "🥯",
      price: 40,
      aisle: "B1",
      shelf: "3",
      description: "Soft multigrain buns for burgers and breakfast.",
      batchReceivedHoursAgo: 3,
      batchExpiryDays: 2,
    },
    {
      name: "Chocolate Muffin",
      slug: "chocolate-muffin",
      unit: "1 pc",
      emoji: "🧁",
      price: 55,
      aisle: "B1",
      shelf: "3",
      description: "Double chocolate muffin with a fudgy centre.",
      batchReceivedHoursAgo: 26,
      batchExpiryDays: 2,
    },
  ],
  "meat-seafood": [
    {
      name: "Chicken Breast",
      slug: "chicken-breast",
      unit: "500 g",
      emoji: "🍗",
      price: 220,
      aisle: "B2",
      shelf: "1",
      description: "Skinless breast fillets, cut fresh today. Kept at 0–4°C.",
      condition: "fresh",
      batchReceivedHoursAgo: 3,
      batchExpiryDays: 1,
    },
    {
      name: "Mutton Curry Cut",
      slug: "mutton-curry-cut",
      unit: "500 g",
      emoji: "🥩",
      price: 420,
      aisle: "B2",
      shelf: "2",
      description: "Bone-in curry cut, trimmed and weighed in-store.",
      state: "low",
      qty: 2,
      batchReceivedHoursAgo: 4,
      batchExpiryDays: 1,
    },
    {
      name: "Rohu Fish",
      slug: "rohu-fish",
      unit: "500 g",
      emoji: "🐟",
      price: 180,
      aisle: "B2",
      shelf: "3",
      description: "Freshwater rohu, cleaned and cut on request.",
      batchReceivedHoursAgo: 2,
      batchExpiryDays: 1,
    },
    {
      name: "Tiger Prawns",
      slug: "tiger-prawns",
      unit: "250 g",
      emoji: "🦐",
      price: 260,
      aisle: "B2",
      shelf: "3",
      description: "Medium tiger prawns, deveined on request.",
      state: "out",
      qty: 0,
    },
  ],
  "pantry-staples": [
    {
      name: "Basmati Rice",
      slug: "basmati-rice",
      unit: "1 kg",
      emoji: "🍚",
      price: 165,
      mrp: 185,
      aisle: "C1",
      shelf: "1",
      description: "Aged long-grain basmati. Fluffy every time.",
    },
    {
      name: "Toor Dal",
      slug: "toor-dal",
      unit: "1 kg",
      emoji: "🫘",
      price: 160,
      aisle: "C1",
      shelf: "2",
      description: "Unpolished toor dal, quick-cooking and sweet.",
    },
    {
      name: "Aashirvaad Atta",
      slug: "aashirvaad-atta",
      unit: "5 kg",
      emoji: "🌾",
      price: 275,
      mrp: 310,
      aisle: "C1",
      shelf: "3",
      description: "Whole wheat atta for soft rotis.",
    },
    {
      name: "Sunflower Oil",
      slug: "sunflower-oil",
      unit: "1 L",
      emoji: "🫗",
      price: 140,
      mrp: 160,
      aisle: "C1",
      shelf: "4",
      description: "Refined sunflower oil for everyday cooking.",
    },
    {
      name: "Sugar",
      slug: "sugar",
      unit: "1 kg",
      emoji: "🍬",
      price: 48,
      aisle: "C1",
      shelf: "5",
      description: "Fine-grain white sugar.",
    },
    {
      name: "Tata Salt",
      slug: "tata-salt",
      unit: "1 kg",
      emoji: "🧂",
      price: 28,
      aisle: "C1",
      shelf: "5",
      description: "Iodised table salt.",
    },
    {
      name: "Filter Coffee",
      slug: "filter-coffee",
      unit: "250 g",
      emoji: "☕",
      price: 185,
      aisle: "C1",
      shelf: "6",
      description: "80:20 coffee-chicory blend, roasted in Bengaluru.",
    },
    {
      name: "Tea Leaves",
      slug: "tea-leaves",
      unit: "250 g",
      emoji: "🍵",
      price: 120,
      aisle: "C2",
      shelf: "1",
      description: "Assam CTC leaves for a strong morning cup.",
    },
  ],
  "snacks-drinks": [
    {
      name: "Potato Chips",
      slug: "potato-chips",
      unit: "52 g",
      emoji: "🍟",
      price: 20,
      aisle: "C2",
      shelf: "2",
      description: "Classic salted potato chips.",
    },
    {
      name: "Dark Chocolate",
      slug: "dark-chocolate",
      unit: "80 g",
      emoji: "🍫",
      price: 120,
      mrp: 140,
      aisle: "C2",
      shelf: "3",
      description: "55% cocoa dark chocolate, single origin.",
    },
    {
      name: "Sparkling Water",
      slug: "sparkling-water",
      unit: "500 ml",
      emoji: "🥤",
      price: 60,
      aisle: "C2",
      shelf: "4",
      description: "Lightly carbonated water with a twist of lime.",
    },
    {
      name: "Orange Juice",
      slug: "orange-juice",
      unit: "1 L",
      emoji: "🧃",
      price: 110,
      aisle: "C2",
      shelf: "4",
      description: "Not-from-concentrate orange juice. Keep chilled.",
    },
    {
      name: "Instant Noodles",
      slug: "instant-noodles",
      unit: "4 pack",
      emoji: "🍜",
      price: 56,
      aisle: "C2",
      shelf: "5",
      description: "Masala instant noodles, family pack.",
    },
    {
      name: "Roasted Makhana",
      slug: "roasted-makhana",
      unit: "100 g",
      emoji: "🍿",
      price: 95,
      aisle: "C2",
      shelf: "5",
      description: "Foxnuts roasted in ghee with pink salt.",
    },
  ],
  "home-cleaning": [
    {
      name: "Dishwash Liquid",
      slug: "dishwash-liquid",
      unit: "750 ml",
      emoji: "🧴",
      price: 115,
      aisle: "D1",
      shelf: "1",
      description: "Lemon-scented dishwash gel, tough on grease.",
    },
    {
      name: "Laundry Detergent",
      slug: "laundry-detergent",
      unit: "1 kg",
      emoji: "🧺",
      price: 210,
      mrp: 240,
      aisle: "D1",
      shelf: "2",
      description: "Front-load friendly detergent powder.",
    },
    {
      name: "Floor Cleaner",
      slug: "floor-cleaner",
      unit: "1 L",
      emoji: "🧽",
      price: 99,
      aisle: "D1",
      shelf: "3",
      description: "Disinfectant floor cleaner, floral.",
    },
    {
      name: "Garbage Bags",
      slug: "garbage-bags",
      unit: "30 pcs",
      emoji: "🗑️",
      price: 85,
      aisle: "D1",
      shelf: "4",
      description: "Medium bin liners with tie handles.",
      state: "out",
      qty: 0,
    },
  ],
  "personal-care": [
    {
      name: "Toothpaste",
      slug: "toothpaste",
      unit: "150 g",
      emoji: "🪥",
      price: 95,
      aisle: "D2",
      shelf: "1",
      description: "Fluoride toothpaste for daily protection.",
    },
    {
      name: "Bath Soap",
      slug: "bath-soap",
      unit: "3 pcs",
      emoji: "🧼",
      price: 105,
      mrp: 120,
      aisle: "D2",
      shelf: "2",
      description: "Moisturising bath bars with glycerine.",
    },
    {
      name: "Shampoo",
      slug: "shampoo",
      unit: "340 ml",
      emoji: "🧴",
      price: 240,
      mrp: 275,
      aisle: "D2",
      shelf: "3",
      description: "Gentle daily shampoo for normal hair.",
    },
    {
      name: "Hand Wash",
      slug: "hand-wash",
      unit: "500 ml",
      emoji: "🧴",
      price: 99,
      aisle: "D2",
      shelf: "4",
      description: "Antibacterial hand wash with aloe vera.",
    },
  ],
};

async function main() {
  const url = process.env.DATABASE_URL ?? "";
  const isLocal =
    url.includes("127.0.0.1") || url.includes("localhost") || url.includes("0.0.0.0");
  if (!isLocal && process.env.KARTBUDDY_SEED_FORCE !== "true") {
    throw new Error(
      "Refusing to reset a non-local database. Re-run with KARTBUDDY_SEED_FORCE=true after confirming this is the intended environment.",
    );
  }

  console.log("Resetting Kartbuddy demo data…");

  await db.delete(stockAuditItems);
  await db.delete(stockAudits);
  await db.delete(supportRequests);
  await db.delete(orderEvents);
  await db.delete(orderItems);
  await db.delete(orders);
  await db.delete(batches);
  await db.delete(freshnessWalks);
  await db.delete(inventoryEvents);
  await db.delete(storeProducts);
  await db.delete(products);
  await db.delete(categories);
  await db.delete(authEvents);
  await db.delete(authSessions);
  await db.delete(authAccounts);
  await db.delete(staff);
  await db.delete(stores);
  await db.delete(orgs);

  const [org] = await db
    .insert(orgs)
    .values({
      name: "Kartbuddy Retail",
      plan: "pilot",
      subscriptionStatus: "trial",
      contactName: "Ravi Kumar",
      contactEmail: "ravi@freshmart.example",
      contactPhone: "+91 98450 11021",
      seatsLimit: 12,
      notes: "Founding pilot · Koramangala, Bengaluru",
    })
    .returning();

  const [store] = await db
    .insert(stores)
    .values({
      orgId: org.id,
      name: "FreshMart",
      slug: "freshmart-koramangala",
      addressLine: "80 Feet Road, 4th Block",
      locality: "Koramangala",
      city: "Bengaluru",
      pincode: "560034",
      lat: 12.9352,
      lng: 77.6245,
      phone: "+91 80 4123 8890",
      opensAt: "08:00",
      closesAt: "22:00",
      deliveryRadiusKm: 4,
      pickupSlotCapacity: 8,
    })
    .returning();

  const insertedStaff = await db
    .insert(staff)
    .values([
      {
        storeId: store.id,
        name: "Ravi Kumar",
        role: "owner",
        phone: "+91 98450 11021",
      },
      {
        storeId: store.id,
        name: "Meera Nair",
        role: "manager",
        phone: "+91 98450 11022",
      },
      {
        storeId: store.id,
        name: "Arjun Rao",
        role: "stock_associate",
        phone: "+91 98450 11023",
      },
      {
        storeId: store.id,
        name: "Fatima Sheikh",
        role: "picker",
        phone: "+91 98450 11024",
      },
    ])
    .returning();

  const staffByName = new Map(
    insertedStaff.map((member) => [member.name, member]),
  );

  await db.insert(authAccounts).values(
    getDemoAccounts().map((account) => {
      const member = account.staffName
        ? staffByName.get(account.staffName)
        : undefined;
      return {
        kind:
          account.role === "super_admin"
            ? ("platform" as const)
            : ("staff" as const),
        staffId: member?.id ?? null,
        orgId: member ? org.id : null,
        storeId: member ? store.id : null,
        name: account.name,
        phone: member?.phone ?? null,
        role: account.role,
        pinHash: hashPin(account.pin),
        isActive: true,
      };
    }),
  );

  const insertedCategories = await db
    .insert(categories)
    .values(
      categorySeed.map((category, index) => ({
        slug: category.slug,
        name: category.name,
        emoji: category.emoji,
        tint: category.tint,
        sortOrder: index + 1,
        isFresh: category.isFresh,
        ttlHours: category.ttlHours,
      })),
    )
    .returning();

  const categoryBySlug = new Map(
    insertedCategories.map((category) => [category.slug, category]),
  );

  let barcodeSequence = 0;
  const productRows = Object.entries(productSeed).flatMap(
    ([categorySlug, items]) => {
      const category = categoryBySlug.get(categorySlug);
      if (!category) throw new Error(`Missing category ${categorySlug}`);
      return items.map((item, index) => {
        barcodeSequence += 1;
        return {
          categoryId: category.id,
          name: item.name,
          slug: item.slug,
          unitLabel: item.unit,
          description:
            item.description ??
            `${item.name}, hand-picked from our ${category.name.toLowerCase()} aisle.`,
          emoji: item.emoji,
          sortOrder: index + 1,
          barcode: ean13(barcodeSequence),
        };
      });
    },
  );

  const insertedProducts = await db
    .insert(products)
    .values(productRows)
    .returning();

  const productBySlug = new Map(
    insertedProducts.map((product) => [product.slug, product]),
  );

  const storeProductRows = Object.entries(productSeed).flatMap(
    ([categorySlug, items]) => {
      const category = categoryBySlug.get(categorySlug);
      if (!category) throw new Error(`Missing category ${categorySlug}`);
      const checkedAt = hoursAgo(
        categorySeed.find((c) => c.slug === categorySlug)!.checkedHoursAgo,
      );

      return items.map((item) => {
        const product = productBySlug.get(item.slug);
        if (!product) throw new Error(`Missing product ${item.slug}`);
        return {
          storeId: store.id,
          productId: product.id,
          pricePaise: item.price * 100,
          mrpPaise: item.mrp ? item.mrp * 100 : null,
          stockState: item.state ?? "in",
          qtyEstimate:
            item.qty ??
            (item.state === "out" ? 0 : item.state === "low" ? 2 : 24),
          lowThreshold: 3,
          aisle: item.aisle,
          shelf: item.shelf,
          lastVerifiedAt: checkedAt,
          lastVerifiedBy:
            categorySeed.find((c) => c.slug === categorySlug)!.checkedBy,
          inventorySource: "manual",
          updatedAt: checkedAt,
        };
      });
    },
  );

  const insertedStoreProducts = await db
    .insert(storeProducts)
    .values(storeProductRows)
    .returning();

  const storeProductByProductId = new Map(
    insertedStoreProducts.map((row) => [row.productId, row]),
  );

  const batchRows = Object.entries(productSeed).flatMap(
    ([categorySlug, items]) => {
      const category = categorySeed.find((c) => c.slug === categorySlug)!;
      if (!category.isFresh) return [];

      return items
        .filter((item) => item.batchReceivedHoursAgo !== undefined)
        .map((item) => {
          const product = productBySlug.get(item.slug);
          const storeProduct = product
            ? storeProductByProductId.get(product.id)
            : undefined;
          if (!storeProduct) return null;
          const receivedAt = hoursAgo(item.batchReceivedHoursAgo!);
          return {
            storeProductId: storeProduct.id,
            qty: Math.max(storeProduct.qtyEstimate, 1),
            receivedAt,
            expiryAt: daysAfter(receivedAt, item.batchExpiryDays ?? 3),
            condition: item.condition ?? "fresh",
            ripeness: item.ripeness ?? null,
            photoUrl: null,
            note: "Logged at receiving",
          };
        })
        .filter((row): row is NonNullable<typeof row> => row !== null);
    },
  );

  await db.insert(batches).values(batchRows);

  await db.insert(freshnessWalks).values(
    categorySeed.map((category) => ({
      storeId: store.id,
      categoryId: categoryBySlug.get(category.slug)!.id,
      checkedBy: category.checkedBy,
      checkedAt: hoursAgo(category.checkedHoursAgo),
      note: category.walkNote,
      photoUrl: null,
    })),
  );

  const itemFor = (slug: string, quantity: number) => {
    const product = productBySlug.get(slug);
    const storeProduct = product
      ? storeProductByProductId.get(product.id)
      : undefined;
    if (!product || !storeProduct) throw new Error(`Missing ${slug}`);
    return {
      storeProductId: storeProduct.id,
      name: product.name,
      unitLabel: product.unitLabel,
      emoji: product.emoji,
      quantity,
      unitPricePaise: storeProduct.pricePaise,
      lineTotalPaise: storeProduct.pricePaise * quantity,
    };
  };

  const seedOrders: {
    publicId: string;
    customerName: string;
    customerPhone: string;
    status: OrderStatus;
    pickupSlot: string;
    note?: string;
    createdHoursAgo: number;
    items: ReturnType<typeof itemFor>[];
    statusNotes: { status: OrderStatus; hoursAgo: number; note?: string }[];
  }[] = [
    {
      publicId: "KB-8F2K1A",
      customerName: "Ananya Sharma",
      customerPhone: "+91 98450 22101",
      status: "picking",
      pickupSlot: "Today, 6 PM–8 PM",
      note: "Please keep the spinach separate.",
      createdHoursAgo: 0.6,
      items: [
        itemFor("tomatoes", 2),
        itemFor("amul-taaza-milk", 2),
        itemFor("sourdough-loaf", 1),
        itemFor("farm-eggs", 1),
      ],
      statusNotes: [
        { status: "placed", hoursAgo: 0.6, note: "Order placed" },
        { status: "accepted", hoursAgo: 0.5, note: "Accepted by Ravi" },
        { status: "picking", hoursAgo: 0.35, note: "Meera is picking" },
      ],
    },
    {
      publicId: "KB-3Q7M9P",
      customerName: "Vikram Menon",
      customerPhone: "+91 98450 22102",
      status: "ready",
      pickupSlot: "Today, 4 PM–6 PM",
      createdHoursAgo: 2.1,
      items: [
        itemFor("alphonso-mangoes", 1),
        itemFor("malai-paneer", 1),
        itemFor("butter-croissants", 2),
      ],
      statusNotes: [
        { status: "placed", hoursAgo: 2.1 },
        { status: "accepted", hoursAgo: 1.9 },
        { status: "picking", hoursAgo: 1.6 },
        { status: "packed", hoursAgo: 1.2 },
        { status: "ready", hoursAgo: 0.9, note: "Ready at the pickup counter" },
      ],
    },
    {
      publicId: "KB-5T2N8R",
      customerName: "Priya Iyer",
      customerPhone: "+91 98450 22103",
      status: "completed",
      pickupSlot: "Yesterday, 6 PM–8 PM",
      createdHoursAgo: 22,
      items: [
        itemFor("baby-spinach", 2),
        itemFor("farm-eggs", 2),
        itemFor("whole-wheat-bread", 1),
        itemFor("amul-butter", 1),
        itemFor("bananas", 1),
      ],
      statusNotes: [
        { status: "placed", hoursAgo: 22 },
        { status: "accepted", hoursAgo: 21.8 },
        { status: "picking", hoursAgo: 21.4 },
        { status: "packed", hoursAgo: 21 },
        { status: "ready", hoursAgo: 20.6 },
        { status: "completed", hoursAgo: 19.8, note: "Picked up" },
      ],
    },
  ];

  for (const seedOrder of seedOrders) {
    const subtotal = seedOrder.items.reduce(
      (sum, item) => sum + item.lineTotalPaise,
      0,
    );
    const createdAt = hoursAgo(seedOrder.createdHoursAgo);

    const [order] = await db
      .insert(orders)
      .values({
        publicId: seedOrder.publicId,
        storeId: store.id,
        customerName: seedOrder.customerName,
        customerPhone: seedOrder.customerPhone,
        mode: "pickup",
        status: seedOrder.status,
        pickupSlot: seedOrder.pickupSlot,
        note: seedOrder.note ?? null,
        subtotalPaise: subtotal,
        feePaise: 0,
        totalPaise: subtotal,
        paymentStatus: seedOrder.status === "completed" ? "paid" : "pending",
        paymentConfirmedAt:
          seedOrder.status === "completed" ? hoursAgo(19.9) : null,
        paymentConfirmedBy:
          seedOrder.status === "completed" ? "Ravi Kumar" : null,
        pickedUpAt:
          seedOrder.status === "completed" ? hoursAgo(19.8) : null,
        pickedUpBy: seedOrder.status === "completed" ? "Ravi Kumar" : null,
        createdAt,
        updatedAt: createdAt,
      })
      .returning();

    await db.insert(orderItems).values(
      seedOrder.items.map((item) => ({
        orderId: order.id,
        ...item,
        createdAt,
      })),
    );

    await db.insert(orderEvents).values(
      seedOrder.statusNotes.map((event) => ({
        orderId: order.id,
        status: event.status,
        note: event.note ?? null,
        actor: "Store team",
        createdAt: hoursAgo(event.hoursAgo),
      })),
    );
  }

  const [demoAudit] = await db
    .insert(stockAudits)
    .values({
      storeId: store.id,
      title: "Weekly trust audit · sample 10",
      status: "completed",
      sampleSize: 10,
      checkedCount: 10,
      correctCount: 9,
      createdBy: "Meera Nair",
      createdAt: hoursAgo(26),
      completedAt: hoursAgo(24.5),
    })
    .returning();

  await db.insert(stockAuditItems).values(
    insertedStoreProducts.slice(0, 10).map((row, index) => ({
      auditId: demoAudit.id,
      storeProductId: row.id,
      expectedState: row.stockState,
      observedState: index === 3 ? "low" : row.stockState,
      isCorrect: index !== 3,
      note: index === 3 ? "Two packs left on shelf" : null,
      checkedBy: "Meera Nair",
      checkedAt: hoursAgo(24.5),
    })),
  );

  await db.insert(supportRequests).values({
    orgId: org.id,
    storeId: store.id,
    subject: "Pickup slot capacity for weekends",
    body: "Saturday evening slots are filling faster than expected. Can we raise capacity for the 6–8 PM window during the pilot?",
    priority: "normal",
    status: "open",
    createdBy: "Ravi Kumar",
    createdAt: hoursAgo(5),
    updatedAt: hoursAgo(5),
  });

  console.log(
    `Seeded ${insertedProducts.length} products across ${insertedCategories.length} categories for ${store.name}.`,
  );
  console.log(
    `Demo pickup order: ${seedOrders[0].publicId} (ready for the staff queue).`,
  );
  console.log(`New order IDs use the ${publicOrderId().slice(0, 3)} prefix.`);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
