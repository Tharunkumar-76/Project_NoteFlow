  export interface TextChunk {
  index: number;
  content: string;
}

export function chunkText(text: string, maxChunkSize: number = 500, overlap: number = 50): TextChunk[] {
  const chunks: TextChunk[] = [];

  // Clean whitespace
  const cleanText = text.replace(/\s+/g, ' ').trim();

  if (cleanText.length === 0) return [];

  // Split by sentences first for cleaner chunks
  const sentences = cleanText.match(/[^.!?]+[.!?]+/g) || [cleanText];

  let currentChunk = '';
  let chunkIndex = 0;

  for (const sentence of sentences) {
    const trimmedSentence = sentence.trim();

    if ((currentChunk + ' ' + trimmedSentence).length > maxChunkSize && currentChunk.length > 0) {
      chunks.push({
        index: chunkIndex++,
        content: currentChunk.trim(),
      });

      // Overlap: keep last few words from previous chunk
      const words = currentChunk.split(' ');
      const overlapWords = words.slice(Math.max(0, words.length - Math.ceil(overlap / 5)));
      currentChunk = overlapWords.join(' ') + ' ' + trimmedSentence;
    } else {
      currentChunk = currentChunk ? currentChunk + ' ' + trimmedSentence : trimmedSentence;
    }
  }

  // Add remaining content
  if (currentChunk.trim().length > 0) {
    chunks.push({
      index: chunkIndex,
      content: currentChunk.trim(),
    });
  }

  return chunks;
}
