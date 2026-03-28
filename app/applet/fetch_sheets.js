const https = require('https');

https.get('https://docs.google.com/spreadsheets/d/1YCbssi_KfaheR1_xLEXp1EsDOoCztheYCyZfceKjCgM/gviz/tq?tqx=out:csv&sheet=Master_Stok', (res) => {
  let data = '';
  res.on('data', (chunk) => data += chunk);
  res.on('end', () => console.log('Master_Stok:\n' + data.substring(0, 500)));
});

https.get('https://docs.google.com/spreadsheets/d/1YCbssi_KfaheR1_xLEXp1EsDOoCztheYCyZfceKjCgM/gviz/tq?tqx=out:csv&sheet=Barang_Keluar', (res) => {
  let data = '';
  res.on('data', (chunk) => data += chunk);
  res.on('end', () => console.log('Barang_Keluar:\n' + data.substring(0, 500)));
});
