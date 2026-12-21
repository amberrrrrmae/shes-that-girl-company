import type { ReelScene } from '../components/BrandAdReel';

export interface HouseInfo {
  id: 'poise-on-paper' | 'allure' | 'fitte';
  roman: 'I' | 'II' | 'III';
  name: string;
  category: string;
  slug: string;
  liveStoreUrl: string;
  tagline: string;
  cardDesc: string;
  heroBg: string;
  heroText: string;
  badgeBg: string;
  image: string;
  story: string[];
  standards: { num: string; title: string; desc: string }[];
  reelScenes: ReelScene[];
}

export interface EditObject {
  id: string;
  title: string;
  kind: string;
  house: 'Poise on Paper' | 'Allure' | 'Fitte';
  houseSlug: string;
  shortDesc: string;
  modalDesc: string;
  specs: { label: string; value: string }[];
  image: string;
}

export interface NewsArticle {
  id: string;
  house: string;
  date: string;
  title: string;
  excerpt: string;
  fullText: string;
}

export const HERO_IMAGE =
  'https://media.base44.com/images/public/6b1ce0523bec234acbf26b17/62b26589bf32377ac46dabe86d086850_generated_b196ab54.png/v1/fill/w_491,h_613,al_c,q_90,usm_0.66_1.00_0.01,enc_auto,quality_auto/62b26589bf32377ac46dabe86d086850_generated_b196ab54.png';

