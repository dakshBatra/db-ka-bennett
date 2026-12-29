// Shared lists: things you can use, things that move, places to sit, smoke and steam.
import { SP } from './spread.js';
export const SPOTS = [];     // {x,z,r,y,label,icon,act(game,spot),if(game)}
export const MOVERS = [];    // (t,dt,game)=>void
export const SEATS = [];     // {x,z,ry,h,used}
export const STEAM = [];     // {x,y,z,rate,col,size}
export const DOORS = [];     // {x,z,ry,to,name}
export const LAMPS = [];     // more pools of night light: [x, z, y, how strong, r, g, b]
export const BARE = [];      // places without grass: {x,z,r,q} or {x0,x1,z0,z1}
export const PEOPLE = [];    // people drawn into the world who only stand or sit: {x,z}
export const spot = (o) => { if (SP.on && SP.hold) o.sh = SP.hold; SPOTS.push(Object.assign({ r: 2.2, y: 2.4, icon: '✨' }, o)); return o; };
export const seat = (x, z, ry, h = .44) => { const s = { x, z, ry, h, used: null }; if (SP.on && SP.hold) s.sh = SP.hold; SEATS.push(s); return s; };
