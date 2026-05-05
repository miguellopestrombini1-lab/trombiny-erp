export const CASAS = {
  C01: { nome: 'Casa 01', cor: '#FF007F' },
  C02: { nome: 'Casa 02', cor: '#007FFF' },
};

export const CATEGORIAS = ['Câmera', 'Lente', 'Tripé', 'Memória', 'Bateria', 'Iluminação', 'Áudio', 'Monitor', 'Cabo', 'Acessório'];

export const PROFISSIONAIS_INICIAIS = [
  {
    id: 'jhonny',
    nome: 'Jhonny',
    nome_completo: 'Jhonny Trombini',
    cargo: 'Diretor de Fotografia',
    casa_base: 'C01',
    cor: '#FF007F',
    foto_perfil: null,
    idade: 32,
    local_onde_mora: 'Vila Madalena, São Paulo, SP',
    descricao_biografica: 'DOP especializado em coberturas ao vivo e eventos culturais. 10 anos de experiência.',
  },
  {
    id: 'bia',
    nome: 'Bia',
    nome_completo: 'Beatriz Cardoso',
    cargo: 'Operadora de Câmera',
    casa_base: 'C01',
    cor: '#FFD700',
    foto_perfil: null,
    idade: 28,
    local_onde_mora: 'Pinheiros, São Paulo, SP',
    descricao_biografica: 'Especialista em câmera steadicam e movimentos fluidos.',
  },
  {
    id: 'diogo',
    nome: 'Diogo',
    nome_completo: 'Diogo Ferreira',
    cargo: 'Assistente de Câmera',
    casa_base: 'C02',
    cor: '#39FF14',
    foto_perfil: null,
    idade: 25,
    local_onde_mora: 'Moema, São Paulo, SP',
    descricao_biografica: 'Foco e pulling técnico. Especialista em lentes anamórficas.',
  },
  {
    id: 'miguel',
    nome: 'Miguel',
    nome_completo: 'Miguel Santos',
    cargo: 'Técnico de Equipamentos',
    casa_base: 'C02',
    cor: '#007FFF',
    foto_perfil: null,
    idade: 30,
    local_onde_mora: 'Santo André, SP',
    descricao_biografica: 'Responsável pela manutenção, calibração e custódia do inventário.',
  },
];

export const EQUIPAMENTOS_INICIAIS = [
  { id: 'CAM-01', nome_modelo: 'Sony FX3', categoria: 'Câmera', status_saude: '🟢', localizacao_atual: 'C01', foto_real: null },
  { id: 'CAM-02', nome_modelo: 'Sony A7S III', categoria: 'Câmera', status_saude: '🟢', localizacao_atual: 'C01', foto_real: null },
  { id: 'CAM-03', nome_modelo: 'Canon R5C', categoria: 'Câmera', status_saude: '🟡', localizacao_atual: 'C02', foto_real: null, descricao_dano: 'Botão de ISO com folga' },
  { id: 'LEN-01', nome_modelo: 'Sigma 24-70mm f/2.8', categoria: 'Lente', status_saude: '🟢', localizacao_atual: 'C01', foto_real: null },
  { id: 'LEN-02', nome_modelo: 'Tamron 17-28mm f/2.8', categoria: 'Lente', status_saude: '🟢', localizacao_atual: 'C02', foto_real: null },
  { id: 'LEN-03', nome_modelo: 'Sony 85mm f/1.4 GM', categoria: 'Lente', status_saude: '🟢', localizacao_atual: 'C01', foto_real: null },
  { id: 'MEM-01', nome_modelo: 'CFexpress 256GB', categoria: 'Memória', status_saude: '🟢', localizacao_atual: 'C01', foto_real: null },
  { id: 'MEM-02', nome_modelo: 'SD 128GB V90', categoria: 'Memória', status_saude: '🟢', localizacao_atual: 'C01', foto_real: null },
  { id: 'MEM-03', nome_modelo: 'CFexpress 512GB', categoria: 'Memória', status_saude: '🟢', localizacao_atual: 'C02', foto_real: null },
  { id: 'BAT-01', nome_modelo: 'NP-FZ100 ×3', categoria: 'Bateria', status_saude: '🟢', localizacao_atual: 'C02', foto_real: null },
  { id: 'BAT-02', nome_modelo: 'NP-FZ100 ×2', categoria: 'Bateria', status_saude: '🟡', localizacao_atual: 'C01', foto_real: null, descricao_dano: 'Bateria 2 com carga reduzida' },
  { id: 'TRI-01', nome_modelo: 'Manfrotto 504X', categoria: 'Tripé', status_saude: '🟢', localizacao_atual: 'C01', foto_real: null },
  { id: 'TRI-02', nome_modelo: 'Sachtler FSB 6', categoria: 'Tripé', status_saude: '🟢', localizacao_atual: 'C02', foto_real: null },
  { id: 'ILU-01', nome_modelo: 'Aputure 300X', categoria: 'Iluminação', status_saude: '🔴', localizacao_atual: 'C02', foto_real: null, descricao_dano: 'Controlador queimado' },
  { id: 'ILU-02', nome_modelo: 'Nanlite Forza 60B', categoria: 'Iluminação', status_saude: '🟢', localizacao_atual: 'C01', foto_real: null },
  { id: 'AUD-01', nome_modelo: 'Rode Wireless GO II', categoria: 'Áudio', status_saude: '🟢', localizacao_atual: 'C01', foto_real: null },
  { id: 'AUD-02', nome_modelo: 'Zoom H6', categoria: 'Áudio', status_saude: '🟢', localizacao_atual: 'C02', foto_real: null },
  { id: 'MON-01', nome_modelo: 'Atomos Ninja V', categoria: 'Monitor', status_saude: '🟢', localizacao_atual: 'C02', foto_real: null },
];

