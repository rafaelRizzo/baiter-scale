# Arquitetura

Um serviço só: o backend (Bun + Fastify) entrega a API em `/api/v1` e o site já compilado. Os dados ficam num arquivo SQLite.

## Pastas

| Pasta | Conteúdo |
|---|---|
| `backend/src/modules/` | um módulo por recurso: rotas, controller, service, schemas |
| `backend/src/db/` | tabelas, conexão, migrações e dados padrão |
| `backend/drizzle/` | SQL das migrações |
| `frontend/src/routes/` | telas |
| `frontend/src/components/` | componentes por domínio (`Shifts`, `Statement`, `Settings`) e `shared/` |
| `frontend/src/lib/calendar.ts` | regra de quem trabalha e quem folga em cada dia |

## Quem pode o quê

| Ação | Super admin | Administrador | Colaborador | Sem entrar |
|---|---|---|---|---|
| Ver escala e folgas fixas | sim | sim | sim | pelo link público |
| Ver saldos | todos | todos | todos | não |
| Ver extrato | todos | todos | só o próprio | não |
| Apagar colaborador e o histórico | sim | não | não | não |
| Ver observação da escala | sim | sim | não | não |
| Enviar, trocar ou remover foto | sim | sim | não | não |
| Ver fotos | sim | sim | sim | pelo link público |
| Alterar escala, extrato e cadastros | sim | sim | só a própria senha | não |
| Criar acessos e mudar papéis | sim | não | não | não |

## Primeiro acesso

Banco novo não tem usuário. Enquanto não existir super admin, a tela `/setup` cria um, pedindo o `SETUP_CODE` do servidor, e grava os tipos de lançamento e horários padrão (`backend/src/db/defaults.ts`).

## Quem trabalha em cada dia

1. Quem está escalado trabalha, mesmo que seja dia de folga fixa.
2. No sábado e no domingo, quem não tem folga fixa naquele dia também aparece como quem trabalha.
3. A folga fixa vale de hoje em diante. Datas passadas mostram só a escala registrada.

## Feriados

A API sincroniza ao subir e a cada 24 horas, para o ano atual e o próximo. Os nacionais vêm da BrasilAPI (inclui Carnaval, Páscoa e Corpus Christi). O de São Paulo (09/07) e os de Santo Anastácio (22/01, 19/11 e 08/12) não têm API: estão fixos em `holidays.service.ts` e precisam ser conferidos com o decreto anual da prefeitura. Se a BrasilAPI falhar, fica o que já estava gravado.

A página pública mostra o nome do feriado.

## Trabalhar ou folgar

Ao marcar um dia há duas opções. No tipo **Personalizado**, ou em **Horário específico**, informa-se início e fim; o lançamento é do tipo S, guarda o intervalo e os minutos têm de bater com ele. A observação é opcional. O intervalo aparece no calendário, na lista e no extrato. Ele fica no lançamento, não na escala, por isso o mesmo dia aceita mais de um. **Trabalhar** cria a escala e, em feriado, pode somar FI ou FM. **Folgar** cria só o lançamento I ou M, sem escala. A tela avisa quando já há algo no dia, mas deixa salvar; se a pessoa já está escalada, só soma as horas. Ela resolve o lançamento pendente em vez de criar outro. O calendário recebe data, pessoa, se foi parcial e o horário. A página pública mostra as folgas só de hoje em diante; os horários parciais de trabalho aparecem também nas datas passadas. Folga se edita ou apaga na lista da Escala ou no Extrato, e apagar escala apaga junto as horas ganhas nela (FI, FM ou por horário); folga e ajuste manual sem horário ficam.

## Fotos

O navegador recorta e reduz a imagem para 256px antes de enviar, o que também descarta os dados da câmera. O servidor aceita JPG ou PNG até 10 MB, conferindo o conteúdo do arquivo, e guarda no próprio banco: o backup continua um arquivo só.

## Cache

| O quê | Por quanto tempo |
|---|---|
| Arquivos do site em `/assets/` | 1 ano: o nome muda quando o conteúdo muda |
| Fotos | 1 ano: o endereço muda quando a foto muda |
| `index.html`, `theme.js`, logo | conferidos a cada visita, para a versão nova chegar na hora |
| Dados da API | nunca (`no-store`): são pessoais |
| Feriados na tela | 1 hora, só na memória da aba |

Texto com mais de 1 KB (site e API) sai compactado, em brotli ou gzip conforme o navegador. Fotos já são comprimidas e vão como estão.

## Filtros no endereço

| Tela | Parâmetros |
|---|---|
| `/extrato` | `c` (colaborador), `tipo`, `de`, `ate` (aaaa-mm-dd) |
| `/escala` | `mes` (aaaa-mm), `lista=todas` |

## Publicação

`docker-compose.yml` atende a rede local por HTTP na porta 3350. Na internet usa-se só o `docker-compose.dokploy.yml`, sem porta publicada: o Traefik do Dokploy cuida do certificado e repassa ao app. Passo a passo no [README](../README.md).

## Comandos

Ver [README](../README.md). Migração nova: altere `backend/src/db/schema.ts`, rode `bun run db:generate`, leia o SQL. `bun run dev` e `bun run start` aplicam as pendentes ao subir (o `--watch` não reaplica: reinicie).
