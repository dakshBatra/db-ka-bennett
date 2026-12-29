// The campus plan: x runs east, z runs south, the middle of the A-B plaza is (0,0). It is written down small and pulled apart by spread.js;
// settle.js turns all these lists into the big campus once everything has been drawn.
// It keeps the real arrangement (see code/build_campus.py), squeezed so that everything is a short walk away.
import { SP } from './spread.js';
export const BOUNDS = { x0: -236, x1: 236, z0: -304, z1: 484 };                        // how far one can go: the public road round the campus
export const WALL = { x0: -176, x1: 180, z0: -274, z1: 456 };                          // the campus wall
export const AREA = { x: -366, z: -428, w: 690, h: 1086 };                              // what the soft shade, the lamp light and the grass map cover
export const FH = 2.9, GH = 3.5;                                                       // floor height, ground floor height

// style: ab (blue glass), hostel (white with colour pockets), white (N, P), plain
export const BUILDINGS = [
  { id: 'A', name: 'A Block', x0: -13, x1: 15, z0: -64, z1: -11, f: 4, style: 'ab', roof: '#efe6da' },
  { id: 'B', name: 'B Block', x0: -13, x1: 15, z0: 11, z1: 62, f: 4, style: 'ab', roof: '#efe6da' },
  { id: 'M1', name: 'M Block', x0: -57, x1: -45, z0: 13, z1: 63, f: 3, style: 'ab2', roof: '#f1e8dc' },
  { id: 'M2', of: 'M', x0: -45, x1: -28, z0: 49, z1: 63, f: 3, style: 'ab2', roof: '#f1e8dc' },
  // boys hostel C, north of the avenue
  { id: 'C1', x0: 29, x1: 38, z0: -64, z1: -12, f: 5, style: 'hostel', acc: ['#f2b233', '#3fb7a5'] },
  { id: 'C2', x0: 38, x1: 53, z0: -21, z1: -12, f: 4, style: 'hostel', acc: ['#e8663c', '#4f8fd9'] },
  { id: 'C3', x0: 45, x1: 53, z0: -45, z1: -21, f: 4, style: 'hostel', acc: ['#7bc043', '#f2b233'] },
  { id: 'C4', x0: 38, x1: 92, z0: -64, z1: -55, f: 6, style: 'hostel', acc: ['#3fb7a5', '#e8663c', '#4f8fd9', '#f2b233'] },
  { id: 'C5', x0: 82, x1: 92, z0: -55, z1: -12, f: 6, style: 'hostel', acc: ['#e8663c', '#3fb7a5', '#7bc043'] },
  // girls hostel D, south of the avenue
  { id: 'D1', x0: 29, x1: 38, z0: 12, z1: 62, f: 5, style: 'hostel', acc: ['#ef7d9b', '#f2b233'] },
  { id: 'D2', x0: 38, x1: 53, z0: 12, z1: 21, f: 4, style: 'hostel', acc: ['#3fb7a5', '#e8663c'] },
  { id: 'D3', x0: 46, x1: 54, z0: 33, z1: 53, f: 4, style: 'hostel', acc: ['#4f8fd9', '#ef7d9b'] },
  { id: 'D4', x0: 38, x1: 92, z0: 53, z1: 62, f: 6, style: 'hostel', acc: ['#f2b233', '#7bc043', '#ef7d9b', '#3fb7a5'] },
  { id: 'D5', x0: 82, x1: 92, z0: 12, z1: 53, f: 6, style: 'hostel', acc: ['#4f8fd9', '#f2b233', '#e8663c'] },
  // mess and the east side
  { id: 'G', name: 'Gobble', x0: 108, x1: 135, z0: 14, z1: 46, f: 2, style: 'mess', roof: '#f3ece0' },
  { id: 'E1', x0: 138, x1: 148, z0: -64, z1: -12, f: 5, style: 'hostel', acc: ['#4f8fd9', '#f2b233', '#e8663c'] },
  { id: 'E2', x0: 108, x1: 138, z0: -44, z1: -35, f: 5, style: 'hostel', acc: ['#7bc043', '#ef7d9b'] },
  { id: 'E3', x0: 108, x1: 138, z0: -21, z1: -12, f: 4, style: 'hostel', acc: ['#e8663c', '#3fb7a5'] },
  { id: 'E4', x0: 108, x1: 116, z0: -64, z1: -44, f: 5, style: 'hostel', acc: ['#f2b233', '#4f8fd9'] },
  { id: 'F1', x0: 160, x1: 168, z0: -64, z1: -13, f: 4, style: 'hostel', acc: ['#3fb7a5', '#f2b233'] },
  { id: 'H1', name: 'H Block', x0: 143, x1: 151, z0: 13, z1: 61, f: 3, style: 'white', roof: '#efe6da' },
  { id: 'H2', of: 'H', x0: 151, x1: 166, z0: 13, z1: 21, f: 3, style: 'white', roof: '#efe6da' },
  { id: 'H3', of: 'H', x0: 151, x1: 166, z0: 53, z1: 61, f: 3, style: 'white', roof: '#efe6da' },
  // the two white blocks in the west, with the hall between them
  { id: 'N1', name: 'N Block', x0: -134, x1: -74, z0: 31, z1: 43, f: 3, style: 'white', roof: '#f1e8dc' },
  { id: 'N2', of: 'N', x0: -134, x1: -118, z0: 43, z1: 62, f: 3, style: 'white', roof: '#f1e8dc' },
  { id: 'N3', of: 'N', x0: -92, x1: -74, z0: 43, z1: 60, f: 3, style: 'white', roof: '#f1e8dc' },
  { id: 'P1', name: 'P Block', x0: -134, x1: -74, z0: -43, z1: -31, f: 3, style: 'white', roof: '#f1e8dc' },
  { id: 'P2', of: 'P', x0: -134, x1: -118, z0: -62, z1: -43, f: 3, style: 'white', roof: '#f1e8dc' },
  { id: 'P3', of: 'P', x0: -92, x1: -74, z0: -62, z1: -43, f: 3, style: 'white', roof: '#f1e8dc' },
  // boys hostel C, the newer courts in the north
  { id: 'C6', x0: -60, x1: -50, z0: -244, z1: -180, f: 6, style: 'hostel', acc: ['#e8663c', '#4f8fd9', '#f2b233'] },
  { id: 'C7', x0: -50, x1: -8, z0: -244, z1: -235, f: 6, style: 'hostel', acc: ['#3fb7a5', '#f2b233', '#7bc043'] },
  { id: 'C8', x0: -8, x1: 2, z0: -244, z1: -180, f: 6, style: 'hostel', acc: ['#7bc043', '#e8663c', '#4f8fd9'] },
  { id: 'C9', x0: 40, x1: 50, z0: -244, z1: -180, f: 5, style: 'hostel', acc: ['#f2b233', '#3fb7a5', '#e8663c'] },
  { id: 'C10', x0: 50, x1: 92, z0: -244, z1: -235, f: 6, style: 'hostel', acc: ['#4f8fd9', '#7bc043', '#f2b233'] },
  { id: 'C11', x0: 92, x1: 102, z0: -244, z1: -180, f: 5, style: 'hostel', acc: ['#e8663c', '#f2b233', '#3fb7a5'] },
  { id: 'C12', x0: 122, x1: 164, z0: -206, z1: -196, f: 7, style: 'hostel', acc: ['#3fb7a5', '#4f8fd9', '#f2b233', '#e8663c'] },
  // girls hostel D6, south of the sports ground
  { id: 'D6', x0: 66, x1: 122, z0: 142, z1: 152, f: 6, style: 'hostel', acc: ['#ef7d9b', '#3fb7a5', '#f2b233', '#4f8fd9'] },
  // Innovation Park, on the new south side
  { id: 'I1', name: 'Innovation Hub', x0: 66, x1: 122, z0: 257, z1: 270, f: 4, style: 'ab', roof: '#efe6da' },
  { id: 'I2', name: 'Research Block', x0: 147, x1: 160, z0: 257, z1: 324, f: 4, style: 'white', roof: '#efe6da' },
  { id: 'I3', name: 'Start-up Lab', x0: 62, x1: 75, z0: 285, z1: 327, f: 3, style: 'ab2', roof: '#f1e8dc' },
  { id: 'S1', name: 'Solar Roof Block', x0: 30, x1: 42, z0: 82, z1: 126, f: 2, style: 'white', roof: '#efe6da', solar: 1 },
];

