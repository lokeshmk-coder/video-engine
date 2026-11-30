/* hidden-n01-outlook: VO script + voice (plain data; read by doodle/scripts/vo.mjs). */
export const ID = 'hidden-n01-outlook';
export const OUT = 'hidden-n01';
export const FPS = 30;

export const VOICE = {
  name: 'Alistair - Clear, Neutral and Informative',
  voiceId: 'l30f87tf05uxyknGdDw6',
  modelId: 'eleven_multilingual_v2',
  settings: { stability: 0.45, similarity_boost: 0.8, style: 0.25, use_speaker_boost: true, speed: 0.95 },
};
export const PRE = 0.15;      // silence before L1
export const GAP = 0.3;       // between lines
export const TAIL = 1.0;      // after L10 (signature card rests)
export const MAX_TAKES = 3;

export const LINES = [
  ['L1', "This week, people in at least seventy-four countries opened Outlook and got nothing. No new mail. Nothing sending. And no, it wasn't your Wi-Fi."],
  ['L2', 'Over a hundred and thirty thousand people reported it within hours. So what actually broke?'],
  ['L3', "Picture Microsoft's email system as a giant restaurant kitchen, with thousands of cooks."],
  ['L4', "A supervisor keeps checking every cook: are you okay? Fail the check, and you're sent home."],
  ['L5', 'On Thursday, cooks started failing that check. A lot of them. And one by one, they were sent home.'],
  ['L6', 'The cooks still working had to handle every single order, and it was too much. Even the front door, where every order gets checked in securely, got jammed.'],
  ['L7', 'And it got worse. Every cook they brought back was instantly buried in orders, and went down again.'],
  ['L8', "Microsoft says it wasn't a hack. It traced the trouble to an earlier network upgrade, rolled back a recent change, and brought the kitchen back a little at a time."],
  ['L9', "It took almost a day. And your emails? They weren't deleted. Most were just stuck in line, waiting for a cook."],
  ['L10', 'This is Hidden Tech. Follow for the tech you use every day, especially when it breaks.'],
];
