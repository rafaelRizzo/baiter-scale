# Publicação pelo Dokploy

Na internet o acesso precisa de HTTPS. A publicação é pelo Dokploy, que traz o próprio Traefik para o certificado, com um arquivo à parte, `docker-compose.dokploy.yml`: sem porta publicada (porta publicada pelo Docker costuma passar por cima do firewall), sem `container_name` (o Dokploy recomenda não usar) e com o domínio configurado na tela dele. O app confia no IP informado por um proxy da rede interna, para o limite de tentativas de login valer por pessoa. O uso na rede local continua igual, só com o `docker-compose.yml`.

Um segundo arquivo com Caddy, para VPS sem Dokploy, foi removido para não haver dois caminhos de publicação.