// roads: [x0,x1,z0,z1,opts]
export const ROADS = [
  { x0: -176, x1: 180, z0: -82, z1: -70.5, n: 'avenue' },        // tree-lined avenue, Gate 2 at its west end
  { x0: -148, x1: 179, z0: 66, z1: 75.5, n: 'south' },
  { x0: -148, x1: -138, z0: -264, z1: 448, n: 'west' },
  { x0: -176, x1: -138, z0: -4, z1: 6, n: 'gate1' },
  { x0: -70, x1: -60, z0: -82, z1: 75.5, n: 'mroad' },
  { x0: -26.4, x1: -17, z0: -82, z1: 75.5, n: 'abroad' },
  { x0: 17.2, x1: 27, z0: -82, z1: 75.5, n: 'zero' },
  { x0: 96, x1: 105.4, z0: -82, z1: 75.5, n: 'mess' },
  { x0: 150, x1: 158, z0: -82, z1: -9, n: 'east' },
  { x0: 170.4, x1: 179, z0: -264, z1: 448, n: 'eastroad' },
  { x0: 44, x1: 52.4, z0: 74, z1: 448, n: 'sport' },
  { x0: 44, x1: 179, z0: 122.6, z1: 130, n: 'sport2' },
  { x0: 16.5, x1: 25.5, z0: -157, z1: -80, n: 'food', col: '#e6d7bd' },
  // the newer north and south of the campus
  { x0: -148, x1: 179, z0: -166, z1: -155, n: 'north' },
  { x0: 16, x1: 26, z0: -264, z1: -155, n: 'clane' },
  { x0: -148, x1: 179, z0: -264, z1: -254, n: 'cnorth' },
  { x0: -148, x1: 179, z0: 238, z1: 248, n: 'southend' },
  { x0: 44, x1: 179, z0: 178, z1: 187, n: 'dlane' },
  // the new south side
  { x0: -148, x1: 179, z0: 438, z1: 448, n: 'southfar' },
  { x0: 44, x1: 179, z0: 338, z1: 347, n: 'cross' },
  { x0: -50, x1: -40, z0: 246, z1: 276, n: 'pitn' }, { x0: -50, x1: -40, z0: 410, z1: 440, n: 'pits' },
  { x0: -136, x1: -72, z0: -250, z1: -172, n: 'pad' },            // driving ground
];
// the public road round the campus wall and its three turnings: x0,x1,z0,z1
export const OUT = [[-217, -176, -82, -70.5], [-217, -176, -4, 6], [180, 217, -5, 5], [-232, -216, -300, 480], [216, 232, -300, 480], [-232, 232, -300, -286], [-232, 232, 466, 480]];
export const CIRCLE = { x: 22, z: -76, r: 8.5, R: 15.5 };

