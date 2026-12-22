const fs = require('fs');
const path = require('path');

const targetDir = path.join(__dirname, '..', 'poise-on-paper', 'public', 'products', 'charms');
if (!fs.existsSync(targetDir)) {
  fs.mkdirSync(targetDir, { recursive: true });
}

const charms = [
  // The Almanac Charms (12)
  { filename: 'almanac-january-ember-garnet.png', id: '1ETuX1corFj0h6Pf9Xsy1Rdx1qSLweKwC', title: 'January · The Ember (Garnet Charm)' },
  { filename: 'almanac-february-dusk-amethyst.png', id: '1MlabDdZhKuqy1YQtWjaYeQYpWwsG_Gl4', title: 'February · The Dusk (Amethyst Charm)' },
  { filename: 'almanac-march-mist-aquamarine.png', id: '1eoZABzaCAopSMPIYdd_4NkXK6eKwK65H', title: 'March · The Mist (Aquamarine Charm)' },
  { filename: 'almanac-april-dew-crystal.png', id: '1It74ErR1V3gm_JIhYso5gm6z5CS0scDd', title: 'April · The Dew (Crystal Charm)' },
  { filename: 'almanac-may-meadow-emerald.png', id: '1ZfTpSGsPYlcLiz0K5jXMD8klFSAwyfPR', title: 'May · The Meadow (Emerald Charm)' },
  { filename: 'almanac-june-wisteria-alexandrite.png', id: '1223F6n1EFkohFePKXCuUdK_WTDRY30VM', title: 'June · The Wisteria (Alexandrite Charm)' },
  { filename: 'almanac-july-scarlet-ruby.png', id: '1prDy_wTe-pmeZVTpyCwZgqllGmJ2466X', title: 'July · The Scarlet (Ruby Charm)' },
  { filename: 'almanac-august-fern-peridot.png', id: '1AZ3OKPz-Dsy2GSDuG4OubHioAewi-p40', title: 'August · The Fern (Peridot Charm)' },
  { filename: 'almanac-september-lagoon-sapphire.png', id: '1pTVmY7I2_zycMv5euuJI7pIt1vUlIHEs', title: 'September · The Lagoon (Sapphire Charm)' },
  { filename: 'almanac-october-peony-tourmaline.png', id: '1t6vkeXsUatrhhXcTTO06oxzDxdLXlAeY', title: 'October · The Peony (Tourmaline Charm)' },
  { filename: 'almanac-november-sun-citrine.png', id: '1a5iav6cy-zchPNULubgc-nz9kZgQ3ltr', title: 'November · The Sun (Citrine Charm)' },
  { filename: 'almanac-december-glacier-blue-topaz.png', id: '1vLPNiaILflJYyS1xCSYcAOx2A5utEFC_', title: 'December · The Glacier (Blue Topaz Charm)' },

  // The Signature Charms (14 unique)
  { filename: 'signature-ballet-slippers-silver.png', id: '1ThH7Qi8v7wesvBpdboocpdZyVE9-7mXa', title: 'Ballet Slippers Charm (Silver)' },
  { filename: 'signature-bow-silver.png', id: '18Y2PTogXWH1hAdBzRR0USIIghAJilERX', title: 'Bow Charm (Silver)' },
  { filename: 'signature-cherub-silver.png', id: '1aAgSiZghknu5Y2NDZfMF9rvNyI8l-6TZ', title: 'Cherub Charm (Silver)' },
  { filename: 'signature-chocolate-bar-silver.png', id: '19g3tqtj-HUN0zXxk72d_YVY5Nlf6ST-G', title: 'Chocolate Bar Charm (Silver)' },
  { filename: 'signature-croissant-silver.png', id: '1fNBi-GTZgz0p3j90n4YVtdwmQoNlRX0Q', title: 'Croissant Charm (Silver)' },
  { filename: 'signature-dumpling-gold.png', id: '1_A_RvNR485SRTk_WMD4CpUky3U7t_mLx', title: 'Dumpling Charm (Gold)' },
  { filename: 'signature-evil-eye-gold.png', id: '1XM88tj9qZL-JTzVwUuSlLuykQdJwyCat', title: 'Evil Eye Charm (Gold)' },
  { filename: 'signature-gummy-bear-silver.png', id: '1iCK0otpVm67DuredhPd3JQqjdSSQYaZR', title: 'Gummy Bear Charm (Silver)' },
  { filename: 'signature-music-note-silver.png', id: '1-KHeAsGUnHD25uWIjH3POtvkhhzMzEKG', title: 'Music Note Charm (Silver)' },
  { filename: 'signature-pearl-silver.png', id: '1tPcn2r3nMgQsKpSNbJWugs0lUySlHjwb', title: 'Pearl Charm (Silver)' },
  { filename: 'signature-ribbon-bow-gold.png', id: '1AqVM1ktWmkJ7TtuZGxDquDzjBhaGlT00', title: 'Ribbon Bow Charm (Gold)' },
  { filename: 'signature-sprinkled-donut-silver.png', id: '1mObnJ_S3YDy27ISBspPxZrHn-gj0CrgK', title: 'Sprinkled Donut Charm (Silver)' },
  { filename: 'signature-strawberry-gold.png', id: '1PfRs4O7KAg4UsCLrB92yjfSW2lm4YhtA', title: 'Strawberry Charm (Gold)' },
  { filename: 'signature-twinkling-star-silver.png', id: '15hn1gFldJMs9PIWTuYl0eFP-UsOhyirj', title: 'Twinkling Star Charm (Silver)' },

  // The Talisman Charms (16)
  { filename: 'talisman-the-alabaster-white-quartz.png', id: '1rnz2LJADyGZoX-CI2XQYHEkFJX0Lpegn', title: 'The Alabaster · Raw White Quartz Charm' },
  { filename: 'talisman-the-blossom-keshi-pearl-pink.png', id: '1JB78AopTipoxE4CW4C65obSL0SZ38BoF', title: 'The Blossom · Keshi Baroque Pink Pearl Charm' },
  { filename: 'talisman-the-blush-rose-quartz.png', id: '1yq1OOEYInv-PqRrf5NHEr28bbug-PzZ1', title: 'The Blush · Raw Rose Quartz Pillar Charm' },
  { filename: 'talisman-the-cobalt-sodalite.png', id: '1_fiPVjLPwzzo3BLE9vo3FeclQri-rE6T', title: 'The Cobalt · Tumbled Sodalite Charm' },
  { filename: 'talisman-the-cushion-rose-quartz.png', id: '1qFmnRVjrEm5Gpdc8S75I6G9bj6X6MUPy', title: 'The Cushion · Cabochon Rose Quartz Charm' },
  { filename: 'talisman-the-eclipse-tahitian-grey.png', id: '1njMff50xv1Vym0vyCAfzSxQpAqqO-_zT', title: 'The Eclipse · Lustrous Tahitian Grey Pearl Charm' },
  { filename: 'talisman-the-emberstone-smoky-quartz.png', id: '1ieRJHSHkTteNCtwSG9qLvtUBcu45R6bY', title: 'The Emberstone · Faceted Smoky Quartz Charm' },
  { filename: 'talisman-the-full-moon-mother-of-pearl.png', id: '1Vgow1dTKni4vVTD8awxXiWuTCSRbY28l', title: 'The Full Moon · Coin Mother-of-Pearl Charm' },
  { filename: 'talisman-the-gaze-sky-blue.png', id: '1-CiPT8MOkRoEvYUsmUssHiCBIhj9hBCm', title: 'The Gaze · Bezel Talisman Sky Blue Charm' },
  { filename: 'talisman-the-honey-citrine.png', id: '1LjdBaOe-W7k6NI7qbA21x5WUOKWZ2oi8', title: 'The Honey · Wire-Wrapped Citrine Charm' },
  { filename: 'talisman-the-lichen-prehnite.png', id: '1ju69JRzR7gxEtP3PZEFir6qnz84Zv895', title: 'The Lichen · Tumbled Prehnite Charm' },
  { filename: 'talisman-the-lilac-amethyst.png', id: '1a0bFaKcx-rlvAgcdCEGt026-O0BDVAe2', title: 'The Lilac · Tumbled Amethyst Charm' },
  { filename: 'talisman-the-moss-green-rutilated-quartz.png', id: '18eFOQ6c25TcOclzyyGa1dSfblGbMYQRC', title: 'The Moss · Green Rutilated Quartz Pillar Charm' },
  { filename: 'talisman-the-orb-gold.png', id: '1VV060Cy8PBr2PMlgd7RheKUljiO8ivv5', title: 'The Orb · Polished Gold Sphere Charm' },
  { filename: 'talisman-the-ripple-blue-lace-agate.png', id: '19uCHJhDmhM19KtDEo0KZLUtywgywVnO-', title: 'The Ripple · Blue Lace Agate Charm' },
  { filename: 'talisman-the-tear-baroque-ivory.png', id: '1CxbD5TKJDl6vcteoAdWg4Eib1pjJP501', title: 'The Tear · Baroque Ivory Pearl Charm' }
];

async function downloadAll() {
  console.log(`Starting download of ${charms.length} charms...`);
  for (let i = 0; i < charms.length; i++) {
    const item = charms[i];
    const filePath = path.join(targetDir, item.filename);
    if (fs.existsSync(filePath) && fs.statSync(filePath).size > 1000) {
      console.log(`[${i+1}/${charms.length}] Already exists: ${item.filename}`);
      continue;
    }
    const url = `https://lh3.googleusercontent.com/d/${item.id}`;
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const arrayBuf = await res.arrayBuffer();
      fs.writeFileSync(filePath, Buffer.from(arrayBuf));
      console.log(`[${i+1}/${charms.length}] Downloaded (${arrayBuf.byteLength} B): ${item.filename}`);
    } catch (err) {
      console.error(`Failed ${item.filename}:`, err.message);
    }
  }
  console.log('All downloads completed!');
}

downloadAll();
