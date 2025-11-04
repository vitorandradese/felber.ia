import { GoogleGenAI, Modality } from "@google/genai";
import type { ImageState } from "../types";

// Assume process.env.API_KEY is available in the environment
const apiKey = process.env.API_KEY;
if (!apiKey) {
    throw new Error("API_KEY environment variable is not set.");
}
const ai = new GoogleGenAI({ apiKey });

/**
 * Sanitizes text input by removing invisible characters, newlines, and limiting length.
 * @param s The input string.
 * @returns A sanitized string.
 */
function sanitizeText(s: string | null | undefined): string {
  if (!s) return '';
  return s
    .replace(/\r?\n/g, ' ') // Replace newlines with spaces
    .replace(/[^\p{L}\p{N}\p{P}\p{Z}\s]/gu, '') // Allow letters, numbers, punctuation, spaces, and remove others
    .trim()
    .slice(0, 400); // Enforce a reasonable length limit
}

/**
 * Validates a hex color code.
 * @param hex The input hex string.
 * @returns A valid 6-digit hex color or a default color.
 */
function sanitizeHex(hex: string): string {
  return /^#([0-9a-fA-F]{6})$/.test(hex) ? hex : '#FFFFFF';
}

/**
 * Generates or edits an image using a text prompt and other optional assets.
 */
