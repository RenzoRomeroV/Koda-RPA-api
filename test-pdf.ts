import axios from 'axios';

async function test() {
  const pdfjsLib = await import('pdfjs-dist/legacy/build/pdf.mjs');
  
  const url = 'https://eokkqxnguzvgfzgccnku.supabase.co/storage/v1/object/public/seace_downloads/CM-107-2026-DEC2026_1774643832974_TDR_1584.pdf';
  
  console.log('Descargando PDF...');
  const response = await axios.get(url, { responseType: 'arraybuffer', timeout: 30000 });
  const buffer = Buffer.from(response.data);
  console.log(`Descargado: ${buffer.length} bytes`);
  
  const uint8Array = new Uint8Array(buffer);
  console.log('Cargando documento PDF...');
  const loadingTask = pdfjsLib.getDocument({ data: uint8Array });
  const pdfDoc = await loadingTask.promise;
  console.log(`Páginas: ${pdfDoc.numPages}`);
  
  for (let i = 1; i <= Math.min(pdfDoc.numPages, 2); i++) {
    const page = await pdfDoc.getPage(i);
    const textContent = await page.getTextContent();
    const pageText = textContent.items.map((item: any) => item.str).join(' ');
    console.log(`\n--- Página ${i} (${pageText.length} chars) ---`);
    console.log(pageText.substring(0, 500));
  }
}

test().catch(err => console.error('ERROR:', err.message));
