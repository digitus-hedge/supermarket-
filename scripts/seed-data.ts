// Demo catalogue. Dates are offsets in days from the moment of seeding, so the
// demo always contains live, upcoming and expired offers.

export const locations = [
  {
    state: "Kerala",
    districts: [
      {
        name: "Ernakulam",
        regions: [
          { name: "Kochi City", areas: [["Edappally", 10.0261, 76.3083], ["Fort Kochi", 9.9658, 76.2421], ["Vyttila", 9.9673, 76.3185]] },
          { name: "Kochi East", areas: [["Kakkanad", 10.0159, 76.3419], ["Thrikkakara", 10.0344, 76.3289]] },
          { name: "Aluva", areas: [["Aluva Town", 10.1076, 76.3516], ["Kalamassery", 10.0531, 76.3154]] },
        ],
      },
      {
        name: "Kozhikode",
        regions: [{ name: "Kozhikode City", areas: [["Mavoor Road", 11.2588, 75.7804], ["Nadakkavu", 11.2711, 75.7755]] }],
      },
      {
        name: "Thiruvananthapuram",
        regions: [{ name: "Trivandrum City", areas: [["Kowdiar", 8.5241, 76.9614], ["Kazhakoottam", 8.5686, 76.8731]] }],
      },
    ],
  },
  {
    state: "Tamil Nadu",
    districts: [
      { name: "Coimbatore", regions: [{ name: "Coimbatore Central", areas: [["RS Puram", 11.0102, 76.9504]] }] },
    ],
  },
] as const;

export const DEFAULT_AREA = "Kakkanad";

type Offer = {
  name: string; image: string; category: string; was: number; now: number;
  type: "DAILY" | "WEEKLY" | "SPECIAL_DAY"; from: number; to: number;
  badge?: string; draft?: boolean; about: string;
};

const live = (
  type: Offer["type"], name: string, image: string, category: string,
  was: number, now: number, about: string, badge?: string,
): Offer => ({
  type, name, image, category, was, now, about, badge,
  from: type === "DAILY" ? 0 : -2,
  to: type === "DAILY" ? 1 : type === "WEEKLY" ? 5 : 9,
});