export const HOUSES: HouseInfo[] = [
  {
    id: 'poise-on-paper',
    roman: 'I',
    name: 'Poise on Paper',
    category: 'Journal essentials',
    slug: '/poise-on-paper',
    liveStoreUrl: 'https://dist-woad-eight-66.vercel.app',
    tagline: 'The ink of intention.',
    cardDesc: 'Paper goods for the woman who thinks in paragraphs.',
    heroBg: '#B6DFF8',
    heroText: '#0F2735',
    badgeBg: 'rgba(255, 246, 242, 0.92)',
    image:
      'https://media.base44.com/images/public/6b1ce0523bec234acbf26b17/da81eb955f7e2bbbf1e610f700f1909b_generated_c225dbc2.png/v1/fill/w_681,h_666,al_c,q_90,usm_0.66_1.00_0.01,enc_auto,quality_auto/da81eb955f7e2bbbf1e610f700f1909b_generated_c225dbc2.png',
    story: [
      'Poise on Paper began with an observation we could not shake: the women we admire all keep something written down. A list, a letter, a page they would never show anyone. The writing was never the point. The pause was.',
      'So we make the objects that make the pause possible — paper heavy enough to slow a hand, pens weighted for the margin, boxes that treat a private thought like an heirloom. Everything is made in runs small enough for a person to sign off on, and built to look better used than new.',
    ],
    standards: [
      {
        num: '01',
        title: 'Weighted stock',
        desc: 'Our paper is milled to 120gsm so fountain ink sits on the surface instead of sinking through it.',
      },
      {
        num: '02',
        title: 'Sewn, not glued',
        desc: 'Bindings are stitched by hand in batches of two hundred, then rested a week before they are boxed.',
      },
    ],
    reelScenes: [
      {
        image:
          'https://media.base44.com/images/public/6b1ce0523bec234acbf26b17/da81eb955f7e2bbbf1e610f700f1909b_generated_c225dbc2.png/v1/fill/w_681,h_666,al_c,q_90,usm_0.66_1.00_0.01,enc_auto,quality_auto/da81eb955f7e2bbbf1e610f700f1909b_generated_c225dbc2.png',
        eyebrow: 'House I · Poise on Paper',
        headline: 'The ink of intention.',
        caption: 'Paper goods for the woman who thinks in paragraphs.',
      },
      {
        image:
          'https://media.base44.com/images/public/6b1ce0523bec234acbf26b17/57b3ecba10277ec0a236d9839d189372_generated_8eeae18c.png/v1/fill/w_324,h_405,al_c,q_90,usm_0.66_1.00_0.01,enc_auto,quality_auto/57b3ecba10277ec0a236d9839d189372_generated_8eeae18c.png',
        eyebrow: '120gsm Cream Linen',
        headline: 'The Morning Pages',
        caption: 'Two hundred and forty pages, lay-flat stitched binding, crimson ribbon.',
      },
      {
        image:
          'https://media.base44.com/images/public/6b1ce0523bec234acbf26b17/11574f7370a471eb34b7f836d48b556c_generated_b6d82194.png/v1/fill/w_324,h_405,al_c,q_90,usm_0.66_1.00_0.01,enc_auto,quality_auto/11574f7370a471eb34b7f836d48b556c_generated_b6d82194.png',
        eyebrow: 'Crimson Lacquer & Brass',
        headline: 'Marginalia No. 1',
        caption: 'Weighted for the margin, refilled instead of replaced.',
      },
      {
        image:
          'https://media.base44.com/images/public/6b1ce0523bec234acbf26b17/bc499f0b11406d3932af2ef5da811de1_generated_492eeb7a.png/v1/fill/w_324,h_405,al_c,q_90,usm_0.66_1.00_0.01,enc_auto,quality_auto/bc499f0b11406d3932af2ef5da811de1_generated_492eeb7a.png',
        eyebrow: 'Archival Linen & Silk',
        headline: 'The Keepsake Box',
        caption: 'For the letters you will want to read again at seventy.',
      },
    ],
  },
  {
    id: 'allure',
    roman: 'II',
    name: 'Allure',
    category: 'Beauty essentials',
    slug: '/allure',
    liveStoreUrl: 'https://shes-that-girl-company.vercel.app',
    tagline: 'The radiance of self.',
    cardDesc: 'Four objects, each built around a ritual instead of a routine.',
    heroBg: '#FFDCE8',
    heroText: '#3A1220',
    badgeBg: 'rgba(255, 246, 242, 0.92)',
    image:
      'https://media.base44.com/images/public/6b1ce0523bec234acbf26b17/bb3299dd95a722bb115c4c88ca302ce3_generated_6e450075.png/v1/fill/w_324,h_666,al_c,q_90,usm_0.66_1.00_0.01,enc_auto,quality_auto/bb3299dd95a722bb115c4c88ca302ce3_generated_6e450075.png',
    story: [
      'Allure is not a mask. It is what happens when a woman stops apologising for taking up light. Our first collection is deliberately small — a serum, a lipstick, a parfum, a balm — because a ritual you actually keep beats a shelf you never finish.',
      'We formulate in small batches in Negros, favouring ingredients that behave well on skin in heat and humidity, and finishes that look like skin rather than a filter. Cases are brass and glass, built to be refilled, not collected.',
    ],
    standards: [
      {
        num: '01',
        title: 'Formulated for heat',
        desc: 'Light textures, dry finishes, and nothing that turns in humidity or separates by noon.',
      },
      {
        num: '02',
        title: 'Filled and dated by hand',
        desc: 'Every batch is poured, sealed and dated in Negros Occidental, in runs of five hundred.',
      },
      {
        num: '03',
        title: 'Refill, do not replace',
        desc: 'Brass cases and glass flacons are the object. What goes inside them is the refill.',
      },
    ],
    reelScenes: [
      {
        image:
          'https://media.base44.com/images/public/6b1ce0523bec234acbf26b17/bb3299dd95a722bb115c4c88ca302ce3_generated_6e450075.png/v1/fill/w_324,h_666,al_c,q_90,usm_0.66_1.00_0.01,enc_auto,quality_auto/bb3299dd95a722bb115c4c88ca302ce3_generated_6e450075.png',
        eyebrow: 'House II · Allure',
        headline: 'The radiance of self.',
        caption: 'Four objects, each built around a ritual instead of a routine.',
      },
      {
        image:
          'https://media.base44.com/images/public/6b1ce0523bec234acbf26b17/f6f106c501612f0728fdf6d5fb87de9c_generated_a3c20e9e.png/v1/fill/w_324,h_405,al_c,q_90,usm_0.66_1.00_0.01,enc_auto,quality_auto/f6f106c501612f0728fdf6d5fb87de9c_generated_a3c20e9e.png',
        eyebrow: 'Rice Bran & Neroli',
        headline: 'First Light',
        caption: 'A serum that behaves like morning: quiet, warm, certain.',
      },
      {
        image:
          'https://media.base44.com/images/public/6b1ce0523bec234acbf26b17/cfcc6fc6f0027c0dce22ad16e9d715e4_generated_4b617e00.png/v1/fill/w_324,h_405,al_c,q_90,usm_0.66_1.00_0.01,enc_auto,quality_auto/cfcc6fc6f0027c0dce22ad16e9d715e4_generated_4b617e00.png',
        eyebrow: 'Refillable Brass Case',
        headline: 'Veil Crimson',
        caption: 'A crimson that reads as decision, not decoration.',
      },
      {
        image:
          'https://media.base44.com/images/public/6b1ce0523bec234acbf26b17/8c2d6a2ad26d3db67e7ca8c50f060d62_generated_743c0aae.png/v1/fill/w_324,h_405,al_c,q_90,usm_0.66_1.00_0.01,enc_auto,quality_auto/8c2d6a2ad26d3db67e7ca8c50f060d62_generated_743c0aae.png',
        eyebrow: '50ml Eau de Parfum',
        headline: 'Hourglass',
        caption: 'Green fig leaf, warm amber, and the last hour of sunlight.',
      },
    ],
  },
  {
    id: 'fitte',
    roman: 'III',
    name: 'Fitte',
    category: 'Fashion essentials',
    slug: '/fitte',
    liveStoreUrl: 'https://fitte-omega.vercel.app',
    tagline: 'The architecture of form.',
    cardDesc: 'Tailoring for a body that has things to do.',
    heroBg: '#AF1718',
    heroText: '#FFF1EC',
    badgeBg: 'rgba(255, 220, 232, 0.94)',
    image:
      'https://media.base44.com/images/public/6b1ce0523bec234acbf26b17/8d8d5416753c78a0b0933aba2e27eab6_generated_8f7851de.png/v1/fill/w_324,h_666,al_c,q_90,usm_0.66_1.00_0.01,enc_auto,quality_auto/8d8d5416753c78a0b0933aba2e27eab6_generated_8f7851de.png',
    story: [
      'Fitte is tailoring for a body with a schedule. We cut for movement first and drama second, in cloth that survives a Bacolod afternoon and still looks considered at seven in the evening.',
      'Every piece is made in small runs with a local atelier, paid per piece rather than per hour. When something sells out, we remake it properly rather than quickly — which is why the wait is sometimes a month and the seam is always straight.',
    ],
    standards: [
      {
        num: '01',
        title: 'Cut for movement',
        desc: 'Patterns are tested on women walking, sitting and working — never standing still in a studio.',
      },
      {
        num: '02',
        title: 'Cloth with a spine',
        desc: 'We choose fabrics that hold a line through a full day and a long evening, in real heat.',
      },
      {
        num: '03',
        title: 'Made locally',
        desc: 'Produced with a small atelier in Negros Occidental, paid per piece, with names on the pattern card.',
      },
    ],
    reelScenes: [
      {
        image:
          'https://media.base44.com/images/public/6b1ce0523bec234acbf26b17/8d8d5416753c78a0b0933aba2e27eab6_generated_8f7851de.png/v1/fill/w_324,h_666,al_c,q_90,usm_0.66_1.00_0.01,enc_auto,quality_auto/8d8d5416753c78a0b0933aba2e27eab6_generated_8f7851de.png',
        eyebrow: 'House III · Fitte',
        headline: 'The architecture of form.',
        caption: 'Tailoring for a body that has things to do.',
      },
      {
        image:
          'https://media.base44.com/images/public/6b1ce0523bec234acbf26b17/5234cc4b07db945e19f8f018f2fb26e2_generated_b537c7e4.png/v1/fill/w_324,h_405,al_c,q_90,usm_0.66_1.00_0.01,enc_auto,quality_auto/5234cc4b07db945e19f8f018f2fb26e2_generated_b537c7e4.png',
        eyebrow: 'Bacolod Atelier Tailoring',
        headline: 'The Sculpt Blazer',
        caption: 'A shoulder that enters the room a moment before you do.',
      },
      {
        image:
          'https://media.base44.com/images/public/6b1ce0523bec234acbf26b17/8ab68de475216cfc11616878d4990d53_generated_8796c287.png/v1/fill/w_324,h_405,al_c,q_90,usm_0.66_1.00_0.01,enc_auto,quality_auto/8ab68de475216cfc11616878d4990d53_generated_8796c287.png',
        eyebrow: 'True Bias Blush Silk',
        headline: 'Second Skin Slip',
        caption: 'Bias-cut silk satin with French seams that follows rather than holds.',
      },
      {
        image:
          'https://media.base44.com/images/public/6b1ce0523bec234acbf26b17/1fb0e175bd45c3702a965f4261a790ae_generated_7bddf474.png/v1/fill/w_324,h_405,al_c,q_90,usm_0.66_1.00_0.01,enc_auto,quality_auto/1fb0e175bd45c3702a965f4261a790ae_generated_7bddf474.png',
        eyebrow: 'Full-Grain Crimson Leather',
        headline: 'The Atelier Tote',
        caption: 'Solid brass feet, suede interior, room for a whole day.',
      },
    ],
  },
];

