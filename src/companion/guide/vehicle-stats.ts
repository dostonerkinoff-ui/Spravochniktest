import type { IconName } from '../icons/icons.generated';

/**
 * In-game stat bars of 127 cars, from PlayDay's table "Every car in GTA 6" (published 18.11.2026).
 *
 * It is one site, and it does not say how the numbers were read, so the whole table is labelled
 * as a single source. Two speeds can be compared with Insider Gaming's fastest-cars list (the
 * Progen Emerus at 8.3 and the Pegassi Vitello at 8.2) and they agree.
 *
 * Spelling follows the game, not the table: its typos ("Fathoms", "Shutzen", "Runner" for
 * Ruiner) are corrected against the class list and the point base. One row was split by the
 * page: the Vapid Lowline's strength and scores are the nameless half-row that follows it.
 *
 * The table's "Rating" is two numbers it never explains. The first grows with the off-road
 * bar and the second with speed and asphalt handling, so they are shown as an off-road score
 * and an asphalt score, with that caveat in the interface.
 */
export type CarClass = 'super' | 'sports' | 'coupe' | 'muscle' | 'sedan' | 'suv' | 'pickup' | 'offroad' | 'van';

export interface CarStat {
  id: string;
  /** Make, year and model as the game writes them. */
  name: string;
  cls: CarClass;
  /** Body style, era and the kind of mod shop that works on the car, in the table's own words. */
  style: string | null;
  era: string | null;
  shop: string | null;
  speed: number;
  accel: number;
  /** "Asphalt Handling". */
  road: number;
  /** "Off-Road Handling"; missing for one row of the table. */
  offroad: number | null;
  strength: number;
  offScore: number | null;
  roadScore: number | null;
}

type Row = [string, string, CarClass, string | null, string | null, string | null, number, number, number, number | null, number, number | null, number | null];