// paved places: t = slab | brick | tile | yard
export const PLAZAS = [
  { t: 'slab', x0: -61, x1: 28, z0: -9, z1: 9, y: .05 },            // A-B plaza
  { t: 'brick', x0: 28, x1: 178, z0: -8, z1: 8, y: .05 },           // the long avenue to Gate 3
  { t: 'slab', x0: -45, x1: -28, z0: 13, z1: 49, y: .04 },          // M court
  { t: 'brick', x0: 53, x1: 60, z0: -52, z1: -8, y: .045 }, { t: 'brick', x0: 53, x1: 60, z0: 8, z1: 52, y: .045 },
  { t: 'brick', x0: 60, x1: 82, z0: -33, z1: -30, y: .045 }, { t: 'brick', x0: 60, x1: 82, z0: 30, z1: 33, y: .045 },
  { t: 'brick', x0: 104, x1: 108, z0: 8, z1: 60, y: .045 }, { t: 'slab', x0: 108, x1: 138, z0: 46, z1: 62, y: .045 },
  { t: 'slab', x0: 116, x1: 138, z0: -35, z1: -21, y: .045 },
  { t: 'brick', x0: -138, x1: -70, z0: 24, z1: 31, y: .05 }, { t: 'brick', x0: -138, x1: -70, z0: -31, z1: -24, y: .05 },
  { t: 'yard', x0: 32, x1: 96, z0: -142, z1: -90, y: .06 },         // food truck park
  { t: 'tile', x0: 143, x1: 171, z0: 76, z1: 84, y: .05 },
  { t: 'tile', x0: 157, x1: 170, z0: 84, z1: 121, y: .05 },         // pool deck
  { t: 'tile', x0: -44, x1: -10, z0: 84, z1: 108, y: .05 },         // open stage
  { t: 'tile', x0: -176, x1: -160, z0: -14, z1: 16, y: .055 },
  { t: 'yard', x0: 92.8, x1: 96.8, z0: -50, z1: -36, y: .045 }, { t: 'yard', x0: 92.8, x1: 96.8, z0: 30, z1: 44, y: .045 }, // scooter bays
  { t: 'slab', x0: -107, x1: -101, z0: 8.7, z1: 24, y: .045 }, { t: 'slab', x0: -107, x1: -101, z0: -24, z1: -8.7, y: .045 }, // to the Big Hall doors
  { t: 'slab', x0: -7, x1: 14, z0: -112, z1: -88, y: .05 },         // the red cafe
  { t: 'yard', x0: -168.5, x1: -150, z0: 17.4, z1: 50, y: .055 }, { t: 'yard', x0: -150, x1: -146, z0: 32, z1: 39, y: .055 }, // car park by Gate 1
  { t: 'brick', x0: -31, x1: -27, z0: -235, z1: -166, y: .045 }, { t: 'brick', x0: 69, x1: 73, z0: -235, z1: -166, y: .045 }, // into the C courts
  { t: 'brick', x0: -50, x1: -8, z0: -207, z1: -203, y: .05 }, { t: 'brick', x0: 50, x1: 92, z0: -207, z1: -203, y: .05 },
  { t: 'slab', x0: 122, x1: 164, z0: -196, z1: -186, y: .045 }, { t: 'brick', x0: 141, x1: 145, z0: -186, z1: -166, y: .045 },
  { t: 'brick', x0: 66, x1: 122, z0: 152, z1: 160, y: .045 }, { t: 'brick', x0: 92, x1: 96, z0: 160, z1: 178, y: .045 },
  { t: 'slab', x0: 79, x1: 143, z0: 275, z1: 328, y: .05 }, { t: 'brick', x0: 52.4, x1: 79, z0: 275, z1: 281, y: .045 }, { t: 'brick', x0: 107, x1: 115, z0: 328, z1: 338, y: .045 }, // Innovation Park
  { t: 'yard', x0: 60, x1: 112, z0: 354, z1: 432, y: .055 }, { t: 'yard', x0: 81, x1: 91, z0: 347, z1: 354, y: .055 }, // container yard
  { t: 'yard', x0: -121, x1: -69, z0: 90, z1: 97, y: .055 },        // practice range, where one stands
];
export const LAWNS = [ // brighter lawns: x0,x1,z0,z1,colour
  [60, 82, -54, -8, '#a5d765'], [60, 82, 8, 52, '#a5d765'], [-138, -70, -24, -11, '#b9d96c'], [-138, -70, 11, 24, '#b9d96c'], [38, 45, -54, -21, '#98d068'], [38, 46, 21, 53, '#98d068'],
  [25, 32, -142, -90, '#8fd05f'], [-132, -8, -148, -88, '#a9dc6b'], [104, 168, -146, -88, '#a0d766'], [54, 118, 80, 122, '#8bcf62'], [-138, -48, 82, 130, '#9fd66a'], [117, 137, -62, -46, '#a5d765'], [152, 168, 22, 52, '#a5d765'],
  [-50, -8, -235, -178, '#98d068'], [50, 92, -235, -178, '#98d068'], [108, 168, -186, -170, '#a5d765'], [108, 168, -250, -208, '#a0d766'], [62, 126, 160, 176, '#a5d765'], [-128, 28, 140, 234, '#8bcf62'], [56, 166, 190, 235, '#a9dc6b'],
  [-103, 13, 293, 393, '#8bcf62'], [56, 166, 252, 337, '#a5d765'], [115, 167, 350, 434, '#a9dc6b'],
];

