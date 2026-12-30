import type { activities } from "../src/db/schema";
import { presentInitiative } from "../src/lib/initiatives";

type NewActivity = typeof activities.$inferInsert;

const ORIGINAL = [
  {
    slug: "blood-donation-camp",
    kind: "blood_donation",
    title: "Blood Donation Camp",
    summary: "Camps where neighbours give blood safely, run with qualified medical partners.",
    description:
      "Blood cannot be manufactured. Every unit a hospital uses was given by someone, and most components last only days or weeks, so donors are needed all year.\n\nWe organise the camp: the venue, the registration, the volunteers and the refreshments. Screening, collection and storage are always handled by a licensed blood bank or hospital, which is named on each event.",
    imageUrl: "/images/blood-donation.jpg",
    steps: [
      { title: "Register for a camp", body: "Pick an upcoming camp and register as a donor, or as a volunteer to help run it." },
      { title: "Health check on arrival", body: "The medical team checks your haemoglobin, blood pressure, weight and recent health history." },
      { title: "Donate", body: "Collection usually takes around ten minutes. The whole visit takes under an hour." },
      { title: "Rest and refresh", body: "Stay seated for 10 to 15 minutes and have something to eat and drink before leaving." },
    ],
    guidance: [
      { title: "Who can usually donate", body: "Healthy adults aged 18 to 65 who meet the blood bank's weight and haemoglobin requirements. The medical team makes the final decision on the day." },
      { title: "Before you come", body: "Sleep well, eat a proper meal and drink plenty of water. Bring a photo ID and a list of any medicines you take." },
      { title: "When to wait", body: "Postpone if you have a fever or infection, or have recently had surgery, a tattoo or a vaccination. Ask the medical team if you are unsure." },
      { title: "Afterwards", body: "Drink extra fluids, and avoid heavy lifting and hard exercise for the rest of the day." },
    ],
  },
  {
    slug: "beach-clean-up",
    kind: "beach_cleanup",
    title: "Beach Clean-up",
    summary: "Morning clean-ups along the shore, with every sack weighed and recorded.",
    description:
      "Most of what washes up on a beach started its journey on a street or in a drain. Clearing it protects marine life, and seeing it up close changes how people use plastic.\n\nTeams work a marked stretch of shoreline, separate recyclables from mixed waste and weigh what they collect. The weight goes into our records and the recyclables go on for processing.",
    imageUrl: "/images/beach-cleanup.jpg",
    steps: [
      { title: "Choose a clean-up", body: "Each event lists the meeting point, start time and number of places." },
      { title: "Meet and team up", body: "Coordinators give a short safety briefing and hand out gloves and sacks." },
      { title: "Collect and separate", body: "Recyclable plastic goes in one sack, everything else in another." },
      { title: "Weigh and record", body: "Sacks are weighed at the end so the total for the day is a real figure." },
    ],
    guidance: [
      { title: "What to bring", body: "Closed shoes, a hat, sunscreen and a refillable water bottle." },
      { title: "Stay safe", body: "Do not touch glass, needles or chemical containers. Mark the spot and call a coordinator." },
      { title: "Respect the shore", body: "Leave shells, plants and nesting areas as they are. Watch the tide and stay with your team." },
    ],
  },
  {
    slug: "plastic-collection",
    kind: "plastic_collection",
    title: "Plastic Collection NGO",
    summary: "Household plastic collected, sorted by type and sent for recycling.",
    description:
      "Plastic is recyclable only when it is clean and sorted. Mixed with food waste, it goes to landfill or gets burned.\n\nWe run collection drives and collection centres that take clean household plastic. It is segregated by type, weighed in kilograms and passed on for recycling. We record both what comes in and what goes out, so progress is easy to follow.",
    imageUrl: "/images/plastic-collection.jpg",
    steps: [
      { title: "Rinse and dry", body: "A quick rinse is enough. Dry plastic does not smell and is far easier to recycle." },
      { title: "Sort at home", body: "Keep bottles, hard plastic and thin film in separate bags if you can." },
      { title: "Drop off or join a drive", body: "Bring it to a collection centre or a collection event near you." },
      { title: "Weighed and recycled", body: "We log the weight and type, then record what leaves for recycling." },
    ],
    guidance: [
      { title: "PET bottles", body: "Water and soft drink bottles, usually marked 1. Crush them and keep the caps on." },
      { title: "Hard plastic", body: "Shampoo bottles, buckets, tubs and containers, usually marked 2 or 5." },
      { title: "Film and packets", body: "Milk pouches and carry bags, usually marked 4. Cut open, rinse and dry." },
      { title: "What we cannot take", body: "Medical waste, chemical or pesticide containers, and plastic with food still in it." },
    ],
  },
  {
    slug: "old-clothes-recycling",
    kind: "clothes_recycling",
    title: "Old Clothes Recycling NGO",
    summary: "Wearable clothes find new owners. Worn-out fabric is sent for textile recycling.",
    description:
      "A shirt that no longer fits you may be exactly what someone else needs. One that is worn through can still become wiping cloth, stuffing or recycled fibre.\n\nRegister your clothes online and drop them at a collection centre. We sort every batch into reusable and recyclable, pass wearable clothes on for reuse and record how much went each way.",
    imageUrl: "/images/clothes-recycling.jpg",
    steps: [
      { title: "Register your donation", body: "Tell us what you have and roughly how many pieces, using the form on this page." },
      { title: "Drop it off", body: "Bring the clothes, washed and packed, to the centre you chose." },
      { title: "Sorted by condition", body: "Each batch is categorised, then separated into clothes to wear again and fabric to recycle." },
      { title: "Reused or recycled", body: "Wearable clothes are distributed. The rest goes to textile recycling." },
    ],
    guidance: [
      { title: "Good for reuse", body: "Clean clothes with working zips and buttons and no large stains or tears. Children's and winter wear are especially useful." },
      { title: "Good for recycling", body: "Faded, torn or single items, old bedsheets and towels, as long as they are clean and dry." },
      { title: "Please leave out", body: "Damp or mouldy fabric, used undergarments, and anything soiled with oil or chemicals." },
    ],
  },
  {
    slug: "free-tree-distribution",
    kind: "tree_distribution",
    title: "Free Tree Distribution NGO",
    summary: "Free saplings for anyone ready to plant one and look after it.",
    description:
      "Planting a sapling takes an afternoon. Keeping it alive takes two or three summers, and that second part is what makes a tree.\n\nWe give saplings free of charge at distribution events. When you register, tell us how many you can care for. We record each sapling collected, then follow up on how many were planted and how many survived.",
    imageUrl: "/images/tree-distribution.jpg",
    steps: [
      { title: "Reserve saplings", body: "Register for a distribution event and say how many saplings you can look after." },
      { title: "Collect them", body: "Come to the venue at the listed time. The coordinator records what you take home." },
      { title: "Plant", body: "Plant within a few days, ideally at the start of the monsoon." },
      { title: "Report back", body: "Tell us how the sapling is doing. That is how we track planting and survival." },
    ],
    guidance: [
      { title: "Choosing a spot", body: "Keep large trees well away from walls, pipes and overhead wires, and check how much sun the spot gets." },
      { title: "Planting", body: "Dig a pit about twice as wide as the root ball. Remove the nursery bag, set the soil level with the ground and water it in." },
      { title: "Watering", body: "Water deeply two or three times a week in the first dry season, and mulch to keep the soil moist." },
      { title: "Protection", body: "A simple guard against cattle and a stake against wind make a big difference in the first two years." },
    ],
  },
  {
    slug: "water-harvesting-training",
    kind: "water_harvesting",
    title: "Water Harvesting Training NGO",
    summary: "Practical workshops on catching, filtering and storing the rain that falls on your roof.",
    description:
      "One millimetre of rain on one square metre of roof is a litre of water. Over a monsoon, even a small roof sheds thousands of litres, and most of it runs into the drain.\n\nOur workshops teach households, schools and housing societies to work out how much they can collect, and to plan a system that stores the water or returns it to the ground. Participants who attend can receive a certificate.",
    imageUrl: "/images/water-harvesting.jpg",
    steps: [
      { title: "Register for a workshop", body: "Each listing shows the date, venue and number of places." },
      { title: "Learn the basics", body: "Catchment, gutters, first-flush diversion, filtration, storage and recharge." },
      { title: "Work through your roof", body: "Bring your roof measurements and leave with an estimate for your own building." },
      { title: "Get your certificate", body: "Once attendance is recorded and approved, download it from your dashboard." },
    ],
    guidance: [
      { title: "How much can you collect?", body: "Roof area in square metres × rainfall in millimetres × 0.8 gives a fair estimate in litres. The 0.8 allows for losses. A 50 m² roof in 100 mm of rain yields about 4,000 litres." },
      { title: "First flush", body: "The first few minutes of rain wash dust and droppings off the roof. Divert this water away before filling the tank." },
      { title: "Store or recharge", body: "Store water when you need it nearby. Recharge through a pit or well when you want to raise the groundwater level." },
      { title: "Before drinking it", body: "Treat harvested rainwater as non-potable unless it has been properly filtered, disinfected and tested." },
      { title: "Upkeep", body: "Clean the roof and gutters before the monsoon, and check filters after heavy rain." },
    ],
  },
] satisfies NewActivity[];

/** Titles, descriptions and photos come from src/lib/initiatives.ts. */
export const ACTIVITIES: NewActivity[] = ORIGINAL.map((a) => presentInitiative(a));
