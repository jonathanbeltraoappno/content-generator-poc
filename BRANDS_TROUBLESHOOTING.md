# Diagnóstico e Solução: Brands não são criados no Supabase

## Problema
Brands não estão sendo criados no Supabase. Erro comum: **"infinite recursion detected in policy for relation brand_members"**

## Causa Raiz

A política de RLS (Row Level Security) de `brand_members` tinha **recursão infinita**. A policy verificava a própria tabela `brand_members` para determinar se você pode inserir em `brand_members`, criando um loop lógico.

### Exemplo de recursão (PROBLEMA):
```sql
-- ❌ ERRADO: Verifica brand_members dentro de uma policy de brand_members
CREATE POLICY brand_members_insert_admin ON public.brand_members
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.brand_members bm2  -- ← RECURSÃO!
      WHERE bm2.brand_id = brand_members.brand_id
        AND bm2.user_id = auth.uid()
    )
  );
```

### Solução (CORRETO):
```sql
-- ✅ CORRETO: Verifica apenas a tabela brands (sem recursão)
CREATE POLICY brand_members_insert_admin ON public.brand_members
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.brands b  -- ← SEM RECURSÃO
      WHERE b.id = brand_members.brand_id
        AND b.created_by = auth.uid()
    )
  );
```

## Soluções

### Passo 1: Verificar se as tabelas existem

Execute no **SQL Editor do Supabase**:

```sql
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public' 
  AND table_name IN ('brands', 'brand_members', 'global_admins');
```

**Se retornar vazio ou faltar alguma tabela:**
- Execute os migrations na ordem:
  1. `supabase/20250218_add_brands.sql`
  2. `supabase/20250218_add_global_admins.sql`

### Passo 2: Executar o fix de RLS

Execute no **SQL Editor do Supabase** o arquivo:
```
supabase/20250218_fix_brands_rls.sql
```

Este script:
- Corrige a policy de INSERT em `brand_members` para permitir que o criador da brand adicione o primeiro membro
- Verifica se as tabelas existem
- Lista o status de RLS
- Mostra todas as policies

### Passo 3: Testar criação de brand

1. Acesse `/brands` na sua aplicação
2. Preencha o formulário "Create brand"
3. Clique em "Save brand"
4. Verifique se:
   - Aparece mensagem de sucesso verde
   - A brand aparece na lista
   - Você pode ver a brand no Brand Switcher do header

### Passo 4: Verificar logs de erro

Se ainda não funcionar, verifique os logs:

**No navegador (Console do DevTools):**
- Procure por erros de API ou Supabase

**No terminal onde roda o Next.js:**
- Procure por `Error creating brand:` ou `Error creating brand member:`
- A mensagem de erro detalhada aparecerá ali

**No Supabase Dashboard:**
- Vá em "Logs" → "API Logs"
- Procure por requisições POST para `/rest/v1/brands` ou `/rest/v1/brand_members`
- Verifique se há erros de permission ou RLS

## Debugging Adicional

### Verificar se seu usuário existe e está autenticado:

```sql
-- Ver todos os usuários do Auth
SELECT id, email, created_at 
FROM auth.users 
ORDER BY created_at DESC;
```

### Verificar brands existentes:

```sql
SELECT * FROM public.brands;
```

### Verificar memberships:

```sql
SELECT bm.*, b.name as brand_name, u.email as user_email
FROM public.brand_members bm
LEFT JOIN public.brands b ON b.id = bm.brand_id
LEFT JOIN auth.users u ON u.id = bm.user_id;
```

### Testar criação manual de brand:

```sql
-- Substitua 'YOUR_USER_ID' pelo seu user.id
INSERT INTO public.brands (name, description, created_by)
VALUES ('Test Brand', 'Testing manual creation', 'YOUR_USER_ID')
RETURNING *;
```

Se isso falhar, o problema é definitivamente de RLS ou permissions.

## Arquivos Modificados

1. **`supabase/20250218_fix_brands_rls.sql`** (novo)
   - Fix da policy de RLS para brand_members

2. **`app/(dashboard)/brands/actions.ts`**
   - Melhor tratamento de erros
   - Redirect com mensagens de erro/sucesso
   - `revalidatePath` adicionado

3. **`app/(dashboard)/brands/page.tsx`**
   - Suporte a `searchParams` para exibir erros/sucessos
   - Mensagens visuais de feedback

## Próximos Passos Após Fix

1. Criar sua primeira brand via UI
2. Verificar se ela aparece no Brand Switcher
3. Ir para `/library/new` e verificar se consegue selecionar a brand
4. Criar um conteúdo associado à brand
5. Verificar filtros em Library, Generate e Review

---

## Resumo Rápido

**Para resolver agora:**

1. Execute `supabase/20250218_add_brands.sql` no SQL Editor (se ainda não executou)
2. Execute `supabase/20250218_fix_brands_rls.sql` no SQL Editor
3. Tente criar uma brand novamente
4. Veja os logs no console do navegador ou terminal do Next.js se falhar
