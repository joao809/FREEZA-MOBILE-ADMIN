# FREEZA MOBILE ADMIN

## Arquivos
- `index.html`: painel administrativo responsivo.
- `config.js`: URL e chave pública do Supabase.

## Configuração obrigatória antes de testar
1. No Supabase, abra **Project Settings → API Keys**.
2. Copie a chave **Publishable** (ou a chave `anon` legada).
3. Abra `config.js` e substitua `COLE_AQUI_SUA_CHAVE_PUBLICA_PUBLISHABLE_OU_ANON`.
4. Não use a chave `service_role` nem qualquer chave `secret`.
5. Salve os dois arquivos no repositório GitHub.

A URL do projeto já está preenchida no `config.js`.

## Login
Use o e-mail e a senha do usuário criado em **Supabase → Authentication → Users**.
O perfil desse usuário precisa existir em `public.profiles` e ter `is_admin = true`.

## Publicar no GitHub Pages
No repositório, abra **Settings → Pages**:
- Source: Deploy from a branch
- Branch: `main`
- Folder: `/ (root)`
Salve e aguarde a publicação.

## Segurança
GitHub Pages publica arquivos estáticos. O painel não é privado por estar em outro repositório.
A proteção real é feita pela autenticação do Supabase e pelas políticas RLS do banco.
Nunca publique `service_role`, `secret`, senha ou tokens privados.

## Escopo desta versão
Esta versão inclui login, verificação do perfil administrador, restauração de sessão, logout, layout responsivo e indicadores básicos.
Os formulários CRUD, uploads e demais módulos serão implementados em etapas seguintes.
