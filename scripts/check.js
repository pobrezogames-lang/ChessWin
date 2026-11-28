'use strict';
const fs = require('fs');
const vm = require('vm');
const path = require('path');

const htmlPath = path.join(__dirname, '..', 'public', 'index.html');
const html = fs.readFileSync(htmlPath, 'utf8');
const inlineScripts = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)]
  .map(match => match[1].trim())
  .filter(Boolean);
if (!inlineScripts.length) throw new Error('Nenhum JavaScript inline encontrado em public/index.html.');
new vm.Script(inlineScripts[inlineScripts.length - 1], { filename: 'public/index.html#client-script' });

const requiredIds = [
  'startGame', 'onlineModeHome', 'trainingModeHome', 'onlineModal',
  'createOnlineRoom', 'joinOnlineRoom', 'quickOnlineMatch', 'trainingPanel',
  'trainingHint', 'trainingNext', 'board', 'mateOverlay', 'promotionCinematic'
];
for (const id of requiredIds) {
  if (!new RegExp(`\\bid=["']${id}["']`).test(html)) {
    throw new Error(`Elemento obrigatório ausente: #${id}`);
  }
}

const fenMatches = [...html.matchAll(/fen:'([^']+)'/g)].map(match => match[1]);
if (fenMatches.length < 5) throw new Error('As cinco posições do treinamento não foram encontradas.');
for (const fen of fenMatches) {
  const ranks = fen.split(' ')[0].split('/');
  if (ranks.length !== 8) throw new Error(`FEN com número incorreto de fileiras: ${fen}`);
  for (const rank of ranks) {
    const squares = [...rank].reduce((sum, char) => sum + (/[1-8]/.test(char) ? Number(char) : 1), 0);
    if (squares !== 8) throw new Error(`FEN com fileira inválida: ${fen}`);
  }
  const board = fen.split(' ')[0].replace(/[1-8/]/g, '');
  if ([...board].filter(piece => piece.toLowerCase() === 'k').length !== 2) {
    throw new Error(`FEN deve conter dois reis: ${fen}`);
  }
}

console.log('CheckWin client: sintaxe JavaScript válida.');
console.log(`CheckWin training: ${fenMatches.length} posições FEN estruturalmente válidas.`);
console.log('CheckWin UI: IDs principais encontrados.');
