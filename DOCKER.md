# Admin no Dokploy

Crie uma Application vinculada ao repositório do admin. Em Build Type, selecione
Dockerfile, informe `Dockerfile` como caminho, `.` como contexto e `runner` como
estágio (ou deixe o estágio vazio). Configure o domínio para a porta interna `3000`.

Em Environment → Build Time Arguments, configure:

```dotenv
NEXT_PUBLIC_API_URL=https://seu-dominio-da-api.com/api
```

Use a URL pública HTTPS do backend, acessível pelo navegador do usuário, incluindo
o sufixo `/api`. O build falha se essa variável estiver vazia. O Next.js incorpora
essa URL no JavaScript durante o build: alterar somente a variável de execução
não muda a URL. Faça um novo build/deploy ao trocar de backend ou ambiente.
Não coloque segredos em variáveis `NEXT_PUBLIC_*`.

As variáveis de execução `PORT=3000` e `HOSTNAME=0.0.0.0` já estão definidas na
imagem. A imagem usa a saída standalone do Next.js e inclui os arquivos públicos
e estáticos. Não é necessário substituir o comando de inicialização no Dokploy.

Teste local, a partir da raiz deste repositório:

```sh
docker build --build-arg NEXT_PUBLIC_API_URL=https://seu-dominio-da-api.com/api \
  -t karona-admin:local .
docker run --rm -p 3444:3000 karona-admin:local
```

Abra `http://localhost:3444`. O healthcheck consulta `/`. O build precisa de acesso
à internet para instalar pacotes e baixar a fonte usada pelo `next/font/google`.
Os arquivos `.env` ficam fora da imagem e o servidor roda como usuário `node`.

Referência: [Dockerfile e argumentos no Dokploy](https://docs.dokploy.com/docs/core/applications/build-type).
