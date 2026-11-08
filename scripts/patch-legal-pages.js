const fs = require('fs');

function replaceBrandingInLegalPage(path) {
  let content = fs.readFileSync(path, 'utf-8');
  if (!content.includes('from "@/config/branding"')) {
    content = 'import { branding } from "@/config/branding";\n' + content;
  }
  content = content.replace(/SkullBreaker Esports/g, '${branding.appName}');
  content = content.replace(/Skullbreaker Esports/g, '${branding.appName}');
  content = content.replace(/SkullBreaker/g, '${branding.shortName}');
  content = content.replace(/Skullbreaker/g, '${branding.shortName}');
  content = content.replace(/https:\/\/www\.skullbreaker\.in/g, '${branding.urls.appUrl}');
  fs.writeFileSync(path, content, 'utf-8');
  console.log(`Updated ${path}`);
}

['app/rules/page.tsx', 'app/terms/page.tsx', 'app/privacy/page.tsx', 'app/refund/page.tsx', 'app/fairplay/page.tsx'].forEach(replaceBrandingInLegalPage);

