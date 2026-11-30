/**
 * Registers the four Sciensmith typefaces (Google Fonts) as @font-face
 * rules so every component can reference them via `theme.fonts` and have
 * them actually render — in Remotion Studio and in rendered output.
 *
 * Import this once, before any composition renders (see Root.tsx).
 *
 * Weights/subsets are restricted to what components actually use —
 * loading every available weight makes for hundreds of needless font
 * requests during bundling/rendering.
 */
import { loadFont as loadSpaceGrotesk } from '@remotion/google-fonts/SpaceGrotesk';
import { loadFont as loadInter } from '@remotion/google-fonts/Inter';
import { loadFont as loadJetBrainsMono } from '@remotion/google-fonts/JetBrainsMono';
import { loadFont as loadBricolageGrotesque } from '@remotion/google-fonts/BricolageGrotesque';

loadSpaceGrotesk('normal', { weights: ['600', '700'], subsets: ['latin'] });
loadInter('normal', { weights: ['400'], subsets: ['latin'] });
loadJetBrainsMono('normal', { weights: ['700'], subsets: ['latin'] });
// Brand wordmark only (TitleCard's dark variant) — see theme.ts's `fonts.wordmark`.
loadBricolageGrotesque('normal', { weights: ['700'], subsets: ['latin'] });
