#!/usr/bin/env node
/**
 * Scene-plan generation — Day 8-10's automation step.
 *
 * Takes a topic string and calls an LLM to draft:
 *   1. a 6-scene narration script (same intro/[content]/outro shape as
 *      HowElectricityFlows and HowMagnetsWork), and
 *   2. a scene-by-scene plan of which *real* components each scene uses.
 *
 * This is deliberately a draft-only step. It does NOT generate .tsx
 * composition code, does NOT touch Timeline.ts or Root.tsx, and does NOT
 * call ElevenLabs. It writes a reviewable markdown script + a
 * scene-plan.json, for a human to check before anything gets built or any
 * TTS credits get spent. See ARCHITECTURE.md for how those later steps
 * (narration -> Timeline -> composition) actually work once a plan is
 * approved.
 *
 * The single most important property of this script: the LLM can only
 * report using components that actually exist. The prompt lists every
 * component's name, doc comment, and real prop types pulled live from
 * src/components/*.tsx (never hand-duplicated, so it can't go stale), and
 * every component the model claims to reuse is checked against that same
 * list after the fact — a "component" reference to anything not in
 * src/components/ is a hard validation failure, not a warning. Genuinely
 * new visual ideas are expected and fine, but they must come back tagged
 * "new" (and listed in newComponentsNeeded), never disguised as a reuse of
 * something that doesn't exist.
 *
 * Numeric frame timing (appearAt, litAt, drawDuration, etc.) is
 * deliberately NOT part of this plan — this engine's whole premise is
 * "timing is measured, never guessed" (see README.md), and at this stage
 * no narration audio exists yet to measure. Component entries get a
 * qualitative `timing` (immediate/early/mid/late) instead; real frame
 * numbers get authored in Timeline.ts, against real audio, once the plan
 * is approved and narration is generated (see ARCHITECTURE.md's "How to
 * add a third video").
 *
 * Usage:
 *   node scripts/generate-scene-plan.mjs "How a Simple Electric Motor Works"
 *   node scripts/generate-scene-plan.mjs "..." --model=claude-sonnet-5
 *   node scripts/generate-scene-plan.mjs "..." --out-dir=scene-plans/my-slug
 *
 * Offline / no-API-call mode, for testing this script's validation and
 * markdown rendering against a hand-written or previously-saved plan
 * without spending API credits:
 *   node scripts/generate-scene-plan.mjs "..." --from-json=path/to/plan.json
 *
 * Requires ANTHROPIC_API_KEY (unless --from-json is used), read the same
 * way scripts/generate-narration.mjs reads ELEVENLABS_API_KEY: from a
 * git-ignored .env file in the project root, or a real environment
 * variable. Never hardcoded here.
 *
 * Optional env override:
 *   ANTHROPIC_MODEL  (default: claude-sonnet-5)
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');
const COMPONENTS_DIR = join(ROOT, 'src', 'components');
const ANTHROPIC_VERSION = '2023-06-01';

// ---------------------------------------------------------------------
// .env loading — same hand-rolled parser as generate-narration.mjs (no
// dotenv dependency; process.env still wins if already set).
// ---------------------------------------------------------------------
function loadDotEnv() {
  const envPath = join(ROOT, '.env');
  if (!existsSync(envPath)) return;
  const lines = readFileSync(envPath, 'utf8').split('\n');
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq === -1) continue;
    const key = line.slice(0, eq).trim();
    let value = line.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (!(key in process.env)) {
      process.env[key] = value;
    }
  }
}

loadDotEnv();

// ---------------------------------------------------------------------
// Args
// ---------------------------------------------------------------------
const rawArgs = process.argv.slice(2);
const flags = new Map(
  rawArgs
    .filter((a) => a.startsWith('--'))
    .map((a) => {
      const eq = a.indexOf('=');
      return eq === -1 ? [a.slice(2), true] : [a.slice(2, eq), a.slice(eq + 1)];
    }),
);
const topic = rawArgs.find((a) => !a.startsWith('--'));

if (!topic) {
  console.error(
    [
      '',
      'ERROR: no topic given.',
      '',
      'Usage:',
      '  node scripts/generate-scene-plan.mjs "How a Simple Electric Motor Works"',
      '  node scripts/generate-scene-plan.mjs "..." --model=claude-sonnet-5',
      '  node scripts/generate-scene-plan.mjs "..." --out-dir=scene-plans/my-slug',
      '  node scripts/generate-scene-plan.mjs "..." --from-json=path/to/plan.json   # skip the API call',
      '',
    ].join('\n'),
  );
  process.exit(1);
}

const MODEL = flags.get('model') || process.env.ANTHROPIC_MODEL || 'claude-sonnet-5';
const FROM_JSON = flags.get('from-json');

function slugify(s) {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

const slug = flags.get('out-dir') || `scene-plans/${slugify(topic)}`;
const OUT_DIR = join(ROOT, slug);

// ---------------------------------------------------------------------
// Component vocabulary — pulled live from src/components/*.tsx, never
// hand-written, so the prompt can never drift stale against the real
// library the way a hand-maintained list inevitably would.
// ---------------------------------------------------------------------
function extractComponentVocabulary() {
  const files = readdirSync(COMPONENTS_DIR)
    .filter((f) => f.endsWith('.tsx'))
    .sort();

  return files.map((file) => {
    const name = file.replace(/\.tsx$/, '');
    const src = readFileSync(join(COMPONENTS_DIR, file), 'utf8');

    // The doc comment immediately above `export const <Name>: React.FC`.
    const docMatch = src.match(
      new RegExp(`/\\*\\*([\\s\\S]*?)\\*/\\s*export const ${name}: React\\.FC`),
    );
    const description = docMatch
      ? docMatch[1]
          .split('\n')
          .map((l) => l.replace(/^\s*\*\s?/, '').trim())
          .filter(Boolean)
          .join(' ')
      : '(no doc comment found above the component definition)';

    // Everything between the first `export type` and the component
    // definition itself — the real prop types (including per-prop
    // comments, and every variant for union-typed props like Electron's
    // flow/jiggle modes), verbatim from source.
    const typesStart = src.indexOf('export type');
    const defIdx = src.indexOf(`export const ${name}: React.FC`);
    const propsBlock =
      typesStart !== -1 && defIdx !== -1 ? src.slice(typesStart, defIdx).trim() : '(no exported prop types found)';

    return { name, description, propsBlock };
  });
}

// Scene-local patterns worth knowing about: private helpers that exist in
// HowMagnetsWork.tsx, not as reusable src/components/ files. Listed
// separately from the real component vocabulary above — a plan can
// propose reusing this *pattern* (kind: "pattern"), but it must never be
// reported as if it were a generic library component (kind: "component").
const SCENE_LOCAL_PATTERNS = [
  {
    name: 'AtomArrow',
    description:
      "A small scene-local compass-needle SVG shape (line + arrowhead + center dot) that rotates in place via the SVG transform attribute, from a starting angle to a target angle over [alignAt, alignAt+alignDuration]. Built once for HowMagnetsWork's \"domains\" scene (18 iron-atom needles snapping into alignment) — not a src/components/ file, so it doesn't get a generic props table here. Reuse this *pattern* (a private per-scene rotating-needle component, defined in the scene file itself) whenever a topic needs a grid of small directional icons that reorient in place; don't invent a new generically-named component for it.",
  },
  {
    name: 'coiledWireD',
    description:
      "A helper function (also defined in HowMagnetsWork.tsx) that generates an SVG path `d` string with a spring-like coil in the middle of an otherwise straight run — used for the electromagnet's coiled wire segment in the \"realWorld\" scene. It's just string generation; the actual drawing is still the real <Wire> component, which draws whatever `d` string it's given. Reuse this pattern whenever a topic needs a coiled/spiral wire segment (e.g. a solenoid, a motor's rotor coil) — describe it as \"Wire with a coiled-path d string (coiledWireD pattern)\", never as a new drawing component.",
  },
];

// Frame-level timing prop names that must never appear in a scene-plan's
// indicative `props` — those get authored later in Timeline.ts against
// real measured narration audio (see the file header comment).
const TIMING_PROP_NAMES = [
  'appearAt',
  'litAt',
  'darkAt',
  'breakAt',
  'breakDuration',
  'stopAt',
  'travelDuration',
  'drawDuration',
  'alignAt',
  'alignDuration',
  'flipAt',
  'flipDuration',
];

// ---------------------------------------------------------------------
// Prompt construction
// ---------------------------------------------------------------------
function buildPrompt(vocabulary) {
  const componentDocs = vocabulary
    .map((c) => `### ${c.name}\n${c.description}\n\n\`\`\`ts\n${c.propsBlock}\n\`\`\``)
    .join('\n\n');

  const patternDocs = SCENE_LOCAL_PATTERNS.map((p) => `### ${p.name} (pattern, not a component)\n${p.description}`).join(
    '\n\n',
  );

  const knownNames = vocabulary.map((c) => c.name).join(', ');

  return `You are drafting a scene plan for a Sciensmith science explainer video — a reviewable first draft a human will edit before anything gets built. Sciensmith's video engine (React + Remotion) has one hard rule you must follow exactly: **animation is entirely code's job, built from a fixed library of reusable components.** You are being asked which of those *real* components a new topic's scenes would use — not to invent new ones.

## The exact component library (pulled live from src/components/*.tsx — this is the complete, current list; nothing else exists)

${componentDocs}

## Scene-local patterns (private helpers, not generic components — see notes)

${patternDocs}

## The hard constraint

Known component names, and ONLY these, may ever be reported with "kind": "component": ${knownNames}.

- If a scene's idea is fully served by one or more of these, use them (kind: "component").
- If a scene's idea is the kind of thing AtomArrow or coiledWireD solved — a one-off, scene-local visual built from primitive SVG, not worth a shared library component — propose it as "kind": "pattern", named descriptively, with a clear purpose.
- If a scene genuinely needs something none of the above can express, report it as "kind": "new", explain exactly why in its "purpose", AND add it to the top-level "newComponentsNeeded" array with a "why". Do this rather than stretching an existing component's meaning past what it actually depicts, and rather than inventing a plausible-sounding component name and reporting it as "kind": "component" — that would be a fabrication this pipeline exists specifically to prevent. It is completely fine, and expected, for a first draft to surface one or two genuine gaps this way. A plan with zero flagged gaps is not automatically better than one that honestly flags a real gap.

## What NOT to do

- Never invent a component name and report it as "kind": "component". Every such name is checked by code against the real src/components/ directory after you respond; an unknown name there is a hard failure, not a warning.
- Never include frame-level timing numbers in a component's "props" (no appearAt, litAt, darkAt, breakAt, breakDuration, stopAt, travelDuration, drawDuration, alignAt, alignDuration, flipAt, flipDuration, or anything like them). This engine measures every scene's real timing from generated narration audio — nothing exists yet to measure, so inventing frame numbers now would just be guessing dressed up as precision. Use the qualitative "timing" field (immediate/early/mid/late) plus an optional free-text "timingNote" instead. "props" should only carry structural/content values: position (rough x/y within a 1920x1080 canvas), rotation, mode, text content, color variant, and similar.
- Never write narration as stage directions or bracketed notes — it is spoken prose, meant to be read aloud by a TTS voice, in the same plain-sentence style as this project's existing scripts.

## Structural conventions to match (see the two existing videos, "How Electricity Flows" and "How Magnets Work")

- Exactly 6 scenes: one intro (a hook question, paired with TitleCard), four content scenes building the idea in order, one outro (a short closing line, paired with a "dark" variant TitleCard reading "Sciensmith").
- Scene ids are short camelCase words describing that scene's beat (e.g. "currentFlow", "poles", "realWorld"), not "scene1"/"scene2".
- Narration sentences should read naturally aloud, roughly matching the length/pacing of this project's existing scene scripts (short for intro/outro, a handful of sentences for content scenes) — there is no fixed character budget, but wildly longer or shorter than the existing scripts' scenes is a signal something's off.
- It's fine, and often good, for a later scene to bridge back to a concept from an existing video (the way "realWorld" in How Magnets Work calls back to How Electricity Flows' circuit) — reusing established components across topics is exactly what this vocabulary constraint is for.

## The topic

"${topic}"

Draft the 6-scene narration script and component-usage plan for this topic now, via the emit_scene_plan tool.`;
}

