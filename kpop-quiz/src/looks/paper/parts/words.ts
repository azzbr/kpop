/** Shared texts come with emoji and dashes for the classic pages; here the pictures do that job. */
export const plain = (s: string) => s.replace(/[\p{Extended_Pictographic}\u200d\ufe0f\u20e3]+ ?/gu, '').replace(/ — /g, ': ').trim();
