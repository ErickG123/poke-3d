import { readFileSync, writeFileSync } from "node:fs";

const marker = readFileSync("apps/web/public/marker.svg", "utf8");
const content = marker.slice(
  marker.indexOf(">") + 1,
  marker.lastIndexOf("</svg>"),
);
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="210mm" height="297mm" viewBox="0 0 210 297">
<rect width="210" height="297" fill="white"/>
<g font-family="sans-serif" fill="#111">
<text x="15" y="16" font-size="6">Arena Rift XR · marcador 0</text>
<text x="15" y="24" font-size="3.5">A4 · imprimir em tamanho real (100%), sem ajustar à página.</text>
<text x="15" y="30" font-size="3.5">O quadrado preto deve medir 100 mm. Preserve a margem branca.</text>
</g>
<svg x="40.714" y="45" width="128.572" height="128.572" viewBox="0 0 9 9">${content}</svg>
<g stroke="#111" stroke-width=".4" fill="none"><path d="M55 183v3m0-1.5h100m0-1.5v3"/></g>
<g font-family="sans-serif" fill="#111" font-size="3.5">
<text x="88" y="192">100 mm</text>
<text x="15" y="207">Confira a escala com uma régua antes de usar.</text>
<text x="15" y="215">Apoie a folha na mesa ou fixe-a em suporte vertical.</text>
<text x="15" y="223">No Laboratório AR, selecione o suporte correspondente.</text>
<text x="15" y="231">Mantenha o marcador inteiro visível e evite reflexos.</text>
</g></svg>`;
writeFileSync("apps/web/public/marker-print.svg", svg);
