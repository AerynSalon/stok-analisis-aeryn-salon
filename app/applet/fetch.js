const https = require('https');

https.get('https://docs.google.com/spreadsheets/d/1YCbssi_KfaheR1_xLEXp1EsDOoCztheYCyZfceKjCgM/gviz/tq?tqx=out:csv&sheet=Master_Stok', (res) => {
  let data = '';
  res.on('data', (chunk) => {
    data += chunk;
  });
  res.on('end', () => {
    console.log(data);
  });
}).on('error', (err) => {
  console.log('Error: ' + err.message);
});
