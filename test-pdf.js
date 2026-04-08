const { createRequire } = require('module');
const requireCustom = createRequire('file:///c:/Users/Admin/Desktop/Bot-Whatsapp/Koda-api/src/services/ai.service.ts');
const pdf = requireCustom('pdf-parse');

console.log('Type of pdf:', typeof pdf);
console.log('Keys of pdf:', Object.keys(pdf));
if (pdf.default) {
  console.log('Type of pdf.default:', typeof pdf.default);
}
