const fs = require('fs');
const path = require('path');

const driveProductsPath = path.join(__dirname, '..', 'src', 'lib', 'driveProducts.ts');
let content = fs.readFileSync(driveProductsPath, 'utf8');

// Find the end of GOOGLE_DRIVE_PRODUCTS array (before ];)
const lastBracketIdx = content.lastIndexOf('];');
if (lastBracketIdx === -1) {
  throw new Error('Could not find end of array in driveProducts.ts');
}

const baseContent = content.substring(0, lastBracketIdx).trimEnd();

const charmsList = [
  // =========================================================================
  // 8. THE ALMANAC CHARMS (12 Birthstone Charms)
  // =========================================================================
  {
    id: "prod_gdrive_charm_alm_01",
    sku: "POP-CH-ALM-01",
    name: "January · The Ember (Garnet Charm)",
    collection_name: "The Almanac Charms",
    desc: "January birthstone bezel talisman in deep garnet red. Hand-cast brass clasp designed to adorn your leather folio spine or ribbon marker.",
    price: 380,
    stock: 45,
    img: "/products/charms/almanac-january-ember-garnet.png"
  },
  {
    id: "prod_gdrive_charm_alm_02",
    sku: "POP-CH-ALM-02",
    name: "February · The Dusk (Amethyst Charm)",
    collection_name: "The Almanac Charms",
    desc: "February birthstone bezel charm featuring faceted royal amethyst purple stone with antique gold frame.",
    price: 380,
    stock: 42,
    img: "/products/charms/almanac-february-dusk-amethyst.png"
  },
  {
    id: "prod_gdrive_charm_alm_03",
    sku: "POP-CH-ALM-03",
    name: "March · The Mist (Aquamarine Charm)",
    collection_name: "The Almanac Charms",
    desc: "March birthstone bezel charm in pale translucent aquamarine blue. Hand-finished wire setting with brass lobster hook.",
    price: 380,
    stock: 38,
    img: "/products/charms/almanac-march-mist-aquamarine.png"
  },
  {
    id: "prod_gdrive_charm_alm_04",
    sku: "POP-CH-ALM-04",
    name: "April · The Dew (Crystal Charm)",
    collection_name: "The Almanac Charms",
    desc: "April birthstone charm featuring sparkling brilliant-cut dewdrop crystal caught in a delicate gold bezel.",
    price: 380,
    stock: 50,
    img: "/products/charms/almanac-april-dew-crystal.png"
  },
  {
    id: "prod_gdrive_charm_alm_05",
    sku: "POP-CH-ALM-05",
    name: "May · The Meadow (Emerald Charm)",
    collection_name: "The Almanac Charms",
    desc: "May birthstone bezel charm in lush meadow emerald green. Subtle gold accents that pop against moss and neutral folios.",
    price: 380,
    stock: 40,
    img: "/products/charms/almanac-may-meadow-emerald.png"
  },
  {
    id: "prod_gdrive_charm_alm_06",
    sku: "POP-CH-ALM-06",
    name: "June · The Wisteria (Alexandrite Charm)",
    collection_name: "The Almanac Charms",
    desc: "June birthstone bezel talisman in shifting wisteria lavender alexandrite with polished brass setting.",
    price: 380,
    stock: 36,
    img: "/products/charms/almanac-june-wisteria-alexandrite.png"
  },
  {
    id: "prod_gdrive_charm_alm_07",
    sku: "POP-CH-ALM-07",
    name: "July · The Scarlet (Ruby Charm)",
    collection_name: "The Almanac Charms",
    desc: "July birthstone charm featuring vibrant scarlet ruby glass stone set in antique gold bezel.",
    price: 380,
    stock: 44,
    img: "/products/charms/almanac-july-scarlet-ruby.png"
  },
  {
    id: "prod_gdrive_charm_alm_08",
    sku: "POP-CH-ALM-08",
    name: "August · The Fern (Peridot Charm)",
    collection_name: "The Almanac Charms",
    desc: "August birthstone bezel charm in fresh fern peridot green. Lightweight drop talisman with easy spine clasp.",
    price: 380,
    stock: 39,
    img: "/products/charms/almanac-august-fern-peridot.png"
  },
  {
    id: "prod_gdrive_charm_alm_09",
    sku: "POP-CH-ALM-09",
    name: "September · The Lagoon (Sapphire Charm)",
    collection_name: "The Almanac Charms",
    desc: "September birthstone charm in deep nocturnal sapphire blue. Timeless celestial accent for blue and noir planners.",
    price: 380,
    stock: 48,
    img: "/products/charms/almanac-september-lagoon-sapphire.png"
  },
  {
    id: "prod_gdrive_charm_alm_10",
    sku: "POP-CH-ALM-10",
    name: "October · The Peony (Tourmaline Charm)",
    collection_name: "The Almanac Charms",
    desc: "October birthstone bezel talisman in gentle peony pink tourmaline. Romantic pastel drop for rose and cream folios.",
    price: 380,
    stock: 46,
    img: "/products/charms/almanac-october-peony-tourmaline.png"
  },
  {
    id: "prod_gdrive_charm_alm_11",
    sku: "POP-CH-ALM-11",
    name: "November · The Sun (Citrine Charm)",
    collection_name: "The Almanac Charms",
    desc: "November birthstone charm featuring warm golden sun citrine stone with polished brass bezel.",
    price: 380,
    stock: 35,
    img: "/products/charms/almanac-november-sun-citrine.png"
  },
  {
    id: "prod_gdrive_charm_alm_12",
    sku: "POP-CH-ALM-12",
    name: "December · The Glacier (Blue Topaz Charm)",
    collection_name: "The Almanac Charms",
    desc: "December birthstone bezel charm in crisp glacial sky blue topaz with hand-cast brass link.",
    price: 380,
    stock: 41,
    img: "/products/charms/almanac-december-glacier-blue-topaz.png"
  },

  // =========================================================================
  // 9. THE SIGNATURE CHARMS (14 Unique Atelier Charms)
  // =========================================================================
  {
    id: "prod_gdrive_charm_sig_01",
    sku: "POP-CH-SIG-01",
    name: "Ballet Slippers Charm (Silver)",
    collection_name: "The Signature Charms",
    desc: "Miniature sculptural sterling-silver plated ballet slippers with delicate ribbon ties. Whimsical desk keepsake.",
    price: 390,
    stock: 35,
    img: "/products/charms/signature-ballet-slippers-silver.png"
  },
  {
    id: "prod_gdrive_charm_sig_02",
    sku: "POP-CH-SIG-02",
    name: "Bow Charm (Silver)",
    collection_name: "The Signature Charms",
    desc: "Classic silver-tone dimensional bow pendant with lobster clasp. Adds an effortless coquette aesthetic to any journal.",
    price: 390,
    stock: 52,
    img: "/products/charms/signature-bow-silver.png"
  },
  {
    id: "prod_gdrive_charm_sig_03",
    sku: "POP-CH-SIG-03",
    name: "Cherub Charm (Silver)",
    collection_name: "The Signature Charms",
    desc: "Detailed antique silver cherub figure carrying quiet renaissance reverence to your daily writing ritual.",
    price: 420,
    stock: 28,
    img: "/products/charms/signature-cherub-silver.png"
  },
  {
    id: "prod_gdrive_charm_sig_04",
    sku: "POP-CH-SIG-04",
    name: "Chocolate Bar Charm (Silver)",
    collection_name: "The Signature Charms",
    desc: "Playful engraved silver chocolate bar charm with unwrapped foil detail. Fun reminder to treat yourself during study sessions.",
    price: 390,
    stock: 33,
    img: "/products/charms/signature-chocolate-bar-silver.png"
  },
  {
    id: "prod_gdrive_charm_sig_05",
    sku: "POP-CH-SIG-05",
    name: "Croissant Charm (Silver)",
    collection_name: "The Signature Charms",
    desc: "Scattered morning coffee vibes: three-dimensional sculpted silver croissant charm for quiet café journals.",
    price: 390,
    stock: 37,
    img: "/products/charms/signature-croissant-silver.png"
  },
  {
    id: "prod_gdrive_charm_sig_06",
    sku: "POP-CH-SIG-06",
    name: "Dumpling Charm (Gold)",
    collection_name: "The Signature Charms",
    desc: "Beloved pleated golden dumpling charm. A cute nod to our atelier mascot Sogumi and warm kitchen memories.",
    price: 420,
    stock: 45,
    img: "/products/charms/signature-dumpling-gold.png"
  },
  {
    id: "prod_gdrive_charm_sig_07",
    sku: "POP-CH-SIG-07",
    name: "Evil Eye Charm (Gold)",
    collection_name: "The Signature Charms",
    desc: "Protective golden talisman with vibrant cobalt and sky enamel eye. Shields your sacred notebook pages.",
    price: 420,
    stock: 40,
    img: "/products/charms/signature-evil-eye-gold.png"
  },
  {
    id: "prod_gdrive_charm_sig_08",
    sku: "POP-CH-SIG-08",
    name: "Gummy Bear Charm (Silver)",
    collection_name: "The Signature Charms",
    desc: "Whimsical silver-cast gummy bear charm with frosted textured surface. Sweet nostalgia for creative planners.",
    price: 390,
    stock: 30,
    img: "/products/charms/signature-gummy-bear-silver.png"
  },
  {
    id: "prod_gdrive_charm_sig_09",
    sku: "POP-CH-SIG-09",
    name: "Music Note Charm (Silver)",
    collection_name: "The Signature Charms",
    desc: "Sculpted eighth-note music charm in antique silver finish. For lyric notebooks and melody journals.",
    price: 360,
    stock: 38,
    img: "/products/charms/signature-music-note-silver.png"
  },
  {
    id: "prod_gdrive_charm_sig_10",
    sku: "POP-CH-SIG-10",
    name: "Pearl Charm (Silver)",
    collection_name: "The Signature Charms",
    desc: "Lustrous round glass pearl drop suspended from a minimal silver bail. Understated Parisian elegance.",
    price: 360,
    stock: 48,
    img: "/products/charms/signature-pearl-silver.png"
  },
  {
    id: "prod_gdrive_charm_sig_11",
    sku: "POP-CH-SIG-11",
    name: "Ribbon Bow Charm (Gold)",
    collection_name: "The Signature Charms",
    desc: "Dainty flowing ribbon bow cast in polished 14k gold plating. Soft, romantic, and beautifully weighted.",
    price: 420,
    stock: 44,
    img: "/products/charms/signature-ribbon-bow-gold.png"
  },
  {
    id: "prod_gdrive_charm_sig_12",
    sku: "POP-CH-SIG-12",
    name: "Sprinkled Donut Charm (Silver)",
    collection_name: "The Signature Charms",
    desc: "Tiny sculpted silver ring donut charm with etched sprinkle texture. Playful everyday stationery charm.",
    price: 390,
    stock: 31,
    img: "/products/charms/signature-sprinkled-donut-silver.png"
  },
  {
    id: "prod_gdrive_charm_sig_13",
    sku: "POP-CH-SIG-13",
    name: "Strawberry Charm (Gold)",
    collection_name: "The Signature Charms",
    desc: "Polished gold strawberry charm with textured seed details. Pairs deliciously with rose and cream croc folios.",
    price: 420,
    stock: 43,
    img: "/products/charms/signature-strawberry-gold.png"
  },
  {
    id: "prod_gdrive_charm_sig_14",
    sku: "POP-CH-SIG-14",
    name: "Twinkling Star Charm (Silver)",
    collection_name: "The Signature Charms",
    desc: "Four-point starburst talisman in silver plate with central crystal shimmer. For nocturnal poetry and wish journals.",
    price: 390,
    stock: 49,
    img: "/products/charms/signature-twinkling-star-silver.png"
  },

  // =========================================================================
  // 10. THE TALISMAN CHARMS (16 Mineral & Gemstone Charms)
  // =========================================================================
  {
    id: "prod_gdrive_charm_tal_01",
    sku: "POP-CH-TAL-01",
    name: "The Alabaster · Raw Stone Charm in White Quartz",
    collection_name: "The Talisman Charms",
    desc: "Raw crystalline white quartz specimen wire-wrapped by hand with antique brass clasp. Pure grounding energy.",
    price: 450,
    stock: 32,
    img: "/products/charms/talisman-the-alabaster-white-quartz.png"
  },
  {
    id: "prod_gdrive_charm_tal_02",
    sku: "POP-CH-TAL-02",
    name: "The Blossom · Keshi Baroque Pearl Charm in Pink",
    collection_name: "The Talisman Charms",
    desc: "Organic organic keshi baroque petal pearl with iridescent pink luster and gold bail. Naturally unique.",
    price: 480,
    stock: 26,
    img: "/products/charms/talisman-the-blossom-keshi-pearl-pink.png"
  },
  {
    id: "prod_gdrive_charm_tal_03",
    sku: "POP-CH-TAL-03",
    name: "The Blush · Raw Pillar Charm in Rose Quartz",
    collection_name: "The Talisman Charms",
    desc: "Rough-cut natural rose quartz hexagonal point set in polished brass cap. Promotes tender self-compassion.",
    price: 450,
    stock: 35,
    img: "/products/charms/talisman-the-blush-rose-quartz.png"
  },
  {
    id: "prod_gdrive_charm_tal_04",
    sku: "POP-CH-TAL-04",
    name: "The Cobalt · Tumbled Stone Charm in Sodalite",
    collection_name: "The Talisman Charms",
    desc: "Smooth tumbled deep sodalite stone with blue denim marbling and brass cage loop. Pairs with The Blueprint folio.",
    price: 420,
    stock: 34,
    img: "/products/charms/talisman-the-cobalt-sodalite.png"
  },
  {
    id: "prod_gdrive_charm_tal_05",
    sku: "POP-CH-TAL-05",
    name: "The Cushion · Cabochon Charm in Rose Quartz",
    collection_name: "The Talisman Charms",
    desc: "Pillow-cut smooth cabochon rose quartz stone encased in a scalloped gold bezel rim.",
    price: 450,
    stock: 30,
    img: "/products/charms/talisman-the-cushion-rose-quartz.png"
  },
  {
    id: "prod_gdrive_charm_tal_06",
    sku: "POP-CH-TAL-06",
    name: "The Eclipse · Lustrous Pearl Charm in Tahitian Grey",
    collection_name: "The Talisman Charms",
    desc: "Smoky gunmetal Tahitian grey teardrop pearl with brass bead cap. Mysterious contrast for noir journals.",
    price: 480,
    stock: 24,
    img: "/products/charms/talisman-the-eclipse-tahitian-grey.png"
  },
  {
    id: "prod_gdrive_charm_tal_07",
    sku: "POP-CH-TAL-07",
    name: "The Emberstone · Faceted Raw Charm in Smoky Quartz",
    collection_name: "The Talisman Charms",
    desc: "Geometric faceted translucent smoky quartz prism with antique dark gold wire setting.",
    price: 450,
    stock: 31,
    img: "/products/charms/talisman-the-emberstone-smoky-quartz.png"
  },
  {
    id: "prod_gdrive_charm_tal_08",
    sku: "POP-CH-TAL-08",
    name: "The Full Moon · Coin Pearl Charm in Mother-of-Pearl",
    collection_name: "The Talisman Charms",
    desc: "Flat disc coin freshwater pearl with opalescent rainbow sheen. Mimics the moon resting against your spine.",
    price: 450,
    stock: 37,
    img: "/products/charms/talisman-the-full-moon-mother-of-pearl.png"
  },
  {
    id: "prod_gdrive_charm_tal_09",
    sku: "POP-CH-TAL-09",
    name: "The Gaze · Bezel Talismans Charm in Sky Blue",
    collection_name: "The Talisman Charms",
    desc: "Sunburst engraved brass bezel protecting an airy sky-blue chalcedony stone center.",
    price: 450,
    stock: 29,
    img: "/products/charms/talisman-the-gaze-sky-blue.png"
  },
  {
    id: "prod_gdrive_charm_tal_10",
    sku: "POP-CH-TAL-10",
    name: "The Honey · Wire-Wrapped Oval Charm in Citrine",
    collection_name: "The Talisman Charms",
    desc: "Faceted honey citrine drop wrapped in delicate twisted gold filigree wire.",
    price: 450,
    stock: 33,
    img: "/products/charms/talisman-the-honey-citrine.png"
  },
  {
    id: "prod_gdrive_charm_tal_11",
    sku: "POP-CH-TAL-11",
    name: "The Lichen · Tumbled Stone Charm in Prehnite",
    collection_name: "The Talisman Charms",
    desc: "Translucent seafoam prehnite pebble with natural dark epidote inclusions and organic brass bail.",
    price: 420,
    stock: 28,
    img: "/products/charms/talisman-the-lichen-prehnite.png"
  },
  {
    id: "prod_gdrive_charm_tal_12",
    sku: "POP-CH-TAL-12",
    name: "The Lilac · Tumbled Stone Charm in Amethyst",
    collection_name: "The Talisman Charms",
    desc: "Soft lavender tumbled chevron amethyst with naturally marbled white quartz veins.",
    price: 420,
    stock: 36,
    img: "/products/charms/talisman-the-lilac-amethyst.png"
  },
  {
    id: "prod_gdrive_charm_tal_13",
    sku: "POP-CH-TAL-13",
    name: "The Moss · Raw Pillar Charm in Green Rutilated Quartz",
    collection_name: "The Talisman Charms",
    desc: "Clear quartz crystal wand threaded with forest green tourmaline needles. Pairs with The Sanctuary.",
    price: 480,
    stock: 27,
    img: "/products/charms/talisman-the-moss-green-rutilated-quartz.png"
  },
  {
    id: "prod_gdrive_charm_tal_14",
    sku: "POP-CH-TAL-14",
    name: "The Orb · Polished Sphere Charm in Gold",
    collection_name: "The Talisman Charms",
    desc: "Heavyweight solid brass sphere with high-mirror gold polish. Minimalist weighted companion.",
    price: 420,
    stock: 41,
    img: "/products/charms/talisman-the-orb-gold.png"
  },
  {
    id: "prod_gdrive_charm_tal_15",
    sku: "POP-CH-TAL-15",
    name: "The Ripple · Blue Lace Agate Charm",
    collection_name: "The Talisman Charms",
    desc: "Soothing tumbled blue lace agate stone with banded pastel waves and antique brass drop clasp.",
    price: 450,
    stock: 33,
    img: "/products/charms/talisman-the-ripple-blue-lace-agate.png"
  },
  {
    id: "prod_gdrive_charm_tal_16",
    sku: "POP-CH-TAL-16",
    name: "The Tear · Baroque Pearl Charm in Ivory",
    collection_name: "The Talisman Charms",
    desc: "Classic teardrop freshwater baroque pearl in warm heirloom ivory with delicate gold bail.",
    price: 450,
    stock: 38,
    img: "/products/charms/talisman-the-tear-baroque-ivory.png"
  }
];