// ---------------------------------------------------------------------
// Tool schema — forces structured output instead of parsing markdown
// fences out of a free-text reply.
// ---------------------------------------------------------------------
const SCENE_PLAN_TOOL = {
  name: 'emit_scene_plan',
  description:
    'Emit a 6-scene narration script and component-usage plan for a Sciensmith explainer video, built only from the supplied real component vocabulary.',
  input_schema: {
    type: 'object',
    required: ['videoId', 'title', 'summary', 'scenes'],
    properties: {
      videoId: {
        type: 'string',
        description:
          'PascalCase composition id candidate, e.g. "HowASimpleElectricMotorWorks" — matches the id a <Composition id=...> would eventually use in Root.tsx.',
      },
      title: { type: 'string', description: 'Human-readable video title, for the intro TitleCard.' },
      summary: {
        type: 'string',
        description: '2-4 sentence summary of the visual approach this plan takes, and any real gaps it hit.',
      },
      newComponentsNeeded: {
        type: 'array',
        description: 'Any visual idea that genuinely needs something not in the supplied vocabulary or patterns. Leave empty if everything is covered.',
        items: {
          type: 'object',
          required: ['name', 'why'],
          properties: {
            name: { type: 'string' },
            why: { type: 'string' },
          },
        },
      },
      scenes: {
        type: 'array',
        minItems: 6,
        maxItems: 6,
        items: {
          type: 'object',
          required: ['id', 'role', 'text', 'visualSummary', 'components'],
          properties: {
            id: { type: 'string', description: 'camelCase scene id, e.g. intro, currentFlow, outro.' },
            role: { type: 'string', enum: ['intro', 'content', 'outro'] },
            text: {
              type: 'string',
              description: 'Narration sentences for this scene — plain spoken prose, no stage directions.',
            },
            visualSummary: { type: 'string', description: 'One sentence describing what is on screen during this scene.' },
            components: {
              type: 'array',
              items: {
                type: 'object',
                required: ['kind', 'name', 'purpose', 'timing'],
                properties: {
                  kind: {
                    type: 'string',
                    enum: ['component', 'pattern', 'new'],
                    description:
                      '"component": exact name from the supplied vocabulary. "pattern": a scene-local helper in the style of AtomArrow/coiledWireD. "new": does not exist yet in any form, and must also appear in newComponentsNeeded.',
                  },
                  name: { type: 'string' },
                  purpose: { type: 'string' },
                  timing: {
                    type: 'string',
                    enum: ['immediate', 'early', 'mid', 'late'],
                    description: 'Qualitative only — real frame numbers are authored later in Timeline.ts.',
                  },
                  timingNote: { type: 'string' },
                  props: {
                    type: 'object',
                    description:
                      'Indicative structural/content props only (position, rotation, mode, text, color variant) — never frame-timing props.',
                  },
                },
              },
            },
          },
        },
      },
    },
  },
};

