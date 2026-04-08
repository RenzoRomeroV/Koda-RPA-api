import axios from 'axios';
import Groq from 'groq-sdk';
import dotenv from 'dotenv';
import { createCanvas } from 'canvas';

dotenv.config();

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY
});

/**
 * Extract text from a PDF buffer using pdfjs-dist.
 */
async function extractTextFromPdf(buffer: Buffer): Promise<{ text: string; numPages: number }> {
  const pdfjsLib = await import('pdfjs-dist/legacy/build/pdf.mjs');

  const uint8Array = new Uint8Array(buffer);
  const loadingTask = pdfjsLib.getDocument({ data: uint8Array });
  const pdfDoc = await loadingTask.promise;

  console.log(`[AI-Service] PDF tiene ${pdfDoc.numPages} páginas.`);

  const textParts: string[] = [];

  for (let i = 1; i <= pdfDoc.numPages; i++) {
    const page = await pdfDoc.getPage(i);
    const textContent = await page.getTextContent();
    const pageText = textContent.items
      .map((item: any) => item.str)
      .join(' ');
    textParts.push(pageText);
  }

  return { text: textParts.join('\n'), numPages: pdfDoc.numPages };
}

/**
 * Convert the first pages of a PDF to PNG images (base64).
 * Uses pdfjs-dist with node-canvas for server-side rendering.
 */
async function pdfToImages(buffer: Buffer, maxPages: number = 3): Promise<string[]> {
  const pdfjsLib = await import('pdfjs-dist/legacy/build/pdf.mjs');

  const uint8Array = new Uint8Array(buffer);
  const loadingTask = pdfjsLib.getDocument({ data: uint8Array });
  const pdfDoc = await loadingTask.promise;

  const numPages = Math.min(pdfDoc.numPages, maxPages);
  const images: string[] = [];

  for (let i = 1; i <= numPages; i++) {
    const page = await pdfDoc.getPage(i);
    const viewport = page.getViewport({ scale: 2.0 }); // 2x for readability

    const canvas = createCanvas(viewport.width, viewport.height);
    const context = canvas.getContext('2d');

    // pdfjs-dist render
    await page.render({
      canvasContext: context as any,
      viewport: viewport
    }).promise;

    // Convert canvas to PNG base64
    const pngData = canvas.toBuffer('image/png');
    const base64 = pngData.toString('base64');
    images.push(base64);

    console.log(`[AI-Service] Página ${i} renderizada: ${Math.round(pngData.length / 1024)} KB`);
  }

  return images;
}

/**
 * Summarize text using Groq Llama 3.3
 */
async function summarizeText(text: string): Promise<string> {
  const prompt = `
    Eres un asistente experto en contrataciones del estado peruano (SEACE, Perú Compras, PNSU). 
    Analiza el siguiente texto de un documento de licitación y genera un resumen estructurado y profesional.
    
    El resumen DEBE incluir:
    - **📍 Objeto**: Breve descripción de qué se busca contratar.
    - **📋 Requisitos**: Requisitos mínimos del postor/proveedor.
    - **⏱️ Plazo**: Tiempos de entrega o ejecución.
    - **💰 Valor**: Monto referencial si se menciona.
    - **💳 Forma de Pago**: Cómo y cuándo se le pagará al proveedor.
    - **🛡️ Garantía**: Si piden garantía (fiel cumplimiento, carta fianza, años de garantía).
    - **⚠️ Puntos Críticos**: Advertencias o detalles importantes.

    IMPORTANTE: Al final de tu respuesta, DEBES incluir el siguiente bloque JSON EXACTAMENTE entre las marcas <<<REQUISITO_INICIO>>> y <<<REQUISITO_FIN>>>. No incluyas texto adicional fuera de las marcas para esta sección:
<<<REQUISITO_INICIO>>>
{
  "certificacions_empresa": ["Ej: ISO 9001"],
  "experiencia_necesaria": [{"rubro": "palabra clave", "monto_minimo": 0}],
  "personal_clave": [{"cargo": "nombre cargo", "certificacion": "nombre certificación", "anos_experiencia": 0}]
}
<<<REQUISITO_FIN>>>

    Usa formato Markdown con iconos para el resumen. Responde en español.
    TEXTO DEL DOCUMENTO:
    ${text.substring(0, 15000)}
  `;

  const chatCompletion = await groq.chat.completions.create({
    messages: [
      { role: 'system', content: 'Eres un analista experto en licitaciones gubernamentales en Perú.' },
      { role: 'user', content: prompt }
    ],
    model: 'llama-3.3-70b-versatile',
    temperature: 0.3,
    max_tokens: 1024,
  });

  return chatCompletion.choices[0]?.message?.content || '';
}

