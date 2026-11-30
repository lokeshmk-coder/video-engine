/*
 * OFFPAGE helpers plus the build tools, loaded at import. This is the module the
 * paper engine scripts import. Use lib/base.mjs where the tools may be absent.
 */
export * from './base.mjs';
import { loadPackage } from './base.mjs';

export const FFMPEG = loadPackage('ffmpeg-static');
export const FFPROBE = loadPackage('ffprobe-static').path;
export const chromium = loadPackage('playwright').chromium;