export const EDIT_OBJECTS: EditObject[] = [
  {
    id: 'morning-pages',
    title: 'The Morning Pages',
    kind: 'Journal',
    house: 'Poise on Paper',
    houseSlug: '/poise-on-paper',
    shortDesc: 'Two hundred and forty pages of cream paper, waiting for the first honest sentence of the day.',
    modalDesc:
      'A journal built to be used rather than admired from a shelf. Lay-flat binding, a crimson ribbon marker, and paper heavy enough to hold fountain ink without a whisper of bleed.',
    specs: [
      { label: 'Binding', value: 'Lay-flat linen' },
      { label: 'Paper', value: '120gsm cream' },
      { label: 'Marker', value: 'Crimson ribbon' },
    ],
    image:
      'https://media.base44.com/images/public/6b1ce0523bec234acbf26b17/57b3ecba10277ec0a236d9839d189372_generated_8eeae18c.png/v1/fill/w_324,h_405,al_c,q_90,usm_0.66_1.00_0.01,enc_auto,quality_auto/57b3ecba10277ec0a236d9839d189372_generated_8eeae18c.png',
  },
  {
    id: 'marginalia-no-1',
    title: 'Marginalia No. 1',
    kind: 'Pen',
    house: 'Poise on Paper',
    houseSlug: '/poise-on-paper',
    shortDesc: 'A crimson lacquer pen weighted for the margin, not the headline.',
    modalDesc:
      'Turned brass nib, a balanced barrel, and a converter you refill instead of replace. It writes the way a good sentence arrives — quietly, then all at once.',
    specs: [
      { label: 'Nib', value: 'Brass, medium' },
      { label: 'Barrel', value: 'Crimson lacquer' },
      { label: 'Refill', value: 'Converter or cartridge' },
    ],
    image:
      'https://media.base44.com/images/public/6b1ce0523bec234acbf26b17/11574f7370a471eb34b7f836d48b556c_generated_b6d82194.png/v1/fill/w_324,h_405,al_c,q_90,usm_0.66_1.00_0.01,enc_auto,quality_auto/11574f7370a471eb34b7f836d48b556c_generated_b6d82194.png',
  },
  {
    id: 'keepsake-box',
    title: 'The Keepsake Box',
    kind: 'Archive',
    house: 'Poise on Paper',
    houseSlug: '/poise-on-paper',
    shortDesc: 'For the letters you will want to read again at seventy.',
    modalDesc:
      'Powder-blue cloth over board, closed with a hand-tied silk ribbon, lined in acid-free tissue so photographs and paper keep their colour. It holds a decade comfortably.',
    specs: [
      { label: 'Shell', value: 'Cloth over board' },
      { label: 'Interior', value: 'Acid-free' },
      { label: 'Closure', value: 'Hand-tied silk' },
    ],
    image:
      'https://media.base44.com/images/public/6b1ce0523bec234acbf26b17/bc499f0b11406d3932af2ef5da811de1_generated_492eeb7a.png/v1/fill/w_324,h_405,al_c,q_90,usm_0.66_1.00_0.01,enc_auto,quality_auto/bc499f0b11406d3932af2ef5da811de1_generated_492eeb7a.png',
  },
  {
    id: 'quiet-hours',
    title: 'Quiet Hours',
    kind: 'Correspondence',
    house: 'Poise on Paper',
    houseSlug: '/poise-on-paper',
    shortDesc: 'Letterpress notecards for the notes that deserve paper.',
    modalDesc:
      'Twelve cotton cards with hand-painted crimson edges, paired with cream envelopes and a brass seal. Written by hand, they arrive like an occasion.',
    specs: [
      { label: 'Set', value: 'Twelve cards' },
      { label: 'Stock', value: 'Letterpress cotton' },
      { label: 'Edge', value: 'Hand-painted crimson' },
    ],
    image:
      'https://media.base44.com/images/public/6b1ce0523bec234acbf26b17/64596dcf2cc3bf727d567a71cd7965d6_generated_434b1aa2.png/v1/fill/w_324,h_405,al_c,q_90,usm_0.66_1.00_0.01,enc_auto,quality_auto/64596dcf2cc3bf727d567a71cd7965d6_generated_434b1aa2.png',
  },
  {
    id: 'first-light',
    title: 'First Light',
    kind: 'Face oil',
    house: 'Allure',
    houseSlug: '/allure',
    shortDesc: 'A serum that behaves like morning: quiet, warm, certain.',
    modalDesc:
      'Cold-pressed rice bran and neroli in a glass dropper. Three drops pressed over damp skin, and the day has already started on your terms.',
    specs: [
      { label: 'Volume', value: '30 ml' },
      { label: 'Key notes', value: 'Rice bran, neroli' },
      { label: 'Finish', value: 'Dry-touch glow' },
    ],
    image:
      'https://media.base44.com/images/public/6b1ce0523bec234acbf26b17/f6f106c501612f0728fdf6d5fb87de9c_generated_a3c20e9e.png/v1/fill/w_324,h_405,al_c,q_90,usm_0.66_1.00_0.01,enc_auto,quality_auto/f6f106c501612f0728fdf6d5fb87de9c_generated_a3c20e9e.png',
  },
  {
    id: 'veil',
    title: 'Veil',
    kind: 'Lipstick',
    house: 'Allure',
    houseSlug: '/allure',
    shortDesc: 'A crimson that reads as decision, not decoration.',
    modalDesc:
      'Satin finish, buildable in one pass, in an engraved brass case that clicks shut with the small authority of a good pen. Refillable, so the case stays.',
    specs: [
      { label: 'Finish', value: 'Satin' },
      { label: 'Case', value: 'Engraved brass' },
      { label: 'Refill', value: 'Yes' },
    ],
    image:
      'https://media.base44.com/images/public/6b1ce0523bec234acbf26b17/cfcc6fc6f0027c0dce22ad16e9d715e4_generated_4b617e00.png/v1/fill/w_324,h_405,al_c,q_90,usm_0.66_1.00_0.01,enc_auto,quality_auto/cfcc6fc6f0027c0dce22ad16e9d715e4_generated_4b617e00.png',
  },
  {
    id: 'hourglass',
    title: 'Hourglass',
    kind: 'Parfum',
    house: 'Allure',
    houseSlug: '/allure',
    shortDesc: 'Fig, amber, and the last hour of sunlight.',
    modalDesc:
      'An eau de parfum built on green fig leaf and warm amber, made for skin that moves. It settles close, then returns every time someone leans in.',
    specs: [
      { label: 'Volume', value: '50 ml' },
      { label: 'Family', value: 'Warm green' },
      { label: 'Wear', value: 'Six to eight hours' },
    ],
    image:
      'https://media.base44.com/images/public/6b1ce0523bec234acbf26b17/8c2d6a2ad26d3db67e7ca8c50f060d62_generated_743c0aae.png/v1/fill/w_324,h_405,al_c,q_90,usm_0.66_1.00_0.01,enc_auto,quality_auto/8c2d6a2ad26d3db67e7ca8c50f060d62_generated_743c0aae.png',
  },
  {
    id: 'cold-cream-7',
    title: 'Cold Cream No. 7',
    kind: 'Cleansing balm',
    house: 'Allure',
    houseSlug: '/allure',
    shortDesc: 'The oldest ritual, made new: melt the day off.',
    modalDesc:
      'A balm that turns from wax to oil at skin temperature, lifting sunscreen and city without stripping it. Rinses clean, leaves no film, asks for a minute.',
    specs: [
      { label: 'Format', value: 'Balm' },
      { label: 'Key notes', value: 'Chamomile, rice milk' },
      { label: 'Skin', value: 'All, including sensitive' },
    ],
    image:
      'https://media.base44.com/images/public/6b1ce0523bec234acbf26b17/f2d51f3c8dcd94a9e30902ba01e3ecc5_generated_8be6923a.png/v1/fill/w_324,h_405,al_c,q_90,usm_0.66_1.00_0.01,enc_auto,quality_auto/f2d51f3c8dcd94a9e30902ba01e3ecc5_generated_8be6923a.png',
  },
  {
    id: 'sculpt-blazer',
    title: 'The Sculpt Blazer',
    kind: 'Tailoring',
    house: 'Fitte',
    houseSlug: '/fitte',
    shortDesc: 'A shoulder that enters the room a moment before you do.',
    modalDesc:
      'Cream wool with a clean lapel and a half lining that keeps its shape without cooking you. Cut long enough to matter, short enough to move.',
    specs: [
      { label: 'Cloth', value: 'Wool blend' },
      { label: 'Lining', value: 'Half' },
      { label: 'Made', value: 'Bacolod atelier' },
    ],
    image:
      'https://media.base44.com/images/public/6b1ce0523bec234acbf26b17/5234cc4b07db945e19f8f018f2fb26e2_generated_b537c7e4.png/v1/fill/w_324,h_405,al_c,q_90,usm_0.66_1.00_0.01,enc_auto,quality_auto/5234cc4b07db945e19f8f018f2fb26e2_generated_b537c7e4.png',
  },
  {
    id: 'second-skin-slip',
    title: 'Second Skin Slip',
    kind: 'Silk',
    house: 'Fitte',
    houseSlug: '/fitte',
    shortDesc: 'Bias-cut silk that follows rather than holds.',
    modalDesc:
      'Cut on the true bias so it moves with the body and settles without a single adjustment. Blush satin, French seams, no visible hardware to interrupt the line.',
    specs: [
      { label: 'Cloth', value: 'Silk satin' },
      { label: 'Cut', value: 'True bias' },
      { label: 'Care', value: 'Hand wash, cool' },
    ],
    image:
      'https://media.base44.com/images/public/6b1ce0523bec234acbf26b17/8ab68de475216cfc11616878d4990d53_generated_8796c287.png/v1/fill/w_324,h_405,al_c,q_90,usm_0.66_1.00_0.01,enc_auto,quality_auto/8ab68de475216cfc11616878d4990d53_generated_8796c287.png',
  },
  {
    id: 'atelier-tote',
    title: 'The Atelier Tote',
    kind: 'Leather',
    house: 'Fitte',
    houseSlug: '/fitte',
    shortDesc: 'Crimson leather, brass weight, room for a whole day.',
    modalDesc:
      'Structured enough to stand on its own beside a chair, soft enough to fold under an arm. Full-grain leather, solid brass feet, a suede-lined interior with one honest pocket.',
    specs: [
      { label: 'Leather', value: 'Full-grain' },
      { label: 'Hardware', value: 'Solid brass' },
      { label: 'Interior', value: 'Suede-lined' },
    ],
    image:
      'https://media.base44.com/images/public/6b1ce0523bec234acbf26b17/1fb0e175bd45c3702a965f4261a790ae_generated_7bddf474.png/v1/fill/w_324,h_405,al_c,q_90,usm_0.66_1.00_0.01,enc_auto,quality_auto/1fb0e175bd45c3702a965f4261a790ae_generated_7bddf474.png',
  },
  {
    id: 'column-heel',
    title: 'The Column Heel',
    kind: 'Shoes',
    house: 'Fitte',
    houseSlug: '/fitte',
    shortDesc: 'Sixty-five millimetres of composure.',
    modalDesc:
      'A slingback on a sculpted column heel, weighted forward so the walk stays steady on stone, tile and the occasional cobblestone. Nappa upper, leather sole, no platform tricks.',
    specs: [
      { label: 'Height', value: '65 mm' },
      { label: 'Upper', value: 'Nappa leather' },
      { label: 'Sole', value: 'Leather' },
    ],
    image:
      'https://media.base44.com/images/public/6b1ce0523bec234acbf26b17/8fee495fab4fd41336c5b52a461652e7_generated_b4417e06.png/v1/fill/w_324,h_405,al_c,q_90,usm_0.66_1.00_0.01,enc_auto,quality_auto/8fee495fab4fd41336c5b52a461652e7_generated_b4417e06.png',
  },
];