/**
 * Use Groq Vision to read scanned PDF pages rendered as images.
 */
async function summarizeWithVision(images: string[]): Promise<string> {
  console.log(`[AI-Service] Enviando ${images.length} imágenes a Groq Vision...`);

  // Build message content with text prompt + all page images
  const content: any[] = [
    {
      type: 'text',
      text: `Eres un analista experto en contrataciones del estado peruano.
Lee cuidadosamente las páginas de este documento de licitación y genera un resumen estructurado con:
- **📍 Objeto**: Qué se busca contratar.
- **📋 Requisitos**: Requisitos del postor.
- **⏱️ Plazo**: Tiempos de entrega.
- **💰 Valor**: Monto referencial si aparece.
- **💳 Forma de Pago**: Cómo se realizará el pago.
- **🛡️ Garantía**: Garantías requeridas.
- **⚠️ Puntos Críticos**: Detalles importantes.

IMPORTANTE: Al final de tu respuesta, DEBES incluir el siguiente bloque JSON EXACTAMENTE entre las marcas <<<REQUISITO_INICIO>>> y <<<REQUISITO_FIN>>>:
<<<REQUISITO_INICIO>>>
{
  "certificacions_empresa": ["ISO 9001"],
  "experiencia_necesaria": [{"rubro": "rubro", "monto_minimo": 0}],
  "personal_clave": [{"cargo": "cargo", "certificacion": "cert", "anos_experiencia": 0}]
}
<<<REQUISITO_FIN>>>

Responde en español. Sé directo y profesional.`
    }
  ];

  // Add each page as an image
  for (const base64 of images) {
    content.push({
      type: 'image_url',
      image_url: {
        url: `data:image/png;base64,${base64}`
      }
    });
  }

  const chatCompletion = await groq.chat.completions.create({
    messages: [
      { role: 'user', content }
    ],
    model: 'meta-llama/llama-4-scout-17b-16e-instruct',
    temperature: 0.3,
    max_tokens: 1024,
  });

  return chatCompletion.choices[0]?.message?.content || '';
}

