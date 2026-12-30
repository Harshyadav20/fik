/**
 * Current wording and photos for the six starter initiatives. New installations are seeded with it.
 * Databases seeded earlier keep their rows: the original text is swapped for the current text when it
 * is shown, and anything an admin has edited is left exactly as they wrote it.
 */
type Swap = readonly [original: string, current: string];
type Copy = { title: Swap; summary: Swap; description: Swap; imageUrl: Swap };

const photo = (original: string, current: string): Swap => [`/images/${original}.jpg`, `/images/v3/${current}.jpg`];

export const INITIATIVES: Record<string, Copy> = {
  "blood-donation-camp": {
    title: ["Blood Donation Camp", "Blood donation"],
    summary: ["Camps where neighbours give blood safely, run with qualified medical partners.", "Donate blood or help run a camp, with qualified medical partners in charge of every donation."],
    description: ["Blood cannot be manufactured.", "Hospitals need blood every day, and it can only come from donors. Most blood components can be stored for days or weeks, so a steady flow of donations matters more than a single large camp.\n\nWe arrange the venue, registration, volunteers and refreshments. A licensed blood bank or hospital carries out all screening, collection and storage. You will find its name on the event page."],
    imageUrl: photo("blood-donation", "blood-donation"),
  },
  "beach-clean-up": {
    title: ["Beach Clean-up", "Coastal clean-ups"],
    summary: ["Morning clean-ups along the shore, with every sack weighed and recorded.", "Join a team to clear plastic and other waste from a local beach, then see exactly how much you removed."],
    description: ["Most of what washes up on a beach", "Much of the litter on a beach arrives through streets, drains and rivers. Removing it protects marine life and keeps the shoreline safe for everyone who uses it.\n\nEach team covers a marked stretch, separates recyclable plastic from other waste and weighs what it collects. The recyclables are sent for processing and the weight is added to our public record."],
    imageUrl: photo("beach-cleanup", "coastal-cleanup"),
  },
  "plastic-collection": {
    title: ["Plastic Collection NGO", "Plastic recycling"],
    summary: ["Household plastic collected, sorted by type and sent for recycling.", "Bring clean plastic from home. We sort it by type, weigh it and send it for recycling."],
    description: ["Plastic is recyclable only when it is clean and sorted.", "Clean, sorted plastic has a good chance of being recycled. Plastic mixed with food waste usually ends up in landfill, so the most useful step happens in your kitchen.\n\nBring rinsed, dry plastic to a collection drive or centre. We separate it by type, record the weight and pass it on to recyclers. We also record how much leaves us, so you can see what was actually sent for recycling."],
    imageUrl: photo("plastic-collection", "plastic-recycling"),
  },
  "old-clothes-recycling": {
    title: ["Old Clothes Recycling NGO", "Clothing drives"],
    summary: ["Wearable clothes find new owners. Worn-out fabric is sent for textile recycling.", "Pass on clothes in good condition and send worn-out fabric for textile recycling."],
    description: ["A shirt that no longer fits you", "Clothes in good condition can go straight to someone who needs them. Fabric that is too worn to wear can still be turned into cleaning cloths, filling or recycled fibre.\n\nRegister your donation online, then drop it off at a collection centre. We sort each batch by condition and record how many pieces were reused and how many were recycled."],
    imageUrl: photo("clothes-recycling", "clothing-drive"),
  },
  "free-tree-distribution": {
    title: ["Free Tree Distribution NGO", "Tree plantation"],
    summary: ["Free saplings for anyone ready to plant one and look after it.", "Collect a free sapling, plant it well and get practical advice for its first two summers."],
    description: ["Planting a sapling takes an afternoon.", "A young tree needs regular water and protection for its first two or three summers. That is why we match people with the number of saplings they can realistically look after.\n\nSaplings are free at our distribution events. We record each one collected, then follow up to learn how many were planted and how many survived."],
    imageUrl: photo("tree-distribution", "tree-plantation"),
  },
  "water-harvesting-training": {
    title: ["Water Harvesting Training NGO", "Rainwater harvesting"],
    summary: ["Practical workshops on catching, filtering and storing the rain that falls on your roof.", "Learn to collect, filter and store rainwater, and leave with a plan for your own building."],
    description: ["One millimetre of rain on one square metre of roof", "Every millimetre of rain that falls on one square metre of roof is about one litre of water. Over a monsoon, even a small roof can collect thousands of litres.\n\nOur workshops show households, schools and housing societies how to estimate what they can collect, choose a suitable system and maintain it. Participants who attend can receive a certificate."],
    imageUrl: photo("water-harvesting", "rainwater-harvesting"),
  },
};

const TITLES = new Map(Object.values(INITIATIVES).map((c) => c.title));

/** The name to show for an initiative, wherever only its stored title is at hand. */
export const initiativeName = (title: string) => TITLES.get(title) ?? title;

export function presentInitiative<T extends { slug: string; title: string; summary: string; description: string; imageUrl: string | null }>(row: T): T {
  const copy = INITIATIVES[row.slug];
  if (!copy) return row;
  const swap = <V extends string | null>(value: V, [original, current]: Swap) => (value?.startsWith(original) ? current : value) as V;
  return {
    ...row,
    title: initiativeName(row.title),
    summary: swap(row.summary, copy.summary),
    description: swap(row.description, copy.description),
    imageUrl: row.imageUrl === copy.imageUrl[0] ? copy.imageUrl[1] : row.imageUrl,
  };
}

const PHOTOS = new Map(Object.values(INITIATIVES).map((c) => c.imageUrl));
export const initiativePhoto = (url: string | null) => (url ? PHOTOS.get(url) ?? url : url);
