const fs = require('fs');

function patchFile(filePath) {
  let content = fs.readFileSync(filePath, 'utf-8');
  if (!content.includes('from "@/config/branding"') && !content.includes("from '@/config/branding'")) {
    content = 'import { branding } from "@/config/branding";\n' + content;
  }
  // Replace hardcoded origin URL
  content = content.replace(/https:\/\/www\.skullbreaker\.in/g, '${branding.urls.appUrl}');
  content = content.replace(/'https:\/\/www\.skullbreaker\.in'/g, 'branding.urls.appUrl');
  content = content.replace(/"https:\/\/www\.skullbreaker\.in"/g, 'branding.urls.appUrl');
  fs.writeFileSync(filePath, content, 'utf-8');
  console.log(`Patched ${filePath}`);
}

patchFile('app/actions/v2-admin.ts');
patchFile('app/actions/org-admin.ts');

