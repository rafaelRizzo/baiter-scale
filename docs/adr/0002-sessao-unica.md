# Sessão única que renova a cada uso

Em vez do par de códigos (acesso curto e renovação) do padrão pessoal, há um único cookie protegido, renovado a cada uso, com a impressão digital guardada na tabela `sessions`. Com um serviço só e sem cache externo, o par traria complexidade sem ganho. Derrubar um acesso é apagar a linha.
