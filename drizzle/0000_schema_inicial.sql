CREATE TABLE "cartas" (
	"carta_id" text PRIMARY KEY NOT NULL,
	"nome" text NOT NULL,
	"versao" text NOT NULL,
	"colecao" text NOT NULL,
	"numero" text NOT NULL,
	"custo" integer,
	"tinta" text NOT NULL,
	"imagem_url" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "itens" (
	"lista_id" text NOT NULL,
	"carta_id" text NOT NULL,
	"quantidade" integer NOT NULL,
	"obtidas" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "itens_lista_id_carta_id_pk" PRIMARY KEY("lista_id","carta_id"),
	CONSTRAINT "itens_quantidade_minima" CHECK ("itens"."quantidade" >= 1),
	CONSTRAINT "itens_obtidas_nao_negativa" CHECK ("itens"."obtidas" >= 0)
);
--> statement-breakpoint
CREATE TABLE "listas" (
	"lista_id" text PRIMARY KEY NOT NULL,
	"nome" text NOT NULL,
	"tipo" text NOT NULL,
	"origem_lista_id" text
);
--> statement-breakpoint
CREATE TABLE "ofertas" (
	"vendedor_id" text NOT NULL,
	"carta_id" text NOT NULL,
	"valor_centavos" integer NOT NULL,
	"quantidade" integer NOT NULL,
	CONSTRAINT "ofertas_vendedor_id_carta_id_pk" PRIMARY KEY("vendedor_id","carta_id"),
	CONSTRAINT "ofertas_valor_nao_negativo" CHECK ("ofertas"."valor_centavos" >= 0),
	CONSTRAINT "ofertas_quantidade_nao_negativa" CHECK ("ofertas"."quantidade" >= 0)
);
--> statement-breakpoint
CREATE TABLE "pacote_fretes" (
	"pacote_id" text NOT NULL,
	"vendedor_id" text NOT NULL,
	"frete_centavos" integer NOT NULL,
	CONSTRAINT "pacote_fretes_pacote_id_vendedor_id_pk" PRIMARY KEY("pacote_id","vendedor_id"),
	CONSTRAINT "pacote_fretes_nao_negativo" CHECK ("pacote_fretes"."frete_centavos" >= 0)
);
--> statement-breakpoint
CREATE TABLE "pacote_itens" (
	"pacote_id" text NOT NULL,
	"carta_id" text NOT NULL,
	"quantidade" integer NOT NULL,
	CONSTRAINT "pacote_itens_pacote_id_carta_id_pk" PRIMARY KEY("pacote_id","carta_id"),
	CONSTRAINT "pacote_itens_quantidade_minima" CHECK ("pacote_itens"."quantidade" >= 1)
);
--> statement-breakpoint
CREATE TABLE "pacotes" (
	"pacote_id" text PRIMARY KEY NOT NULL,
	"nome" text NOT NULL,
	"frete_referencia_centavos" integer,
	CONSTRAINT "pacotes_frete_nao_negativo" CHECK ("pacotes"."frete_referencia_centavos" >= 0)
);
--> statement-breakpoint
CREATE TABLE "referencias" (
	"carta_id" text PRIMARY KEY NOT NULL,
	"valor_centavos" integer NOT NULL,
	"alterado_em" timestamp with time zone NOT NULL,
	CONSTRAINT "referencias_valor_nao_negativo" CHECK ("referencias"."valor_centavos" >= 0)
);
--> statement-breakpoint
CREATE TABLE "vendedores" (
	"vendedor_id" text PRIMARY KEY NOT NULL,
	"nome" text NOT NULL,
	"frete_padrao_centavos" integer,
	CONSTRAINT "vendedores_frete_nao_negativo" CHECK ("vendedores"."frete_padrao_centavos" >= 0)
);
--> statement-breakpoint
ALTER TABLE "itens" ADD CONSTRAINT "itens_lista_id_listas_lista_id_fk" FOREIGN KEY ("lista_id") REFERENCES "public"."listas"("lista_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "itens" ADD CONSTRAINT "itens_carta_id_cartas_carta_id_fk" FOREIGN KEY ("carta_id") REFERENCES "public"."cartas"("carta_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "listas" ADD CONSTRAINT "listas_origem_lista_id_listas_lista_id_fk" FOREIGN KEY ("origem_lista_id") REFERENCES "public"."listas"("lista_id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ofertas" ADD CONSTRAINT "ofertas_vendedor_id_vendedores_vendedor_id_fk" FOREIGN KEY ("vendedor_id") REFERENCES "public"."vendedores"("vendedor_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ofertas" ADD CONSTRAINT "ofertas_carta_id_cartas_carta_id_fk" FOREIGN KEY ("carta_id") REFERENCES "public"."cartas"("carta_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pacote_fretes" ADD CONSTRAINT "pacote_fretes_pacote_id_pacotes_pacote_id_fk" FOREIGN KEY ("pacote_id") REFERENCES "public"."pacotes"("pacote_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pacote_fretes" ADD CONSTRAINT "pacote_fretes_vendedor_id_vendedores_vendedor_id_fk" FOREIGN KEY ("vendedor_id") REFERENCES "public"."vendedores"("vendedor_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pacote_itens" ADD CONSTRAINT "pacote_itens_pacote_id_pacotes_pacote_id_fk" FOREIGN KEY ("pacote_id") REFERENCES "public"."pacotes"("pacote_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pacote_itens" ADD CONSTRAINT "pacote_itens_carta_id_cartas_carta_id_fk" FOREIGN KEY ("carta_id") REFERENCES "public"."cartas"("carta_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "referencias" ADD CONSTRAINT "referencias_carta_id_cartas_carta_id_fk" FOREIGN KEY ("carta_id") REFERENCES "public"."cartas"("carta_id") ON DELETE restrict ON UPDATE no action;