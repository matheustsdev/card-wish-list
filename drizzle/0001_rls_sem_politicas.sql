-- RLS ligado nas 9 tabelas, sem nenhuma política (UT-32, D8).
-- A conexão do servidor usa o usuário postgres, que ignora o RLS. Isso fecha a API REST do Supabase
-- para a chave anon: com RLS ligado e sem política, anon não lê nem grava nenhuma linha.
alter table "cartas" enable row level security;--> statement-breakpoint
alter table "listas" enable row level security;--> statement-breakpoint
alter table "itens" enable row level security;--> statement-breakpoint
alter table "vendedores" enable row level security;--> statement-breakpoint
alter table "ofertas" enable row level security;--> statement-breakpoint
alter table "referencias" enable row level security;--> statement-breakpoint
alter table "pacotes" enable row level security;--> statement-breakpoint
alter table "pacote_itens" enable row level security;--> statement-breakpoint
alter table "pacote_fretes" enable row level security;
