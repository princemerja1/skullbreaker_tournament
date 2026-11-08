const { execSync } = require('child_process');
const output = execSync('git grep -i -n "skullbreaker" -- app components lib', { encoding: 'utf-8' });
const lines = output.split('\n').filter(Boolean);
const files = new Map();
lines.forEach(l => {
  const file = l.split(':')[0];
  files.set(file, (files.get(file) || 0) + 1);
});
const sorted = Array.from(files.entries()).sort((a,b) => b[1] - a[1]);
console.log(`Found ${lines.length} references across ${files.size} files:`);
sorted.forEach(([f, count]) => console.log(`${count.toString().padStart(3, ' ')} | ${f}`));