export const PILLARS = [
  {
    num: '01',
    title: 'Chosen',
    desc: 'Fewer things, chosen slowly. If it does not earn its place in a real morning, it does not leave the studio.',
  },
  {
    num: '02',
    title: 'Made',
    desc: 'Small runs with named makers in Negros Occidental — paper stitched, batches poured, patterns tested on real schedules.',
  },
  {
    num: '03',
    title: 'Kept',
    desc: 'Built to be refilled, re-bound and repaired. The point was never the shelf; it was the decade of use after it.',
  },
];

export const NEWS_ARTICLES: NewsArticle[] = [
  {
    id: 'morning-pages-proof',
    house: 'Poise on Paper',
    date: '28 November 2026',
    title: 'The Morning Pages enters its final proof',
    excerpt:
      'The linen is chosen and the binding is stitched. We are on the third proof of the paper weight before the first pressing is approved.',
    fullText:
      'After testing six mills across the region, we settled on a 120gsm cream stock with zero feathering under wet fountain nibs. Each signature is sewn by hand in Bacolod, pressed for seven days, and finished with a crimson grosgrain ribbon.',
  },
  {
    id: 'four-objects-one-ritual',
    house: 'Allure',
    date: '14 November 2026',
    title: 'Four objects, one ritual',
    excerpt:
      "Allure's debut collection is deliberately small. Here is why we started with less instead of more.",
    fullText:
      'Most beauty shelves are built out of overwhelm. Allure begins with four refillable anchors — First Light, Veil, Hourglass, and Cold Cream No. 7 — formulated for tropical humidity so every drop earns its place.',
  },
  {
    id: 'blazer-last-hour',
    house: 'Fitte',
    date: '30 October 2026',
    title: 'A blazer cut for the last hour of the day',
    excerpt:
      'The Sculpt shoulder was tested on women walking, sitting and working through a Bacolod afternoon before we approved the pattern.',
    fullText:
      'Tailoring only counts if it still breathes at 5:30 PM. Our Negros atelier built The Sculpt Blazer with a half-lined breathable wool blend and an articulated armhole that moves without pulling.',
  },
];

