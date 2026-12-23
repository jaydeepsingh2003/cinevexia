"use server";
/**
 * @fileOverview A movie timeline AI agent that creates chronological lists of franchise movies.
 * 
 * - getMovieTimeline - A function that generates a timeline for a given franchise.
 * - MovieTimelineInput - The input type for the getMovieTimeline function.
 * - MovieTimelineOutput - The return type for the getMovieTimeline function.
 */

import {ai} from '@/ai/genkit';
import { assertPublicAiBudget } from '@/lib/public-rate-limit';
import {z} from 'genkit';

const MovieTimelineInputSchema = z.object({
  movieFranchise: z
    .string().trim().min(1).max(240)
    .describe('The movie franchise to create a timeline for.'),
});
export type MovieTimelineInput = z.infer<typeof MovieTimelineInputSchema>;

const MovieTimelineOutputSchema = z.object({
  timeline: z
    .array(
      z.object({
        movieTitle: z.string().describe('The title of the movie.'),
        releaseYear: z.number().describe('The release year of the movie.'),
        description: z
          .string()
          .describe('A short description of the movie plot.'),
      })
    )
    .describe(
      'An array of movies in the franchise, ordered by their release year.'
    ),
});
export type MovieTimelineOutput = z.infer<typeof MovieTimelineOutputSchema>;

export async function getMovieTimeline(
  input: MovieTimelineInput
): Promise<MovieTimelineOutput> {
  const validated = MovieTimelineInputSchema.parse(input);
  await assertPublicAiBudget();
  return movieTimelineFlow(validated);
}

const prompt = ai.definePrompt({
  name: 'movieTimelinePrompt',
  input: {schema: MovieTimelineInputSchema},
  output: {schema: MovieTimelineOutputSchema},
  prompt: `You are a film expert. Create a chronological timeline of the movies in the "{{movieFranchise}}" franchise. 
  
  For each movie, provide the title, release year, and a brief one-sentence description of its plot.
  
  Order the movies by their release year, from earliest to most recent.`,
});

const movieTimelineFlow = ai.defineFlow(
  {
    name: 'movieTimelineFlow',
    inputSchema: MovieTimelineInputSchema,
    outputSchema: MovieTimelineOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