// ---------------------------------------------------------------------
// Anthropic call
// ---------------------------------------------------------------------
async function callAnthropic(prompt) {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    console.error(
      [
        '',
        'ERROR: ANTHROPIC_API_KEY is not set.',
        '',
        'Set it before running this script, either:',
        '  - as an environment variable for this shell, e.g.',
        '      PowerShell:  $env:ANTHROPIC_API_KEY = "your-key-here"',
        '      bash:        export ANTHROPIC_API_KEY="your-key-here"',
        '  - or in a git-ignored .env file in the project root:',
        '      ANTHROPIC_API_KEY=your-key-here',
        '',
        'Or skip the API call entirely for testing with:',
        '  node scripts/generate-scene-plan.mjs "..." --from-json=path/to/plan.json',
        '',
      ].join('\n'),
    );
    process.exit(1);
  }

  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'x-api-key': apiKey,
      'anthropic-version': ANTHROPIC_VERSION,
      'content-type': 'application/json',
    },
    body: JSON.stringify({
      model: MODEL,
      max_tokens: 8000,
      tools: [SCENE_PLAN_TOOL],
      tool_choice: { type: 'tool', name: 'emit_scene_plan' },
      messages: [{ role: 'user', content: prompt }],
    }),
  });

  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`Anthropic API error ${res.status} ${res.statusText}: ${body.slice(0, 800)}`);
  }

  const data = await res.json();
  const toolUse = data.content?.find((block) => block.type === 'tool_use' && block.name === 'emit_scene_plan');
  if (!toolUse) {
    throw new Error(`No emit_scene_plan tool call in the response: ${JSON.stringify(data).slice(0, 800)}`);
  }
  return toolUse.input;
}

