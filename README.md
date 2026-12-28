# Colheita Feliz — Edição Comunidade

Jogo web mobile-first em Next.js App Router, TypeScript, SCSS Modules e Prisma/PostgreSQL. A economia usa apenas moedas de ouro do jogo: colheitas e produção viram produtos no Depósito; venda em lote, bônus diário e missão pagam moedas. Não há compras com dinheiro real.

## Rodar localmente

Requer Node.js 20 ou superior e PostgreSQL.

1. Copie `.env.example` para `.env` e configure as conexões.
2. Instale as dependências e gere o cliente Prisma:

   ```sh
   npm install
   npx prisma generate
   ```

3. Aplique migrations e crie a fazenda demo:

   ```sh
   npx prisma migrate dev
   npx prisma db seed
   ```

4. Inicie a aplicação:

   ```sh
   npm run dev
   ```

A fazenda demo usa `demo@colheitafeliz.app` / `fazenda123`. Também é possível criar uma conta ou jogar como visitante neste navegador.

## Banco e Vercel

`DATABASE_URL` é a conexão direta usada por Prisma CLI e migrations. Configure `DATABASE_URL_POOLED` com o endpoint pooled do provedor; o Prisma Client em runtime prefere esse valor e usa `DATABASE_URL` como fallback. Defina ambas as variáveis no deploy e mantenha as migrations versionadas em `prisma/migrations`.

## Jogo

- `src/game/catalog.ts` guarda culturas, animais, tempos, custos e preços compartilhados pelo cliente e servidor.
- `src/game/engine.ts` deriva crescimento, sede, pragas, murcha e estado do solo a partir de timestamps e do relógio atual; o servidor recalcula a fazenda ao responder às ações.
- A barra de ferramentas permite inspecionar, preparar o solo, plantar, regar e tratar pragas. O Depósito vende todos os produtos em lote.
- Login usa senha scrypt e sessão aleatória armazenada como hash; o cookie de sessão é `HttpOnly`, `SameSite=Lax` e `Secure` em produção.
- O service worker guarda recursos estáticos e a instalação PWA usa ícones PNG de 192×192, 512×512 e 512×512 maskable. Sprites em PNG são opcionais; SVGs em `public/sprites/fallback/` cobrem os assets ausentes.

## Rotas

Autenticação: `/api/auth/register`, `/api/auth/login`, `/api/auth/logout`, `/api/auth/me`.

Fazenda: `/api/farm`, `/api/farm/plant`, `/api/farm/tool`, `/api/farm/harvest`, `/api/farm/shop`, `/api/farm/sell`, `/api/farm/daily-bonus`, `/api/farm/mission`.

Vizinhos: `/api/neighbors` e `/api/neighbors/[id]/interact` (`help` ou `steal`). Ações de visita têm limite de uma por vizinho e tipo a cada 24 horas; furto só concede um produto, sem moedas.
