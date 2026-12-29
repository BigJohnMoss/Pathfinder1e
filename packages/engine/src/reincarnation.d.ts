export function rollReincarnationForm(table: string, random?: () => number):
  | { rolls: number[]; name?: undefined }
  | { rolls: number[]; name: string; strength: number; dexterity: number; constitution: number };
