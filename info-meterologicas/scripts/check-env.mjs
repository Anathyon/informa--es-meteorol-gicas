// Confere se o .env local está pronto para o `npm run dev` (nunca imprime os valores das chaves).
import { existsSync, readFileSync } from 'node:fs'

const REQUIRED = ['OPENWEATHERMAP_API_KEY', 'UNSPLASH_API_KEY']
const OPTIONAL = new Set(['UNSPLASH_API_KEY']) // sem ela o app funciona, só fica sem a foto de fundo

if (!existsSync('.env')) {
  console.error('✖ Arquivo .env não encontrado. Rode: cp .env.example .env  e preencha as chaves.')
  process.exit(1)
}

const values = Object.fromEntries(
  readFileSync('.env', 'utf8')
    .split(/\r?\n/)
    .filter((line) => line.trim() && !line.trim().startsWith('#') && line.includes('='))
    .map((line) => {
      const i = line.indexOf('=')
      return [line.slice(0, i).trim(), line.slice(i + 1).trim().replace(/^["']|["']$/g, '')]
    }),
)

let failed = false
for (const name of REQUIRED) {
  if (values[name]) console.log(`✔ ${name} definida`)
  else if (OPTIONAL.has(name)) console.warn(`! ${name} vazia (opcional: o app roda sem foto de fundo)`)
  else {
    console.error(`✖ ${name} vazia (obrigatória)`)
    failed = true
  }
}
for (const name of Object.keys(values)) {
  if (name.startsWith('VITE_')) {
    console.error(`✖ ${name}: variáveis VITE_* vão para o navegador e ficam públicas. Remova.`)
    failed = true
  }
}
process.exit(failed ? 1 : 0)
