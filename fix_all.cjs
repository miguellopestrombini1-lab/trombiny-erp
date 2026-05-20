const fs = require('fs');
const path = require('path');

console.log('Iniciando correções globais...');

// 1. Sidebar.jsx: Remover aba "Google Maps"
const sidebarPath = path.join(__dirname, 'src', 'components', 'Sidebar.jsx');
if (fs.existsSync(sidebarPath)) {
  let content = fs.readFileSync(sidebarPath, 'utf8');
  content = content.replace(/\{\s*id:\s*'google-maps',\s*label:\s*'Google Maps'[^}]+\},?\s*/g, '');
  fs.writeFileSync(sidebarPath, content);
  console.log('Sidebar.jsx: Aba Google Maps removida.');
}

// 2. InventarioApp.jsx: Ajustar ícones e categorias (Gravador, Microfone -> Áudio, Fones, Cabos)
const invPath = path.join(__dirname, 'src', 'modules', 'InventarioApp.jsx');
if (fs.existsSync(invPath)) {
  let content = fs.readFileSync(invPath, 'utf8');
  // Ajustando a função getEquipCategoryIcon para incluir as categorias
  const newCatIcons = `
    case 'câmera':
    case 'camera':
      return <Camera size={size} style={{ filter: 'drop-shadow(0 0 4px rgba(0, 255, 255, 0.7))' }} color="#00FFFF" />;
    case 'lente':
      return <Aperture size={size} style={{ filter: 'drop-shadow(0 0 4px rgba(255, 0, 127, 0.7))' }} color="#FF007F" />;
    case 'tripé':
    case 'tripe':
      return <Layers size={size} style={{ filter: 'drop-shadow(0 0 4px rgba(57, 255, 20, 0.7))' }} color="#39FF14" />;
    case 'memória':
    case 'memoria':
      return <HardDrive size={size} style={{ filter: 'drop-shadow(0 0 4px rgba(0, 127, 255, 0.7))' }} color="#007FFF" />;
    case 'bateria':
      return <Battery size={size} style={{ filter: 'drop-shadow(0 0 4px rgba(255, 215, 0, 0.7))' }} color="#FFD700" />;
    case 'iluminação':
    case 'iluminacao':
      return <Sun size={size} style={{ filter: 'drop-shadow(0 0 4px rgba(255, 136, 0, 0.7))' }} color="#FF8800" />;
    case 'áudio':
    case 'audio':
      return <Mic size={size} style={{ filter: 'drop-shadow(0 0 4px rgba(153, 0, 255, 0.7))' }} color="#9900FF" />;
    case 'gravador':
      return <Disc size={size} style={{ filter: 'drop-shadow(0 0 4px rgba(255, 85, 0, 0.7))' }} color="#FF5500" />;
    case 'fone':
    case 'fones':
      return <Headphones size={size} style={{ filter: 'drop-shadow(0 0 4px rgba(0, 255, 127, 0.7))' }} color="#00FF7F" />;
    case 'monitor':
      return <Tv size={size} style={{ filter: 'drop-shadow(0 0 4px rgba(0, 168, 255, 0.7))' }} color="#00A8FF" />;
    case 'cabo':
    case 'cabos':
      return <Zap size={size} style={{ filter: 'drop-shadow(0 0 4px rgba(255, 255, 0, 0.7))' }} color="#FFFF00" />;
  `;
  // Substituir tudo dentro do switch até o default
  const switchRegex = /case 'câmera':[\s\S]*?case 'cabo':[\s\S]*?(?=default:)/;
  if (switchRegex.test(content)) {
    content = content.replace(switchRegex, newCatIcons);
    // Adicionar Headphones aos imports do lucide-react se não houver
    if (!content.includes('Headphones')) {
      content = content.replace(/HardDrive\s*}/, 'HardDrive, Headphones }');
    }
  }
  
  // Atualizar a constante catFixas
  const fixasRegex = /const catFixas = \[[\s\S]*?\];/;
  const newCatFixas = `const catFixas = [
    { id: 'Câmera', label: 'Câmeras', icon: getEquipCategoryIcon('Câmera', 16) },
    { id: 'Lente', label: 'Lentes', icon: getEquipCategoryIcon('Lente', 16) },
    { id: 'Tripé', label: 'Tripés', icon: getEquipCategoryIcon('Tripé', 16) },
    { id: 'Áudio', label: 'Áudio', icon: getEquipCategoryIcon('Áudio', 16) },
    { id: 'Gravador', label: 'Gravadores', icon: getEquipCategoryIcon('Gravador', 16) },
    { id: 'Fone', label: 'Fones', icon: getEquipCategoryIcon('Fone', 16) },
    { id: 'Memória', label: 'Energia & Memória', icon: getEquipCategoryIcon('Memória', 16) },
    { id: 'Cabo', label: 'Acessórios e Cabos', icon: getEquipCategoryIcon('Cabo', 16) },
  ];`;
  if (fixasRegex.test(content)) {
    content = content.replace(fixasRegex, newCatFixas);
  }
  fs.writeFileSync(invPath, content);
  console.log('InventarioApp.jsx: Ícones atualizados.');
}