const ROWS: Row[] = [
  ["declasse-akane", "Declasse Akane", 'coupe', "Compact", "2010s Modern", "Tuner", 4.3, 5.0, 3.5, 4.3, 3.0, 296, 431],
  ["ubermacht-apoc", "Übermacht Apoc", 'coupe', "Convertible", "2000s Modern", "Tuner", 4.8, 5.4, 4.3, 4.1, 3.0, 292, 488],
  ["dinka-85-blista", "Dinka ’85 Blista", 'coupe', "Compact", "1980s Classic", "Tuner", 4.5, 4.7, 3.8, 4.2, 3.0, 291, 437],
  ["ubermacht-cypher", "Übermacht Cypher", 'coupe', "Sports", "2020s Current", "Tuner", 6.5, 7.2, 4.9, 4.5, 3.0, 369, 622],
  ["annis-90-elegy", "Annis ’90 Elegy", 'coupe', "Sports", "1990s Classic", "Tuner", 5.5, 6.4, 4.9, 3.9, 3.0, 285, 568],
  ["fathom-fr36", "Fathom FR36", 'coupe', "Sports", "2000s Modern", "Tuner", 5.3, 5.8, 4.2, 4.5, 3.0, 321, 510],
  ["karin-85-futo", "Karin ’85 Futo", 'coupe', "Sports", "1980s Classic", "Tuner", 4.3, 4.5, 3.5, 4.2, 3.0, 287, 412],
  ["vapid-32-hustler", "Vapid ’32 Hustler", 'coupe', "Muscle", "1930s Vintage", "Hot Rod", 3.2, 2.7, 3.3, 3.0, 3.0, 158, 308],
  ["willard-90-lasso", "Willard ’90 Lasso", 'coupe', "Convertible", "1990s Classic", null, 4.7, 4.9, 3.7, 4.2, 3.0, 291, 444],
  ["ascot-paragon", "Ascot Paragon", 'coupe', "Luxury", "2010s Current", "Luxury", 6.2, 7.2, 5.8, 3.9, 3.0, 316, 650],
  ["maibatsu-penumbra", "Maibatsu Penumbra", 'coupe', "Sports", "2000s Modern", "Tuner", 5.2, 5.7, 4.2, 4.3, 3.0, 331, 512],
  ["maibatsu-97-penumbra-ff", "Maibatsu ’97 Penumbra FF", 'coupe', "Sports", "1990s Classic", "Tuner", 5.1, 5.5, 4.4, 4.3, 3.0, 314, 504],
  ["imponte-82-ruiner", "Imponte ’82 Ruiner", 'coupe', "Muscle", "1980s Classic", "Muscle", 4.5, 4.6, 3.7, 4.1, 3.0, 280, 431],
  ["benefactor-schutzen", "Benefactor Schutzen", 'coupe', "Convertible", "2010s Modern", "Luxury", 6.7, 7.1, 5.9, 3.6, 3.0, 243, 662],
  ["emperor-vectre", "Emperor Vectre", 'coupe', "Sports", "2020s Current", "Tuner", 5.6, 6.5, 5.1, 4.5, 3.0, 345, 579],
  ["buckingham-windsor-drop", "Buckingham Windsor Drop", 'coupe', "Convertible", "2010s Current", "Luxury", 6.0, 6.9, 4.7, 4.3, 3.0, 366, 590],
  ["albany-65-buccaneer", "Albany ’65 Buccaneer", 'muscle', null, "1960s Antique", "Muscle", 4.2, 4.1, 3.2, 3.9, 3.0, 242, 384],
  ["declasse-72-tulip", "Declasse ’72 Tulip", 'muscle', null, "1970s Antique", "Muscle", 5.1, 4.8, 3.4, 3.9, 3.0, 250, 439],
  ["dundreary-65-chino", "Dundreary ’65 Chino", 'muscle', null, "1960s Antique", "Lowrider", 3.9, 4.2, 3.3, 4.0, 3.0, 265, 384],
  ["vapid-dominator", "Vapid Dominator", 'muscle', null, "2000s Modern", "Muscle", 5.6, 6.0, 4.4, 3.9, 3.0, 275, 537],
  ["vapid-dominator-gt", "Vapid Dominator GT", 'muscle', "Convertible", "2020s Modern", "Muscle", 6.3, 6.8, 5.7, 3.9, 3.0, 283, 631],
  ["vapid-65-dominator", "Vapid ’65 Dominator", 'muscle', "Convertible", "1960s Antique", "Muscle", 5.1, 5.6, 3.7, 4.5, 3.0, 343, 481],
  ["vapid-70-ganado", "Vapid ’70 Ganado", 'muscle', "Pickup", "1970s Antique", "Muscle", 4.7, 5.3, 3.6, 4.5, 3.0, 330, 458],
  ["bravado-gauntlet-hellfire", "Bravado Gauntlet Hellfire", 'muscle', "Sports", "2010s Modern", "Muscle", 7.8, 7.8, 5.7, 3.6, 3.0, 240, 705],
  ["albany-77-manana", "Albany ’77 Manana", 'muscle', "Convertible", "1970s Classic", "Lowrider", 3.7, 3.6, 3.4, 3.2, 3.0, 190, 364],
  ["imponte-77-phoenix", "Imponte ’77 Phoenix", 'muscle', null, "1970s Classic", "Muscle", 4.3, 4.7, 3.4, 4.3, 3.0, 294, 417],
  ["declasse-72-picador", "Declasse ’72 Picador", 'muscle', "Pickup", "1970s Antique", "Muscle", 5.1, 4.8, 3.4, 4.4, 3.0, 313, 440],
  ["classique-68-stallion", "Classique ’68 Stallion", 'muscle', null, "1960s Antique", "Muscle", 5.5, 5.7, 3.7, 4.5, 3.0, 323, 492],
  ["declasse-tulip-m-100-78", "Declasse Tulip M-100 ’78", 'muscle', null, "1970s Classic", "Muscle", 3.7, 3.7, 3.2, 3.8, 3.0, 246, 358],
  ["declasse-74-vamos", "Declasse ’74 Vamos", 'muscle', null, "1970s Antique", "Muscle", 4.4, 3.9, 3.3, 3.7, 3.0, 233, 385],
  ["vapid-55-stanier", "Vapid ’55 Stanier", 'muscle', "Luxury", "1950s Antique", "Lowrider", 3.9, 3.7, 3.2, 3.7, 3.0, 219, 361],
  ["bf-77-bandito", "BF ’77 Bandito", 'offroad', null, "1970s Classic", "Off-Road", 3.6, 6.0, 3.5, 7.6, 3.5, 714, 459],
  ["vapid-67-dominator-buggy", "Vapid ’67 Dominator Buggy", 'offroad', null, "1960s Antique", "Off-Road", 5.0, 6.1, 3.5, 6.7, 3.0, 672, 493],
  ["mer-can-blast", "Mer-Can Blast", 'offroad', null, "2020s Modern", null, 2.0, 3.4, 2.5, 6.5, 3.5, 516, 283],
  ["bf-73-injection", "BF ’73 Injection", 'offroad', null, "1970s Antique", "Off-Road", 5.0, 6.0, 3.9, 7.3, 3.0, 676, 505],
  ["mer-can-outlaw", "Mer-Can Outlaw", 'offroad', null, "2010s Antique", "Off-Road", 3.3, 5.8, 3.2, 8.4, 3.5, 727, 433],
  ["hvy-wastelander", "HVY Wastelander", 'offroad', null, "2010s Modern", null, 3.1, 3.8, 2.6, 7.0, 3.5, 535, 328],
  ["bravado-bison", "Bravado Bison", 'pickup', null, "2010s Modern", "Off-Road", 4.2, 4.6, 3.8, 5.0, 3.0, 355, 427],
  ["bravado-bison-1800", "Bravado Bison 1800", 'pickup', null, "1990s Classic", "Off-Road", 4.0, 4.7, 3.2, 4.7, 3.0, 352, 406],
  ["bravado-bison-3800", "Bravado Bison 3800", 'pickup', null, "2010s Current", "Off-Road", 3.5, 4.1, 3.3, 4.5, 3.0, 315, 372],
  ["bravado-95-bison-900", "Bravado ’95 Bison 900", 'pickup', null, "1990s Classic", "Off-Road", 4.1, 4.6, 2.8, 6.7, 3.0, 580, 386],
  ["declasse-84-bobcat-xl", "Declasse ’84 Bobcat XL", 'pickup', null, "1980s Classic", "Off-Road", 4.2, 4.7, 3.2, 4.9, 3.2, 368, 406],
  ["vapid-caracara-4x4", "Vapid Caracara 4X4", 'pickup', null, "2010s Modern", "Off-Road", 4.2, 5.1, 3.3, 6.7, 3.0, 611, 428],
  ["karin-contender", "Karin Contender", 'pickup', null, "2010s Modern", "Off-Road", 4.5, 5.5, 3.4, 6.7, 3.0, 631, 456],
  ["vapid-montagne-pickup", "Vapid Montagne Pickup", 'pickup', null, "2010s Modern", "Off-Road", 3.5, 4.3, 3.8, 4.4, 3.0, 318, 399],
  ["declasse-86-rancher", "Declasse ’86 Rancher", 'pickup', null, "1980s Classic", "Off-Road", 3.1, 3.1, 3.1, 6.6, 3.0, null, null],
  ["vapid-reclaimer", "Vapid Reclaimer", 'pickup', null, "2010s Current", "Off-Road", 4.0, 5.3, 3.2, 6.7, 3.0, 613, 430],
  ["vapid-70-reclaimer", "Vapid ’70 Reclaimer", 'pickup', null, "1970s Antique", "Off-Road", 2.6, 2.5, 2.9, 3.6, 3.0, 208, 275],
  ["vapid-riata", "Vapid Riata", 'pickup', null, "2010s Modern", "Off-Road", 4.4, 5.7, 3.8, 6.6, 3.0, 631, 474],
  ["vapid-sandking-xl", "Vapid Sandking XL", 'pickup', null, "2010s Modern", "Off-Road", 3.6, 4.3, 3.4, 4.6, 3.0, 312, 386],
  ["vapid-sandking-xt", "Vapid Sandking XT", 'pickup', null, "2020s Current", "Off-Road", 3.6, 4.3, 3.0, 4.6, 3.0, 311, 370],
  ["declasse-81-walton", "Declasse ’81 Walton", 'pickup', null, "1980s Classic", "Off-Road", 3.8, 3.8, 3.6, 4.2, 3.0, 274, 379],
  ["declasse-yosemite-1500", "Declasse Yosemite 1500", 'pickup', null, "2000s Modern", "Off-Road", 4.3, 4.5, 3.7, 4.7, 3.0, 323, 423],
  ["obey-animus", "Obey Animus", 'sedan', "Luxury", "2020s Current", "Tuner", 4.6, 5.6, 4.4, 4.4, 3.0, 333, 499],
  ["karin-asterope-gz", "Karin Asterope GZ", 'sedan', null, "2000s Modern", null, 4.4, 4.5, 3.4, 4.2, 3.0, 291, 412],
  ["bravado-bogan", "Bravado Bogan", 'sedan', null, "2000s Modern", "Tuner", 4.2, 4.1, 3.3, 4.0, 3.0, 253, 385],
  ["bravado-07-buffalo", "Bravado ’07 Buffalo", 'sedan', "Sports", "2000s Modern", "Tuner", 5.2, 5.4, 4.3, 4.5, 3.0, 330, 497],
  ["dinka-chavos-xs", "Dinka Chavos XS", 'sedan', null, "2010s Current", null, 5.2, 5.7, 3.9, 4.2, 3.0, 315, 497],
  ["albany-85-emperor", "Albany ’85 Emperor", 'sedan', null, "1980s Classic", "Lowrider", 3.3, 3.0, 2.7, 3.3, 3.0, 191, 305],
  ["karin-98-feroci", "Karin ’98 Feroci", 'sedan', "Sports", "1980s Classic", "Tuner", 5.0, 5.4, 4.0, 4.5, 3.0, 336, 487],
  ["bf-greta", "BF Greta", 'sedan', null, "2010s Modern", "Tuner", 4.3, 4.7, 4.1, 4.3, 3.0, 283, 445],
  ["willard-92-grouse", "Willard ’92 Grouse", 'sedan', null, "1990s Classic", null, 4.1, 3.8, 3.1, 3.6, 3.0, 214, 365],
  ["declasse-80-impaler", "Declasse ’80 Impaler", 'sedan', "Muscle", "1980s Classic", "Tuner", 4.1, 4.0, 3.4, 3.6, 3.0, 334, 388],
  ["declasse-impaler-sz-95", "Declasse Impaler SZ ’95", 'sedan', "Muscle", "1990s Classic", "Muscle", 3.5, 4.8, 3.8, 4.2, 3.0, 285, 441],
  ["ocelot-jugular", "Ocelot Jugular", 'sedan', "Sports", "2010s Modern", "Luxury", 6.5, 7.3, 5.8, 4.5, 3.0, 394, 661],
  ["vapid-lowline", "Vapid Lowline", 'sedan', "Sports", "2010s Modern", "Tuner", 4.8, 5.6, 4.5, 4.4, 3.0, 318, 508],
  ["declasse-71-parkland", "Declasse ’71 Parkland", 'sedan', "Station Wagon", "1970s Antique", "Muscle", 3.5, 3.3, 3.2, 3.1, 3.0, 170, 337],
  ["schyster-pmp-700", "Schyster PMP 700", 'sedan', "Luxury", "2010s Current", null, 5.8, 6.4, 4.3, 4.5, 3.0, 353, 551],
  ["albany-primo", "Albany Primo", 'sedan', null, "2000s Modern", null, 4.0, 4.1, 3.0, 4.1, 3.0, 266, 372],
  ["coil-raiden", "Coil Raiden", 'sedan', null, "2010s Modern", null, 6.7, 7.7, 4.7, 4.5, 3.0, 445, 636],
  ["benefactor-schafter-s", "Benefactor Schafter S", 'sedan', "Sports", "2010s Modern", "Tuner", 4.8, 5.7, 4.4, 4.5, 3.0, 330, 507],
  ["vapid-98-stanier", "Vapid ’98 Stanier", 'sedan', "Muscle", "1990s Classic", null, 4.5, 4.6, 4.0, 4.2, 3.0, 264, 438],
  ["vapid-stanier-g2", "Vapid Stanier G2", 'sedan', "Muscle", "2000s Modern", "Muscle", 4.5, 4.7, 4.2, 4.3, 3.0, 294, 450],
  ["dinka-sugoi", "Dinka Sugoi", 'sedan', "Sports", "2020s Modern", "Tuner", 5.0, 5.8, 4.3, 4.3, 3.0, 317, 511],
  ["obey-tailgater-s", "Obey Tailgater S", 'sedan', "Luxury", "2010s Modern", "Tuner", 4.8, 5.9, 4.4, 4.5, 3.0, 344, 516],
  ["willard-transient", "Willard Transient", 'sedan', null, "2010s Current", null, 4.8, 5.2, 3.9, 4.3, 3.0, 312, 465],
  ["albany-v-str", "Albany V-STR", 'sedan', "Sports", "2010s Modern", "Tuner", 7.0, 7.2, 4.5, 4.5, 3.0, 373, 616],
  ["bravado-banshee", "Bravado Banshee", 'sports', null, "2000s Modern", "Luxury", 6.0, 6.3, 5.8, 3.8, 3.0, 279, 611],
  ["grotti-carbonizzare", "Grotti Carbonizzare", 'sports', "Convertible", "2010s Modern", "Luxury", 6.3, 7.1, 6.0, 3.6, 3.0, 236, 657],
  ["pfister-comet-s2", "Pfister Comet S2", 'sports', "Convertible", "2020s Current", "Luxury", 7.7, 8.0, 7.6, 3.6, 3.0, 240, 780],
  ["pfister-88-comet", "Pfister ’88 Comet", 'sports', null, "1980s Classic", "Tuner", 6.1, 6.4, 6.5, 4.0, 3.7, 279, 640],
  ["invetero-coquette", "Invetero Coquette", 'sports', null, "2010s Modern", "Luxury", 6.1, 6.8, 5.5, 3.9, 3.0, 272, 621],
  ["invetero-coquette-d10", "Invetero Coquette D10", 'sports', null, "2020s Current", "Luxury", 7.0, 7.5, 6.5, 3.6, 3.0, 238, 707],
  ["declasse-64-mamba-gt", "Declasse ’64 Mamba GT", 'sports', null, "1960s Antique", "Luxury", 6.9, 7.2, 6.3, 3.2, 3.0, 199, 683],
  ["pfister-neon", "Pfister Neon", 'sports', null, "2020s Current", "Luxury", 7.1, 7.4, 5.9, 3.9, 3.0, 357, 683],
  ["benefactor-schafter-v12", "Benefactor Schafter V12", 'sports', "Luxury", "2000s Modern", "Tuner", 6.0, 6.6, 4.5, 4.5, 3.0, 376, 571],
  ["ubermacht-85-sentinel", "Übermacht ’85 Sentinel", 'sports', "Convertible", "1980s Classic", "Tuner", 4.7, 4.9, 4.2, 3.7, 3.7, 256, 460],
  ["emperor-sultan", "Emperor Sultan", 'sports', null, "2000s Modern", "Tuner", 4.9, 6.1, 4.4, 4.5, 3.0, 352, 528],
  ["grotti-95-cheetah", "Grotti ’95 Cheetah", 'super', "Luxury", "1990s Classic", "Luxury", 6.6, 5.9, 6.5, 4.4, 3.0, 350, 633],
  ["progen-emerus", "Progen Emerus", 'super', "Hyper", "2010s Current", "Luxury", 8.3, 8.3, 8.4, 3.4, 3.0, 210, 837],
  ["piccia-furia", "Piccia Furia", 'super', null, "2020s Current", "Luxury", 7.8, 8.2, 7.3, 3.6, 3.0, 239, 781],
  ["pegassi-96-infernus", "Pegassi ’96 Infernus", 'super', "Luxury", "1990s Classic", "Luxury", 7.1, 7.3, 6.5, 4.3, 3.0, 328, 698],
  ["grotti-itali-rsx", "Grotti Itali RSX", 'super', null, "2020s Current", "Luxury", 7.5, 8.1, 7.0, 3.8, 3.0, 270, 762],
  ["pegassi-tempesta", "Pegassi Tempesta", 'super', null, "2010s Modern", "Luxury", 7.6, 7.8, 6.9, 3.8, 3.0, 284, 748],
  ["pegassi-vitello", "Pegassi Vitello", 'super', "Hyper", "2010s Modern", "Luxury", 8.2, 8.4, 8.2, 3.8, 3.0, 297, 832],
  ["granforma-zorrusso", "Granforma Zorrusso", 'super', null, "2010s Current", "Luxury", 7.5, 7.8, 7.1, 3.8, 3.0, 301, 749],
  ["vapid-aleutian", "Vapid Aleutian", 'suv', null, "2010s Current", null, 4.3, 5.1, 4.3, 4.8, 3.0, 367, 467],
  ["karin-allander", "Karin Allander", 'suv', null, "2010s Current", "Tuner", 3.6, 4.4, 3.9, 4.6, 3.0, 322, 411],
  ["pfister-astron", "Pfister Astron", 'suv', "Sports", "2020s Current", "Luxury", 5.3, 6.5, 5.1, 4.5, 3.0, 352, 576],
  ["gallivanter-baller", "Gallivanter Baller", 'suv', "Sports", "2010s Modern", "Tuner", 5.1, 6.2, 4.4, 5.0, 3.0, 423, 533],
  ["gallivanter-baller-st-d", "Gallivanter Baller ST-D", 'suv', "Luxury", "2020s Current", "Luxury", 5.3, 6.4, 4.2, 5.0, 3.0, 441, 540],
  ["albany-cavalcade-xl", "Albany Cavalcade XL", 'suv', "Luxury", "2020s Current", "Luxury", 4.7, 5.8, 4.2, 5.0, 3.0, 409, 503],
  ["canis-82-crawler", "Canis ’82 Crawler", 'suv', "Off-Road", "1980s Classic", "Off-Road", 2.7, 3.0, 3.3, 6.6, 3.0, 475, 313],
  ["bravado-dorado", "Bravado Dorado", 'suv', null, "2000s Modern", "Off-Road", 3.7, 3.6, 3.1, 6.7, 3.0, 528, 348],
  ["benefactor-dubsta", "Benefactor Dubsta", 'suv', "Luxury", "2000s Modern", "Tuner", 4.7, 5.5, 3.9, 5.0, 3.0, 398, 479],
  ["declasse-granger", "Declasse Granger", 'suv', null, "2000s Modern", "Off-Road", 3.6, 4.0, 3.7, 4.2, 3.0, 289, 388],
  ["declasse-granger-3600lx", "Declasse Granger 3600LX", 'suv', null, "2010s Modern", "Tuner", 4.0, 4.5, 3.8, 4.4, 3.0, 319, 416],
  ["annis-95-hellion", "Annis ’95 Hellion", 'suv', "Off-Road", "1990s Classic", "Off-Road", 3.1, 3.4, 3.0, 6.7, 3.0, 506, 326],
  ["buckingham-jubilee", "Buckingham Jubilee", 'suv', "Luxury", "2020s Current", "Luxury", 5.4, 6.1, 4.4, 5.1, 3.0, 440, 538],
  ["canis-kamacho", "Canis Kamacho", 'suv', "Off-Road", "2010s Modern", "Off-Road", 3.7, 4.7, 3.4, 6.7, 3.0, 580, 409],
  ["dundreary-landstalker-xl", "Dundreary Landstalker XL", 'suv', "Luxury", "2020s Current", "Tuner", 4.4, 5.2, 3.9, null, 3.0, 384, 458],
  ["canis-mesa", "Canis Mesa", 'suv', "Off-Road", "2020s Current", "Off-Road", 4.4, 5.4, 3.2, 6.7, 3.0, 623, 441],
  ["vapid-montagne", "Vapid Montagne", 'suv', null, "2010s Current", "Tuner", 4.0, 4.6, 4.0, 4.8, 3.0, 351, 433],
  ["vapid-montagne-xl", "Vapid Montagne XL", 'suv', null, "2000s Modern", "Off-Road", 3.8, 3.7, 3.5, 4.2, 3.0, 282, 370],
  ["ubermacht-rebla-gts", "Übermacht Rebla GTS", 'suv', "Luxury", "2010s Current", "Tuner", 4.7, 5.8, 4.5, 5.0, 3.0, 404, 510],
  ["pegassi-toros", "Pegassi Toros", 'suv', "Sports", "2010s Current", "Luxury", 6.0, 7.0, 4.6, 5.1, 3.0, 472, 594],
  ["benefactor-xls", "Benefactor XLS", 'suv', "Luxury", "2010s Modern", "Luxury", 4.4, 5.3, 4.2, 4.8, 3.0, 376, 474],
  ["brute-boxville", "Brute Boxville", 'van', "Commercial", "2000s Modern", null, 2.6, 2.7, 2.7, 3.4, 3.0, 189, 276],
  ["declasse-98-burrito", "Declasse ’98 Burrito", 'van', "Commercial", "1990s Classic", null, 3.4, 3.8, 3.4, 3.3, 3.0, 203, 361],
  ["osprey-78-journey", "Osprey ’78 Journey", 'van', "Motorhome", "1970s Classic", null, 2.4, 1.8, 2.5, 2.3, 3.0, 114, 227],
  ["willard-83-moocher", "Willard ’83 Moocher", 'van', "Motorhome", "1980s Classic", null, 2.5, 1.4, 2.8, 2.6, 3.0, 124, 224],
  ["vapid-rumpo", "Vapid Rumpo", 'van', "Commercial", "2000s Modern", null, 3.2, 3.7, 3.1, 3.3, 3.0, 203, 345],
  ["vapid-shifter", "Vapid Shifter", 'van', "Commercial", "2020s Current", null, 3.6, 4.2, 3.6, 3.3, 3.0, 206, 391],
  ["bravado-sojourn", "Bravado Sojourn", 'van', "Minivan", "2010s Modern", null, 4.5, 4.8, 3.9, 4.1, 3.0, 279, 444],
  ["vapid-speedo", "Vapid Speedo", 'van', "Commercial", "2010s Current", null, 3.4, 3.6, 3.1, 3.6, 3.0, 230, 343],
  ["bravado-youga-74", "Bravado Youga ’74", 'van', "Commercial", "1970s Antique", null, 3.0, 2.6, 3.2, 3.1, 3.0, 173, 296],
  ["bravado-youga-xl-79", "Bravado Youga XL ’79", 'van', "Commercial", "1970s Classic", null, 3.2, 3.1, 3.2, 3.3, 3.0, 194, 321],
];

