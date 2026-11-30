/** OFFPAGE FILES documentary data files (reels/<id>.json with "mode": "documentary"). */
import f001 from '../../reels/files-001-electricity.json';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const DOCUMENTARIES: Record<string, any> = { [f001.id]: f001 };
export const documentaryOf = (id: string) => {
  const d = DOCUMENTARIES[id];
  if (!d) throw new Error(`unknown documentary "${id}" (known: ${Object.keys(DOCUMENTARIES).join(', ')})`);
  return d;
};
