# Backend do chat

Este diretório contém a estrutura do backend hospedado no Supabase. Nenhuma
senha do banco ou chave administrativa deve ser salva aqui.

## Configuração no Supabase

1. Abra o projeto no painel do Supabase.
2. Acesse **SQL Editor** e crie uma nova consulta.
3. Copie todo o conteúdo de
   `supabase/migrations/001_create_messages.sql` e clique em **Run**.
4. Opcionalmente, execute `supabase/seed.sql` para criar uma mensagem inicial.

A migração cria:

- a tabela `public.messages`;
- validações de sala, nome e mensagem;
- índice para carregar o histórico em ordem;
- políticas RLS públicas somente para leitura e inserção;
- publicação da tabela no Supabase Realtime.

## Credenciais do aplicativo

No painel do Supabase, abra **Connect** e copie apenas:

- Project URL;
- Publishable key.

No diretório principal do aplicativo, crie `.env.local`:

```env
EXPO_PUBLIC_SUPABASE_URL=https://SEU_PROJETO.supabase.co
EXPO_PUBLIC_SUPABASE_KEY=sb_publishable_SUA_CHAVE
```

Não use a senha do banco, a secret key ou a `service_role` no aplicativo.

## Estrutura de uma mensagem

```json
{
  "id": 1,
  "room": "geral",
  "username": "Maria",
  "body": "Olá!",
  "created_at": "2026-08-26T19:30:00Z"
}
```

O cliente pode consultar o histórico com `select`, enviar mensagens com
`insert` e acompanhar novos registros por meio do Supabase Realtime.
