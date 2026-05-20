const fs = require('fs');

let c = fs.readFileSync('src/data/initialData.js', 'utf8');
const newEq = fs.readFileSync('newEquips.txt', 'utf8');

c = c.replace(/export const EQUIPAMENTOS_INICIAIS = \[[\s\S]*?\];/, newEq.trim());

// Atualizar nome com Emojis
c = c.replace(/nome: 'Jhonny'/, "nome: '💛 Jhonny'");
c = c.replace(/nome: 'Bia'/, "nome: '🩷 Bia'");
c = c.replace(/nome: 'Diogo'/, "nome: '🤓 Diogo'");
c = c.replace(/nome: 'Miguel'/, "nome: '🦾 Miguel'");

fs.writeFileSync('src/data/initialData.js', c);
console.log('Update done');
