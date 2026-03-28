import https from 'https';

function fetchSheet(sheetName) {
  return new Promise((resolve) => {
    https.get(`https://docs.google.com/spreadsheets/d/1YCbssi_KfaheR1_xLEXp1EsDOoCztheYCyZfceKjCgM/gviz/tq?tqx=out:csv&sheet=${encodeURIComponent(sheetName)}`, (res) => {
      let data = '';
      res.on('data', (chunk) => data += chunk);
      res.on('end', () => resolve(data));
    });
  });
}

async function main() {
  const master = await fetchSheet('Master_Stok');
  const lines = master.split('\n');
  const d = lines.find(l => l.includes('Diosys Bleaching Powder'));
  console.log('Diosys in Master_Stok:', d);
}

main();