export const CAR_STATS: CarStat[] = ROWS.map(([id, name, cls, style, era, shop, speed, accel, road, offroad, strength, offScore, roadScore]) => ({
  id,
  name,
  cls,
  style,
  era,
  shop,
  speed,
  accel,
  road,
  offroad,
  strength,
  offScore,
  roadScore,
}));

export const CAR_BY_ID = new Map(CAR_STATS.map((car) => [car.id, car]));
export const carKey = (id: string) => `car:${id}`;

export const CAR_CLASSES: { id: CarClass; ru: string; en: string }[] = [
  { id: 'super', ru: 'Суперкары', en: 'Supercars' },
  { id: 'sports', ru: 'Спорткары', en: 'Sports cars' },
  { id: 'coupe', ru: 'Купе', en: 'Coupes' },
  { id: 'muscle', ru: 'Маслкары', en: 'Muscle cars' },
  { id: 'sedan', ru: 'Седаны', en: 'Sedans' },
  { id: 'suv', ru: 'Внедорожники', en: 'SUVs' },
  { id: 'pickup', ru: 'Пикапы', en: 'Pickups' },
  { id: 'offroad', ru: 'Багги и вездеходы', en: 'Buggies and UTVs' },
  { id: 'van', ru: 'Фургоны', en: 'Vans' },
];

