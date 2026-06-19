/**
 * merge-data.js — Merges roco-pokedex-main JSON files into pet-data.js
 * Usage: node tools/merge-data.js
 */
const fs = require('fs');
const path = require('path');

const BASE = path.resolve(__dirname, '../../roco-pokedex-main');
const INDEX = path.join(BASE, 'data/index.json');
const OUTPUT = path.resolve(__dirname, '../js/pet-data.js');

const index = JSON.parse(fs.readFileSync(INDEX, 'utf-8'));
let all = [], seen = new Set();

index.forEach(entry => {
  const fp = path.join(BASE, entry.file);
  JSON.parse(fs.readFileSync(fp, 'utf-8')).forEach(pet => {
    if (seen.has(pet.id)) return;
    seen.add(pet.id);

    // Flatten skills
    const skills = [];
    if (pet.skills) {
      Object.values(pet.skills).forEach(list => {
        if (Array.isArray(list)) list.forEach(s => skills.push({
          name: s.name || '', element: s.element || '', type: s.category || '',
          cost: s.energy || 0, power: s.power || 0, desc: s.effect || ''
        }));
      });
    }

    all.push({
      id: pet.id, name: pet.name || '',
      element: pet.mainElement ? [pet.mainElement] : ['普通'],
      hp: pet.hp || 0, atk: pet.atk || 0, mat: pet.spatk || 0,
      def: pet.def || 0, mdf: pet.spdef || 0, spd: pet.speed || 0,
      total: pet.totalStats || 0,
      trait: { name: pet.trait || '', desc: pet.traitDesc || '' },
      skills,
      imageFile: pet.image ? path.basename(pet.image) : `NO.${String(pet.id).padStart(3,'0')}_${pet.name}.webp`,
      description: pet.description || '',
      stage: pet.stage || '',
    });
  });
});

console.log(`Merged ${all.length} pets`);
const out = `// Auto-generated — ${all.length} pets from roco-pokedex-main\n// Generated: ${new Date().toISOString()}\nwindow.PET_DATA = ${JSON.stringify(all)};`;
fs.writeFileSync(OUTPUT, out, 'utf-8');
console.log(`Wrote ${(fs.statSync(OUTPUT).size / 1024).toFixed(1)} KB to ${OUTPUT}`);
