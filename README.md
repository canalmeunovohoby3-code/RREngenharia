# RR Engenharia — Landing Page

Landing page institucional e comercial da **RR Engenharia** (Construção Civil e Manutenção Condominial — Grande Vitória/ES).

- HTML5 semântico, CSS3 responsivo e JavaScript puro (sem dependências de build).
- Paleta: Azul-marinho `#242969`, Azul-ciano `#4EBEEE`, Cinza `#919598`, Branco `#FFFFFF`.
- Conversão principal: WhatsApp comercial **(27) 99532-6191** (`5527995326191`).
- Instagram: [@rrengenhariaes](https://www.instagram.com/rrengenhariaes).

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
│   ├── js/blob-client.js     # Bundle do upload presigned (@vercel/blob/client uploadPresigned) gerado por esbuild
│   └── src/blob-client-entry.js
├── api/
│   ├── media.mjs             # GET público: lista atualizada com URLs assinadas de leitura (blobs privados)
│   └── admin/
│       ├── login.mjs         # POST login (scrypt + cookie de sessão + rate limit)
│       ├── logout.mjs        # POST logout (limpa cookie)
│       ├── session.mjs       # GET verifica sessão
│       ├── media.mjs         # GET lista admin / POST ativa gerenciamento / DELETE remove blobs
│       └── upload.mjs        # POST handleUploadPresigned + issueSignedToken (OIDC): autoriza e emite URL PUT presignada
├── lib/
│   ├── auth.mjs              # Hash scrypt, token HMAC, cookies, validações e helpers
│   ├── rateLimit.mjs         # Limite de tentativas de login por IP (5 falhas / 15 min)
│   └── blobMedia.mjs         # Vercel Blob privado/OIDC: prefixos, tipos, limites, listagem, exclusão e URLs assinadas
├── scripts/
│   ├── hash-password.mjs     # Gera ADMIN_USERNAME + ADMIN_PASSWORD_HASH interativamente (usuário + senha própria)
│   ├── build-admin.mjs       # Reconstrói admin/js/blob-client.js (esbuild)
│   ├── dev-server.mjs        # Servidor local com estáticos + funções /api
│   └── test-auth.mjs         # Testes unitários de autenticação, rate limit e mídia
├── vercel.json               # Rewrite /admin → /admin/index.html + headers no-store/noindex
├── .env.example              # Nomes das variáveis (sem segredos reais)
└── package.json              # Dependência: @vercel/blob (única dependência de produção)
```

**Fluxo de mídia**
- Armazenamento persistente: **Vercel Blob privado**, com organização lógica `rr-engenharia/fotos/`, `rr-engenharia/videos/` e `rr-engenharia/videos/posters/`. Todos os blobs são gravados/lidos com `access: "private"`.
- **Autenticação OIDC**: o SDK usa `VERCEL_OIDC_TOKEN` (injetado e rotacionado pela Vercel) + `BLOB_STORE_ID`; **não é necessário nem solicitado `BLOB_READ_WRITE_TOKEN`**.
- **Upload direto do navegador com uploads presigned**: o painel usa `uploadPresigned()` de `@vercel/blob/client`; o servidor (`api/admin/upload.mjs`) usa `handleUploadPresigned()` com `issueSignedToken({ pathname, operations: ["put"], allowedContentTypes, maximumSizeInBytes })`, valida sessão, categoria, caminho, MIME/tamanho e vagas (15 fotos / 3 vídeos) antes de devolver a URL `PUT` presignada. O arquivo vai direto do navegador ao Blob. O webhook é verificado com `BLOB_WEBHOOK_PUBLIC_KEY`.
- **Entrega segura ao público**: como o armazenamento é privado, `GET /api/media` e `GET /api/admin/media` geram **URLs assinadas de leitura (GET)** de curta duração (12h) com `issueSignedToken` + `presignUrl` (`operation: "get"`, `access: "private"`) para cada foto, vídeo e poster. O navegador do visitante carrega imagens e vídeos diretamente do Blob via URLs assinadas, sem expor token e sem proxy de bytes pela função; ao recarregar a página novas URLs são emitidas.
- **Catálogo de mídia com compatibilidade com o acervo local**: o painel e a landing page usam um catálogo lógico (`rr-engenharia/site/catalog.json`, blob privado) com a ordem/posição das 15 fotografias e 3 vídeos. Antes de qualquer alteração, o catálogo é virtual e aponta para os arquivos locais já aprovados (`/assets/img/projetos/*`, `/assets/videos/*`, `/assets/img/videos/*`): o painel já exibe as 15 miniaturas e os 3 players locais sem exigir importação. Cada item indica claramente **Acervo local** ou **Vercel Blob**.
- **Substituir / Desfazer / Adicionar / Excluir**: o upload presigned de substituição envia `replaceId` e a troca só é efetivada no catálogo (`commit-replace`) depois do upload concluído; a versão anterior (blob ou arquivo local original) é preservada e fica disponível em **“Desfazer substituição”** (`undo-replace`), que restaura a versão imediatamente anterior no servidor e na landing page. O blob substituído só é removido depois da confirmação da nova versão (e, ao desfazer, o blob da versão desfeita é limpo após a restauração). Adições (`commit-add`) e exclusões (`DELETE`) atualizam o catálogo e os contadores; o acervo local original nunca é apagado do projeto.
- Ao alterar algo, a landing page consulta `GET /api/media` e monta galeria/vídeos a partir do catálogo (itens locais usam os assets do projeto; itens no Blob usam URLs assinadas), refletindo a mudança no próximo carregamento sem novo deploy. Enquanto o catálogo nunca foi alterado (ou se o armazenamento falhar), a landing page mantém o HTML local aprovado — nada quebra.

**Segurança**
- Senha armazenada apenas como hash **scrypt** (sal aleatório, comparação em tempo constante). Nenhuma senha em texto puro no código.
- Sessão em cookie `rr_admin_session` assinado com HMAC-SHA256 (`SESSION_SECRET`), com `HttpOnly`, `SameSite=Lax`, `Secure` em HTTPS/produção e expiração configurável (padrão 8h).
- Rate limit de login: 5 falhas em 15 min bloqueiam o IP por 15 min (memória por instância da função; na Vercel cada instância tem seu mapa — para proteção distribuída adicional, ative o Vercel Firewall/WAF).
- Todas as rotas `/api/admin/*` (exceto login/logout/session) exigem sessão válida; operações de escrita validam `Origin`; exclusão só aceita prefixos permitidos e apenas blobs existentes; upload presigned valida prefixo, extensão/MIME e limites (foto 15 MB, vídeo 100 MB, poster 10 MB) na emissão da URL e na delegação assinada; painel com `noindex` e `Cache-Control: no-store`.
- Armazenamento privado: nenhum blob é público; a leitura pública usa URLs assinadas de curta duração (12h) geradas no servidor; o token de assinatura nunca é enviado ao navegador; o upload usa URL `PUT` presignada com escopo de pathname, MIME, tamanho e validade de 15 minutos.

**Limites de quantidade e integridade (15 fotos / 3 vídeos)**
- O painel mostra permanentemente `fotos: X/15` e `vídeos: Y/3` (cards de resumo e cabeçalhos das seções), atualizados a cada envio/exclusão; ao atingir o limite, exibe “Você atingiu o limite de fotos/vídeos. Exclua ... para adicionar ...” e desabilita o botão de adicionar, mantendo todos os arquivos visíveis e as ações de substituir/excluir ativas.
- No navegador, a seleção de arquivos é limitada às vagas livres (fotos/vídeos já cadastrados + fila atual); o excedente é descartado com aviso de quantos arquivos ainda podem ser enviados.
- No servidor, a contagem é sempre feita pela **listagem real do Vercel Blob** (nunca pela contagem enviada pelo navegador). Antes de emitir cada URL de upload presignada, `reserveUploadSlot` relê os blobs e grava uma **reserva temporária** em `rr-engenharia/site/quota.json` (blob privado) usando **concorrência otimista por ETag/`ifMatch`**: se duas requisições simultâneas tentarem usar a última vaga, apenas uma grava a reserva; a outra relê o estado e é bloqueada com HTTP 409.
- Reservas expiram em 20 min, reservas cujo arquivo já apareceu no Blob não contam em dobro e reservas de substituição não consomem vaga. **Substituir** envia `replacePathname` no payload: o servidor valida que o arquivo antigo existe no mesmo tipo e autoriza o upload mesmo com o limite atingido, sem consumir vaga; a troca do arquivo antigo é concluída em seguida pelo painel. **Excluir** libera a vaga automaticamente porque a contagem vem dos blobs.
- Posters só são autorizados se corresponderem a um vídeo existente (ou a uma reserva de vídeo em andamento).
- Extensão, MIME e tamanho são validados no servidor pela validação de caminho e pelas restrições da delegação/URL presignada (`allowedContentTypes`, `maximumSizeInBytes` embutidos no token assinado de `issueSignedToken` e no `urlOptions`); qualquer requisição direta à API sem sessão administrativa recebe 401 e, sem vaga, 409.

### Variáveis de ambiente (configurar na Vercel)

Configure em **Vercel → Project → Settings → Environment Variables** (Production e Preview):

| Variável | Obrigatória | Descrição |
|---|---|---|
| `ADMIN_USERNAME` | Sim | Usuário do painel (ex.: `admin`). |
| `ADMIN_PASSWORD_HASH` | Sim | Hash scrypt da senha. Gere interativamente com `npm run hash-password` (ou `node scripts/hash-password.mjs`), informando usuário, senha e confirmação — a saída mostra somente `ADMIN_USERNAME` e `ADMIN_PASSWORD_HASH`. |
| `SESSION_SECRET` | Sim | Segredo aleatório com pelo menos 32 caracteres para assinar o cookie. |
| `BLOB_STORE_ID` | Sim | ID do Vercel Blob Store **privado** conectado ao projeto (usado com OIDC). |
| `BLOB_WEBHOOK_PUBLIC_KEY` | Sim | Chave pública do webhook do Blob, usada pelo `handleUploadPresigned` para verificar assinaturas. |
| `VERCEL_OIDC_TOKEN` | Automática | Injetada e rotacionada pela Vercel em Production/Preview. Em desenvolvimento local, baixe com `vercel env pull .env.local`. |
| `ADMIN_SESSION_HOURS` | Não | Duração da sessão em horas (padrão 8, máximo 72). |

> `BLOB_READ_WRITE_TOKEN` **não é necessário** nesta arquitetura: toda a integração (listagem, leitura, gravação, exclusão, uploads presigned e URLs assinadas) autentica via OIDC (`VERCEL_OIDC_TOKEN` + `BLOB_STORE_ID`). O código mantém apenas compatibilidade passiva caso um token legado já exista no ambiente.

### Passo a passo de ativação (uma vez)

1. **Vercel Blob Store**: o store já está conectado ao projeto; confirme que ele é **privado** e que o **webhook** está habilitado na conexão do store (isso fornece `BLOB_STORE_ID` e `BLOB_WEBHOOK_PUBLIC_KEY` em Production e Preview).
2. **Gerar credenciais do painel**: `npm install` e depois `node scripts/hash-password.mjs` (ou `npm run hash-password`). O script solicita usuário (padrão `admin`), senha escolhida por você e confirmação (digitada sem eco), e imprime somente `ADMIN_USERNAME=...` e `ADMIN_PASSWORD_HASH=...`. A senha não é gravada em nenhum arquivo. Gere o `SESSION_SECRET` separadamente com `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`.
3. **Cadastrar variáveis** `ADMIN_USERNAME`, `ADMIN_PASSWORD_HASH`, `SESSION_SECRET` na Vercel (Production e Preview). Confirme também `BLOB_STORE_ID` e `BLOB_WEBHOOK_PUBLIC_KEY`.
4. **Fazer deploy** (push no GitHub/redeploy na Vercel).
5. Acessar `https://SEU-DOMINIO/admin` e entrar com usuário/senha. O painel já lista as 15 fotografias e os 3 vídeos locais; a primeira substituição/adição/exclusão cria o catálogo persistente no Blob e atualiza a landing page automaticamente. Substituições podem ser revertidas com **“Desfazer substituição”**.

> **Importante:** sem o store/OIDC configurado, o login funciona (se usuário/hash/segredo estiverem configurados), mas o painel mostra “Armazenamento não conectado” e mantém os botões de envio desabilitados — ele não simula uploads.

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
cp .env.example .env.local      # preencha ADMIN_USERNAME, ADMIN_PASSWORD_HASH, SESSION_SECRET e BLOB_STORE_ID/BLOB_WEBHOOK_PUBLIC_KEY
vercel env pull .env.local      # baixa o VERCEL_OIDC_TOKEN para desenvolvimento local (mesmo .env.local)
npm run dev                     # http://127.0.0.1:3000  |  http://127.0.0.1:3000/admin
npm run test:auth               # testes unitários (senha, sessão, rate limit, validação de upload, mídia)
npm run test:limits             # testes unitários/simulados dos limites (15 fotos, 3 vídeos, 15 MB, 100 MB, concorrência, substituição)
npm run build:admin             # só se alterar admin/src/blob-client-entry.js
```

Para testar uploads/exclusão/URLs assinadas de verdade localmente é necessário `BLOB_STORE_ID` + `VERCEL_OIDC_TOKEN` (via `vercel env pull`) e `BLOB_WEBHOOK_PUBLIC_KEY` de um Blob Store privado conectado. Sem essas variáveis, o painel mostra o estado “não conectado”. Os uploads presigned usam OIDC; não é necessário `BLOB_READ_WRITE_TOKEN`.

**Classificação dos testes:** `test:auth` e `test:limits` são testes **unitários/simulados** (validam a lógica de servidor sem chamar o Blob real). Os testes de login/sessão/rate limit/proteção de rotas e de UI do painel foram executados **localmente** contra `scripts/dev-server.mjs` (com dados de mídia simulados no navegador). **Testes reais de integração com o Vercel Blob** (upload, substituição, exclusão e importação) só podem ser executados após conectar um Blob Store e configurar as variáveis na Vercel.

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
- [x] Limites de **15 fotos** e **3 vídeos** aplicados no frontend e no servidor (contagem real no Blob + reservas atômicas por ETag contra uploads simultâneos), indicadores `X/15` e `Y/3`, avisos de limite, bloqueio de excedentes, substituição sem consumir vaga e exclusão liberando vaga; limites de **15 MB** por foto e **100 MB** por vídeo validados no servidor.
- [x] Testes unitários/simulados (`npm run test:auth`, `npm run test:limits`), testes locais de API/UI e testes simulados do painel com 14/15 e 15/15 aprovados.
- [x] Integração migrada para **OIDC + uploads presigned** (`uploadPresigned` no cliente, `handleUploadPresigned` + `issueSignedToken` no servidor), sem `BLOB_READ_WRITE_TOKEN`; armazenamento **privado** e entrega ao público por URLs assinadas de leitura (12h) geradas em `/api/media` e `/api/admin/media`.
- [x] Painel `/admin` como gerenciador visual: exibe as 15 fotos e 3 vídeos locais sem importação prévia (com selo Acervo local/Vercel Blob, miniaturas e players com controles), permite substituir por item mantendo a posição, **Desfazer substituição** no servidor (restaura inclusive o original local), adicionar/excluir com confirmação e limites preservados; catálogo privado em `rr-engenharia/site/catalog.json` (mesma estrutura Blob, sem segundo armazenamento).
- [ ] **Ação externa necessária:** cadastrar `ADMIN_USERNAME`, `ADMIN_PASSWORD_HASH`, `SESSION_SECRET` na Vercel (Production/Preview), confirmar `BLOB_STORE_ID` e `BLOB_WEBHOOK_PUBLIC_KEY` do store privado, fazer deploy e clicar em “Importar mídias atuais” no painel; os testes reais de upload/leitura assinada/substituição/exclusão com o Blob ainda precisam ser executados após esse deploy.