export type CarRankId = 'road' | 'offroad' | 'both' | 'speed' | 'accel' | 'strength';

export interface CarRank {
  id: CarRankId;
  ru: string;
  en: string;
  /** What the list answers, in one line. */
  hintRu: string;
  hintEn: string;
  icon: IconName;
  value: (car: CarStat) => number | null;
  /** Breaks ties between equal bars. */
  tie: (car: CarStat) => number;
  /** True when the number is worked out by the app, not read from the table. */
  derived?: boolean;
}

export const CAR_RANKS: CarRank[] = [
  {
    id: 'road',
    ru: 'На дороге',
    en: 'On the road',
    hintRu: 'Шкала «управляемость на асфальте»: кто лучше держит дорогу и повороты.',
    hintEn: 'The "asphalt handling" bar: which cars hold the road and corners best.',
    icon: 'road',
    value: (car) => car.road,
    tie: (car) => car.roadScore ?? 0,
  },
  {
    id: 'offroad',
    ru: 'Бездорожье',
    en: 'Off-road',
    hintRu: 'Шкала «управляемость на бездорожье»: грязь, песок, болота и холмы.',
    hintEn: 'The "off-road handling" bar: mud, sand, swamp and hills.',
    icon: 'mountain',
    value: (car) => car.offroad,
    tie: (car) => car.offScore ?? 0,
  },
  {
    id: 'both',
    ru: 'И там, и там',
    en: 'Both',
    hintRu: 'Расчёт приложения: меньшая из двух шкал управляемости. Чем она выше, тем меньше машина теряет при съезде с асфальта.',
    hintEn: 'Worked out by the app: the lower of the two handling bars. The higher it is, the less the car loses when it leaves the asphalt.',
    icon: 'car-4wd',
    value: (car) => (car.offroad === null ? null : Math.min(car.road, car.offroad)),
    tie: (car) => car.road + (car.offroad ?? 0),
    derived: true,
  },
  {
    id: 'speed',
    ru: 'Скорость',
    en: 'Speed',
    hintRu: 'Шкала «скорость» у обычных моделей. Особые экземпляры быстрее, они в списке ниже.',
    hintEn: 'The "speed" bar of regular models. Standout cars are faster and are listed below.',
    icon: 'gauge',
    value: (car) => car.speed,
    tie: (car) => car.accel,
  },
  {
    id: 'accel',
    ru: 'Разгон',
    en: 'Acceleration',
    hintRu: 'Шкала «разгон»: кто быстрее срывается с места.',
    hintEn: 'The "acceleration" bar: which cars get off the line fastest.',
    icon: 'rocket',
    value: (car) => car.accel,
    tie: (car) => car.speed,
  },
  {
    id: 'strength',
    ru: 'Прочность',
    en: 'Strength',
    hintRu: 'Шкала «прочность». У большинства машин она 3,0; выше только у нескольких.',
    hintEn: 'The "strength" bar. Most cars have 3.0; only a few have more.',
    icon: 'shield-half',
    value: (car) => car.strength,
    tie: (car) => car.offScore ?? 0,
  },
];