export const generateOrEditImage = async (
  imageAssets: Array<{ base64: string; mimeType: string }> | null,
  prompt: string,
  title: string,
  subtitle: string,
  logoImage: ImageState | null,
  referenceImage: ImageState | null,
  aspectRatio: string,
  titleFontFamily: string,
  subtitleFontFamily: string,
  logoPosition: string,
  logoSize: string,
  titleSize: string,
  titleColor: string,
  subtitleSize: string,
  subtitleColor: string,
  titleAlign: string,
  isTitleBold: boolean,
  isTitleItalic: boolean,
  isTitleUnderlined: boolean,
  isTitleShadow: boolean,
  subtitleAlign: string,
  isSubtitleBold: boolean,
  isSubtitleItalic: boolean,
  isSubtitleUnderlined: boolean,
  isSubtitleShadow: boolean,
  extraInfo: string
): Promise<string[]> => {
  try {
    const model = 'gemini-2.5-flash-image';
    const imageParts: any[] = [];
    let currentImageIndex = 0;

    // Sanitize all user inputs
    const safePrompt = sanitizeText(prompt);
    const safeTitle = sanitizeText(title);
    const safeSubtitle = sanitizeText(subtitle);
    const safeTitleColor = sanitizeHex(titleColor);
    const safeSubtitleColor = sanitizeHex(subtitleColor);
    const safeExtraInfo = sanitizeText(extraInfo);

    const sizeMap: { [key: string]: string } = {
      'Pequeno': 'small and subtle',
      'Médio': 'medium and balanced',
      'Grande': 'large and impactful',
    };
    const positionMap: { [key: string]: string } = {
        'Canto superior direito': 'top-right corner',
        'Canto inferior direito': 'bottom-right corner',
        'Canto superior esquerdo': 'top-left corner',
        'Canto inferior esquerdo': 'bottom-left corner',
        'Centralizado inferior': 'bottom-center',
    };
     const alignMap: { [key: string]: string } = {
      'Justificado': 'justified',
      'Centralizado': 'center-aligned',
      'Alinhado à Esquerda': 'left-aligned',
      'Alinhado à Direita': 'right-aligned',
    };
    
    const getStyleString = (isBold: boolean, isItalic: boolean, isUnderlined: boolean): string => {
        const styles: string[] = [];
        if (isBold) styles.push('bold');
        if (isItalic) styles.push('italic');
        if (isUnderlined) styles.push('underlined');
        return styles.length > 0 ? ` (${styles.join(', ')})` : '';
    };

    const promptLines: string[] = [];
    
    if (imageAssets && imageAssets.length > 0) {
        if (imageAssets.length === 1) {
            promptLines.push('**-- TASK --**', `Creatively edit the provided base image (at index ${currentImageIndex}).`);
        } else {
            const indices = imageAssets.map((_, i) => i).join(', ');
            promptLines.push('**-- TASK --**', `Logically and creatively fuse the concepts from the provided images (at indices ${indices}). Create a single, new, cohesive image based on the creative brief. Do not simply collage them.`);
        }
        imageAssets.forEach(asset => {
            imageParts.push({ inlineData: { data: asset.base64, mimeType: asset.mimeType } });
            currentImageIndex++;
        });
    } else {
        promptLines.push('**-- TASK --**', 'Generate a new social media post image from scratch.');
    }


    promptLines.push('\n**-- OUTPUT SPECIFICATIONS --**', `- Aspect Ratio: ${aspectRatio}`);
    promptLines.push('\n**-- CREATIVE BRIEF --**', safePrompt);
    
    const elements: string[] = [];
    if (safeTitle) {
      const titleStyleString = getStyleString(isTitleBold, isTitleItalic, isTitleUnderlined);
      let titlePrompt = `  - Title:\n    - Text: "${safeTitle}"\n    - Font Style: ${titleFontFamily}${titleStyleString}\n    - Size: ${sizeMap[titleSize] || 'medium'}\n    - Color: ${safeTitleColor}\n    - Alignment: ${alignMap[titleAlign] || 'center-aligned'}`;
      if (isTitleShadow) {
          titlePrompt += `\n    - Effect: Add a subtle drop shadow for better readability.`;
      }
      elements.push(titlePrompt);
    }
    if (safeSubtitle) {
       const subtitleStyleString = getStyleString(isSubtitleBold, isSubtitleItalic, isSubtitleUnderlined);
      let subtitlePrompt = `  - Subtitle:\n    - Text: "${safeSubtitle}"\n    - Font Style: ${subtitleFontFamily}${subtitleStyleString}\n    - Size: ${sizeMap[subtitleSize] || 'small'}\n    - Color: ${safeSubtitleColor}\n    - Alignment: ${alignMap[subtitleAlign] || 'center-aligned'}`;
      if (isSubtitleShadow) {
          subtitlePrompt += `\n    - Effect: Add a subtle drop shadow for better readability.`;
      }
      elements.push(subtitlePrompt);
    }
    if (logoImage) {
      elements.push(`  - Logo:\n    - Image Index: ${currentImageIndex}\n    - Position: ${positionMap[logoPosition] || 'top-right corner'}\n    - Size: ${sizeMap[logoSize] || 'small and subtle'}`);
      imageParts.push({ inlineData: { data: logoImage.base64, mimeType: logoImage.mimeType } });
      currentImageIndex++;
    }
    if(elements.length > 0) {
        promptLines.push('\n**-- ELEMENTS TO ADD --**', ...elements);
    }
    
    if (referenceImage) {
        promptLines.push('\n**-- STYLE REFERENCE --**', `- Use the image at index ${currentImageIndex} for style, color, and mood inspiration ONLY. DO NOT copy its content or aspect ratio.`);
        imageParts.push({ inlineData: { data: referenceImage.base64, mimeType: referenceImage.mimeType } });
        currentImageIndex++;
    }

    if (safeExtraInfo) {
        promptLines.push('\n**-- ADDITIONAL INSTRUCTIONS --**', safeExtraInfo);
    }
    
    promptLines.push('\n**-- COMPOSITION RULES (CRITICAL) --**');
    promptLines.push(`1. The final image aspect ratio MUST strictly be ${aspectRatio}. This is the most important rule.`);
    promptLines.push('2. All text and logos specified in ELEMENTS must be 100% visible, legible, and not cropped or cut off.');
    promptLines.push('3. Render all text exactly as provided, character-for-character.');
    promptLines.push('4. Maintain a safe margin (padding) around all text and logos to prevent them from touching the edges of the image.');

    const basePrompt = promptLines.join('\n');
    
    const generatedImages: string[] = [];

    // Make a single API call to avoid rate limit issues.
    const finalPrompt = `${basePrompt}\n\n-- SEED --\n${Math.random()}`; // Add random seed for variation
    const parts = [...imageParts, { text: finalPrompt }];

    const response = await ai.models.generateContent({
        model,
        contents: { parts },
        config: {
            responseModalities: [Modality.IMAGE],
        },
    });

    const candidate = response.candidates?.[0];
    if (candidate) {
        for (const part of candidate.content.parts || []) {
            if (part.inlineData?.data) {
                generatedImages.push(`data:${part.inlineData.mimeType};base64,${part.inlineData.data}`);
            }
        }
    }


    if (generatedImages.length === 0) {
      console.warn("No image data found in Gemini API response candidates.");
      return [];
    }

    return generatedImages;

  } catch (err: any) {
    console.error("Error calling Gemini API:", err);
    const message = err.message || JSON.stringify(err);

    if (message.includes('429') || message.toLowerCase().includes('quota')) {
      throw new Error('Sem crédito ou quota esgotada. Por favor, aguarde um minuto e tente novamente.');
    }
    if (message.toLowerCase().includes('api key')) {
        throw new Error('Chave de API inválida ou não configurada. Verifique suas credenciais.');
    }
    if (message.toLowerCase().includes('safety') || message.toLowerCase().includes('blocked')) {
        throw new Error('Seu prompt foi bloqueado por políticas de segurança. Tente usar um texto mais neutro.');
    }
    if (message.toLowerCase().includes('model')) {
        throw new Error('Ocorreu um problema com o modelo de IA. Tente novamente mais tarde.');
    }
    
    throw new Error("Falha ao gerar a imagem. Verifique sua chave de API e o prompt, ou tente um comando diferente.");
  }
};