export const FENCE = { x0: -58, x1: -27, z0: -63, z1: -11 };         // building site
export const FIELD = { x0: 57, x1: 115, z0: 82, z1: 121 };           // football
export const CRICKET = { x: -70, z: -118, rx: 56, rz: 27 };
export const RANGE = { x: -95, z: 110, w: 52, d: 36 };                                 // practice range: stand on its north side, shoot south
export const TRACK = { x: -50, z: 187, a: 34, r: 27, w: 9 };                           // running track: two straights of 2a, bends of radius r, lanes w wide
export const CIRCUIT = { x: -45, z: 343, a: 58, r: 55, w: 14 };                         // race circuit in the new south, the same shape as the running track but for cars
export const onCircuit = (x, z, m = 0) => { if (SP.on) return x > -138 && x < 43 && z > 262 && z < 424; const u = Math.max(0, Math.abs(x - CIRCUIT.x) - CIRCUIT.a), d = Math.hypot(u, z - CIRCUIT.z); return d > CIRCUIT.r - m && d < CIRCUIT.r + CIRCUIT.w + m; };
export const POOL = { x0: 159.5, x1: 167.5, z0: 88, z1: 117 };

// where you can start, and what the passport collects. look = the way you face on arrival (0 = north, 90 = east)
export const PLACES = [
  { id: 'gate1', name: 'Gate 1', sub: 'Main gate', x: -166, z: 1, look: 90, c: '#e8663c', icon: '🚪', say: 'You’re in. The whole campus is yours now.' },
  { id: 'zero', name: 'Zero Point', sub: 'Bennett Circle', x: 22, z: -67.6, look: 0, c: '#f2b233', icon: '⭕', say: '"Meet me at Zero Point" means: I am still in bed.' },
  { id: 'food', name: 'Food Truck Park', sub: 'Treasure, but food', x: 30, z: -112, look: 90, c: '#e0475e', icon: '🥟', say: 'Diet starts tomorrow. Promise.' },
  { id: 'plaza', name: 'A-B Plaza', sub: 'White portals', x: -20, z: 0, look: 90, c: '#4f8fd9', icon: '🏛️', say: 'Everyone crosses here. Someone will wave.' },
  { id: 'library', name: 'Central Library', sub: 'A Block', x: -17, z: -36, look: 90, c: '#b06a3b', icon: '📚', say: 'Shhh. The charger spot is already taken.' },
  { id: 'rangeela', name: 'Rangeela Lounge', sub: 'B Block', x: -17, z: 26, look: 90, c: '#d9508a', icon: '🎨', say: 'There’s a corner here for every mood.' },
  { id: 'snap', name: 'SnapEats & House of Chow', sub: 'B Block side', x: -19, z: 48, look: 90, c: '#ee8a2d', icon: '🍜', say: 'One plate, four spoons.' },
  { id: 'mblock', name: 'M Block', sub: 'Red tables', x: -33, z: 13, look: 180, c: '#3fb7a5', icon: '🟥', say: 'Best table: the one in the shade.' },
  { id: 'nblock', name: 'N Block', sub: 'Subway & Domino\'s side', x: -104, z: 21, look: 180, c: '#5aa35a', icon: '🥪', say: 'One sub makes everything better.' },
  { id: 'pblock', name: 'P Block', sub: 'GreeNox side', x: -104, z: -21, look: 0, c: '#79b84a', icon: '🥗', say: 'Got a salad. Got fries too.' },
  { id: 'clawn', name: 'C Lawn', sub: 'C hostels', x: 66.6, z: -12, look: 0, c: '#7bc043', icon: '🌳', say: 'Sun, grass and zero plans.' },
  { id: 'maggi', name: 'Maggi Hotspot', sub: 'Red kiosk by C', x: 57, z: -10, look: 0, c: '#d8342c', icon: '🍝', say: '"Two minutes" means twenty.' },
  { id: 'southern', name: 'Southern Stories', sub: 'Dosa by D', x: 57, z: 10, look: 180, c: '#e3a51e', icon: '🥞', say: 'Dosa crisp, chutney unlimited.' },
  { id: 'dlawn', name: 'D Lawn', sub: 'D hostels', x: 66.6, z: 12, look: 180, c: '#ef7d9b', icon: '🌸', say: 'Photos come out best here.' },
  { id: 'gobble', name: 'Gobble', sub: 'The mess', x: 106, z: 26, look: 90, c: '#2e6fb8', icon: '🍛', say: 'It’s paneer today. The line is long.' },
  { id: 'surya', name: 'Surya Tuck Shop', sub: 'By C and E', x: 102, z: -54, look: 90, c: '#f29a2e', icon: '🍪', say: '"One Lays, please!" at 1 am.' },
  { id: 'gate3', name: 'Gate 3', sub: 'East end', x: 166, z: 0, look: 90, c: '#a56bc0', icon: '🚕', say: 'The auto is always "two minutes away".' },
  { id: 'hblock', name: 'H Block', sub: 'Guest side', x: 154.5, z: 32, look: 270, c: '#9aa7b5', icon: '🏡', say: 'The quietest garden on campus.' },
  { id: 'sports', name: 'Sports Complex', sub: 'Gym, Quench & pool', x: 150, z: 79, look: 180, c: '#2aa7c9', icon: '🏋️', say: 'Leg day skipped, photo taken.' },
  { id: 'courts', name: 'The Courts', sub: 'Basketball & tennis', x: 128, z: 101, look: 0, c: '#ee6b3b', icon: '🏀', say: 'Winner stays. Loser buys chai.' },
  { id: 'football', name: 'Football Ground', sub: 'Golden hour spot', x: 63, z: 101, look: 90, c: '#4caf50', icon: '⚽', say: 'One more goal, then we go.' },
  { id: 'stage', name: 'Open Air Stage', sub: 'A little imagination', x: -27, z: 104, look: 0, c: '#8a63d2', icon: '🎤', say: 'Mic check. Hello, hello, Bennett!' },
  { id: 'range', name: 'Practice Range', sub: 'South side', x: -95, z: 92, look: 180, c: '#d2562f', icon: '🎯', say: 'Cans, steel plates and zero mercy for balloons.' },
  { id: 'cricket', name: 'Cricket Ground', sub: 'North field', x: -31, z: -103, look: 300, c: '#6aa84f', icon: '🏏', say: 'Tape ball, big dreams.' },
  { id: 'kite', name: 'Kite Meadow', sub: 'North-east green', x: 122, z: -96, look: 0, c: '#ff8a5c', icon: '🪁', say: 'Practising early for kite season.' },
  { id: 'gate2', name: 'Gate 2', sub: 'Avenue end', x: -160, z: -76, look: 90, c: '#6d8f3a', icon: '🌲', say: 'The whole avenue is one long tunnel of trees.' },
  { id: 'ccourt', name: 'C Hostel Courts', sub: 'Boys hostel, C6 to C12', x: 21, z: -174, look: 0, c: '#e8663c', icon: '🏢', say: 'Twelve blocks, one shared charger.' },
  { id: 'd6', name: 'D6 Block', sub: 'Girls hostel', x: 94, z: 164, look: 0, c: '#ef7d9b', icon: '🏢', say: 'Six blocks, one very good garden.' },
  { id: 'pad', name: 'Driving Ground', sub: 'North-west', x: -104, z: -170, look: 0, c: '#4f8fd9', icon: '🏁', say: 'Wide, empty, and full of tyre marks.' },
  { id: 'track', name: 'Running Track', sub: 'South field', x: -50, z: 146, look: 180, c: '#c8553d', icon: '🏃', say: 'One lap. Just one. Maybe half.' },
  { id: 'orchard', name: 'Mango Orchard', sub: 'South-east', x: 112, z: 184, look: 180, c: '#7bc043', icon: '🥭', say: 'Best nap spot. Bring nothing.' },
  { id: 'circuit', name: 'Race Circuit', sub: 'New south side', x: -45, z: 262, look: 180, c: '#c23b30', icon: '🏎️', say: 'Two straights, two bends, no speed limit.' },
  { id: 'innov', name: 'Innovation Park', sub: 'Helipad & start-ups', x: 111, z: 322, look: 0, c: '#4f8fd9', icon: '🚁', say: 'Somebody here is building a robot that makes chai.' },
  { id: 'yard', name: 'Container Yard', sub: 'New south side', x: 86, z: 351, look: 180, c: '#b07a2c', icon: '📦', say: 'A maze made of steel boxes. Look around properly.' },
  { id: 'solar', name: 'Solar Field', sub: 'South-east', x: 149, z: 342, look: 180, c: '#f2b233', icon: '☀️', say: 'Two hundred panels, zero shade.' },
];

