/** A text without its emoji, for a look that uses drawn signs instead. */
export const plain = (text: string) => text.replace(/(?:\p{Extended_Pictographic}|\p{Emoji_Modifier}|\p{Regional_Indicator}|\uFE0F|\u200D)+/gu, '').replace(/\s{2,}/g, ' ').replace(/\s+([,.!?])/g, '$1').trim();
