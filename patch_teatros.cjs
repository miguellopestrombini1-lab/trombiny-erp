const fs = require('fs');
const path = require('path');

const teatrosPath = path.join(__dirname, 'src', 'modules', 'TeatrosApp.jsx');
let content = fs.readFileSync(teatrosPath, 'utf8');

// 1. Substituir a imagem da lista lateral
const listOld = `{t.foto ? <img src={t.foto} style={{ width: '100%', height: '100%', objectFit: 'cover' }}/> : <Theater size={16} color="var(--text3)"/>}`;
const listNew = `<img src={t.foto || \`https://maps.googleapis.com/maps/api/streetview?size=100x100&location=\${t.lat},\${t.lng}&fov=90&heading=235&pitch=10&key=\${MAPS_API_KEY}\`} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} onError={(e) => { e.target.onerror = null; e.target.src = getTheaterFallback(t.id); }} />`;

if (content.includes(listOld)) {
  content = content.replace(listOld, listNew);
  console.log('1. Sidebar image replaced!');
} else {
  console.log('1. Sidebar image target not found, trying fallback matching...');
  // Tentar encontrar a div inteira
  const divSidebarOld = `<div style={{ width: 40, height: 40, borderRadius: 6, background: '#1a1a24', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>\r\n                          {t.foto ? <img src={t.foto} style={{ width: '100%', height: '100%', objectFit: 'cover' }}/> : <Theater size={16} color="var(--text3)"/>}\r\n                        </div>`;
  const divSidebarOldLF = `<div style={{ width: 40, height: 40, borderRadius: 6, background: '#1a1a24', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>\n                          {t.foto ? <img src={t.foto} style={{ width: '100%', height: '100%', objectFit: 'cover' }}/> : <Theater size={16} color="var(--text3)"/>}\n                        </div>`;
  const divSidebarNew = `<div style={{ width: 40, height: 40, borderRadius: 6, background: '#1a1a24', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>\n                          <img src={t.foto || \`https://maps.googleapis.com/maps/api/streetview?size=100x100&location=\${t.lat},\${t.lng}&fov=90&heading=235&pitch=10&key=\${MAPS_API_KEY}\`} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} onError={(e) => { e.target.onerror = null; e.target.src = getTheaterFallback(t.id); }} />\n                        </div>`;
  
  if (content.includes(divSidebarOld)) {
    content = content.replace(divSidebarOld, divSidebarNew);
    console.log('1. Sidebar image (CRLF) replaced!');
  } else if (content.includes(divSidebarOldLF)) {
    content = content.replace(divSidebarOldLF, divSidebarNew);
    console.log('1. Sidebar image (LF) replaced!');
  }
}

// 2. Substituir a imagem do InfoWindow
const infoOld = `{selectedItem.foto && <img src={selectedItem.foto} alt="" style={{ width: '100%', height: 130, objectFit: 'cover', borderRadius: 8, marginBottom: 12, border: '1px solid rgba(255,255,255,0.08)' }} />}`;
const infoNew = `{selectedItem.foto && <img src={selectedItem.foto} alt="" style={{ width: '100%', height: 130, objectFit: 'cover', borderRadius: 8, marginBottom: 12, border: '1px solid rgba(255,255,255,0.08)' }} onError={(e) => { e.target.onerror = null; e.target.src = getTheaterFallback(selectedItem.id); }} />}`;
if (content.includes(infoOld)) {
  content = content.replace(infoOld, infoNew);
  console.log('2. InfoWindow image replaced!');
} else {
  // Tentar encontrar sem espaços extras ou CRLF
  const infoOldRegex = /\{selectedItem\.foto\s+&&\s+<img\s+src=\{selectedItem\.foto\}\s+alt=""\s+style=\{\{\s*width:\s*'100%',\s*height:\s*130,\s*objectFit:\s*'cover',\s*borderRadius:\s*8,\s*marginBottom:\s*12,\s*border:\s*'1px\s+solid\s+rgba\(255,255,255,0\.08\)'\s*\}\}\s*\/>\}/g;
  content = content.replace(infoOldRegex, infoNew);
  console.log('2. InfoWindow image replaced via regex!');
}

// 3. Substituir a imagem dos cards de teatros
const cardOld = `src={t.foto || \`https://maps.googleapis.com/maps/api/streetview?size=600x400&location=\${t.lat},\${t.lng}&fov=90&heading=235&pitch=10&key=\${MAPS_API_KEY}\`} \n                          alt="" \n                          style={{ width: '100%', height: '100%', objectFit: 'cover', transition: 'transform 0.5s' }}`;
const cardOldCRLF = `src={t.foto || \`https://maps.googleapis.com/maps/api/streetview?size=600x400&location=\${t.lat},\${t.lng}&fov=90&heading=235&pitch=10&key=\${MAPS_API_KEY}\`} \r\n                          alt="" \r\n                          style={{ width: '100%', height: '100%', objectFit: 'cover', transition: 'transform 0.5s' }}`;

const cardNew = `src={t.foto || \`https://maps.googleapis.com/maps/api/streetview?size=600x400&location=\${t.lat},\${t.lng}&fov=90&heading=235&pitch=10&key=\${MAPS_API_KEY}\`} \n                          alt="" \n                          style={{ width: '100%', height: '100%', objectFit: 'cover', transition: 'transform 0.5s' }} \n                          onError={(e) => { e.target.onerror = null; e.target.src = getTheaterFallback(t.id); }}`;

