# BAITER scale

Arquitetura: `docs/arquitetura.md`. Decisões: `docs/adr/`. Glossário: `CONTEXT.md`. Padrão: skills `backend-standards` e `frontend-standards`, com as exceções abaixo.

- SQLite (`bun:sqlite` + Drizzle) no lugar de Postgres; sem Redis, fila ou S3. Transação é síncrona.
- Sessão única que renova a cada uso (tabela `sessions`), sem JWT nem refresh separado.
- Frontend e API na mesma origem: proxy do Vite em dev, backend serve `frontend/dist` em produção.
- Sem paginação: o extrato precisa da lista toda para o saldo acumulado.
- Tipos da API escritos à mão em `frontend/src/hooks/use-data.ts`.
- `/api/v1/public/*` abre sem login: nunca devolver saldo nem observação ali.
