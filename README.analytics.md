# Analytics administrativo
Painel privado em /admin. O catálogo permanece estático; os eventos são enviados em segundo plano e não bloqueiam o download.
## Configuração
1. Execute o SQL em `supabase/analytics.sql` num projeto Supabase destinado a este site. Não execute novamente sobre tabelas existentes.
2. No Dashboard do Supabase, em Authentication > Users, crie uma conta com e-mail e senha escolhidos pelo proprietário. Confirme o e-mail e copie o UUID do usuário. No SQL Editor, execute:
   ```sql
   insert into public.site_analytics_admins (user_id) values ('UUID-DO-USUÁRIO');
   ```
   Desative inscrições públicas se não houver outro app usando o projeto.
3. O projeto já está configurado. O endpoint de coleta usa a função catalog-event no Supabase. A chave pública identifica o projeto e a chave secreta fica no ambiente da função. Não adicione chaves secretas ao repositório.
4. Faça o deploy e abra /admin. Entre com a conta autorizada. Confirme acesso não autorizado retorna 401/403. Abra o catálogo, clique num addon e num download, atualize o painel e confira os totais.
## Métricas
- Visualizações: carregamentos de páginas do catálogo, excluindo admin e bots identificados.
- Visitantes estimados: navegadores por identificador aleatório que expira localmente em 30 dias, não pessoas.
- Cliques de addons e downloads são eventos separados; download significa clique, não transferência concluída. Downloads por versão usam o nome do arquivo.
- País aproximado pelo cabeçalho de geolocalização da Vercel (ou desconhecido), dispositivo estimado via user-agent, origem apenas pelo domínio de referência da sessão.
- Sem IP armazenado na tabela de eventos; dados começam após ativação. A opção de privacidade e sinalizadores do navegador desativam o rastreamento.
- Nenhum rastreamento em hosts de prévia. Atualize a lista de hosts no script se o domínio mudar.
- Eventos públicos podem incluir tráfego automatizado; não são comprovantes financeiros nem contagem exata de instalações. Considere rate limiting conforme o volume e uma política de retenção dos dados.

## Novos addons
O painel lê o catálogo diretamente do index.html. Use o mesmo padrão de card (article.card com data-tipo e link no h3 para a página .html do addon). Em novas páginas, preserve o script /src4mp05-site/analytics.js no modelo. Os arquivos no diretório arquivos devem seguir o padrão slug-1.0.0.mcaddon ou .mcpack, com o mesmo slug da página. Nenhuma lista fixa de addons precisa ser alterada. As estatísticas mostram o catálogo mesmo sem eventos.
Presença: atualizações a cada 2 minutos enquanto a página está visível; atividade nos últimos 5 minutos é estimada, não uma conexão persistente. Comparação usa a janela de calendário anterior, conversão usa navegadores que clicaram e depois solicitaram download. Exportação CSV para Excel e meta local do período.