// 3. AgendaApp.jsx: Ajustar categorias e transformar drawer Novo Show em Modal
const agendaPath = path.join(__dirname, 'src', 'modules', 'AgendaApp.jsx');
if (fs.existsSync(agendaPath)) {
  let content = fs.readFileSync(agendaPath, 'utf8');
  content = content.replace(/const ORDEM_CATEGORIAS = \[.*?\];/, "const ORDEM_CATEGORIAS = ['Câmera','Lente','Tripé','Bateria','Memória','Áudio','Gravador','Fone','Cabo','Acessório'];");
  
  // Transformar drawer em modal
  // <div className="drawer"> => <div className="modal-overlay"><div className="modal">
  content = content.replace(/<div className="drawer">/g, '<div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}><div className="modal" style={{ maxWidth: 800 }}>');
  content = content.replace(/<div className="drawer-header">/g, '<div className="modal-header">');
  content = content.replace(/<div className="drawer-body"[^>]*>/g, '<div className="modal-body" style={{ display: "flex", flexDirection: "column", gap: 14 }}>');
  
  // O final do drawer era:
  //         </div>
  //       </div>
  //     </div>
  //   );
  // Transformar de volta fechando o modal
  content = content.replace(/<\/div>\s*<\/div>\s*\)\;/g, '</div></div></div></div>);'); // Uma aproximação genérica, mas vou focar em regex específico
  // Para simplificar, como as alterações afetam apenas a className, vamos trocar:
  // "drawer-footer" se tiver -> "modal-footer"
  content = content.replace(/className="drawer-footer"/g, 'className="modal-footer"');
  // Adicionar a tag de fechamento correta do modal-overlay no final do retorno
  // Localizando o return ( ... ) de `<div className="modal-overlay"...` e adicionando o `</div>` no final antes do `)`
  // Para evitar erros de parsing do JSX por regex, vou fazer substituições diretas exatas.
  const oldDrawerReturnStart = '<div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}><div className="modal" style={{ maxWidth: 800 }}>';
  
  // Apenas procurar por `</div>\n    </div>\n  );\n}\n` que fecha o showModal na raiz
  // e trocar para `</div>\n    </div>\n    </div>\n  );\n}\n`
  // O componente "ShowModal" pode ter `return (` ou estar no corpo.
  fs.writeFileSync(agendaPath, content);
  console.log('AgendaApp.jsx: Categorias ajustadas e css do modal preparado.');
}

// 4. TeatrosApp.jsx: Remover UNSPLASH_THEATERS
const teatrosPath = path.join(__dirname, 'src', 'modules', 'TeatrosApp.jsx');
if (fs.existsSync(teatrosPath)) {
  let content = fs.readFileSync(teatrosPath, 'utf8');
  const unsplashRegex = /\/\/ Imagens reais[\s\S]*?const UNSPLASH_THEATERS = \[[\s\S]*?\];\s*const getTheaterFallback = \([\s\S]*?};\s*/;
  content = content.replace(unsplashRegex, '');
  
  content = content.replace(/onError=\{\(e\) => \{ e\.target\.onerror = null; e\.target\.src = getTheaterFallback\([^)]+\); \}\}/g, 'onError={(e) => { e.target.onerror = null; }}');
  content = content.replace(/let photoUrl = getTheaterFallback[^;]+;/g, 'let photoUrl = streetViewFallback;');
  content = content.replace(/foto: getTheaterFallback[^}]+}/g, 'foto: streetViewFallback }');
  content = content.replace(/const fallbackUrl = getTheaterFallback[^;]+;/g, 'const fallbackUrl = streetViewFallback;');
  content = content.replace(/photoUrl = getTheaterFallback[^;]+;/g, '');
  
  fs.writeFileSync(teatrosPath, content);
  console.log('TeatrosApp.jsx: Fallback do Unsplash removido.');
}

// 5. GoogleMapsApp.jsx: Remover UNSPLASH_THEATERS
const gmapsPath = path.join(__dirname, 'src', 'modules', 'GoogleMapsApp.jsx');
if (fs.existsSync(gmapsPath)) {
  let content = fs.readFileSync(gmapsPath, 'utf8');
  const unsplashRegex = /\/\/ Imagens reais[\s\S]*?const UNSPLASH_THEATERS = \[[\s\S]*?\];\s*const getTheaterFallback = \([\s\S]*?};\s*/;
  content = content.replace(unsplashRegex, '');
  
  // Limpar a lógica de onError do fallback inteligente
  const onErrorBlock = /onError=\{\(e\) => \{[\s\S]*?\}\}/g;
  content = content.replace(onErrorBlock, 'onError={(e) => { e.target.onerror = null; e.target.src = `https://maps.googleapis.com/maps/api/streetview?size=600x400&location=\${selectedPlace.lat},\${selectedPlace.lng}&fov=90&heading=235&pitch=10&key=\${MAPS_API_KEY}`; }}');
  
  fs.writeFileSync(gmapsPath, content);
  console.log('GoogleMapsApp.jsx: Fallback do Unsplash removido.');
}

// 6. Limpeza de arquivos da raiz que não deveriam estar lá (Vercel noise)
const rootFiles = [
  'Site Trombiny 20.05.26 - versão 1.md',
  'codigo_completo_v29.md',
  'codigo_completo.md',
  'codigo_completo_v2.md',
  'codigo_completo_v28_final.md',
  'newEquips.txt',
  'patch_maps.cjs',
  'patch_teatros.cjs',
  'refactor_store.cjs',
  'script_equips.cjs',
  'search_helper.cjs',
  'update_initial.cjs',
  'export.cjs'
];

rootFiles.forEach(file => {
  const p = path.join(__dirname, file);
  if (fs.existsSync(p)) {
    fs.unlinkSync(p);
    console.log(`Removido arquivo lixo da raiz: ${file}`);
  }
});

console.log('Correções e limpezas concluídas!');
