import * as walking from "./autopilot";
import * as car from "./autopilotCar";
import { isTouchDevice } from "./touchInput";

// Auto-walk for whichever puppy this device has: the walking one on computers, the car-style one
// on phones and tablets (see World).
const pilot = isTouchDevice() ? car : walking;

export const { startAutopilot, stopAutopilot, autopilotRoomName } = pilot;
