export interface CharacterInputState {
  forward: boolean;
  backward: boolean;
  left: boolean;
  right: boolean;
  joyX: number; // -1 (left) to +1 (right)
  joyZ: number; // -1 (forward / -Z) to +1 (backward / +Z)
}

export const characterInput: CharacterInputState = {
  forward: false,
  backward: false,
  left: false,
  right: false,
  joyX: 0,
  joyZ: 0,
};
