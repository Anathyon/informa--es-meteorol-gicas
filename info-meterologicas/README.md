# 🌤 App de Previsão do Tempo

Aplicação moderna e responsiva desenvolvida em **TypeScript + React**, hospedada na **Vercel**, que fornece informações meteorológicas em tempo real para qualquer localidade do mundo.  
O projeto combina **dados confiáveis**, **temas dinâmicos** e **design responsivo**, garantindo uma experiência envolvente em todos os dispositivos.  

> 🚀 Uma aplicação interativa, performática e projetada com boas práticas de frontend.

---

## 📌 Funcionalidades

- ✅ **Clima Atual** com informações detalhadas  
- ✅ **Previsão das próximas 24 h e de 5 dias** (limite do plano gratuito da OpenWeatherMap)  
- ✅ **Geolocalização inteligente** com várias camadas de reserva (veja [Como a localização funciona](#-como-a-localização-funciona))  
- ✅ **Pesquisa dinâmica** de qualquer cidade do mundo  
- ✅ **Pesquisa por Voz** integrada para maior acessibilidade
- ✅ **Temas visuais dinâmicos** (manhã, tarde, noite)  
- ✅ **Histórico de buscas** com opção de limpar registros  
- ✅ **Mapas interativos** integrados via Leaflet com camadas de:
    - 🌡️ Temperatura (Heatmap)
    - 🌧️ Precipitação (Chuva)
    - 💨 Vento
    - ⏲️ Pressão Atmosférica
- ✅ **Ciclo Solar**: Visualização dinâmica do movimento do sol
- ✅ **Fases da Lua**: Cálculo e visualização da fase lunar atual
- ✅ **Sincronização de Fuso Horário**: Relógio sempre atualizado com a hora local da cidade pesquisada
- ✅ **Qualidade do ar** com índice AQI e poluentes  
- ✅ **Alertas**: avisos práticos (chuva forte, tempestade, vento, calor/frio, ar ruim) e, opcionalmente, alertas oficiais  
- ✅ **3 idiomas** (Português, English, Español) e **unidades** métricas (°C, km/h) ou imperiais (°F, mph), escolhidos nas configurações  
- ✅ **Validação de entrada** com mensagens de erro claras  
- ✅ **Funciona offline (PWA)**: reabre com os últimos dados salvos e avisa quando há nova versão  
- ✅ **Acessível**: navegação por teclado, leitores de tela, contraste AA e respeito a "reduzir movimento"  
- ✅ **Design responsivo** (mobile, tablet e desktop)  

---

## 🧪 Tecnologias Utilizadas

| Ferramenta | Descrição |
|------------|-----------|
| [TypeScript](https://www.typescriptlang.org/) | Lógica e tipagem estática |
| [React](https://react.dev/) | Criação da interface com componentes reutilizáveis |
| [React-Leaflet](https://react-leaflet.js.org/) | Mapas interativos integrados |
| [Bootstrap](https://getbootstrap.com/) | Layout ágil e responsividade |
| [Zustand](https://zustand-demo.pmnd.rs/) | Gerenciamento de estado global com persistência |
| [Framer Motion](https://www.framer.com/motion/) | Animações suaves e interativas |
| [OpenWeatherMap API](https://openweathermap.org/) | Dados meteorológicos e astronômicos |
| [Unsplash API](https://unsplash.com/developers) | Imagens de fundo dinâmicas por cidade |
| [Vite](https://vitejs.dev/) | Build rápido e otimizado |
| [Vercel](https://vercel.com/) | Deploy contínuo e hospedagem web |

---

## 📱 Layout Responsivo

> 💻 Desktop | 📱 Mobile

| Desktop             | Mobile              |
|---------------------|---------------------|
<div align="center">
  <img src="https://github.com/Anathyon/informa--es-meteorol-gicas/blob/main/info-meterologicas/public/assets/app-desktop.png" width="400" alt="Versão Desktop" />
  <img src="https://github.com/Anathyon/informa--es-meteorol-gicas/blob/main/info-meterologicas/public/assets/app-mobile.jpg" width="250" alt="Versão Mobile" />
</div>

---

## 🎨 Temas Dinâmicos

O sistema adapta automaticamente o **tema visual** conforme o horário local:  

| Manhã ☀️ | Tarde 🌇 | Noite 🌙 |
|----------|----------|----------|
| Cores claras e vibrantes | Tons quentes e equilibrados | Fundo escuro e elegante |

---

## 🌐 Deploy Online

> ✅ O projeto está disponível online!

[🔗 Acesse agora na Vercel](https://informa-es-meteorol-gicas.vercel.app/)

---

## 📦 Instalação Local

```bash
# Clone o repositório
git clone https://github.com/seu-usuario/app-do-clima.git
cd info-meterologicas

# Instale as dependências
npm install

# Configure as chaves da API (veja .env.example)
cp .env.example .env   # e preencha OPENWEATHERMAP_API_KEY e UNSPLASH_API_KEY

# Confira se o .env está certo (não imprime as chaves)
npm run check:env

# Execute em modo de desenvolvimento
npm run dev
```

Acesse em: `http://localhost:5173`  
> No `npm run dev`, o mesmo código do proxy roda dentro do servidor do Vite, lendo o `.env`.

### Deploy na Vercel

1. Em **Settings → Environment Variables**, crie `OPENWEATHERMAP_API_KEY` e `UNSPLASH_API_KEY` (sem `VITE_`).
2. **Apague** as antigas `VITE_OPENWEATHERMAP_API_KEY` e `VITE_UNSPLASH_API_KEY`.
3. Gere chaves novas nos painéis dos serviços (as antigas ficaram expostas) e faça um novo deploy.
4. (Opcional) `RATE_LIMIT_PER_MINUTE` ajusta o limite do proxy e `OPENWEATHERMAP_ONECALL=true` liga os alertas oficiais.

### Alertas oficiais (opcional)

Os avisos práticos (chuva forte, vento, calor…) são calculados a partir da previsão e funcionam sempre. Os **alertas oficiais** dos órgãos de meteorologia usam a API *One Call 3.0*, que exige assinar o plano **"One Call by Call"** da OpenWeatherMap (1.000 chamadas/dia grátis, mas pede cartão). Depois de assinar, defina `OPENWEATHERMAP_ONECALL=true` no servidor. Sem isso, o proxy responde "sem alertas" sem chamar a API.

### Integração contínua

O workflow [`.github/workflows/ci.yml`](.github/workflows/ci.yml) roda a cada push e pull request: lint, testes, build (que inclui a checagem de tipos) e uma conferência de que nenhuma chave foi parar no bundle, além de auditoria de dependências. O Dependabot sugere atualizações semanais.

---

## 📍 Como a localização funciona

Ao abrir o app, a posição do usuário é procurada nesta ordem (para no primeiro que funcionar):

1. **GPS/Wi-Fi do navegador** — precisão baixa (basta para o clima), aceitando posição recente em cache.
2. **Localização aproximada pelo IP** — só se o GPS *falhar* (indisponível ou tempo esgotado, comum em desktops). **Nunca** é usada se o usuário negou a permissão. Desative em [`src/services/ipLocation.ts`](src/services/ipLocation.ts) (`ENABLE_IP_FALLBACK`).
3. **Última posição conhecida** (arredondada, ~1 km, guardada no navegador).
4. **Cidade de referência do fuso horário** do dispositivo (sem rede).
5. **Cidade padrão** (São Paulo).

Quando o local não veio do GPS, o app avisa e oferece **"Usar minha localização"**. Se o usuário liberar a permissão com o app aberto, a localização é atualizada sozinha.

## 🔒 Segurança e privacidade

- **As chaves de API nunca chegam ao navegador.** Todas as chamadas à OpenWeatherMap e ao Unsplash (inclusive os tiles do mapa) passam por um proxy serverless ([`api/proxy.ts`](api/proxy.ts)), que guarda as chaves em variáveis de ambiente do servidor — **sem** o prefixo `VITE_`, que embutiria a chave no JavaScript público.
- O proxy usa *allowlist* (só serviços, camadas e parâmetros previstos), valida cada entrada, aceita apenas chamadas do próprio site, não expõe erros do serviço externo e responde com cache na borda (também reduz o consumo da cota das APIs).
- **Limite de requisições por IP** no próprio proxy (60/min; tiles de mapa, 10x mais), com resposta `429` e `Retry-After`. O contador fica na memória de cada instância (proteção de melhor esforço); para um limite global e rigoroso, adicione também uma regra em **Vercel → Firewall → Rate Limiting** e, nos painéis da OpenWeatherMap/Unsplash, alertas de uso.
- Dados guardados no navegador (`localStorage`): preferências, histórico de buscas, último clima exibido e a última posição **arredondada** — nenhum dado é enviado a servidores próprios.
- A geolocalização só é usada com **consentimento do usuário**; coordenadas enviadas às APIs são arredondadas (~110 m).
- Texto digitado é validado e **codificado** antes de entrar nas URLs.
- Cabeçalhos de segurança em [`vercel.json`](vercel.json) (e `.htaccess` para hospedagem Apache).

## 🧱 Arquitetura

```
api/
└── proxy.ts     # proxy serverless: chaves de API só no servidor
src/
├── i18n/        # textos em pt/en/es (com teste de paridade) e hook useI18n
├── services/    # http (timeout/cancelamento/retry), weatherApi, imageApi, geolocation, ipLocation, locationResolver
├── store/       # Zustand: dados, histórico e persistência validada (com migração de versões)
├── hooks/       # useDateTime, useVisualTheme, useAutoRefresh, useVoiceSearch, ...
├── utils/       # funções puras e testadas: fuso horário, fase da lua, qualidade do ar, busca, unidades, alertas
├── components/  # interface (gráfico e mapa carregam sob demanda)
└── pwa/         # registro do service worker e aviso de nova versão
```

## 🧪 Testes e qualidade

```bash
npm test            # testes (Jest + Testing Library)
npm run lint        # ESLint
npm run typecheck   # TypeScript
npm run build       # build de produção
```

---

## 🤝 Contribuições

Contribuições são bem-vindas!  
Abra uma **issue** ou **pull request** com sugestões, melhorias ou correções.  

---

## 👨💻 Autor

Desenvolvido com dedicação por: **Anathyon Erysson**  
📫 anathyonerysson@protonmail.com  
🔗 [LinkedIn](https://www.linkedin.com/in/anathyonerysson/)