// ---------------------------------------------------------------------
// Validation — the actual enforcement of "never invent a component that
// doesn't exist." Anything reported as kind:"component" is checked
// against the real directory listing, not just the prompt's good faith.
// ---------------------------------------------------------------------
function validatePlan(plan, knownComponentNames) {
  const errors = [];
  const warnings = [];

  if (!Array.isArray(plan.scenes) || plan.scenes.length !== 6) {
    errors.push(`Expected exactly 6 scenes, got ${plan.scenes?.length ?? 'none'}.`);
  }

  const scenes = plan.scenes ?? [];
  if (scenes[0]?.role !== 'intro') warnings.push('First scene\'s role is not "intro".');
  if (scenes[scenes.length - 1]?.role !== 'outro') warnings.push('Last scene\'s role is not "outro".');

  const flaggedNewNames = new Set((plan.newComponentsNeeded ?? []).map((n) => n.name));
  const seenIds = new Set();

  for (const scene of scenes) {
    if (!scene.id) {
      errors.push('A scene is missing an "id".');
    } else if (seenIds.has(scene.id)) {
      errors.push(`Duplicate scene id "${scene.id}".`);
    } else {
      seenIds.add(scene.id);
    }

    for (const c of scene.components ?? []) {
      if (c.kind === 'component' && !knownComponentNames.includes(c.name)) {
        errors.push(
          `Scene "${scene.id}" reports "${c.name}" as kind:"component", but no such component exists in src/components/. ` +
            `Known components: ${knownComponentNames.join(', ')}. This is exactly the fabrication this script's validation exists to catch.`,
        );
      }
      if (c.kind === 'new' && !flaggedNewNames.has(c.name)) {
        warnings.push(
          `Scene "${scene.id}" reports "${c.name}" as kind:"new" but it isn't listed in the top-level newComponentsNeeded — add it there so it's easy to spot at a glance.`,
        );
      }
      const leaked = Object.keys(c.props ?? {}).filter((k) => TIMING_PROP_NAMES.includes(k));
      if (leaked.length) {
        warnings.push(
          `Scene "${scene.id}" component "${c.name}" included frame-timing prop(s) [${leaked.join(', ')}] in "props" — these get authored later against real measured narration audio, not guessed here.`,
        );
      }
    }
  }

  return { errors, warnings };
}