/** Cars ordered by one rating, best first; cars without that bar are left out. */
export function rankCars(rank: CarRank, cls: CarClass | 'all' = 'all'): CarStat[] {
  return CAR_STATS.filter((car) => (cls === 'all' || car.cls === cls) && rank.value(car) !== null).sort(
    (a, b) => rank.value(b)! - rank.value(a)! || rank.tie(b) - rank.tie(a) || a.name.localeCompare(b.name),
  );
}

const STYLE_RU: Record<string, string> = {
  Compact: 'компактная',
  Convertible: 'кабриолет',
  Sports: 'спортивная',
  Muscle: 'маслкар',
  Luxury: 'люкс',
  Pickup: 'пикап',
  Hyper: 'гиперкар',
  'Off-Road': 'внедорожная',
  Commercial: 'коммерческая',
  Motorhome: 'дом на колёсах',
  Minivan: 'минивэн',
  'Station Wagon': 'универсал',
};
const ERA_RU: Record<string, string> = { Antique: 'антиквариат', Classic: 'классика', Modern: 'современная', Current: 'новейшая', Vintage: 'винтаж', Muscle: 'маслкар' };
const SHOP_RU: Record<string, string> = { Tuner: 'тюнер', Luxury: 'люкс', Muscle: 'маслкары', Lowrider: 'лоурайдеры', 'Hot Rod': 'хот-роды', 'Off-Road': 'внедорожники' };

export const styleRu = (style: string) => STYLE_RU[style] ?? style;
export const shopRu = (shop: string) => SHOP_RU[shop] ?? shop;
/** "1980s Classic" becomes "1980-е, классика". */
export function eraRu(era: string): string {
  const match = /^(\d{4})s\s+(.+)$/.exec(era);
  return match ? `${match[1]}-е, ${ERA_RU[match[2]!] ?? match[2]}` : era;
}
