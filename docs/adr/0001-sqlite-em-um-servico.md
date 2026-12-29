# SQLite em um serviço só

O padrão pessoal pede PostgreSQL, Redis, fila e armazenamento de arquivos. Aqui são poucas pessoas e um volume pequeno, então usamos SQLite em um único serviço: nada mais para instalar ou manter, e o backup é um arquivo. O custo é não poder rodar várias cópias do app, e o limite de tentativas de login fica na memória.
