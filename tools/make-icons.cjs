// Turns the icons found in the design into one typed file.
// Use: node tools/make-icons.cjs <icons.json> src/components/icons.data.ts
const fs = require('fs');
const [src, out] = process.argv.slice(2);
const NAMES = {'051ad':'back','a233c':'x','614b9':'check','8e38a':'chevR','f1600':'plus','d5f82':'arrowR','fe5d7':'alert','6921b':'users','5758c':'history','32525':'house','f34d4':'user','658b3':'message','8778f':'dots','18e03':'bell','3e937':'search','2a51c':'settings','e2853':'chevD','04f2e':'door','9fbf4':'userX','a23a9':'pencil','12a9d':'copy','acc34':'calendar','b097f':'send','084a2':'clock','9ffaf':'trash','eaa34':'userPlus','e93f8':'eye','4a83d':'eyeOff','27691':'help','b2a9c':'link','a8416':'share','f7741':'msgSq','b5817':'mail','13f4e':'wallet','6101e':'phone','2cc32':'camera','4a98a':'msgs','d1ced':'logout','b92fe':'shield','69832':'receipt','14e2f':'lock','3a079':'wifi','0280e':'refresh','b5e8e':'qr','9cd9d':'download'};
const j = JSON.parse(fs.readFileSync(src, 'utf8'));
const rows = Object.entries(NAMES).map(([k, n]) => `  ${n}: ${JSON.stringify(j[k].i.replace(/\s+/g, ' ').trim())},`);
fs.writeFileSync(out, `// Made by tools/make-icons.cjs from the design file. Do not edit by hand.\nexport const ICONS = {\n${rows.join('\n')}\n} as const;\n\nexport type IconName = keyof typeof ICONS;\n`);
