import {mkdir,writeFile,copyFile} from 'node:fs/promises';
const directory=new URL('../.cache/media-fixtures/',import.meta.url);
await mkdir(directory,{recursive:true});
await copyFile(new URL('../public/original/slide-1.jpeg',import.meta.url),new URL('cityline-xidmetler-hero.jpeg',directory));
const stream='BT /F1 18 Tf 24 95 Td (Cityline media upload test) Tj ET\n';
const objects=[
  '<< /Type /Catalog /Pages 2 0 R >>',
  '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
  '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 320 180] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
  '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
  `<< /Length ${Buffer.byteLength(stream)} >>\nstream\n${stream}endstream`,
];
let pdf='%PDF-1.4\n',offsets=[0];
objects.forEach((body,index)=>{offsets.push(Buffer.byteLength(pdf));pdf+=`${index+1} 0 obj\n${body}\nendobj\n`});
const xref=Buffer.byteLength(pdf);
pdf+='xref\n0 6\n0000000000 65535 f \n'+offsets.slice(1).map(n=>String(n).padStart(10,'0')+' 00000 n \n').join('');
pdf+=`trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
await writeFile(new URL('cityline-media-qa.pdf',directory),pdf);
console.log('Prepared existing Cityline image copy and a one-page PDF test fixture. No upload performed.');
