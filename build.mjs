import {mkdirSync,copyFileSync,writeFileSync} from 'node:fs'
mkdirSync('docs',{recursive:true})
for(const name of ['index.html','config.js','cloud.bundle.js','app.js','style.css','landscape.svg','updates.json'])copyFileSync(name,'docs/'+name)
writeFileSync('docs/.nojekyll','')