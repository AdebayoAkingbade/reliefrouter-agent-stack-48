/** Simulated telemetry for the fictional Lower Koba scenario. Clearly labelled as simulated in the UI. */
export const RIVER_GAUGE = {
  station: "KOBA-03 · Mavuno bridge gauge (simulated)",
  floodStageM: 4.2,
  readings: [
    { t: "02:00", m: 3.1 }, { t: "03:00", m: 3.3 }, { t: "04:00", m: 3.6 }, { t: "05:00", m: 3.9 },
    { t: "06:00", m: 4.3 }, { t: "06:30", m: 4.6 }, { t: "07:00", m: 4.9 }, { t: "07:30", m: 5.1 },
    { t: "08:00", m: 5.2 }, { t: "08:20", m: 5.15 }, { t: "08:40", m: 5.1 },
  ],
};

export const FIELD_FEED = [
  { t: "08:38", src: "Field team 2", msg: "Mavuno: south access road under ~0.6 m of water; light vehicles turned back.", tone: "red" },
  { t: "08:31", src: "Kalo North", msg: "Stock count submitted: 680 water units, 32 medical kits (unverified).", tone: "neutral" },
  { t: "08:22", src: "Reka shelter", msg: "Shelter at 74% capacity; local water point reported contaminated.", tone: "amber" },
  { t: "08:10", src: "Solla East", msg: "Operating on generator; loading bay limited to one truck at a time.", tone: "amber" },
  { t: "07:55", src: "Nyota liaison", msg: "No injuries reported; access status awaiting confirmation.", tone: "neutral" },
  { t: "07:40", src: "Gauge KOBA-03", msg: "Level 5.1 m, 0.9 m above flood stage and still rising.", tone: "red" },
] as const;

/** Schematic positions (percent of map box). Geometry is illustrative, not geographic. */
export const MAP_NODES: Record<string, { x: number; y: number; kind: "community" | "warehouse"; coord: string }> = {
  mavuno: { x: 22, y: 30, kind: "community", coord: "−1.284°, 36.812° (fictional)" },
  reka: { x: 74, y: 64, kind: "community", coord: "−1.351°, 36.905° (fictional)" },
  nyota: { x: 82, y: 26, kind: "community", coord: "−1.262°, 36.921° (fictional)" },
  tembo: { x: 46, y: 80, kind: "community", coord: "−1.398°, 36.861° (fictional)" },
  "kalo-north": { x: 12, y: 74, kind: "warehouse", coord: "−1.372°, 36.790° (fictional)" },
  "solla-east": { x: 60, y: 14, kind: "warehouse", coord: "−1.241°, 36.880° (fictional)" },
};
