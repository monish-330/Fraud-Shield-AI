'use server';
/**
 * @fileOverview This file implements a Genkit flow to generate detailed, human-readable explanations
 * for why a message is considered fraudulent, based on provided risk indicators.
 *
 * - fraudExplanationGenerator - A function that orchestrates the explanation generation process.
 * - FraudExplanationGeneratorInput - The input type for the fraudExplanationGenerator function.
 * - FraudExplanationGeneratorOutput - The return type for the fraudExplanationGenerator function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const FraudExplanationGeneratorInputSchema = z.object({
  message: z.string().describe('The original suspicious message.'),
  languageUsed: z
    .string()
    .describe(
      'The language in which the explanation should be generated (e.g., "English", "Tamil", "Hindi").'
    ),
  riskScore: z
    .number()
    .min(0)
    .max(100)
    .describe('The calculated fraud risk score (0-100).'),
  riskLevel: z
    .enum(['Low', 'Medium', 'High'])
    .describe('The calculated fraud risk level.'),
  reasons: z
    .array(z.string())
    .describe('A list of specific rule-based reasons identified for the fraud risk.'),
  detectedCategories: z
    .array(z.string())
    .describe(
      'A list of fraud categories detected in the message (e.g., "Urgency", "Financial", "Suspicious Link").'
    ),
});
export type FraudExplanationGeneratorInput = z.infer<
  typeof FraudExplanationGeneratorInputSchema
>;

const FraudExplanationGeneratorOutputSchema = z.object({
  explanation: z
    .string()
    .describe(
      'A detailed, human-readable explanation of why the message is considered fraudulent, synthesized from the provided indicators.'
    ),
});
export type FraudExplanationGeneratorOutput = z.infer<
  typeof FraudExplanationGeneratorOutputSchema
>;

export async function fraudExplanationGenerator(
  input: FraudExplanationGeneratorInput
): Promise<FraudExplanationGeneratorOutput> {
  return fraudExplanationGeneratorFlow(input);
}

const fraudExplanationPrompt = ai.definePrompt({
  name: 'fraudExplanationPrompt',
  input: {schema: FraudExplanationGeneratorInputSchema},
  output: {schema: FraudExplanationGeneratorOutputSchema},
  prompt: `You are an expert fraud analyst. Your task is to provide a clear, human-readable explanation for why a given message is considered suspicious, based on specific indicators. The explanation should help the user understand the risk factors and identify similar threats in the future.

Here are the details for your analysis:
Original Message: {{{message}}}
Detected Language: {{{languageUsed}}}
Fraud Risk Score: {{{riskScore}}}
Fraud Risk Level: {{{riskLevel}}}
Identified Reasons:
{{#each reasons}}- {{{this}}}
{{/each}}
Detected Fraud Categories:
{{#each detectedCategories}}- {{{this}}}
{{/each}}

Based on this information, provide a detailed explanation in {{{languageUsed}}} that clarifies the specific risk factors involved and how to identify similar threats. Focus on synthesizing the provided reasons and categories into a coherent narrative. The explanation should be concise, informative, and actionable. Start with a summary of the risk level and score, then elaborate on the reasons and categories.`,
});

const fraudExplanationGeneratorFlow = ai.defineFlow(
  {
    name: 'fraudExplanationGeneratorFlow',
    inputSchema: FraudExplanationGeneratorInputSchema,
    outputSchema: FraudExplanationGeneratorOutputSchema,
  },
  async input => {
    const {output} = await fraudExplanationPrompt(input);
    return output!;
  }
);
