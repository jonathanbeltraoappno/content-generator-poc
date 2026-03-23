-- Atualizar conteúdo aprovado para vincular à brand específica
-- Execute no SQL Editor do Supabase

-- Brand ID: 80d65a7c-9e7f-4a23-80c6-c457fae602d5
-- Content ID: f64d73ef-9bf9-4b9a-b9ec-518a2c219bf2

-- 1. Atualizar o approved_content específico para vincular à brand
UPDATE public.approved_content
SET brand_id = '80d65a7c-9e7f-4a23-80c6-c457fae602d5'
WHERE id = 'f64d73ef-9bf9-4b9a-b9ec-518a2c219bf2';

-- 2. Opcionalmente, atualizar TODOS os approved_content sem brand para esta brand
-- (descomente se quiser vincular todo conteúdo sem brand)
-- UPDATE public.approved_content
-- SET brand_id = '80d65a7c-9e7f-4a23-80c6-c457fae602d5'
-- WHERE brand_id IS NULL;

-- 3. Verificar resultado
SELECT id, title, brand_id, created_at
FROM public.approved_content
WHERE id = 'f64d73ef-9bf9-4b9a-b9ec-518a2c219bf2'
   OR brand_id = '80d65a7c-9e7f-4a23-80c6-c457fae602d5'
ORDER BY created_at DESC;

-- 4. Verificar variants relacionadas
SELECT cv.id, cv.channel, cv.audience, cv.status, ac.title, ac.brand_id
FROM public.content_variants cv
JOIN public.approved_content ac ON ac.id = cv.approved_content_id
WHERE cv.approved_content_id = 'f64d73ef-9bf9-4b9a-b9ec-518a2c219bf2'
ORDER BY cv.created_at DESC;
