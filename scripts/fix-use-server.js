const fs = require('fs');

['app/actions/v2-admin.ts', 'app/actions/org-admin.ts'].forEach(f => {
  let content = fs.readFileSync(f, 'utf-8');
  content = content.replace('import { branding } from "@/config/branding";\n"use server";', '"use server";\n\nimport { branding } from "@/config/branding";');
  fs.writeFileSync(f, content, 'utf-8');
  console.log('Fixed', f);
});