// ---------------------------------------------------------------------
// Markdown rendering
// ---------------------------------------------------------------------
function renderMarkdown({ plan, topic, model, warnings, fromJsonPath }) {
  const lines = [];
  lines.push(`# Scene Plan Draft: ${plan.title ?? topic}`);
  lines.push('');
  lines.push(`- **Topic prompt:** ${topic}`);
  lines.push(`- **Suggested composition id:** \`${plan.videoId ?? '(none given)'}\``);
  lines.push(`- **Generated:** ${new Date().toISOString()}`);
  lines.push(`- **Source:** ${fromJsonPath ? `loaded from \`${fromJsonPath}\` (--from-json, no API call made)` : `Anthropic API, model \`${model}\``}`);
  lines.push('');
  lines.push('> **This is a draft for human review.** No composition (.tsx) code was generated, Timeline.ts and');
  lines.push('> Root.tsx were not touched, and no ElevenLabs narration audio was synthesized. See the review');
  lines.push('> checklist at the bottom before this plan is turned into anything real.');
  lines.push('');

  lines.push('## Summary');
  lines.push('');
  lines.push(plan.summary ?? '(no summary given)');
  lines.push('');

  const newNeeded = plan.newComponentsNeeded ?? [];
  lines.push('## New components needed');
  lines.push('');
  if (newNeeded.length === 0) {
    lines.push('None flagged — every scene below is built from the existing component library and its scene-local patterns.');
  } else {
    for (const n of newNeeded) {
      lines.push(`- **${n.name}** — ${n.why}`);
    }
  }
  lines.push('');

  if (warnings.length > 0) {
    lines.push('## Validation warnings (non-fatal — worth a look)');
    lines.push('');
    for (const w of warnings) {
      lines.push(`- ${w}`);
    }
    lines.push('');
  }

  lines.push('## Scenes');
  lines.push('');

  (plan.scenes ?? []).forEach((scene, i) => {
    lines.push(`### ${i + 1}. ${scene.id} _(${scene.role})_`);
    lines.push('');
    if (scene.visualSummary) {
      lines.push(`*${scene.visualSummary}*`);
      lines.push('');
    }
    lines.push('**Narration:**');
    lines.push('');
    lines.push(`> ${scene.text ?? '(no narration text given)'}`);
    lines.push('');
    lines.push(`_(${(scene.text ?? '').length} characters)_`);
    lines.push('');

    const components = scene.components ?? [];
    if (components.length === 0) {
      lines.push('**Components used:** none listed.');
    } else {
      lines.push('**Components used:**');
      lines.push('');
      lines.push('| kind | name | purpose | timing | props |');
      lines.push('|---|---|---|---|---|');
      for (const c of components) {
        const props = c.props && Object.keys(c.props).length > 0 ? '`' + JSON.stringify(c.props) + '`' : '—';
        const timing = c.timingNote ? `${c.timing} — ${c.timingNote}` : c.timing;
        lines.push(`| ${c.kind} | ${c.name} | ${c.purpose ?? ''} | ${timing ?? ''} | ${props} |`);
      }
    }
    lines.push('');
  });

  const totalChars = (plan.scenes ?? []).reduce((sum, s) => sum + (s.text?.length ?? 0), 0);
  lines.push('## Rough length estimate');
  lines.push('');
  lines.push(
    `Total narration: ${totalChars} characters. Existing videos land at roughly 14-17 characters/second spoken, ` +
      `so this is a very rough ${Math.round(totalChars / 17)}-${Math.round(totalChars / 14)}s estimate — the real number ` +
      `only exists once ElevenLabs actually synthesizes it (this script never calls ElevenLabs). Target range for this ` +
      `engine's videos so far has been 60-90s.`,
  );
  lines.push('');

  lines.push('## Review checklist');
  lines.push('');
  lines.push('- [ ] Narration reads naturally aloud (read each scene\'s text out loud, not just silently)');
  lines.push('- [ ] Every "component" row above is genuinely the right fit for what it\'s depicting, not just technically valid');
  lines.push('- [ ] Every "new" / pattern row is something you actually want to build, and is worth the scope');
  lines.push('- [ ] Scene order and pacing tell the story you want, before any code gets written');
  lines.push('- [ ] Component names were programmatically checked against src/components/ (see scene-plan.json / this run\'s console output) — no hallucinated components slipped through');
  lines.push('- [ ] Once approved: write scripts/narration/{id}.mjs from these scenes, register it in generate-narration.mjs\'s VIDEO_REGISTRY, then follow ARCHITECTURE.md\'s "How to add a third video" for Timeline.ts + the composition file');
  lines.push('');

  return lines.join('\n');
}