export class AIService {
  /**
   * Downloads a PDF, extracts text, and generates a summary using AI.
   * 
   * Strategy:
   *   1. Try pdfjs-dist text extraction (fast, for digital PDFs)
   *   2. If no text found, render PDF pages to images and use Groq Vision
   */
  static async summarizePdf(url: string) {
    try {
      if (!url || url === 'No disponible') {
        throw new Error('URL de documento no válida o no disponible.');
      }

      console.log(`[AI-Service] Iniciando procesamiento de: ${url}`);

      // Convert Google Drive URLs to direct download links
      let downloadUrl = url;
      if (url.includes('drive.google.com')) {
        let fileId: string | null = null;

        // Format: /file/d/FILE_ID/view
        const matchD = url.match(/\/d\/([a-zA-Z0-9_-]+)/);
        if (matchD) fileId = matchD[1] ?? null;

        // Format: /open?id=FILE_ID or ?id=FILE_ID
        const matchId = url.match(/[?&]id=([a-zA-Z0-9_-]+)/);
        if (matchId) fileId = matchId[1] ?? null;

        if (fileId) {
          downloadUrl = `https://drive.google.com/uc?export=download&id=${fileId}&confirm=t`;
          console.log(`[AI-Service] Google Drive detectado (ID: ${fileId}). URL directa: ${downloadUrl}`);
        }
      }

      // 1. Download PDF
      const response = await axios.get(downloadUrl, {
        responseType: 'arraybuffer',
        timeout: 30000,
        maxRedirects: 5,
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
        }
      });
      let buffer = Buffer.from(response.data);
      console.log(`[AI-Service] Descargado: ${buffer.length} bytes`);

      // Check if Google Drive returned an HTML confirmation page instead of the PDF
      const header = buffer.slice(0, 20).toString('utf-8');
      if (header.includes('<!DOCTYPE') || header.includes('<html')) {
        console.log(`[AI-Service] Google Drive devolvió HTML, no el PDF. Intentando con confirm token...`);
        // Try with confirm=t parameter
        const retryUrl = downloadUrl.includes('confirm=')
          ? downloadUrl
          : `${downloadUrl}&confirm=t`;
        const retry = await axios.get(retryUrl, {
          responseType: 'arraybuffer',
          timeout: 30000,
          maxRedirects: 10,
          headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
            'Cookie': response.headers['set-cookie']?.join('; ') || ''
          }
        });
        buffer = Buffer.from(retry.data);
        console.log(`[AI-Service] Reintento: ${buffer.length} bytes`);

        // If still HTML, throw a clear error
        const retryHeader = buffer.slice(0, 20).toString('utf-8');
        if (retryHeader.includes('<!DOCTYPE') || retryHeader.includes('<html')) {
          throw new Error('Google Drive no permitió la descarga directa. El archivo puede requerir permisos especiales.');
        }
      }

      console.log(`[AI-Service] PDF descargado: ${buffer.length} bytes`);

      // 2. Try text extraction first
      const { text, numPages } = await extractTextFromPdf(buffer);
      console.log(`[AI-Service] Texto extraído: ${text.trim().length} caracteres de ${numPages} páginas`);

      let summary: string;

      if (text.trim().length > 100) {
        // Digital PDF - use text summarization (fast)
        console.log(`[AI-Service] ✅ PDF digital detectado. Usando Llama 3.3.`);
        summary = await summarizeText(text);
      } else {
        // Scanned PDF - render to images, then use Vision
        console.log(`[AI-Service] 🔍 PDF escaneado detectado. Renderizando páginas...`);
        const images = await pdfToImages(buffer, 3);
        summary = await summarizeWithVision(images);
      }

      if (!summary) {
        throw new Error('La IA no devolvió un resumen válido.');
      }

      // --- EXTRAER REQUISITOS JSON ---
      let requirements = null;
      try {
        const jsonMatch = summary.match(/<<<REQUISITO_INICIO>>>([\s\S]*?)<<<REQUISITO_FIN>>>/);
        if (jsonMatch && jsonMatch[1]) {
          requirements = JSON.parse(jsonMatch[1].trim());
          // Limpiar el resumen para que no muestre el JSON ni los marcadores al usuario
          summary = summary.replace(/<<<REQUISITO_INICIO>>>[\s\S]*?<<<REQUISITO_FIN>>>/, '').trim();
          // Eliminar posibles encabezados residuales que la IA a veces pone justo antes del JSON
          summary = summary.replace(/(Datos Técnicos|JSON de Requisitos|TECHNICAL_DATA):?\s*$/i, '').trim();
        }
      } catch (e) {
        console.error('[AI-Service] Error parseando requisitos JSON:', e);
      }

      console.log(`[AI-Service] ✅ Resumen generado exitosamente.`);
      return { 
        summary, 
        requirements // Si falló el parseo, irá como null
      };

    } catch (error: any) {
      console.error('[AI-Service] Error:', error.message);
      throw error;
    }
  }
}