const renderedCharms = charmsList.map(c => `  {
    product_id: "${c.id}",
    organization_id: 2,
    sku: "${c.sku}",
    name: "${c.name}",
    product_type: "Notebook Charm Selection",
    collection_name: "${c.collection_name}",
    description: "${c.desc}",
    price: ${c.price},
    sale_price: null,
    points_exclusive: false,
    points_cost: null,
    units_on_hand: ${c.stock},
    reorder_level: 10,
    is_active: true,
    is_visible: true,
    cover_type: "Hand-stitched Softcover",
    page_spec: "Hand-cast brass clip, 14k gold / sterling silver plating, natural gemstones",
    size: "Standard Notebook",
    rating: 5.0,
    review_count: 28,
    image_primary: "${c.img}",
    image_secondary: "${c.img}",
    variants: [
      {
        variant_id: "var_${c.sku.toLowerCase().replace(/-/g, '_')}",
        product_id: "${c.id}",
        color_name: "Atelier Finish",
        color_hex: "#D4AF37",
        charm_name: "${c.name}",
        sku_suffix: "DEF",
        stock_quantity: ${c.stock},
        image_url: "${c.img}",
      },
    ],
    created_at: "2026-03-10T08:00:00Z",
    updated_at: "2026-04-01T08:00:00Z",
  },`).join('\n');

const updatedContent = `${baseContent}

  // =========================================================================
  // CHARMS (42 Authentic Google Drive Charms across 3 Subfolders)
  // =========================================================================
${renderedCharms}
];
`;

fs.writeFileSync(driveProductsPath, updatedContent, 'utf8');
console.log('driveProducts.ts updated successfully with all 42 charms (Total: 76 products)!');
