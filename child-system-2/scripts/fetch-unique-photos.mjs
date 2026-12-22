import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const PRODUCT_ANGLE_QUERIES = [
  // Skincare (10)
  'facial cleanser pump bottle closeup studio',
  'toner cosmetic bottle aesthetic water drop',
  'vitamin c serum dropper liquid closeup',
  'retinol dropper glass bottle cosmetic',
  'moisturizer cream jar open texture',
  'eye cream cosmetic jar minimal',
  'sunscreen lotion bottle cosmetic white',
  'sunscreen stick skincare cosmetic',
  'exfoliant liquid bottle skincare minimal',
  'sleeping mask cream jar pink aesthetic',
  // Makeup (10)
  'face primer cosmetic tube minimal',
  'foundation glass bottle pump makeup',
  'liquid concealer cosmetic wand applicator',
  'blush compact makeup open mirror',
  'eyeshadow palette open shades aesthetic',
  'liquid eyeliner pen tip makeup',
  'mascara bottle wand closeup beauty',
  'lipstick open closeup rose pink',
  'lip gloss applicator bottle aesthetic',
  'lip balm cosmetic tube minimal',
  // Hair Care (10)
  'minimalist shampoo bottle spa',
  'hair conditioner bottle ceramic minimal',
  'deep hair mask jar cream cosmetic',
  'hair oil glass dropper gold serum',
  'pink sea salt scrub jar spa',
  'hair wax pomade jar minimal',
  'hair spray bottle mist minimal',
  'hair protectant spray bottle studio',
  'hair salon dye bottle cosmetic',
  'purple toning hair bottle aesthetic',
  // Bath, Body & Personal Care (10)
  'botanical body wash bottle spa',
  'handmade soap bar minimal bathroom',
  'body lotion bottle pump cream',
  'body scrub exfoliant jar closeup',
  'nail polish bottle brush closeup',
  'clear nail polish lacquer bottle',
  'cuticle oil dropper bottle nail care',
  'glass perfume flacon aesthetic closeup',
  'perfume spray bottle minimal silk',
  'eau de cologne glass bottle citrus',
  // Tools & Accessories (10)
  'soft makeup brushes flatlay minimal',
  'beauty sponge cosmetic blender makeup',
  'metal eyelash curler makeup flatlay',
  'acetate hair comb minimal aesthetic',
  'facial razor skincare tool minimal',
  'glass nail file manicure minimal',
  'pink quartz gua sha facial roller',
  'foundation kabuki brush closeup',
  'stainless tweezers brow tool makeup',
  'silk scrunchie hair accessory pink',
];

async function searchUnsplash(query) {
  const url = `https://unsplash.com/napi/search/photos?query=${encodeURIComponent(query)}&per_page=20`;
  const res = await fetch(url);
  if (!res.ok) return [];
  const data = await res.json();
  return (data.results || [])
    .filter(p => !p.premium && p.urls?.raw)
    .map(p => `${p.urls.raw.split('?')[0]}?auto=format&fit=crop&w=800&q=80`);
}

async function checkHead(url) {
  try {
    const res = await fetch(url, { method: 'HEAD' });
    return res.status === 200;
  } catch {
    return false;
  }
}

(async () => {
  const angle1List = JSON.parse(fs.readFileSync(path.join(__dirname, 'photo-map.json'), 'utf8'));
  const used = new Set(angle1List);
  const pairs = [];

  const fallbackQueries = [
    'skincare cosmetic bottle solo studio',
    'luxury beauty product bottle cream',
    'minimalist cosmetic jar serum',
    'lipstick blush perfume bottle closeup',
    'spa self care cosmetic bottle',
  ];
  let fallbackPool = [];

  for (let i = 0; i < PRODUCT_ANGLE_QUERIES.length; i++) {
    const a1 = angle1List[i];
    const q = PRODUCT_ANGLE_QUERIES[i];
    const candidates = await searchUnsplash(q);
    let a2 = null;

    for (const c of candidates) {
      if (!used.has(c)) {
        const ok = await checkHead(c);
        if (ok) {
          a2 = c;
          used.add(c);
          break;
        }
      }
    }

    if (!a2) {
      if (fallbackPool.length === 0) {
        for (const fq of fallbackQueries) {
          fallbackPool.push(...(await searchUnsplash(fq)));
        }
      }
      for (const fc of fallbackPool) {
        if (!used.has(fc)) {
          const ok = await checkHead(fc);
          if (ok) {
            a2 = fc;
            used.add(fc);
            break;
          }
        }
      }
    }

    if (!a2) {
      throw new Error(`Could not find unique angle2 photo for index ${i}: ${q}`);
    }

    pairs.push([a1, a2]);
    console.log(`[${i + 1}/50] Pair OK -> ${a2.slice(0, 62)}...`);
  }

  const flat = pairs.flat();
  console.log('Total photos across 50 pairs:', flat.length, 'Unique:', new Set(flat).size);
  if (new Set(flat).size !== 100) {
    throw new Error('Duplicate detected in pairs!');
  }

  fs.writeFileSync(path.join(__dirname, 'photo-map-angles.json'), JSON.stringify(pairs, null, 2));
  console.log('Saved scripts/photo-map-angles.json');
})();
