# Gestor Financeiro

Controle de rendas, despesas e vencimentos para duas ou mais pessoas, com caixa
compartilhado ou individual, permissões por usuário e lembretes de vencimento.

Next.js 16 (App Router) · PostgreSQL · Docker · deploy em Render.

## Rodando local

Requer Docker (para o banco) e Node 24.

```bash
cp .env.example .env       # preencha SESSION_SECRET
npm install
docker compose up -d db    # Postgres em 127.0.0.1:5432
npm run db:migrate         # cria o schema e o primeiro admin
npm run dev
```

Se a porta 5432 já estiver ocupada por um Postgres instalado na máquina, defina
`POSTGRES_PORT=55432` no `.env` e ajuste a `DATABASE_URL` para a mesma porta.

Em desenvolvimento, sem `ADMIN_USERNAME`/`ADMIN_PASSWORD`, o seed cria
`admin/admin123` e `membro/membro123`. Esse atalho não existe em produção.

### Tudo em containers

```bash
npm run docker:up     # sobe banco + aplicação em http://localhost:3000
npm run docker:logs
npm run docker:down
```

## Variáveis de ambiente

| Variável | Obrigatória | Para que serve |
|---|---|---|
| `DATABASE_URL` | sim em produção | Conexão Postgres |
| `SESSION_SECRET` | sim em produção | Assina o cookie de sessão (32+ caracteres) |
| `ADMIN_USERNAME` / `ADMIN_PASSWORD` | sim no primeiro deploy | Cria o administrador inicial (senha de 12+ caracteres) |
| `ADMIN_NAME` | não | Nome exibido do administrador |
| `DATABASE_SSL` | não | `disable` para bancos locais sem TLS |
| `POSTGRES_PORT` | não | Porta do container de banco no host |

Em produção a aplicação recusa subir sem `DATABASE_URL` e `SESSION_SECRET`: é
melhor falhar no boot do que rodar com segredo padrão.

## Perfis de acesso

- **Administrador** — acesso total: cria, ativa/desativa e exclui usuários,
  redefine senhas, muda perfis e configura o caixa.
- **Membro** — só faz o que estiver marcado nas permissões: lançar movimentos,
  editar/excluir, ver relatórios, configurar caixa.

Regras aplicadas no servidor, não apenas na interface:

- toda action confere sessão, perfil e permissão antes de tocar no banco;
- alterar ou excluir um lançamento exige também posse do registro — no caixa
  individual ninguém mexe no lançamento do outro;
- a conta não pode ficar sem administrador ativo, e ninguém se desativa,
  se rebaixa ou se exclui sozinho;
- trocar senha ou desativar um usuário invalida as sessões abertas dele.

## Segurança

- Senhas com bcrypt (cost 12); sessão em JWT HS256 com cookie httpOnly,
  `SameSite=Lax` e `Secure` em produção.
- Login com limite de tentativas por IP (10) e por conta (5) em janela de 15
  minutos, mensagem única para conta inexistente ou senha errada e verificação
  falsa para igualar o tempo de resposta.
- Toda entrada validada no servidor (datas ISO, categorias da lista, valores,
  tamanho de texto) e reforçada por CHECK constraints no banco.
- Consultas exclusivamente parametrizadas.
- Cabeçalhos: CSP, HSTS, `X-Frame-Options: DENY`, `nosniff`, Referrer-Policy e
  Permissions-Policy.

```bash
npm run test:security   # confere limite de tentativas, validação, posse e permissões
```

## Deploy no Render

O repositório traz um blueprint (`render.yaml`) que cria a aplicação e um
Postgres gerenciado.

1. Suba o projeto para o GitHub/GitLab.
2. No Render: **Blueprints → New Blueprint Instance** e aponte para o repositório.
3. Preencha `ADMIN_USERNAME` e `ADMIN_PASSWORD` (marcados como secretos).
   `DATABASE_URL` e `SESSION_SECRET` são preenchidos pelo próprio Render.
4. Deploy. O schema e o administrador são criados no primeiro boot.

O plano gratuito do Render hiberna o serviço após inatividade — o primeiro
acesso depois disso demora alguns segundos. O banco free expira em 30 dias.