export const stores: {
  slug: string; name: string; type: "supermarket" | "hypermarket"; area: string;
  description: string; email: string; phone: string; address: string;
  subscription: "trial" | "active" | "past_due"; status?: "suspended"; offers: Offer[];
}[] = [
  {
    slug: "greenmart", name: "GreenMart Supermarket", type: "supermarket", area: "Kakkanad",
    description: "Your neighbourhood supermarket for farm-fresh produce, daily essentials and pantry staples, open every day from 7 am to 10 pm.",
    email: "hello@greenmart.example", phone: "+91 484 555 0101",
    address: "Infopark Expressway, Kakkanad, Kochi 682030", subscription: "active",
    offers: [
      live("DAILY", "Alphonso Mango, 1 kg", "mango", "fruits-vegetables", 240, 179, "Naturally ripened Alphonso mangoes, hand-sorted this morning.", "Fresh today"),
      live("DAILY", "Nendran Banana, 1 kg", "banana", "fruits-vegetables", 78, 59, "Firm Kerala Nendran, ideal for chips, steaming or eating ripe."),
      live("DAILY", "Country Tomato, 1 kg", "tomato", "fruits-vegetables", 48, 29, "Juicy local tomatoes delivered daily from Palakkad farms.", "Lowest price"),
      live("DAILY", "Farm Eggs, tray of 30", "eggs", "dairy-eggs", 225, 189, "Grade A farm eggs, checked and packed the same day."),
      live("WEEKLY", "Palakkadan Matta Rice, 5 kg", "rice", "staples", 345, 289, "Traditional red parboiled rice with a rich, nutty flavour.", "Family pack"),
      live("WEEKLY", "Cold-Pressed Coconut Oil, 1 L", "coconut", "staples", 310, 249, "Single-origin coconut oil, cold pressed with no additives."),
      live("WEEKLY", "Filter Coffee Powder, 500 g", "coffee", "snacks-beverages", 320, 255, "Medium roast Wayanad beans blended with 20% chicory."),
      live("WEEKLY", "Multigrain Bread, 400 g", "bread", "bakery", 60, 45, "Baked in store with oats, flax, sesame and sunflower seeds."),
      live("SPECIAL_DAY", "Celebration Plum Cake, 1 kg", "cake", "bakery", 650, 499, "Rich fruit cake matured for four weeks, in a gift-ready box.", "Festive pick"),
      live("SPECIAL_DAY", "Milk Chocolate Gift Pack, 300 g", "chocolate", "snacks-beverages", 420, 299, "Assorted milk chocolate bars wrapped for gifting."),
      live("SPECIAL_DAY", "Handmade Clay Diya, set of 6", "diya", "household", 180, 119, "Painted terracotta lamps from local artisans."),
      { type: "DAILY", name: "Royal Gala Apple, 1 kg", image: "apple", category: "fruits-vegetables", was: 260, now: 199, from: 2, to: 4, about: "Crisp, sweet apples arriving fresh this week." },
      { type: "WEEKLY", name: "Wild Forest Honey, 500 g", image: "honey", category: "staples", was: 480, now: 389, from: 4, to: 11, about: "Raw forest honey collected in Wayanad.", badge: "Coming soon" },
      { type: "WEEKLY", name: "Red Onion, 2 kg", image: "onion", category: "fruits-vegetables", was: 96, now: 64, from: -12, to: -5, about: "Nashik red onions in a value pack." },
      { type: "SPECIAL_DAY", name: "Butter Cookies Tin, 400 g", image: "cookies", category: "snacks-beverages", was: 350, now: 245, from: -20, to: -10, about: "Classic butter cookies in a keepsake tin." },
      { type: "WEEKLY", name: "Paneer Block, 500 g", image: "cheese", category: "dairy-eggs", was: 240, now: 205, from: -1, to: 6, draft: true, about: "Soft fresh paneer. Awaiting final price approval." },
    ],
  },
  {
    slug: "freshbasket", name: "FreshBasket Hypermarket", type: "hypermarket", area: "Edappally",
    description: "Everything under one roof: groceries, fresh fish and meat, home care and more, with free parking for shoppers.",
    email: "care@freshbasket.example", phone: "+91 484 555 0202",
    address: "NH 66 Bypass, Edappally, Kochi 682024", subscription: "active",
    offers: [
      live("DAILY", "Fresh Seer Fish, 500 g", "fish", "meat-seafood", 620, 499, "Cleaned and cut to order at the seafood counter.", "Catch of the day"),
      live("DAILY", "Seedless Grapes, 500 g", "grapes", "fruits-vegetables", 95, 69, "Sweet seedless grapes, chilled and ready to eat."),
      live("DAILY", "Ooty Carrot, 1 kg", "carrot", "fruits-vegetables", 84, 58, "Bright, crunchy hill-grown carrots."),
      live("DAILY", "Toned Milk, 1 L", "milk", "dairy-eggs", 62, 56, "Pasteurised toned milk, delivered at dawn."),
      live("WEEKLY", "Chicken Drumsticks, 1 kg", "chicken", "meat-seafood", 340, 265, "Tender skinless drumsticks, hygienically packed.", "Weekend special"),
      live("WEEKLY", "Tiger Prawns, 500 g", "prawns", "meat-seafood", 560, 439, "Deveined medium tiger prawns from Kochi harbour."),
      live("WEEKLY", "Mixed Fruit Juice, 1 L x 2", "juice", "snacks-beverages", 240, 159, "No added sugar. Two family-size cartons.", "2-pack saver"),
      live("WEEKLY", "Soft Bath Tissue, 12 rolls", "tissue", "household", 520, 349, "Three-ply, quick-dissolving rolls."),
      live("SPECIAL_DAY", "Assorted Butter Cookies, 500 g", "cookies", "snacks-beverages", 399, 279, "Four varieties in one festive tin."),
      live("SPECIAL_DAY", "Premium Fruit Cake, 750 g", "cake", "bakery", 560, 420, "Loaded with cashew, raisin and candied orange.", "Limited batch"),
      { type: "WEEKLY", name: "Kiran Watermelon, each", image: "watermelon", category: "fruits-vegetables", was: 120, now: 79, from: 3, to: 9, about: "Sweet, dark-green Kiran melons, 2 to 3 kg each." },
      { type: "DAILY", name: "Broccoli, 500 g", image: "broccoli", category: "fruits-vegetables", was: 110, now: 75, from: -4, to: -2, about: "Tight green florets, field fresh." },
    ],
  },
  {
    slug: "spice-route", name: "Spice Route Supermarket", type: "supermarket", area: "Fort Kochi",
    description: "Heritage-quarter grocer known for spices, teas and local produce.",
    email: "shop@spiceroute.example", phone: "+91 484 555 0303",
    address: "Princess Street, Fort Kochi 682001", subscription: "trial",
    offers: [
      live("DAILY", "Vazhakulam Pineapple, each", "pineapple", "fruits-vegetables", 70, 49, "Naturally sweet, GI-tagged Vazhakulam pineapple."),
      live("WEEKLY", "Munnar Green Tea, 250 g", "tea", "snacks-beverages", 280, 209, "Whole-leaf high-range green tea.", "Estate fresh"),
      live("WEEKLY", "Peeled Garlic, 250 g", "garlic", "staples", 110, 82, "Ready-to-cook garlic cloves."),
      live("SPECIAL_DAY", "Raw Peanuts, 1 kg", "peanuts", "staples", 190, 145, "Bold-grade groundnuts for festive snacks."),
    ],
  },
  {
    slug: "periyar-daily", name: "Periyar Daily Mart", type: "supermarket", area: "Aluva Town",
    description: "Everyday value by the Periyar, from vegetables to home care.",
    email: "team@periyardaily.example", phone: "+91 484 555 0404",
    address: "Bank Junction, Aluva 683101", subscription: "active",
    offers: [
      live("DAILY", "Potato, 2 kg", "potato", "fruits-vegetables", 90, 62, "All-purpose table potatoes in a 2 kg bag."),
      live("WEEKLY", "Neem Bath Soap, pack of 4", "soap", "personal-care", 180, 125, "Gentle neem and aloe bars.", "Buy 3 get 1"),
      live("WEEKLY", "Salted Butter, 500 g", "butter", "dairy-eggs", 295, 262, "Creamy table butter made from fresh cream."),
    ],
  },
  {
    slug: "malabar-hyper", name: "Malabar Hyper", type: "hypermarket", area: "Mavoor Road",
    description: "Kozhikode's big-basket destination for groceries and home essentials.",
    email: "hello@malabarhyper.example", phone: "+91 495 555 0505",
    address: "Mavoor Road, Kozhikode 673004", subscription: "active",
    offers: [
      live("DAILY", "Tender Coconut, pack of 2", "coconut", "fruits-vegetables", 110, 79, "Chilled tender coconuts, trimmed to order."),
      live("WEEKLY", "Aloe Body Lotion, 400 ml", "lotion", "personal-care", 345, 239, "Light daily moisturiser with aloe vera."),
      live("SPECIAL_DAY", "Chocolate Assortment, 500 g", "chocolate", "snacks-beverages", 599, 429, "A sharing box of milk and dark chocolate.", "Gift ready"),
    ],
  },
  {
    slug: "capital-fresh", name: "Capital Fresh", type: "supermarket", area: "Kowdiar",
    description: "Curated fresh food and bakery in the heart of the capital.",
    email: "care@capitalfresh.example", phone: "+91 471 555 0606",
    address: "Kowdiar Avenue, Thiruvananthapuram 695003", subscription: "trial",
    offers: [
      live("DAILY", "Himachal Apple, 1 kg", "apple", "fruits-vegetables", 280, 219, "Orchard-fresh apples from Himachal."),
      live("WEEKLY", "Sourdough Loaf, 500 g", "bread", "bakery", 180, 139, "Slow-fermented and stone baked each morning."),
    ],
  },
  {
    // Shows the suspension rule: live offers exist but shoppers never see them.
    slug: "harbour-mart", name: "Harbour Mart", type: "supermarket", area: "Vyttila",
    description: "Suspended demo store. Its offers must not appear publicly.",
    email: "accounts@harbourmart.example", phone: "+91 484 555 0707",
    address: "Mobility Hub Road, Vyttila 682019", subscription: "past_due", status: "suspended",
    offers: [live("WEEKLY", "Basmati Rice, 5 kg (suspended store)", "rice", "staples", 720, 540, "Long-grain aged basmati.")],
  },
];
