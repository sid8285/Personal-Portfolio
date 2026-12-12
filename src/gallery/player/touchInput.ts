// The on-screen joystick's current input, read by the rover every physics step.
export const touchInput = {
  active: false,
  /** -1 (back) … 1 (forward). */
  throttle: 0,
  /** -1 (right) … 1 (left), matching the keyboard's steering sign. */
  steer: 0,
};

/** Phones and tablets: no fine pointer at all. */
export const isTouchDevice = () => !(window.matchMedia?.("(any-pointer: fine)").matches ?? true);
