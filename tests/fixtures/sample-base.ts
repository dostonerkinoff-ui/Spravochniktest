import { pointsToPlaces } from '../../src/companion/data/points';
import { recordsToFile, type SourceRecord } from '../../src/companion/data/user-base';

/**
 * Invented records for tests. The app has no point base of its own at the moment, so the
 * suites that need map points run on this list: made-up ids, names, positions and wording.
 * Nothing here is a real place of the game, and nothing is copied from anybody's map.
 */
export const SAMPLE_RECORDS: SourceRecord[] = [
  { id: 'city-town-001', name: 'Sampleton', category: 'city-town', x: 0, y: 0, description: 'A made-up town used by the tests.' },
  { id: 'city-town-002', name: 'Testville', category: 'city-town', x: 2000, y: 1500, description: '' },
  { id: 'atm-001', name: 'ATM: Sampleton north', category: 'atm', x: 40, y: 60, description: '' },
  { id: 'atm-002', name: 'ATM: Testville square', category: 'atm', x: 2010, y: 1490, description: '' },
  { id: 'safe-001', name: 'Safe: Sample warehouse', category: 'safe', x: 100, y: -50, description: 'A safe in the office upstairs. Code: 4821. Take value: $4,000 - $6,000.' },
  { id: 'safe-002', name: 'Safe: Sample house', category: 'safe', x: 2100, y: 1400, description: '' },
  { id: 'safe-003', name: 'Safe: Sample pawn shop', category: 'safe', x: 2150, y: 1380, description: 'A member reports the code 1122.' },
  { id: 'ammu-nation-001', name: 'Ammu-Nation Sampleton', category: 'ammu-nation', x: 10, y: 10, description: 'Gun store.\nInventory: Standard' },
  { id: 'ammu-nation-002', name: 'Ammu-Nation Testville', category: 'ammu-nation', x: 2020, y: 1510, description: 'Gun store.\nInventory: Limited' },
  { id: 'easter-egg-001', name: 'Easter Egg: Sample arcade', category: 'easter-egg', x: -300, y: 200, description: 'A nod to GTA Vice City, hidden behind the counter.' },
  { id: 'landmark-001', name: 'Sample Lighthouse', category: 'landmark', x: -900, y: 900, description: 'A lighthouse on a made-up cape.' },
  { id: 'landmark-002', name: "Sample Character's House", category: 'landmark', x: 50, y: -20, description: 'A house at the edge of town.' },
  { id: 'card-ed-comics-001', name: 'Sample Card (Gold)', category: 'card-ed-comics', x: 300, y: 300, description: '' },
  { id: 'card-ed-comics-002', name: 'Sample Card', category: 'card-ed-comics', x: 310, y: 320, description: '' },
  { id: 'gang-operation-001', name: 'Sample Crew Depot', category: 'gang-operation', x: -1500, y: -700, description: 'Take value: $2,000 - $9,000; Security: High; Gang: Sample Crew' },
  { id: 'safe-004', name: 'Safe: Sample cabin', category: 'safe', x: -1480, y: -720, description: 'Small safe with about $700 in the back room. The code changes every game.' },
  { id: 'stunt-jump-001', name: 'Stunt Jump: Sample ramp', category: 'stunt-jump', x: 900, y: 100, description: '' },
  { id: 'stunt-jump-002', name: 'Stunt Jump: Sample pier', category: 'stunt-jump', x: 300, y: 100, description: '' },
  { id: 'stunt-jump-003', name: 'Stunt Jump: Sample quarry', category: 'stunt-jump', x: 600, y: 100, description: '' },
  { id: 'brand-new-thing-001', name: 'Fresh find', category: 'brand-new-thing', x: 500, y: -500, description: '' },
];

export const sampleFile = (records: readonly SourceRecord[] = SAMPLE_RECORDS) => recordsToFile(records, 'sample-hash', 'sample-base.json');
export const samplePlaces = (records: readonly SourceRecord[] = SAMPLE_RECORDS) => pointsToPlaces(sampleFile(records));
