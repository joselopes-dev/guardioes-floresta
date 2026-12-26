# Amazônia — Guardiões da Vida · Versão 1.0.0

## Descrição Oficial
**Amazônia — Guardiões da Vida** é um RPG 2D de sobrevivência, exploração e resgate de fauna ambientado na Floresta Amazônica. Escolha entre três veterinários (**Eloise**, **Eloá** ou **Noah**), explore dez biomas conectados, enfrente incêndios, enchentes e ameaças ilegais sem uso de armas de fogo pelo protagonista, e conduza a campanha completa de 15 capítulos: ***O Silêncio do Rio Verdejante***.

## Recursos Disponíveis na Versão 1.0.0
- **3 protagonistas selecionáveis**: Eloise (tratamento e estabilização), Eloá (sobrevivência e resistência) e Noah (exploração e resgate ágil), com atributos balanceados.
- **Mundo contínuo `3840 × 2880`**: 10 biomas conectados, ciclo dia/noite, clima dinâmico (limpo, neblina e chuva), colisões e minimapa.
- **Ecossistema amazônico**: 12 espécies, 43 animais cadastrados e comportamento de percepção/fuga integrado a perigos ambientais.
- **Sobrevivência e inventário**: vida, stamina, fome, sede/hidratação, purificação de água, energia, sono, temperatura, estresse, coleta e descanso seguro.
- **Resgate veterinário**: 7 missões clínicas completas, 7 estações no acampamento, exame clínico, primeiros socorros, transporte, recuperação e soltura.
- **Campanha narrativa**: 15 capítulos sequenciais, 4 personagens secundários com retratos pintados, 10 documentos, 8 missões secundárias e decisões éticas.
- **Perigos ambientais**: incêndios dinâmicos, fumaça, caçadores ilegais não-letais (8 estados), armadilhas, evidências, modo furtivo (**C** no desktop / botão no mobile), enchentes dinâmicas e 6 missões opcionais.
- **Encerramento cinematográfico, epílogo e créditos**: 9 cenas narrativas com variações por protagonista, resumo honesto das conquistas reais, trilha sonora original sintetizada via Web Audio API, opção de rever o final e créditos sem perda de progresso.
- **Persistência IndexedDB v6**: migração automática e não-destrutiva de saves `v1–v5 → v6`. Registro de conclusão armazenado separadamente para permitir rever o final e iniciar nova campanha com confirmação.
- **PWA instalável**: manifest configurado (`standalone`), ícones PNG limpos, Service Worker Workbox e cache offline.

## Requisitos Mínimos Recomendados
- Navegador moderno atualizado (Chrome, Edge, Firefox ou Safari com suporte a ES2020, Canvas2D, Web Audio API e IndexedDB).
- Dispositivo desktop (Windows, Linux ou macOS) ou mobile (Android / iPhone / iPad) com pelo menos 2 GB de RAM recomendados.
- Conexão HTTPS para instalação PWA e registro do Service Worker em produção.

## Como Executar Localmente
```bash
npm install
npm run dev
```
O servidor de desenvolvimento inicia na porta `3000`.

## Como Gerar o Build de Produção
```bash
npm run lint
npm run build
npm run preview
```
Os arquivos prontos para distribuição serão gerados na pasta `dist/`.

## Como Instalar como Aplicativo (PWA)
- **Computador (Chrome/Edge)**: clique em **INSTALAR JOGO** no menu principal ou nas Configurações.
- **Android**: clique em **INSTALAR JOGO** ou use o menu do navegador > *Instalar aplicativo*.
- **iPhone / iPad (Safari)**: clique em **INSTALAR JOGO** para abrir o guia ilustrado e siga *Compartilhar* → *Adicionar à Tela de Início*.

## Publicação em Hospedagem Compatível (HTTPS)
1. Gere o build com `npm run build`.
2. Publique o conteúdo estático de `dist/` em um provedor HTTPS compatível (Firebase Hosting, Cloud Run, Netlify, Vercel, Cloudflare Pages, etc.).
3. Configure fallback de SPA para `/index.html` para garantir carregamento correto das rotas.
4. Confirme que `manifest.webmanifest`, `sw.js` e os ícones em `/pwa/` respondem com status HTTP `200` e MIME types corretos.

## Dados Legais e Privacidade (Preenchimento pelo Publicador)
Antes de submeter o jogo a lojas ou portais externos, preencha conforme o canal escolhido:
- Responsável legal / e-mail de suporte oficial.
- Política de privacidade (note que o jogo salva progresso localmente no IndexedDB/localStorage do dispositivo).
- Termos de uso e classificação indicativa exigida pela plataforma.

*Nota: este documento não inventa empresas, endereços, e-mails ou políticas legais.*

## Limitações Conhecidas
- Os spritesheets de personagens e animais e a trilha sonora são gerados proceduralmente em tempo de execução (Canvas2D e Web Audio API).
- Em iOS/iPadOS Safari, a instalação PWA exige ação manual pelo menu *Compartilhar*.
- O ambiente de build utilizado não possui navegador físico/Playwright para validação tátil em aparelhos reais; recomenda-se teste final em desktop e celular após o deploy em HTTPS.

## Atualizações Futuras
- Preserve `SAVE_CONFIG.DB_NAME` (`amazonia_guardioes_db`) e crie migrações não-destrutivas em `migrateSaveRecord()` caso altere o esquema de save em versões posteriores.
- Atualize `version` em `package.json` e `APP_VERSION` em `src/game/data/finaleData.ts` a cada novo lançamento.
