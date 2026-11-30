/**
 * Remotion settings for OFFPAGE Reels. Licence basis: see README ("Licensing").
 * PNG frames keep the paper grain and halftone intact before H.264 encoding.
 */
import { Config } from '@remotion/cli/config';

Config.setVideoImageFormat('png');
Config.setOverwriteOutput(true);
Config.setChromiumOpenGlRenderer('swangle');
