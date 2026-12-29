# RR Engenharia — Landing Page

Landing page institucional e comercial da **RR Engenharia** (Construção Civil e Manutenção Condominial — Grande Vitória/ES).

- HTML5 semântico, CSS3 responsivo e JavaScript puro (sem dependências de build).
- Paleta: Azul-marinho `#242969`, Azul-ciano `#4EBEEE`, Cinza `#919598`, Branco `#FFFFFF`.
- Conversão principal: WhatsApp comercial **(27) 99532-6191** (`5527995326191`).
- Instagram: [@rrengenhaes](https://www.instagram.com/rrengenhaes).

---

## 1. Como visualizar

Abra o arquivo `index.html` diretamente no navegador ou publique a pasta em qualquer hospedagem estática (Hostinger, Netlify, Vercel, cPanel etc.).

---

## 2. Estrutura do projeto

```
├── index.html                 # Página completa (SEO, seções, formulário)
├── css/
│   └── styles.css             # Estilos responsivos e identidade visual
├── js/
│   └── main.js                # Menu, galeria, vídeos, mídia e formulário
├── assets/
│   ├── img/
│   │   ├── favicon.svg
│   │   ├── logo/              # ← logomarca oficial (marca no cabeçalho + versão branca no rodapé)
│   │   ├── hero/              # ← foto principal aplicada (hero-principal.jpg)
│   │   ├── projetos/          # ← 15 fotografias reais (projeto-01..15.jpg)
│   │   ├── videos/            # ← 3 posters reais dos vídeos (video-01..03.jpg)
│   │   └── og/og-image.jpg    # imagem de compartilhamento (Open Graph)
│   └── videos/                # ← 3 vídeos MP4 verticais (video-01..03.mp4)
└── README.md
```

> **Mídia 100% aplicada (sem placeholders):** a foto do hero (`FOTO HERO.png` → `assets/img/hero/hero-principal.jpg`), as 15 fotografias da galeria, os 3 vídeos verticais com posters reais e a logomarca oficial (cabeçalho, rodapé em branco e painel da seção Sobre) já estão inseridos e referenciados diretamente no `index.html`.

---

## 3. Substituição de mídia

Todas as mídias são referenciadas diretamente no `index.html` pelos nomes indicados abaixo — para trocar, substitua o arquivo mantendo o mesmo nome (e, se mudar a proporção, atualize `width`/`height` no HTML).

### Logomarca (já aplicada)

O arquivo original `LOGO.png` (na raiz do projeto, PNG com fundo transparente) já foi aplicado ao site em três versões processadas, salvas em `assets/img/logo/`:

| Arquivo | Uso no site |
|---|---|
| `logo-rr.png` | Logomarca completa **original** (marca RR + "ENGENHARIA" + assinatura) nas cores originais, exibida sozinha no cabeçalho (sem texto adicional ao lado). |
| `logo-rr-branca.png` | A mesma logomarca completa em **branco puro**, exibida em destaque no rodapé sobre o fundo azul-marinho, sem caixa branca. |
| `logo-rr-sobre.png` | Logomarca completa em alta resolução (851×900 px, PNG transparente), exibida no painel visual da seção **Sobre a RR Engenharia**. |

- Os três arquivos já estão referenciados diretamente no `index.html` (cabeçalho, rodapé e seção Sobre).
- Para trocar a logomarca, substitua os arquivos mantendo os mesmos nomes ou gere novas versões a partir de outro PNG transparente.
- O arquivo original `LOGO.png` pode ser mantido como fonte para futuras versões.

### Fotografias de projetos (15 arquivos reais aplicados)

As 15 fotografias fornecidas já estão em `assets/img/projetos/projeto-01.jpg` … `projeto-15.jpg` (otimizadas em JPEG, mantendo as proporções originais). A maioria é **vertical (retrato)** — 9:16 e 3:4 —, com 2 fotografias horizontais 4:3 e 1 vertical 5:6.

- A galeria usa um layout **masonry em 3 colunas** (2 colunas no tablet/mobile) com altura natural de cada imagem: as fotografias **não são cortadas, esticadas ou distorcidas**. O `object-fit: contain` é usado na visualização ampliada (lightbox), que exibe a foto inteira.
- Hover/zoom, animações de entrada em stagger e lightbox (teclado, swipe, contador) foram preservados.
- Para substituir uma fotografia, mantenha o nome (`projeto-01.jpg` … `projeto-15.jpg`) e, se mudar a proporção, atualize os atributos `width`/`height` da `<img>` correspondente no `index.html`.
- Para alterar o texto exibido na galeria/lightbox, edite o atributo `data-caption` do item correspondente (ex.: `data-caption="Fachada revitalizada — Condomínio X"`).

### Cards de serviços (sem fotografias)

Os 9 cards de serviços **não utilizam fotografias individuais**: são compostos por ícones vetoriais, numeração gráfica, descrições comerciais e botão de orçamento direto no WhatsApp (com mensagem pré-preenchida para cada serviço). Não é necessário associar imagens aos serviços.

### Imagens principais

| Uso | Onde salvar | Nome do arquivo |
|---|---|---|
| Hero (primeira dobra) | `assets/img/hero/` | `hero-principal.jpg` (1280×768, já aplicada a partir de `FOTO HERO.png`) |

- **Hero**: a fotografia recebe tratamento visual em CSS — correção de cor (`filter`), camadas de gradiente azul-marinho/ciano, tinta suave com `mix-blend-mode`, grade técnica, brilho ciano animado, vinheta, parallax leve na rolagem e movimento Ken Burns contínuo — para integrar a imagem à identidade sem exibi-la “crua”. Para trocar, substitua `hero-principal.jpg` mantendo uma foto horizontal.
- Seção **Sobre a RR Engenharia**: exibe a logomarca oficial em painel gráfico (`assets/img/logo/logo-rr-sobre.png`).
- Os posters dos vídeos (`assets/img/videos/video-01.jpg`, `video-02.jpg`, `video-03.jpg`) já são frames reais dos vídeos aplicados.

---

## 4. Vídeos verticais (3 vídeos reais aplicados)

Os 3 vídeos fornecidos já estão aplicados em `assets/videos/` e são exibidos em **cards verticais 9:16**, lado a lado no desktop e em coluna única no celular — sem corte ou deformação do conteúdo:

| Arquivo | Dimensões originais | Duração | Poster (frame real) |
|---|---|---|---|
| `video-01.mp4` | 480×864 (9:16) | 48s | `assets/img/videos/video-01.jpg` (480×864) |
| `video-02.mp4` | 464×832 (vertical) | 12,2s | `assets/img/videos/video-02.jpg` (464×832) |
| `video-03.mp4` | 480×860 (vertical) | 48,4s | `assets/img/videos/video-03.jpg` (480×860) |

- Os vídeos são carregados **somente ao clicar em reproduzir** (nenhum vídeo é baixado no carregamento inicial); os posters usam lazy loading.
- Os vídeos iniciam **no mudo** por padrão (`muted`), tanto no MP4 local quanto no embed do YouTube; o visitante pode ativar o áudio pelos controles nativos.
- Para substituir um vídeo, mantenha o nome (`video-01.mp4` … `video-03.mp4`) e, de preferência, gere um novo poster vertical em `assets/img/videos/`. Se o novo vídeo tiver outra proporção, ajuste `aspect-ratio` em `.video-card__frame` e os atributos `width`/`height` do poster.
- Cada card também aceita **link do YouTube** como alternativa: preencha `data-youtube` e deixe `data-video=""` no `<article class="video-card">` correspondente.

### Opção B — YouTube

No card desejado, cole o link ou o ID no atributo `data-youtube` e deixe `data-video=""`:

```html
<article class="video-card" data-title="Vídeo institucional"
         data-video="" data-youtube="https://www.youtube.com/watch?v=SEU_ID_AQUI">
```

São aceitos links `youtube.com/watch?v=...`, `youtu.be/...`, `youtube.com/shorts/...` ou apenas o ID (11 caracteres). A reprodução usa o domínio `youtube-nocookie.com`.

Também é possível editar os textos de título/descrição de cada vídeo diretamente no HTML (`.video-card__meta`).

---

## 5. Mapa e endereço

A seção **Contato** já exibe um mapa incorporado do Google Maps centralizado na região de atendimento: **Grande Vitória — ES** (sem endereço fixo, pois a empresa atende toda a região).

Para exibir um endereço específico quando o cliente fornecer, edite o `iframe` no `index.html` e troque o parâmetro `q=`:

```html
<iframe
  src="https://www.google.com/maps?q=Grande+Vit%C3%B3ria+-+ES&z=11&hl=pt-BR&output=embed"
  title="Mapa da região de atendimento da RR Engenharia — Grande Vitória, ES"
  loading="lazy" referrerpolicy="no-referrer-when-downgrade" allowfullscreen></iframe>
```

Exemplo com endereço: `https://www.google.com/maps?q=SEU+ENDERE%C3%87O&z=15&hl=pt-BR&output=embed`. Também é possível colar o código oficial de incorporação (Google Maps → compartilhar → **Incorporar um mapa**).

---

## 6. Formulário de orçamento

- Valida os campos obrigatórios (nome completo, cidade, telefone/WhatsApp com DDD, e-mail, serviços e descrição).
- Aplica máscara de telefone brasileira: `(27) 99532-6191`.
- Ao enviar, monta uma mensagem organizada e abre o WhatsApp comercial **5527995326191** com o texto preenchido.
- Os botões **"Solicitar orçamento"** dos cards de serviço abrem o WhatsApp com uma mensagem pré-preenchida para o serviço correspondente. A seção de orçamento continua acessível pelo menu, pelo botão do cabeçalho e pelos demais botões da página.
- Para alterar o número de destino, edite a constante `WHATSAPP_NUMBER` em `js/main.js` e os links `https://wa.me/5527995326191` no `index.html`.

---

## 7. SEO e publicação

Antes de publicar, atualize:

1. **Open Graph:** em `index.html`, troque `content="assets/img/og/og-image.jpg"` (em `og:image` e `twitter:image`) pela URL absoluta da imagem após o domínio estar definido, por exemplo `https://www.seudominio.com.br/assets/img/og/og-image.jpg`. A arte atual está em `assets/img/og/og-image.jpg` (1200×630 px).
2. **Idioma/região:** já configurado como `pt-BR`; dados estruturados (JSON-LD) com telefone, Instagram e região de atendimento.
3. **Título e descrição:** presentes no `<head>`.

---

## 8. Painel Administrativo (`/admin`) — arquitetura e configuração

### Arquitetura escolhida (sem Supabase)

O site continua sendo uma landing page estática (HTML/CSS/JS puro, sem build) e ganhou funções serverless nativas da Vercel em `/api` + um painel em `/admin`:

```
├── admin/
│   ├── index.html            # Tela de login + dashboard (sem dados sensíveis no HTML)
│   ├── css/admin.css         # Identidade visual RR Engenharia
│   ├── js/admin.js           # Interface do painel (login, upload, substituição, exclusão)
│   ├── js/blob-client.js     # Bundle do upload direto (@vercel/blob/client) gerado por esbuild
│   └── src/blob-client-entry.js
├── api/
│   ├── media.mjs             # GET público: lista fotos/vídeos publicados (para a landing page)
│   └── admin/
│       ├── login.mjs         # POST login (scrypt + cookie de sessão + rate limit)
│       ├── logout.mjs        # POST logout (limpa cookie)
│       ├── session.mjs       # GET verifica sessão
│       ├── media.mjs         # GET lista admin / POST ativa gerenciamento / DELETE remove blobs
│       └── upload.mjs        # POST handleUpload: autoriza e emite token temporário de client upload
├── lib/
│   ├── auth.mjs              # Hash scrypt, token HMAC, cookies, validações e helpers
│   ├── rateLimit.mjs         # Limite de tentativas de login por IP (5 falhas / 15 min)
│   └── blobMedia.mjs         # Regras do Vercel Blob: prefixos, tipos, limites, listagem e exclusão
├── scripts/
│   ├── hash-password.mjs     # Gera ADMIN_PASSWORD_HASH (e segredo/senha aleatórios com --generate)
│   ├── build-admin.mjs       # Reconstrói admin/js/blob-client.js (esbuild)
│   ├── dev-server.mjs        # Servidor local com estáticos + funções /api
│   └── test-auth.mjs         # Testes unitários de autenticação, rate limit e mídia
├── vercel.json               # Rewrite /admin → /admin/index.html + headers no-store/noindex
├── .env.example              # Nomes das variáveis (sem segredos reais)
└── package.json              # Dependência: @vercel/blob (única dependência de produção)
```

**Fluxo de mídia**
- Armazenamento persistente: **Vercel Blob**, com organização lógica `rr-engenharia/fotos/`, `rr-engenharia/videos/` e `rr-engenharia/videos/posters/`.
- O token do Blob (`BLOB_READ_WRITE_TOKEN` ou OIDC + `BLOB_STORE_ID`) fica **exclusivamente no servidor**.
- **Upload direto do navegador** via `@vercel/blob/client` (`handleUpload`): o servidor valida sessão, categoria, caminho, MIME e tamanho antes de emitir o token temporário; o arquivo vai direto do navegador ao Blob, sem passar pelo limite de body das funções.
- Ao enviar/substituir/excluir, o painel chama `/api/admin/media` (activate/delete) e a landing page reflete a mudança no próximo carregamento, sem novo deploy.
- A landing page consulta `GET /api/media`. Quando o gerenciamento foi ativado (marcador `rr-engenharia/site/initialized`), galeria e vídeos são montados a partir do Blob; caso contrário (ou se o armazenamento falhar), ela mantém o acervo local já aprovado — nada quebra.
- O botão **“Importar mídias atuais”** (exibido uma única vez quando o Blob ainda não foi inicializado) copia as 15 fotos e os 3 vídeos locais para o Blob usando o mesmo fluxo de upload, preservando ordem, dimensões e posters. Depois disso, tudo é gerenciável no painel (incluindo substituir/excluir os 3 vídeos).

**Segurança**
- Senha armazenada apenas como hash **scrypt** (sal aleatório, comparação em tempo constante). Nenhuma senha em texto puro no código.
- Sessão em cookie `rr_admin_session` assinado com HMAC-SHA256 (`SESSION_SECRET`), com `HttpOnly`, `SameSite=Lax`, `Secure` em HTTPS/produção e expiração configurável (padrão 8h).
- Rate limit de login: 5 falhas em 15 min bloqueiam o IP por 15 min (memória por instância da função; na Vercel cada instância tem seu mapa — para proteção distribuída adicional, ative o Vercel Firewall/WAF).
- Todas as rotas `/api/admin/*` (exceto login/logout/session) exigem sessão válida; operações de escrita validam `Origin`; exclusão só aceita prefixos permitidos e apenas blobs existentes; upload valida prefixo, extensão/MIME e limites (foto 25 MB, vídeo 300 MB, poster 10 MB); painel com `noindex` e `Cache-Control: no-store`.

### Variáveis de ambiente (configurar na Vercel)

Configure em **Vercel → Project → Settings → Environment Variables** (Production e Preview):

| Variável | Obrigatória | Descrição |
|---|---|---|
| `ADMIN_USERNAME` | Sim | Usuário do painel (ex.: `admin`). |
| `ADMIN_PASSWORD_HASH` | Sim | Hash scrypt da senha. Gere com `npm run hash-password -- "suaSenhaForte"` ou `node scripts/hash-password.mjs --generate`. |
| `SESSION_SECRET` | Sim | Segredo aleatório com pelo menos 32 caracteres para assinar o cookie. |
| `BLOB_READ_WRITE_TOKEN` | Sim (ou OIDC + `BLOB_STORE_ID`) | Token do Vercel Blob Store, criado automaticamente ao conectar o store ao projeto. |
| `ADMIN_SESSION_HOURS` | Não | Duração da sessão em horas (padrão 8, máximo 72). |

### Passo a passo de ativação (uma vez)

1. **Criar o Vercel Blob Store**: Vercel Dashboard → **Storage** → **Create Database** → **Blob** → dar um nome (ex.: `rr-engenharia-media`) → conectar ao projeto (Production/Preview/Development). A Vercel adiciona `BLOB_READ_WRITE_TOKEN` automaticamente.
2. **Gerar credenciais** localmente: `npm install` e depois `node scripts/hash-password.mjs --generate` (guarde a senha exibida; copie `ADMIN_PASSWORD_HASH` e `SESSION_SECRET`).
3. **Cadastrar variáveis** `ADMIN_USERNAME`, `ADMIN_PASSWORD_HASH`, `SESSION_SECRET` na Vercel (Production e Preview). O `BLOB_READ_WRITE_TOKEN` já terá sido criado no passo 1.
4. **Fazer deploy** (push no GitHub/redeploy na Vercel).
5. Acessar `https://SEU-DOMINIO/admin`, entrar com usuário/senha e clicar em **“Importar mídias atuais”** uma única vez. A partir daí, adicionar/substituir/excluir fotos e vídeos pelo painel atualiza o site automaticamente.

> **Importante:** sem o Blob Store conectado, o login funciona (se usuário/hash/segredo estiverem configurados), mas o painel mostra “Armazenamento não conectado” e mantém os botões de envio desabilitados — ele não simula uploads.

### Custos e limites (Vercel Hobby — gratuito)

Conforme a documentação oficial da Vercel (dez/2026), o **Vercel Blob no plano Hobby** inclui por mês, sem mensalidade:

- **1 GB** de armazenamento;
- **10 GB** de transferência de dados (Blob Data Transfer);
- **10.000** operações simples e **2.000** operações avançadas (listagens, uploads, etc.);
- Uploads via *client upload* não consomem Fast Data Transfer da função.

Os limites do Hobby são **rígidos**: ao exceder, o Blob fica bloqueado até o próximo ciclo — **não há cobrança automática/excedente**. O acervo atual (15 fotos ≈ 3,7 MB + 3 vídeos ≈ 18,9 MB + posters ≈ 0,2 MB) usa cerca de **23 MB**, muito abaixo de 1 GB; o limite de operações avançadas é suficiente para dezenas de gerenciamentos mensais. Alternativas gratuitas avaliadas: Cloudflare R2 (10 GB grátis, porém exige conta/binding e API próprios, mais complexo que o Blob nativo) e UploadThing (terceiro, limite menor); Supabase foi descartado por regra do projeto. O Vercel Blob é a opção nativa, sem custo obrigatório no Hobby e a mais simples para o cliente.

### Desenvolvimento local

```bash
npm install
cp .env.example .env.local      # preencha ADMIN_USERNAME, ADMIN_PASSWORD_HASH, SESSION_SECRET (e BLOB_READ_WRITE_TOKEN para testar uploads)
npm run dev                     # http://127.0.0.1:3000  |  http://127.0.0.1:3000/admin
npm run test:auth               # testes unitários (senha, sessão, rate limit, validação de upload, mídia)
npm run build:admin             # só se alterar admin/src/blob-client-entry.js
```

Para testar uploads/exclusão de verdade localmente é necessário copiar o `BLOB_READ_WRITE_TOKEN` de um Blob Store conectado (Vercel → Storage → seu store → `.env.local`). Sem token, o painel mostra o estado “não conectado”.

---

## 9. Checklist rápido de qualidade

- [x] Header sticky com barra de progresso de rolagem e menu responsivo (drawer no mobile).
- [x] Hero com foto real tratada por efeitos visuais (correção de cor, gradientes azul-marinho/ciano, grade técnica, brilho animado, vinheta), Ken Burns, parallax leve, título com digitação contínua e botões animados.
- [x] Títulos principais de todas as seções com efeito de máquina de escrever: digitação caractere por caractere, pausa, apagamento progressivo e reinício automático em ciclo infinito, com cursor discreto.
- [x] Sobre com destaques institucionais (sem números ou certificações inventados) e imagem com entrada lateral e profundidade.
- [x] 9 cards de serviços com ícones vetoriais, numeração gráfica, efeitos de hover e botão de orçamento direto no WhatsApp (mensagem personalizada por serviço).
- [x] Galeria com as 15 fotografias reais em layout masonry (3 colunas no desktop, 2 no mobile), preservando a proporção original (maioria vertical) sem cortes, com entrada em stagger, hover/zoom e lightbox com transições, teclado e swipe.
- [x] 3 vídeos reais verticais (9:16) em cards verticais com posters reais, entrada animada, reprodução sob demanda (MP4 ou YouTube) e controles nativos.
- [x] 6 diferenciais com entrada alternada e ícones animados.
- [x] Formulário validado com entrada progressiva dos campos, foco animado e envio organizado pelo WhatsApp.
- [x] Contato com WhatsApp, Instagram, região e espaço para mapa.
- [x] Rodapé institucional completo com revelação progressiva.
- [x] Botão flutuante de WhatsApp com animação suave e tooltip.
- [x] Meta title, description, Open Graph, JSON-LD, favicon.
- [x] Lazy loading de imagens, animações com `transform`/`opacity`, fallback sem JavaScript e efeitos ativos em qualquer configuração do sistema (inclusive quando o Windows informa `prefers-reduced-motion`, conforme solicitado).
- [x] Cabeçalho exibindo somente a logomarca original do cliente; rodapé com a logomarca completa em branco, ampliada e com destaque sobre o azul-marinho.
- [x] Testado em desktop (1440px) e mobile (390px) sem overflow horizontal.
- [x] Painel `/admin` com login por usuário/senha (hash scrypt), cookie de sessão HttpOnly/SameSite/Secure, logout, rate limit e proteção de todas as rotas `/api/admin/*`.
- [x] Mídias no Vercel Blob (`rr-engenharia/fotos/` e `rr-engenharia/videos/`) com upload direto via `@vercel/blob/client`, validação de MIME/tamanho/caminho no servidor, pré-visualização, progresso, substituição e exclusão com confirmação.
- [x] Landing page carrega a lista atualizada de fotos e vídeos via `/api/media`, mantendo o acervo local como fallback quando o painel ainda não foi ativado.
- [ ] **Ação externa necessária:** criar o Vercel Blob Store, cadastrar `ADMIN_USERNAME`, `ADMIN_PASSWORD_HASH`, `SESSION_SECRET` (e o token do Blob) na Vercel e clicar em “Importar mídias atuais” no painel — sem isso o upload real permanece desabilitado.
