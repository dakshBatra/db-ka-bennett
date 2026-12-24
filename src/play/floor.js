// How high the ground is drawn at a spot (roads and paving lie a few centimetres up), so wheels, paws and balls rest on it.
import { groundAt, onRoad, onPlaza } from '../world/layout.js';
export const floorY = (x, z) => Math.max(groundAt(x, z, .1), onRoad(x, z) ? .042 : onPlaza(x, z) ? .05 : .008);
