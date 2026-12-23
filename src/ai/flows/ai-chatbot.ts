// src/ai/flows/ai-chatbot.ts
'use server';
/**
 * @fileOverview AI chatbot flow for answering user questions about movies and providing assistance with the app.
 *
 * - aiChatbot - A function that handles the chatbot interactions.
 * - AIChatbotInput - The input type for the aiChatbot function.
 * - AIChatbotOutput - The return type for the aiChatbot function.
 */

import {ai} from '@/ai/genkit';
import { assertPublicAiBudget } from '@/lib/public-rate-limit';
import {z} from 'genkit';

const AIChatbotInputSchema = z.object({
  query: z.string().trim().min(1).max(240).describe('The user query or question.'),
});
export type AIChatbotInput = z.infer<typeof AIChatbotInputSchema>;

const AIChatbotOutputSchema = z.object({
  response: z.string().describe('The chatbot response to the user query.'),
});
export type AIChatbotOutput = z.infer<typeof AIChatbotOutputSchema>;

export async function aiChatbot(input: AIChatbotInput): Promise<AIChatbotOutput> {
  const validated = AIChatbotInputSchema.parse(input);
  await assertPublicAiBudget();
  return aiChatbotFlow(validated);
}

const prompt = ai.definePrompt({
  name: 'aiChatbotPrompt',
  input: {schema: AIChatbotInputSchema},
  output: {schema: AIChatbotOutputSchema},
  prompt: `You are a helpful AI chatbot designed to answer user questions about movies, TV shows, soundtracks, and composers, provide recommendations, and offer assistance with the FlickRecs app.
  
  User Query: {{{query}}}
  
  Please provide a concise and informative response. If the query is a question, answer it directly. If the query is a request for a movie recommendation, provide a relevant suggestion based on available movie data. If the query is related to app assistance, guide the user accordingly.
  `,
});

const aiChatbotFlow = ai.defineFlow(
  {
    name: 'aiChatbotFlow',
    inputSchema: AIChatbotInputSchema,
    outputSchema: AIChatbotOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
