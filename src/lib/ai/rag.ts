import { HfInference } from '@huggingface/inference';
import { query } from '@/lib/db';
import { cosineSimilarity, generateEmbedding } from './embeddings';
import type { NoteEmbedding, NoteChunk } from '@/types';

const hf = new HfInference(process.env.HF_API_TOKEN);

const CHAT_MODEL = 'mistralai/Mistral-7B-Instruct-v0.2';

interface SimilarChunk {
  chunk: NoteChunk;
  similarity: number;
}

export async function findSimilarChunks(
  questionEmbedding: number[],
  courseCode: string,
  topK: number = 5,
  noteId?: number
): Promise<SimilarChunk[]> {
  let queryStr = `
    SELECT ne.id, ne.chunk_id, ne.subject_id, ne.embedding, nc.content, nc.note_id, nc.chunk_index
    FROM note_embeddings ne
    JOIN note_chunks nc ON ne.chunk_id = nc.id
    JOIN subjects s ON ne.subject_id = s.id
  `;
  const params: any[] = [];
  
  if (noteId) {
    queryStr += ` WHERE nc.note_id = ?`;
    params.push(noteId);
  } else {
    queryStr += ` WHERE s.course_code = ?`;
    params.push(courseCode);
  }

  // Fetch all embeddings for this scope
  const embeddings = await query<(NoteEmbedding & { content: string })[]>(queryStr, params);

  if (embeddings.length === 0) return [];

  // Compute similarities
  const scored = embeddings.map((emb) => {
    const embVector = typeof emb.embedding === 'string'
      ? JSON.parse(emb.embedding)
      : emb.embedding;

    return {
      chunk: {
        id: emb.chunk_id,
        note_id: (emb as unknown as { note_id: number }).note_id,
        chunk_index: (emb as unknown as { chunk_index: number }).chunk_index,
        content: emb.content,
      } as NoteChunk,
      similarity: cosineSimilarity(questionEmbedding, embVector),
    };
  });

  // Sort by similarity and return top-K
  scored.sort((a, b) => b.similarity - a.similarity);
  return scored.slice(0, topK);
}

export async function generateAnswer(
  question: string,
  context: string,
  courseCode?: string
): Promise<string> {
  const systemPrompt = `You are NoteFlow AI, an intelligent academic assistant for VelTech University. 
You answer student doubts using ONLY the provided context from course notes. 
${courseCode ? `Current course: ${courseCode}` : ''}

Rules:
- Answer clearly and accurately using the context provided
- If the context doesn't contain relevant information, politely explain that the topic does not appear to be covered in the current notes and suggest they ask a question related to the uploaded course materials.
- Use academic language appropriate for university students
- Format your answer with proper structure (bullet points, numbered lists where helpful)
- Be concise but thorough`;

  const userPrompt = `Context from course notes:
---
${context}
---

Student's question: ${question}

Please provide a clear, well-structured answer based on the context above.`;

  try {
    let response = '';
    const stream = hf.chatCompletionStream({
      model: CHAT_MODEL,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
      max_tokens: 1024,
      temperature: 0.3,
    });

    for await (const chunk of stream) {
      const delta = chunk.choices[0]?.delta?.content;
      if (delta) {
        response += delta;
      }
    }

    return response.trim() || 'I apologize, I was unable to generate an answer. Please try rephrasing your question.';
  } catch (error: any) {
    console.error('HuggingFace chat completion failed:', error);
    throw new Error(`Failed to generate AI answer: ${error?.message || 'Unknown HF Error'}`);
  }
}

export async function askDoubt(
  question: string,
  subjectId: number,
  courseCode?: string,
  noteId?: number
): Promise<{ answer: string; chunks: SimilarChunk[] }> {
  // 1. Check for common greetings
  const normalizedQuestion = question.toLowerCase().trim().replace(/[^a-z0-9]/gi, '');
  const greetings = ['hi', 'hello', 'hey', 'hii', 'hiii', 'helo', 'helloo', 'heloo', 'helooo', 'namaste', 'greetings', 'morning', 'afternoon', 'evening'];
  if (greetings.includes(normalizedQuestion)) {
    return {
      answer: "Hi! This is your NoteFlow AI Agent. How can I help you with your studies or notes today?",
      chunks: []
    };
  }

  // 2. Generate embedding for the question
  const questionEmbedding = await generateEmbedding(question);

  // 3. Find similar chunks
  const similarChunks = await findSimilarChunks(questionEmbedding, courseCode || '', 5, noteId);

  // 3. Build context from top chunks
  const context = similarChunks
    .map((sc, i) => `[Source ${i + 1}]: ${sc.chunk.content}`)
    .join('\n\n');

  // 4. Generate AI answer
  const answer = context.length > 0
    ? await generateAnswer(question, context, courseCode)
    : 'No relevant notes found for this subject. Please make sure your teacher has uploaded notes for this course.';

  return { answer, chunks: similarChunks };
}