// ---------------------------------------------------------------- what stands where
export const solids = [];                                             // {x0,x1,z0,z1,h} or {x,z,r,h}
const CELL = 8, grid = new Map(); const key = (i, j) => i * 4096 + j;
export function regrid() { grid.clear(); for (const s of solids) enter(s); }
export function solid(s) { if (SP.on && SP.hold) s.sh = SP.hold; solids.push(s); return enter(s); }
function enter(s) {
  const x0 = s.r ? s.x - s.r : s.x0, x1 = s.r ? s.x + s.r : s.x1, z0 = s.r ? s.z - s.r : s.z0, z1 = s.r ? s.z + s.r : s.z1;
  for (let i = Math.floor(x0 / CELL); i <= Math.floor(x1 / CELL); i++) for (let j = Math.floor(z0 / CELL); j <= Math.floor(z1 / CELL); j++) { const k = key(i + 1000, j + 1000); let l = grid.get(k); if (!l) grid.set(k, l = []); l.push(s); } return s;
}
export const cellAt = (i, j) => grid.get(key(i + 1000, j + 1000)); // the list of one 8 m square, for rays (no copies)
export function unsolid(s) { s.off = true; }
let NQ = 0, NP = 0; const NEARS = Array.from({ length: 12 }, () => []); // lists are used again and again: read them at once, do not keep them
export function near(x, z, r = 0) { const out = NEARS[NP = (NP + 1) % 12], q = ++NQ; out.length = 0; for (let i = Math.floor((x - r) / CELL); i <= Math.floor((x + r) / CELL); i++) for (let j = Math.floor((z - r) / CELL); j <= Math.floor((z + r) / CELL); j++) { const l = grid.get(key(i + 1000, j + 1000)); if (l) for (const s of l) if (!s.off && s.nq !== q) { s.nq = q; out.push(s); } } return out; }
// the same list in one reused array, for the questions asked hundreds of times a frame (use it at once, never keep it)
const HIT = []; let hitN = 0; function scan(x, z, r) { HIT.length = 0; const id = ++hitN, i1 = Math.floor((x + r) / CELL), j0 = Math.floor((z - r) / CELL), j1 = Math.floor((z + r) / CELL); for (let i = Math.floor((x - r) / CELL); i <= i1; i++) for (let j = j0; j <= j1; j++) { const l = grid.get(key(i + 1000, j + 1000)); if (l) for (let k = 0; k < l.length; k++) { const s = l[k]; if (!s.off && s._h !== id) { s._h = id; HIT.push(s); } } } return HIT; }
// something taller than a person's eyes at this point? Thin poles do not count
export function tallAt(x, z, tall) { const l = grid.get(key(Math.floor(x / CELL) + 1000, Math.floor(z / CELL) + 1000)); if (l) for (let k = 0; k < l.length; k++) { const s = l[k]; if (s.off || (s.h ?? 9) <= tall) continue; if (s.r ? s.r >= .6 && (x - s.x) ** 2 + (z - s.z) ** 2 < s.r * s.r : x > s.x0 && x < s.x1 && z > s.z0 && z < s.z1) return true; } return false; }
export const inR = (r, x, z, m = 0) => x > r.x0 - m && x < r.x1 + m && z > r.z0 - m && z < r.z1 + m;
export const inBuilding = (x, z, m = 0) => BUILDINGS.some(b => inR(b, x, z, m));
export const onRoad = (x, z, m = 0) => anyR(ROADS, x, z, m) || anyO(x, z, m) || Math.hypot(x - CIRCLE.x, z - CIRCLE.z) < CIRCLE.R + m || onCircuit(x, z, m);
export const onPlaza = (x, z, m = 0) => anyR(PLAZAS, x, z, m);
function anyR(L, x, z, m) { for (let i = 0; i < L.length; i++) if (inR(L[i], x, z, m)) return true; return false; }
function anyO(x, z, m) { for (let i = 0; i < OUT.length; i++) { const r = OUT[i]; if (x > r[0] - m && x < r[1] + m && z > r[2] - m && z < r[3] + m) return true; } return false; }
export function blocked(x, z, r) { for (const s of scan(x, z, r + .1)) { if (s.r) { if (Math.hypot(x - s.x, z - s.z) < s.r + r) return s; } else { const dx = x - Math.max(s.x0, Math.min(x, s.x1)), dz = z - Math.max(s.z0, Math.min(z, s.z1)); if (dx * dx + dz * dz < r * r) return s; } } return null; }
// bushes give way to anything on four wheels: BRUSH.press flattens the one that was touched
export const BRUSH = { press: null };
// slide a circle out of everything solid; car: bushes are pushed through (p.brush counts them) and do not stop it
export function resolve(p, r, y = 0, car = false) {
  for (let it = 0; it < 3; it++) { let hit = false; for (const s of scan(p.x, p.z, r + .2)) { if (s.h !== undefined && !s.w && y > s.h - .06) continue; if (car && s.soft) { if (!it && Math.hypot(p.x - s.x, p.z - s.z) < s.r + r) { p.brush = (p.brush || 0) + 1; if (BRUSH.press) BRUSH.press(s); } continue; } if (s.r) { let dx = p.x - s.x, dz = p.z - s.z, d = Math.hypot(dx, dz), m = s.r + r; if (d < m) { if (d < 1e-4) { dx = 1; dz = 0; d = 1; } p.x = s.x + dx / d * m; p.z = s.z + dz / d * m; hit = s; } } else { const cx = Math.max(s.x0, Math.min(p.x, s.x1)), cz = Math.max(s.z0, Math.min(p.z, s.z1)); let dx = p.x - cx, dz = p.z - cz, d = Math.hypot(dx, dz); if (d < r) { if (d < 1e-4) { const a = p.x - s.x0, b = s.x1 - p.x, c = p.z - s.z0, e = s.z1 - p.z, m = Math.min(a, b, c, e); if (m === a) p.x = s.x0 - r; else if (m === b) p.x = s.x1 + r; else if (m === c) p.z = s.z0 - r; else p.z = s.z1 + r; } else { p.x = cx + dx / d * r; p.z = cz + dz / d * r; } hit = s; } } } if (!hit) return p.hit || false; p.hit = hit; } return true;
}

// how high the ground is under a point: benches, beds and steps you can hop on
export function groundAt(x, z, y) { let g = 0; for (const s of scan(x, z, .1)) { if (s.w || s.h === undefined || s.h > 1.35 || s.h > y + .12) continue; if (s.r ? Math.hypot(x - s.x, z - s.z) < s.r + .12 : (x > s.x0 - .12 && x < s.x1 + .12 && z > s.z0 - .12 && z < s.z1 + .12)) g = Math.max(g, s.h); } return g; }
