const fs = require('fs');
const path = require('path');

const mapsPath = path.join(__dirname, 'src', 'modules', 'GoogleMapsApp.jsx');
let content = fs.readFileSync(mapsPath, 'utf8');

// Adicionar a função getTheaterFallback e as imagens do Unsplash
const topMarker = `// Estilo de mapa cyberpunk ciano-escuro ultra-premium`;
const topMarkerNew = `// Imagens reais e belas de teatros do Unsplash para fallbacks inteligentes e inabaláveis
const UNSPLASH_THEATERS = [
  'https://images.unsplash.com/photo-1507676184212-d03ab07a01bf?auto=format&fit=crop&q=80&w=600',
  'https://images.unsplash.com/photo-1580809361436-42a7ec20488f?auto=format&fit=crop&q=80&w=600',
  'https://images.unsplash.com/photo-1460881680858-30d872d5b530?auto=format&fit=crop&q=80&w=600',
  'https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&q=80&w=600',
  'https://images.unsplash.com/photo-1503095396549-807759245b35?auto=format&fit=crop&q=80&w=600',
  'https://images.unsplash.com/photo-1465847899084-d164df4dedc6?auto=format&fit=crop&q=80&w=600'
];

const getTheaterFallback = (id) => {
  if (!id) return UNSPLASH_THEATERS[0];
  let hash = 0;
  const str = String(id);
  for (let i = 0; i < str.length; i++) {
    hash = str.charCodeAt(i) + ((hash << 5) - hash);
  }
  const index = Math.abs(hash) % UNSPLASH_THEATERS.length;
  return UNSPLASH_THEATERS[index];
};

// Estilo de mapa cyberpunk ciano-escuro ultra-premium`;

if (!content.includes('UNSPLASH_THEATERS')) {
  content = content.replace(topMarker, topMarkerNew);
}

// Atualizar o onError da imagem selecionada
const imgOnErrorOld = `                  onError={(e) => {
                    e.target.onerror = null;
                    // Se falhar o link original, coloca o Street View
                    e.target.src = \`https://maps.googleapis.com/maps/api/streetview?size=600x400&location=\${selectedPlace.lat},\${selectedPlace.lng}&fov=90&heading=235&pitch=10&key=\${MAPS_API_KEY}\`;
                  }}`;

const imgOnErrorNew = `                  onError={(e) => {
                    const currentSrc = e.target.src;
                    e.target.onerror = null;
                    if (currentSrc.includes('streetview')) {
                      e.target.src = getTheaterFallback(selectedPlace.id);
                    } else {
                      // Tenta carregar do Street View, e se der erro no Street View de novo, chama o getTheaterFallback
                      e.target.src = \`https://maps.googleapis.com/maps/api/streetview?size=600x400&location=\${selectedPlace.lat},\${selectedPlace.lng}&fov=90&heading=235&pitch=10&key=\${MAPS_API_KEY}\`;
                      e.target.onerror = () => {
                        e.target.src = getTheaterFallback(selectedPlace.id);
                      };
                    }
                  }}`;

if (content.includes(imgOnErrorOld)) {
  content = content.replace(imgOnErrorOld, imgOnErrorNew);
  console.log('GoogleMapsApp image onError updated!');
} else {
  // Versão com CRLF
  const imgOnErrorOldCRLF = imgOnErrorOld.replace(/\n/g, '\r\n');
  if (content.includes(imgOnErrorOldCRLF)) {
    content = content.replace(imgOnErrorOldCRLF, imgOnErrorNew);
    console.log('GoogleMapsApp image onError (CRLF) updated!');
  }
}

fs.writeFileSync(mapsPath, content, 'utf8');
console.log('GoogleMapsApp.jsx patched successfully!');
