<div align="center">

<img src="frontend/public/logo.svg" alt="BAITER scale" width="96">

# BAITER scale

**Escala de sábados e feriados e banco de folgas da equipe, no lugar da planilha.**

Bun · Fastify · SQLite · React · Docker

</div>

---

## O que faz

| | |
|---|---|
| 📅 **Escala** | Quem trabalha e quem folga em cada dia, com folga fixa e feriados |
| ⏱️ **Banco de folgas** | Extrato por pessoa, saldo de hoje e saldo previsto |
| 🔗 **Link público** | A equipe vê a escala sem senha, sem saldos nem observações |
| 👤 **Acessos** | Super admin, administrador e colaborador |
| 🌙 **Extras** | Fotos, tema escuro e feriados atualizados sozinhos |

## Primeiro acesso

O banco começa vazio, só com os tipos de lançamento e os horários de atendimento.

1. Defina `SETUP_CODE` (8 caracteres ou mais) no `.env` ou, no Dokploy, na aba **Environment**.
2. Abra o app: aparece a tela **Primeiro acesso**. Informe o código e crie o **super admin**.
3. Em **Cadastro > Colaboradores**, cadastre a equipe (com o saldo inicial de cada um).
4. Em **Cadastro > Acessos**, crie o usuário de cada pessoa e escolha o papel.

| Papel | Pode |
|---|---|
| Super admin | tudo, inclusive criar acessos e mudar papéis |
| Administrador | escala, extrato e cadastros |
| Colaborador | ver a escala, os saldos e o próprio extrato |

Depois do primeiro acesso a tela deixa de existir e o código não serve mais.

## Subir na rede local

```bash
cp .env.example .env      # preencha SETUP_CODE
docker compose up -d --build
```

Abra `http://IP-DA-MAQUINA:3350`.

## Subir no Dokploy

Para publicar na internet, com HTTPS. O Dokploy traz o próprio proxy (Traefik), que cuida do certificado.

1. Envie o projeto para um repositório no GitHub.
2. Crie um serviço **Compose** apontando para o repositório, com **Compose Path** `./docker-compose.dokploy.yml`.
3. Em **Environment**, defina `SETUP_CODE`.
4. Em **Domains**, adicione o domínio: serviço `app`, porta `3333`, HTTPS ligado com Let's Encrypt.
5. **Deploy**, abra o domínio e faça o [primeiro acesso](#primeiro-acesso).

O banco fica no volume `baiter_scale_data`, que o **Volume Backups** do Dokploy consegue copiar.
Apagar o serviço marcando a remoção de volumes apaga o banco.

## Configuração

Tudo passa pelo Docker Compose: as variáveis do app estão em `docker-compose.yml` e os valores que você pode mudar vão no `.env` da raiz.

| Variável | Padrão | Para quê |
|---|---|---|
| `SETUP_CODE` | vazio (primeiro acesso bloqueado) | código para criar o super admin |
| `LOG_ENABLED` | `true` | registros do app |
| `COOKIE_SECURE`, `TRUST_PROXY` | `false` | o compose do Dokploy já liga os dois |

Depois de mudar o `.env`: `docker compose up -d`.

## Backup e restauração

Tudo fica em um arquivo SQLite: no volume `baiter_scale_data` (Docker) ou em `backend/data/app.db` (sem Docker).
O `backup.db` tem dados pessoais e senhas guardadas de forma irreversível: não envie a ninguém.

```bash
# backup no Docker (o app precisa estar no ar)
docker compose exec app bun -e "new (require('bun:sqlite').Database)('data/app.db').run(\"VACUUM INTO 'data/backup.db'\")"
docker compose cp app:/app/backend/data/backup.db ./backup.db
docker compose exec app rm data/backup.db

# backup sem Docker, a partir da raiz do projeto
(cd backend && bun -e "new (require('bun:sqlite').Database)('data/app.db').run(\"VACUUM INTO '../backup.db'\")")

# restaurar o backup.db da pasta atual (substitui os dados)
docker compose stop app
docker compose run --rm --no-deps --user root -v "$PWD:/in:ro" app \
  sh -c 'cp /in/backup.db data/app.db && rm -f data/app.db-wal data/app.db-shm && chown bun data/app.db'
docker compose start app
```

**Levar dados de outra máquina:** faça o backup nela, envie o `backup.db` e restaure. Passam a valer as senhas do banco restaurado.

> [!CAUTION]
> `docker compose down -v` apaga o banco.

## Desenvolvimento

```bash
(cd backend && bun install && bun run dev)     # API em :3333, docs em /docs; código de primeiro acesso: primeiro-acesso
(cd frontend && bun install && bun run dev)                     # site em http://localhost:5173
```

Antes de entregar, nos dois lados: `bun run check && bun run typecheck && bun run test`.

## Dicas de uso

- **Link público:** em **Escala > Link público**. Ele usa o endereço por onde você abriu o app. **Gerar novo link** invalida o anterior.
- **Folga fixa, cor e foto:** em **Cadastro > Colaboradores**.

## Feriados

Não precisa de cron nem de ação manual: o app sincroniza **ao subir** e **a cada 24 horas**, para o ano atual e o próximo.

| Origem | Feriados | Se falhar |
|---|---|---|
| [BrasilAPI](https://brasilapi.com.br) | nacionais | fica o que já estava gravado |
| Lista fixa em `backend/src/modules/holidays/holidays.service.ts` | São Paulo e Santo Anastácio | não depende de internet |

- **Forçar agora:** `docker compose restart app`.
- **Conferir falhas:** `docker compose logs app | grep holidays.sync`.
- **Uma vez por ano:** comparar a lista fixa com o decreto da prefeitura e, se mudou, atualizar o arquivo e publicar de novo.

Detalhes na [arquitetura](docs/arquitetura.md#feriados) e na [decisão 0007](docs/adr/0007-feriados-api-e-lista-fixa.md).

## Versões

A versão sai sozinha quando um PR é mergeado na `main` ([action](.github/workflows/release.yml)), a partir dos títulos dos commits:

| Commit | Versão |
|---|---|
| `fix:`, `perf:`, `ui:` | correção (`v0.1.0` vira `v0.1.1`) |
| `feat:` | novidade (`v0.1.0` vira `v0.2.0`) |
| `tipo!:` ou `BREAKING CHANGE:` no corpo | mudança que quebra (`v0.1.0` vira `v1.0.0`) |
| `docs:`, `chore:`, `ci:` e outros | não gera versão |

Ao abrir o PR, outra action ([testes](.github/workflows/ci.yml)) confere formato, tipos e testes do site e da API. No merge do tipo *squash*, vale o título do commit final.

## Documentação

[Arquitetura](docs/arquitetura.md) · [Decisões](docs/adr/) · [Glossário](CONTEXT.md)

