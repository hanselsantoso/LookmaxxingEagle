export interface Point { x: number; y: number; visibility: number; }

export interface PoseFrame {
  t: number;                  // camera frame timestamp (ms)
  leftShoulder: Point; rightShoulder: Point;
  leftElbow: Point;    rightElbow: Point;
  leftWrist: Point;    rightWrist: Point;
  leftHip: Point;      rightHip: Point;
}

export interface FlapEvent {
  arm: 'left' | 'right';
  t: number;
  minAngle: number;
  curlDuration: number;
  quality: number;
}

export interface CursorState {
  visible: boolean;
  x: number; y: number;
  hand: 'left' | 'right' | null;
  dwellProgress: number;
  hoverTarget: string | null;
}

export interface VisionFrame {
  flaps: FlapEvent[];
  cursor: CursorState;
  torsoLen: number;
  leftAngle: number;
  rightAngle: number;
  presence: 'none' | 'too_far' | 'too_close' | 'ok';
  armsVisible: boolean;
}
