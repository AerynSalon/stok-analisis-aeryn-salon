import https from 'https';

function fetchSheet(sheetName) {
  return new Promise((resolve) => {
    https.get(`https://docs.google.com/spreadsheets/d/1YCbssi_KfaheR1_xLEXp1EsDOoCztheYCyZfceKjCgM/gviz/tq?tqx=out:csv&sheet=${sheetName}`, (res) => {
      let data = '';
      res.on('data', (chunk) => data += chunk);
      res.on('end', () => resolve(data));
    });
  });
}

async function main() {
  const master = await fetchSheet('Master_Stok');
  console.log('Master_Stok length:', master.length);
  console.log('Master_Stok head:', master.substring(0, 200));

  const masuk = await fetchSheet('Barang_Masuk');
  console.log('Barang_Masuk length:', masuk.length);
  console.log('Barang_Masuk head:', masuk.substring(0, 200));

  const keluar = await fetchSheet('Barang_Keluar');
  console.log('Barang_Keluar length:', keluar.length);
  console.log('Barang_Keluar head:', keluar.substring(0, 200));
}

main();