// ---------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------
async function main() {
  const vocabulary = extractComponentVocabulary();
  const knownComponentNames = vocabulary.map((c) => c.name);
  const prompt = buildPrompt(vocabulary);

  let plan;
  if (FROM_JSON) {
    const jsonPath = resolve(process.cwd(), FROM_JSON);
    console.log(`[scene-plan] --from-json given — loading "${jsonPath}" instead of calling the Anthropic API.`);
    plan = JSON.parse(readFileSync(jsonPath, 'utf8'));
  } else {
    console.log(`[scene-plan] Topic: "${topic}"`);
    console.log(`[scene-plan] Model: ${MODEL}`);
    console.log(`[scene-plan] Component vocabulary: ${knownComponentNames.join(', ')}`);
    console.log('[scene-plan] Calling Anthropic API...');
    plan = await callAnthropic(prompt);
  }

  const { errors, warnings } = validatePlan(plan, knownComponentNames);

  if (errors.length > 0) {
    console.error('\n[scene-plan] VALIDATION FAILED — refusing to write a draft that fabricates components:\n');
    for (const e of errors) console.error(`  - ${e}`);
    console.error('\nNo files were written.');
    process.exit(1);
  }

  if (warnings.length > 0) {
    console.log('\n[scene-plan] Validation warnings:');
    for (const w of warnings) console.log(`  - ${w}`);
  }

  mkdirSync(OUT_DIR, { recursive: true });
  const jsonOutPath = join(OUT_DIR, 'scene-plan.json');
  const mdOutPath = join(OUT_DIR, 'script.md');

  writeFileSync(
    jsonOutPath,
    JSON.stringify(
      {
        topic,
        model: FROM_JSON ? `(loaded from ${FROM_JSON})` : MODEL,
        generatedAt: new Date().toISOString(),
        ...plan,
      },
      null,
      2,
    ),
  );

  writeFileSync(mdOutPath, renderMarkdown({ plan, topic, model: MODEL, warnings, fromJsonPath: FROM_JSON }));

  console.log(`\n[scene-plan] Validation passed — every "component" reference matches a real file in src/components/.`);
  console.log(`[scene-plan] Wrote ${jsonOutPath}`);
  console.log(`[scene-plan] Wrote ${mdOutPath}`);
  console.log('\n[scene-plan] Nothing else was touched — no .tsx composition, no Timeline.ts, no Root.tsx, no ElevenLabs call.');
}

main().catch((err) => {
  console.error('Unexpected error:', err);
  process.exit(1);
});