if (content.includes(cardOld)) {
  content = content.replace(cardOld, cardNew);
  console.log('3. Card image replaced!');
} else if (content.includes(cardOldCRLF)) {
  content = content.replace(cardOldCRLF, cardNew);
  console.log('3. Card image (CRLF) replaced!');
} else {
  // Substituir com regex
  const cardRegex = /<img\s+src=\{t\.foto\s+\|\|\s+`https:\/\/maps\.googleapis\.com\/maps\/api\/streetview\?size=600x400&location=\$\{t\.lat\},\$\{t\.lng\}&fov=90&heading=235&pitch=10&key=\$\{MAPS_API_KEY\}`\}\s+alt=""\s+style=\{\{\s*width:\s*'100%',\s*height:\s*'100%',\s*objectFit:\s*'cover',\s*transition:\s*'transform\s+0\.5s'\s*\}\}\s*\/>/g;
  const cardImgNew = `<img src={t.foto || \`https://maps.googleapis.com/maps/api/streetview?size=600x400&location=\${t.lat},\${t.lng}&fov=90&heading=235&pitch=10&key=\${MAPS_API_KEY}\`} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', transition: 'transform 0.5s' }} onError={(e) => { e.target.onerror = null; e.target.src = getTheaterFallback(t.id); }} />`;
  content = content.replace(cardRegex, cardImgNew);
  console.log('3. Card image replaced via regex!');
}

// 4. Substituir a imagem do modal de edição (upload e preview)
const uploadOld = `{f.foto ? <img src={f.foto} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <ImageIcon size={22} color="var(--text3)"/>}`;
const uploadNew = `{f.foto ? <img src={f.foto} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} onError={(e) => { e.target.onerror = null; e.target.src = getTheaterFallback(item?.id); }} /> : <ImageIcon size={22} color="var(--text3)"/>}`;
if (content.includes(uploadOld)) {
  content = content.replace(uploadOld, uploadNew);
  console.log('4. Upload image replaced!');
}

const previewOld = `<img src={previewFoto} alt="Fachada do Teatro" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />`;
const previewNew = `<img src={previewFoto} alt="Fachada do Teatro" style={{ width: '100%', height: '100%', objectFit: 'cover' }} onError={(e) => { e.target.onerror = null; e.target.src = getTheaterFallback(item?.id); }} />`;
if (content.includes(previewOld)) {
  content = content.replace(previewOld, previewNew);
  console.log('4. Preview image replaced!');
}

// 5. Adicionar a sub-aba "teste-google-maps" nas abas superiores
const abasOld = `            {[
              { id: 'mapa', label: '🗺️ Mapa' }, 
              { id: 'teatros', label: '🎭 Teatros' },
              { id: 'bases', label: '🏠 Bases de Saída' }
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                style={{
                  padding: '8px 16px', borderRadius: 8, border: 'none',
                  background: activeTab === tab.id ? 'var(--surface2)' : 'transparent',
                  color: activeTab === tab.id ? 'var(--text)' : 'var(--text2)',
                  cursor: 'pointer', fontSize: 13, fontWeight: 600, transition: 'all 0.2s'
                }}
              >`;

const abasNew = `            {[
              { id: 'mapa', label: '🗺️ Mapa' }, 
              { id: 'teatros', label: '🎭 Teatros' },
              { id: 'bases', label: '🏠 Bases de Saída' },
              { id: 'teste-google-maps', label: '🗺️ Testar Google Maps' }
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                style={{
                  padding: '8px 16px', borderRadius: 8, border: '1px solid transparent',
                  background: activeTab === tab.id ? 'rgba(0, 255, 255, 0.12)' : 'transparent',
                  color: activeTab === tab.id ? '#00FFFF' : 'var(--text2)',
                  borderColor: activeTab === tab.id ? 'rgba(0, 255, 255, 0.45)' : 'transparent',
                  boxShadow: activeTab === tab.id ? '0 0 15px rgba(0, 255, 255, 0.35), inset 0 0 8px rgba(0, 255, 255, 0.15)' : 'none',
                  cursor: 'pointer', fontSize: 13, fontWeight: 600, transition: 'all 0.2s'
                }}
              >`;

if (content.includes(abasOld)) {
  content = content.replace(abasOld, abasNew);
  console.log('5. Tabs replaced!');
} else {
  // Tentar CRLF
  const abasOldCRLF = abasOld.replace(/\n/g, '\r\n');
  if (content.includes(abasOldCRLF)) {
    content = content.replace(abasOldCRLF, abasNew);
    console.log('5. Tabs (CRLF) replaced!');
  }
}

// 6. Renderizar a aba teste-google-maps
const renderBasesOld = `        {/* TAB: BASES CARDS */}`;
const renderBasesNew = `        {/* TAB: TESTE GOOGLE MAPS */}
        {activeTab === 'teste-google-maps' && (
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
            <GoogleMapsApp isMapsLoaded={isLoaded} />
          </div>
        )}

        {/* TAB: BASES CARDS */}`;

if (content.includes(renderBasesOld)) {
  content = content.replace(renderBasesOld, renderBasesNew);
  console.log('6. Test Google Maps render added!');
}

fs.writeFileSync(teatrosPath, content, 'utf8');
console.log('TeatrosApp.jsx patched successfully!');