export const ABOUT_HISTORY = [
  {
    year: '2024',
    title: 'A notebook and a list',
    desc: 'The company began as a notebook with three columns — paper, skin, cloth — and a list of things we could not find made well.',
  },
  {
    year: '2025',
    title: 'The first makers',
    desc: 'A binder in Negros, a small-batch lab, and an atelier willing to cut for women who move. All three still work with us.',
  },
  {
    year: '2026',
    title: 'Three houses, one door',
    desc: 'Poise on Paper, Allure and Fitte were registered as one company and three identities. This site is the first door.',
  },
  {
    year: 'Next',
    title: 'The opening',
    desc: 'Final proofs, final batches, final fittings. We are preparing to launch — write to us and we will tell you the day.',
  },
];

export const ABOUT_STRATEGY = [
  'Depth before breadth — three houses with short collections, not one crowded catalogue.',
  'Small runs, honest waits — we remake properly instead of quickly, and we say so before you ask.',
  'One standard across three disciplines — the same paper weight, batch size and seam allowance, reviewed by the same people.',
  'Direct relationships — visitors write to a person; we answer in the order we receive.',
  'Local first — makers in Negros Occidental, paid per piece, credited on the pattern card.',
];

export const ABOUT_PRINCIPLES = [
  { num: 'One', title: 'Make fewer things', desc: 'A short collection is a promise that nothing in it is filler.' },
  { num: 'Two', title: 'Name the maker', desc: 'Every piece can tell you who bound it, poured it or cut it.' },
  {
    num: 'Three',
    title: 'No false scarcity',
    desc: 'If something is out of stock, we tell you when it returns — not that it is almost gone.',
  },
  {
    num: 'Four',
    title: 'Sell the object, not the insecurity',
    desc: 'We will never tell a woman she is incomplete without us.',
  },
  {
    num: 'Five',
    title: 'Answer honestly',
    desc: 'Questions get a real reply, including the ones with uncomfortable answers.',
  },
  {
    num: 'Six',
    title: 'Leave the city better',
    desc: 'Local wages, local suppliers, and a share of first-year profit into a Bacolod workshop fund.',
  },
];