export const TEATROS_INICIAIS = [
  { id: 'TAL', apelido: 'Teatro Alfa', endereco: 'R. Bento Freitas, 306 - República, São Paulo, SP', lat: -23.5421, lng: -46.6440, foto: null },
  { id: 'TMU', apelido: 'Teatro Municipal SP', endereco: 'Praça Ramos de Azevedo, s/n - República, São Paulo, SP', lat: -23.5452, lng: -46.6394, foto: null },
  { id: 'TSB', apelido: 'Teatro Sérgio Cardoso', endereco: 'R. Rui Barbosa, 153 - Bela Vista, São Paulo, SP', lat: -23.5607, lng: -46.6466, foto: null },
];

export const SHOWS_INICIAIS = [
  {
    id: 'show-001',
    nome: 'Cobertura — Teatro Alfa Opening',
    local_id: 'TAL',
    profissionais: ['jhonny', 'miguel'],
    equipamentos: ['CAM-01', 'LEN-01', 'MEM-01', 'AUD-01', 'TRI-01', 'BAT-02'],
    data_inicio: new Date(Date.now() - 86400000 * 2).toISOString(),
    data_fim: new Date(Date.now() - 86400000 * 2 + 18000000).toISOString(),
    status: 'Finalizado',
    retorno_casa: 'C01',
    link_backup: 'https://drive.google.com/example-alfa',
    snapshot_kit: ['CAM-01', 'LEN-01', 'MEM-01', 'AUD-01', 'TRI-01', 'BAT-02'],
    google_event_id: null,
  },
  {
    id: 'show-002',
    nome: 'Show — Teatro Municipal',
    local_id: 'TMU',
    profissionais: ['bia', 'diogo'],
    equipamentos: ['CAM-02', 'CAM-03', 'LEN-02', 'MEM-02', 'MEM-03', 'BAT-01'],
    data_inicio: new Date(Date.now() + 86400000).toISOString(),
    data_fim: new Date(Date.now() + 86400000 + 21600000).toISOString(),
    status: 'Agendado',
    retorno_casa: 'C01',
    link_backup: '',
    snapshot_kit: [],
    google_event_id: null,
  },
  {
    id: 'show-003',
    nome: 'Ensaio Fotográfico — Sérgio Cardoso',
    local_id: 'TSB',
    profissionais: ['jhonny'],
    equipamentos: ['CAM-01', 'LEN-03', 'MEM-01', 'BAT-02', 'ILU-02'],
    data_inicio: new Date(Date.now() + 86400000 * 3).toISOString(),
    data_fim: new Date(Date.now() + 86400000 * 3 + 14400000).toISOString(),
    status: 'Agendado',
    retorno_casa: 'C01',
    link_backup: '',
    snapshot_kit: [],
    google_event_id: null,
  },
];

export const AUDITORIA_INICIAL = [
  { id: 'aud-001', timestamp: new Date(Date.now() - 86400000 * 5).toISOString(), autor: 'Sistema', acao: 'CADASTRO', item: 'CAM-01', origem: null, destino: 'C01', justificativa: 'Cadastro inicial' },
  { id: 'aud-002', timestamp: new Date(Date.now() - 86400000 * 4).toISOString(), autor: 'Sistema', acao: 'CADASTRO', item: 'ILU-01', origem: null, destino: 'C02', justificativa: 'Cadastro inicial' },
  { id: 'aud-003', timestamp: new Date(Date.now() - 86400000 * 2).toISOString(), autor: 'Jhonny', acao: 'SAÍDA SHOW', item: 'CAM-01', origem: 'C01', destino: 'Teatro Alfa', justificativa: 'Show show-001' },
  { id: 'aud-004', timestamp: new Date(Date.now() - 86400000 * 2 + 21600000).toISOString(), autor: 'Sistema', acao: 'RETORNO AUTO', item: 'CAM-01', origem: 'Teatro Alfa', destino: 'C01', justificativa: 'Buffer 3h — show-001' },
  { id: 'aud-005', timestamp: new Date(Date.now() - 86400000).toISOString(), autor: 'Miguel', acao: 'ATUALIZAÇÃO SAÚDE', item: 'ILU-01', origem: '🟢', destino: '🔴', justificativa: 'Controlador queimado durante transporte' },
];

// Grupos de inventário
export const GRUPOS_INVENTARIO = [
  { id: 'cameras', nome: 'Câmeras', icone: '🎥', categorias: ['Câmera'] },
  { id: 'lentes', nome: 'Lentes', icone: '🔭', categorias: ['Lente'] },
  { id: 'armazenamento', nome: 'Armazenamento & Energia', icone: '💾', categorias: ['Memória', 'Bateria'] },
  { id: 'suporte', nome: 'Suporte & Movimento', icone: '🎯', categorias: ['Tripé'] },
  { id: 'iluminacao', nome: 'Iluminação', icone: '💡', categorias: ['Iluminação'] },
  { id: 'audio_monitor', nome: 'Áudio & Monitor', icone: '🎙️', categorias: ['Áudio', 'Monitor'] },
  { id: 'outros', nome: 'Acessórios', icone: '📦', categorias: ['Cabo', 'Acessório'] },
];

// Abas do menu (editáveis)
export const ABAS_MENU_INICIAIS = [
  { id: 'inventario', label: 'Inventários', visivel: true, ordem: 0 },
  { id: 'agenda', label: 'Agenda', visivel: true, ordem: 1 },
  { id: 'teatros', label: 'Teatros', visivel: true, ordem: 2 },
  { id: 'profissionais', label: 'Profissionais', visivel: true, ordem: 3 },
  { id: 'auditoria', label: 'Auditoria', visivel: true, ordem: 4 },
];
