const fs = require('fs');

// 1. Atualizar initialData.js
let initData = fs.readFileSync('src/data/initialData.js', 'utf8');

if (!initData.includes('LOCAIS_SAIDA_INICIAIS')) {
  const locaisStr = `
export const LOCAIS_SAIDA_INICIAIS = [
  { id: 'C01', nome: 'Casa 01', cor: '#FF007F', endereco: 'Av. Paulista, 1000', lat: -23.561, lng: -46.656 },
  { id: 'C02', nome: 'Casa 02', cor: '#007FFF', endereco: 'Vila Madalena', lat: -23.553, lng: -46.690 },
];
`;
  initData = initData + locaisStr;
  fs.writeFileSync('src/data/initialData.js', initData);
}

// 2. Atualizar useStore.js
let storeData = fs.readFileSync('src/store/useStore.js', 'utf8');
if (!storeData.includes('locaisSaida: LOCAIS_SAIDA_INICIAIS')) {
  // Adiciona a importação
  storeData = storeData.replace(/TEATROS_INICIAIS,/g, "TEATROS_INICIAIS, LOCAIS_SAIDA_INICIAIS,");
  
  // Adiciona estado inicial
  storeData = storeData.replace(/teatros: TEATROS_INICIAIS,/g, "teatros: TEATROS_INICIAIS,\n      locaisSaida: LOCAIS_SAIDA_INICIAIS,");

  // Adiciona métodos para locaisSaida
  const metodosLocais = `
      addLocalSaida: (local) => set((state) => ({ locaisSaida: [...state.locaisSaida, local] })),
      updateLocalSaida: (local) => set((state) => ({ locaisSaida: state.locaisSaida.map(l => l.id === local.id ? { ...l, ...local } : l) })),
      removeLocalSaida: (id) => set((state) => ({ locaisSaida: state.locaisSaida.filter(l => l.id !== id) })),
`;
  storeData = storeData.replace(/\/\/ ── SHOWS ──/, metodosLocais + '\n      // ── SHOWS ──');
  fs.writeFileSync('src/store/useStore.js', storeData);
}

console.log('Store e InitialData atualizados para Locais de Saida.');
