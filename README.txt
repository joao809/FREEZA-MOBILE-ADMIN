FREEZA MOBILE ADMIN

ARQUIVOS
- index.html: painel administrativo.
- config.js: endereço e chave pública do projeto Supabase.

PUBLICAÇÃO
1. Envie index.html e config.js para a raiz do repositório FREEZA-MOBILE-ADMIN.
2. Confirme que os nomes estão exatamente assim (letras minúsculas em config.js).
3. Aguarde o GitHub Pages publicar e recarregue o painel.

SUPABASE CONFIGURADO
Project URL: https://iuiapcfkalartugmzeql.supabase.co
Chave: Publishable key (pública).

LOGIN
Use o e-mail e a senha cadastrados em Supabase > Authentication > Users.
O usuário precisa ter perfil em public.profiles com is_admin = true.

IMPORTANTE
Esta versão inclui login, verificação do administrador, restauração de sessão,
logout, layout responsivo e indicadores básicos. Os formulários CRUD, uploads
e demais módulos serão implementados em etapas seguintes.

Se o login passar a mostrar erro de tabela inexistente (por exemplo, profiles),
isso significa que o banco deste projeto ainda precisa receber o SQL de criação
das tabelas e políticas. Não apague nem recrie o projeto antes de verificar.

Nunca publique service_role, secret, senhas ou tokens privados.
