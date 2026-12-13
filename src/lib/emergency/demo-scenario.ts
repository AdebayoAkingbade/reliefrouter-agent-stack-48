import { ScenarioSchema } from "@/lib/emergency/schema";

export const DEMO_SCENARIO = ScenarioSchema.parse({
  id: "lower-koba-flood",
  title: "Lower Koba river overflow",
  region: "Lower Koba District · fictional region",
  event: "River overflow after sustained rainfall",
  snapshot: "12 Dec 2026 · 08:40 UTC",
  overview:
    "Floodwater has cut access to three low-lying communities. Field teams have submitted an initial needs snapshot; routes and inventory counts have not been independently verified.",
  communities: [
    {
      id: "mavuno",
      name: "Mavuno Crossing",
      population: 1240,
      waterRunwayDays: 1.2,
      medicalKitsRequested: 48,
      urgency: "critical",
      fieldNote: "South access road reported under water; radio contact intermittent.",
    },
    {
      id: "reka",
      name: "Reka Flats",
      population: 860,
      waterRunwayDays: 2.8,
      medicalKitsRequested: 24,
      urgency: "high",
      fieldNote: "Community shelter open; local water point reported contaminated.",
    },
    {
      id: "nyota",
      name: "Nyota Bend",
      population: 610,
      waterRunwayDays: 4.5,
      medicalKitsRequested: 16,
      urgency: "watch",
      fieldNote: "No injury report received; access status is awaiting confirmation.",
    },
  ],
  warehouses: [
    {
      id: "kalo-north",
      name: "Kalo North Depot",
      waterUnits: 680,
      medicalKits: 32,
      status: "operational",
    },
    {
      id: "solla-east",
      name: "Solla East Store",
      waterUnits: 460,
      medicalKits: 54,
      status: "limited",
    },
  ],
});
