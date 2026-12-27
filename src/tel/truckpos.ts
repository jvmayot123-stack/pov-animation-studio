import {V3} from '../sign/kit';

// Uncle Ray's truck (the memory set, truck.tsx): where the five sit. Plain data, so the blocking can use it.
// The set is built facing -z and turned round, so in the world it drives toward +z with the sun ahead.
// The kids sit with the rig's 'bench' posture (thighs level, shins down, feet on the cab floor at y 0): the hip
// pivot is then 0.316 m up (x the kid's scale) and the thigh underside 0.267 (x scale).
export const TRUCK = {
	cushion: 0.26, // seat cushion top (front seats and bench)
	rootZ: -0.55, // world z of the five sitters (they face +z, yaw 0)
	seats: [-1.0, -0.5, 0, 0.5, 1.0], // world x (squished: the puffy coats just touch)
	W: 1.32, // half width of the cab inside
	roof: 1.5,
	speed: 6, // m/s: slow enough that the trees never strobe
};
// squished: every other kid sits forward on the edge of the seat, so the puffy shoulders pass in front of each
// other instead of through each other (neighbours are 0.15-0.18 apart front to back)
const SEAT_DZ = [0, 0.15, -0.03, 0.15, 0];
export const truckSeat = (i: number): V3 => [TRUCK.seats[i], 0, TRUCK.rootZ + SEAT_DZ[i]];
// Uncle Ray at the wheel (front left, off screen): the kids laugh at his jokes
export const DRIVER: V3 = [0.6, 1.22, 0.95];
// how far a kid of this body scale sits up so the thighs rest on the cushion (thigh underside is 0.267 x scale up)
export const truckSitY = (scale: number) => TRUCK.cushion - 0.267 * scale;
