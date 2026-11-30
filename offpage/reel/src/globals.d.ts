/* The paper kit and the bumpers are plain browser scripts from offpage/paper/js that attach to window. */
/* eslint-disable @typescript-eslint/no-explicit-any */
declare global {
  interface Window {
    PAPER: any;
    OFFPAGE_BUMPERS: any;
    OFFPAGE_BUMPER_CONFIG: any;
  }
}
export {};
