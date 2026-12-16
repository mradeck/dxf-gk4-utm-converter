import { readFile, writeFile } from 'node:fs/promises';
const packages = ['ml-matrix', 'ml-array-max', 'ml-array-min', 'ml-array-rescale', 'is-any-array', 'react', 'react-dom', 'leaflet', 'lucide-react', '@fontsource-variable/inter'];
let notices = await readFile('public/THIRD-PARTY-NOTICES.txt', 'utf8');
for (const name of packages) notices += `\n\n======== ${name} ========\n\n${await readFile(`node_modules/${name}/LICENSE`, 'utf8')}`;
notices += '\n\n======== proj4 ========\n\n'+await readFile('node_modules/proj4/LICENSE.md','utf8');
await writeFile('dist/THIRD-PARTY-NOTICES.txt', notices);