export const SITE_PAGES = [
  { title: 'Home — Three houses, one signature', path: '/', group: 'Pages' },
  { title: 'The Company — All about us', path: '/about', group: 'The Company' },
  { title: 'History — 2024 to 2026', path: '/about#history', group: 'The Company' },
  { title: 'Strategy — Depth before breadth', path: '/about#strategy', group: 'The Company' },
  { title: 'Business principles', path: '/about#principles', group: 'The Company' },
  { title: 'Poise on Paper — Journal essentials', path: '/poise-on-paper', group: 'The Houses' },
  { title: 'Allure — Beauty essentials', path: '/allure', group: 'The Houses' },
  { title: 'Fitte — Fashion essentials', path: '/fitte', group: 'The Houses' },
  { title: 'Latest news — Notes from inside the house', path: '/news', group: 'The Company' },
  { title: 'Inquire — Talk to the house', path: '/contact', group: 'Care & Clarity' },
  { title: 'Help — Questions, answered plainly', path: '/help', group: 'Care & Clarity' },
  { title: 'Compliance concerns — Raising a concern', path: '/compliance', group: 'Care & Clarity' },
  { title: 'Privacy notice & cookies', path: '/privacy', group: 'The Fine Print' },
  { title: 'Terms & conditions', path: '/terms', group: 'The Fine Print' },
  { title: 'About this site — A front door, not a till', path: '/about-this-site', group: 'The Fine Print' },
];
