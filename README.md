# Sherex GYM

## Instalação

Instale o Node.js 24 LTS e as dependências:

```bash
npm install
```

## PWA no iPhone

Gere a versão web estática:

```bash
npm run build:web
```

O comando gera o site em `site/`, com o fallback necessário para GitHub Pages. Publique o conteúdo do repositório pela branch `main` na pasta raiz. Depois, abra a página do projeto no Safari do iPhone, toque em **Compartilhar** e escolha **Adicionar à Tela de Início**.

Os treinos e medições ficam no armazenamento local do navegador. Para migrar dados do app nativo, exporte um backup nele e importe o arquivo na PWA. Faça backups periódicos; limpar os dados do Safari pode apagar o armazenamento local.

Na PWA, os avisos de descanso dependem de o app permanecer aberto. Lembretes diários/semanais em segundo plano e Live Activities não estão disponíveis.

## App nativo iOS

Live Activities exigem iOS 16.4 ou posterior e um build de desenvolvimento; não funcionam no Expo Go. Gere o build interno:

```bash
npx eas-cli build --profile development --platform ios
```

Instale o build no iPhone e inicie o servidor:

```bash
npm run start:dev-client
```

No macOS com Xcode, também é possível compilar localmente com `npx expo run:ios`.

## Validação

```bash
npm run typecheck
npm test
```
