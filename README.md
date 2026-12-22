# Sherex GYM

## Instalação

Instale o Node.js 24 LTS e as dependências:

```bash
npm install
```

## iPhone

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
