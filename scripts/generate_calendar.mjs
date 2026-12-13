import fs from 'node:fs';
import path from 'node:path';
import { buildAstronomicalCalendar } from '../src/calendar.js';

const REPO_ROOT = path.resolve(import.meta.dirname, '..');
const outPath = path.join(REPO_ROOT, 'assets', 'astro_calendar.json');

const cal = buildAstronomicalCalendar({ now: new Date() });
const payload = {
  generatedAtIso: cal.generatedAtIso,
  todayDateStr: cal.todayDateStr,
  taiwanNowStr: cal.taiwanNowStr,
  todaySnapshot: {
    moonPhaseName: cal.todaySnapshot.moonPhaseName,
    illumPct: cal.todaySnapshot.illumPct,
    iauSunConst: cal.todaySnapshot.iauSunConst,
    midnightZodiac: cal.todaySnapshot.midnightZodiac?.zh
  },
  eventCount: cal.events.length,
  events: cal.events
};

fs.writeFileSync(outPath, JSON.stringify(payload, null, 2) + '\n', 'utf8');
console.log(`Generated ${outPath}: ${cal.events.length} astronomical events around ${cal.todayDateStr}`);
