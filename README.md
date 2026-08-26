# Chat compartilhado

Aplicativo Expo/React Native com uma sala de conversa compartilhada, histórico
persistente e mensagens em tempo real pelo Supabase.

## Configuração do backend

Execute no SQL Editor do Supabase a migração disponível em:

```text
backend/supabase/migrations/001_create_messages.sql
```

As instruções completas estão em `backend/README.md`.

## Variáveis de ambiente

Crie `.env.local` na raiz do projeto:

```env
EXPO_PUBLIC_SUPABASE_URL=https://SEU_PROJETO.supabase.co
EXPO_PUBLIC_SUPABASE_KEY=sb_publishable_SUA_CHAVE
```

Use somente a Publishable Key. Nunca adicione a senha do banco, a Secret Key
ou a chave `service_role` ao aplicativo.

## Executar

```bash
npm install
npx expo start --clear
```

## Funcionalidades

- entrada por apelido;
- sala geral compartilhada;
- histórico das mensagens;
- recebimento em tempo real;
- identificação das mensagens do próprio usuário;
- horário de envio;
- interface adaptada para Android, iOS e web.
