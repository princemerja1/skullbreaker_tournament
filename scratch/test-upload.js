const fs = require('fs');
const path = require('path');

async function testUpload() {
  const filePath = path.join(__dirname, '../tournamnet_ocr/public/wtach/Screenshot_2026-07-11-17-48-36-19_db2300be643d553259cbc11cd691d2a5.jpg.jpeg');
  console.log("Reading file:", filePath);
  
  if (!fs.existsSync(filePath)) {
    console.error("File does not exist!");
    return;
  }
  
  const fileBuffer = fs.readFileSync(filePath);
  const blob = new Blob([fileBuffer], { type: 'image/jpeg' });
  
  const form = new FormData();
  form.append('file', blob, 'test.jpg');
  
  console.log("Sending request to local OCR server...");
  try {
    const res = await fetch('http://127.0.0.1:8000/api/upload', {
      method: 'POST',
      body: form
    });
    
    console.log("OCR Server Response Status:", res.status);
    const data = await res.json();
    console.log("OCR Server Response Data (Slots summary):");
    if (data.slots) {
      Object.keys(data.slots).forEach(slotKey => {
        const slot = data.slots[slotKey];
        console.log(`Slot ${slotKey}:`, slot.players.map(p => `${p.name} (Kills: ${p.eliminations}, Alive: ${p.alive})`));
      });
    } else {
      console.log(data);
    }
  } catch (error) {
    console.error("Upload failed:", error);
  }
}

testUpload();
