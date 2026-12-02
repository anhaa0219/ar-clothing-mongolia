// Test-only helpers for garment upload tests.

export const jpg = (bytes: number) => new File([new Uint8Array(bytes)], 'tee.jpg', { type: 'image/jpeg' });
export const gif = (bytes: number) => new File([new Uint8Array(bytes)], 'tee.gif', { type: 'image/gif' });

export function form(fields: Record<string, string | File>): FormData {
  const data = new FormData();
  for (const [key, value] of Object.entries(fields)) data.append(key, value);
  return data;
}

export const prepJson = {
  garmentPng: 'aGk=',
  partsPng: 'aGk=',
  width: 400,
  height: 300,
  points: { leftShoulder: [260, 60], rightShoulder: [140, 60], leftHip: [250, 290], rightHip: [150, 290] },
};
