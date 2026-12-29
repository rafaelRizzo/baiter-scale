# Três papéis e primeiro acesso pela tela

O banco começa vazio: a carga automática da planilha, com senhas geradas em arquivo, saiu. O primeiro super admin é criado por uma tela, que só existe enquanto não há super admin e exige o `SETUP_CODE` definido no servidor, para um estranho não tomar o app recém-publicado.

Só o super admin gerencia acessos, para um administrador não conseguir se promover. Como ninguém muda o próprio papel nem apaga o próprio acesso, sempre sobra um super admin.

Sem `SETUP_CODE` a criação fica bloqueada. Os testes usam dados fictícios.
