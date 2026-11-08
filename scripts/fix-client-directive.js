const fs = require('fs');
const file = 'components/tournaments/tournament-feed-client.tsx';
let c = fs.readFileSync(file, 'utf8');
c = c.replace(/import { branding }[\s\S]*?"use client";\r?\n/, '');
c = '"use client";\n\nimport { branding } from "@/config/branding";\nimport { EmptyState } from "@/components/ui/empty-state";\n' + c;
fs.writeFileSync(file, c);
console.log('Fixed use client directive');

