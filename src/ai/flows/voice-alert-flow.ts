
'use server';
/**
 * @fileOverview This file implements a Genkit flow to generate voice alerts for fraud detections.
 *
 * - generateVoiceAlert - A function that converts text alerts into audio.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';
import {googleAI} from '@genkit-ai/google-genai';

const VoiceAlertInputSchema = z.object({
  text: z.string().describe('The warning text to convert to speech.'),
  language: z.enum(['en', 'ta', 'hi']).default('en'),
});

const VoiceAlertOutputSchema = z.object({
  audioDataUri: z.string().describe('The base64 encoded audio data URI.'),
});

async function toWav(
  pcmData: Buffer,
  channels = 1,
  rate = 24000,
  sampleWidth = 2
): Promise<string> {
  // Dynamic import to handle environments where 'wav' might be tricky to resolve at build time
  const wav = await import('wav');
  
  return new Promise((resolve, reject) => {
    const writer = new wav.default.Writer({
      channels,
      sampleRate: rate,
      bitDepth: sampleWidth * 8,
    });

    let bufs: Buffer[] = [];
    writer.on('error', reject);
    writer.on('data', function (d: Buffer) {
      bufs.push(d);
    });
    writer.on('end', function () {
      resolve(Buffer.concat(bufs).toString('base64'));
    });

    writer.write(pcmData);
    writer.end();
  });
}

export async function generateVoiceAlert(input: { text: string; language: 'en' | 'ta' | 'hi' }): Promise<{ audioDataUri: string }> {
  return generateVoiceAlertFlow(input);
}

const generateVoiceAlertFlow = ai.defineFlow(
  {
    name: 'generateVoiceAlert',
    inputSchema: VoiceAlertInputSchema,
    outputSchema: VoiceAlertOutputSchema,
  },
  async (input) => {
    const { media } = await ai.generate({
      model: googleAI.model('gemini-2.5-flash-preview-tts'),
      config: {
        responseModalities: ['AUDIO'],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: 'Algenib' },
          },
        },
      },
      prompt: `Alert in ${input.language}: ${input.text}`,
    });

    if (!media || !media.url) {
      throw new Error('No audio media returned from Genkit');
    }

    const audioBuffer = Buffer.from(
      media.url.substring(media.url.indexOf(',') + 1),
      'base64'
    );

    const wavBase64 = await toWav(audioBuffer);

    return {
      audioDataUri: `data:audio/wav;base64,${wavBase64}`,
    };
  }
);
