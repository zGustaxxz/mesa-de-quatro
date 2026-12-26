// Conteúdo dos jogos de palavras. Tudo em português, sem tags HTML.

// Balela: [frase com ___, resposta verdadeira, [mentiras prontas], [outras formas aceitas da verdade]]
const BALELAS = [
["O animal nacional da Escócia é o ___.", "unicórnio", ["texugo", "salmão", "carneiro de chifre"], []],
["O cocô do vombate, um marsupial australiano, tem formato de ___.", "cubo", ["estrela", "espiral", "moeda"], ["quadrado", "dado"]],
["Muito antes dos videogames, a Nintendo nasceu fabricando ___.", "baralhos", ["guarda-chuvas", "caixas de fósforo", "sandálias"], ["cartas", "baralho", "cartas de baralho"]],
["O primeiro item vendido no site que virou o eBay foi ___.", "um apontador laser quebrado", ["uma torradeira usada", "um par de patins", "uma coleção de selos"], ["apontador laser", "laser quebrado"]],
["Parte das cinzas do criador da embalagem da Pringles foi enterrada em ___.", "uma lata de Pringles", ["um campo de batatas", "uma caixa de sapato", "um cofre de banco"], ["lata de pringles"]],
["Na Suíça, é proibido ter em casa um único ___, porque ele se sente sozinho.", "porquinho-da-índia", ["peixe dourado", "coelho branco", "papagaio"], ["porquinho da india"]],
["Em 1932, a Austrália mandou soldados com metralhadoras para combater ___.", "emus", ["cangurus", "gafanhotos", "surfistas"], ["emas", "emu"]],
["Nos anos 1830, o ketchup chegou a ser vendido nos Estados Unidos como ___.", "remédio", ["tinta de parede", "maquiagem", "fertilizante"], ["medicamento"]],
["O nome Bluetooth é homenagem a um ___.", "rei viking", ["dentista sueco", "cachorro de laboratório", "personagem de ópera"], ["rei", "viking"]],
["O binturong, um bicho do sudeste asiático, tem cheiro de ___.", "pipoca", ["chulé", "café coado", "chiclete de menta"], []],
["Astronautas contam que, depois de uma caminhada espacial, o traje fica com cheiro de ___.", "carne queimada", ["piscina com cloro", "carro novo", "ovo cozido"], ["bife queimado", "churrasco", "carne grelhada"]],
["Durante cerca de 20 anos, o prefeito honorário de Talkeetna, no Alasca, foi um ___.", "gato", ["boneco de neve", "alce", "sósia do Elvis"], []],
["Para não se afastarem enquanto dormem na água, lontras-marinhas ___.", "dão as mãos", ["roncam em coro", "mordem o rabo da outra", "se amarram em barcos"], ["dao as patas", "ficam de maos dadas"]],
["O primeiro produto passado num leitor de código de barras de supermercado, em 1974, foi ___.", "um pacote de chicletes", ["um repolho", "uma lata de sopa", "papel higiênico"], ["chiclete", "chicletes"]],
["Em 1959, o Cacareco recebeu cerca de 100 mil votos para vereador em São Paulo. Era um ___.", "rinoceronte", ["papagaio", "palhaço de circo", "jogador de futebol"], []],
["Santos Dumont ajudou a popularizar entre os homens o uso do ___.", "relógio de pulso", ["chapéu-panamá", "guarda-chuva dobrável", "bigode postiço"], ["relogio"]],
["O brigadeiro ganhou esse nome por causa de ___.", "uma campanha para presidente", ["um acidente de avião", "um concurso de quartel", "uma novela de rádio"], ["campanha presidencial", "campanha politica", "um candidato a presidente"]],
["Para a botânica, a banana é uma ___.", "baga", ["raiz aérea", "semente gigante", "folha enrolada"], []],
["Nos dias quentes, a Torre Eiffel pode ficar uns 15 centímetros ___.", "mais alta", ["mais torta", "mais fina", "mais perto do rio"], ["maior"]],
["Hipopotomonstrosesquipedaliofobia é o medo de ___.", "palavras longas", ["hipopótamos bebês", "escadas rolantes", "monstros de pelúcia"], ["palavras grandes", "palavras compridas"]],
["O homem que aperfeiçoou o Frisbee pediu que suas cinzas virassem ___.", "frisbees", ["fogos de artifício", "um banco de praça", "areia de gato"], ["um frisbee", "frisbee"]],
["No Japão, virou tradição de Natal comer ___.", "frango frito do KFC", ["pizza de atum", "sorvete de feijão", "panetone de alga"], ["frango frito", "kfc"]],
["Na Dinamarca, quem chega solteiro aos 25 anos pode levar um banho de ___.", "canela", ["leite azedo", "farinha", "água do mar"], []],
["Todo ano, em Cooper's Hill, na Inglaterra, gente despenca ladeira abaixo atrás de um ___.", "queijo", ["barril de cerveja", "porco ensaboado", "carrinho de bebê"], []],
["A Finlândia sedia o campeonato mundial de carregar ___.", "esposas", ["geladeiras", "sogros", "renas"], ["mulheres", "a esposa"]],
["Wojtek, que serviu com o exército polonês na Segunda Guerra, era um ___.", "urso", ["robô", "menino de 9 anos", "burro"], []],
["Sir Nils Olav, com título de cavaleiro e cargo na guarda real da Noruega, é um ___.", "pinguim", ["São Bernardo", "boneco de cera", "esquiador cego"], []],
["O logotipo do pirulito Chupa Chups foi desenhado por ___.", "Salvador Dalí", ["uma turma de pré-escola", "Walt Disney", "Pablo Picasso"], ["dali"]],
["Na Segunda Guerra, prisioneiros aliados receberam tabuleiros de Monopoly com ___ escondidos dentro.", "mapas de fuga", ["cigarros", "bilhetes de amor", "biscoitos"], ["mapas"]],
["O plástico-bolha foi criado para ser ___.", "papel de parede", ["touca de banho", "colchão de bebê", "cortina de teatro"], []],
["A ilha japonesa de Okunoshima é famosa por ter centenas de ___ soltos.", "coelhos", ["bonecos infláveis", "flamingos", "macacos ladrões"], []],
["Desembarcar como turista na Ilha da Queimada Grande, no litoral paulista, é proibido por causa das ___.", "cobras", ["ruínas radioativas", "abelhas", "minas da marinha"], ["serpentes", "jararacas"]],
["O astrônomo Tycho Brahe perdeu parte do nariz num duelo e passou a usar um de ___.", "metal", ["madeira", "queijo", "porcelana"], ["latao", "ouro", "prata"]],
["Em 1518, Estrasburgo sofreu uma epidemia de ___.", "dança", ["soluço", "risada", "sonambulismo"], ["gente dancando", "dancar"]],
["Em 1919, uma enxurrada de ___ matou 21 pessoas em Boston.", "melaço", ["cerveja", "leite", "tinta azul"], ["melado"]],
["Em 1975, Gary Dahl ficou rico vendendo ___ de estimação.", "pedras", ["cactos", "batatas", "formigas"], ["pedra"]],
["Antes de se chamar Google, o buscador se chamava ___.", "BackRub", ["FindBear", "WebWizard", "Ask Larry"], []],
["Em 1989, a União Soviética pagou a Pepsi com ___.", "submarinos e navios de guerra", ["caviar", "ingressos do balé Bolshoi", "um satélite"], ["submarinos", "navios", "navios de guerra"]],
];

// Manda a Boa
const BOAS = [
"O pior nome possível para uma lanchonete:", "O que o seu cachorro diria se pudesse falar por 10 segundos:",
"Título do documentário sobre a sua vida financeira:", "A pior frase para ouvir do piloto do avião:",
"Um sabor de pizza que deveria dar cadeia:", "O que está escrito na sua lápide:",
"A desculpa mais esfarrapada para sair de um rolê:", "Um superpoder completamente inútil:",
"O que não dizer no primeiro encontro:", "Nome de dupla sertaneja formada por duas pessoas desta mesa:",
"A última mensagem que você quer mandar no grupo da família por engano:", "O slogan honesto de uma academia:",
"O que a sua geladeira pensa de você:", "Um novo mandamento para condomínio:",
"A primeira lei que você faria como presidente:", "O pior presente de amigo secreto:",
"O nome do seu bloco de carnaval:", "O que o ET pergunta quando chega no Brasil:",
"Uma profissão que não existe, mas deveria:", "O que o garçom fala de vocês na cozinha:",
"A notificação de celular mais assustadora:", "Um esporte olímpico que o Brasil ganharia fácil:",
"O pior lugar para receber um pedido de casamento:", "O que tem dentro da gaveta da bagunça de um vilão:",
"A senha do Wi-Fi de alguém que odeia visita:", "Uma avaliação de uma estrela para o planeta Terra:",
"O conselho de vida que sua tia daria depois da terceira taça:", "O que realmente acontece quando você dorme no sofá:",
"O nome do perfume com cheiro de segunda-feira:", "A pior coisa para gritar numa biblioteca:",
"Um reality show barato demais para ser verdade:", "O segredo que o vizinho de cima esconde:",
"A frase que encerra qualquer churrasco:", "O brinde mais triste de uma formatura:",
"Como você explicaria um boleto para uma criança:", "O pior tema para festa de 15 anos:",
"O que a Mona Lisa está pensando:", "O nome do seu barco, sabendo que ele afunda:",
"Uma dica de sobrevivência que claramente vai te matar:", "O que o GPS diria se perdesse a paciência:",
];
const TIRADAS = [
"Meu primo resolve isso no Pix", "Só depois do almoço", "Farofa. Muita farofa.", "Isso é problema do Cléber",
"Aceito em 12 vezes sem juros", "Foi o estagiário", "Um pombo de gravata", "Alô, som, testando", "Com queijo fica bom",
"Eu avisei em 2009", "Desculpa, achei que era open bar", "Saudade do que a gente não viveu", "O famoso churrasco de um",
"Não olha agora, mas ele tá atrás de você", "Ligar pra mãe e chorar", "Tem mas acabou", "Cinquenta tons de boleto",
"Volto já (não volta)", "Segundo a minha astróloga, sim", "Vou ver e te aviso", "Uma capivara com crachá",
"Reunião que podia ser e-mail", "Leve 3, pague caro", "Dona Neide sabe demais", "Sem glúten e sem amor próprio",
"Isso aqui tá uma delícia, né, gente?", "Um abraço de 40 minutos", "Eu, bêbado de guaraná", "Só Jesus e um guincho", "Chama o síndico",
];

// O Infiltrado e Uma Só: categoria -> [palavra, [pistas dos robôs]]
const TEMAS = {
"Comida": [["Feijoada",["preto","sábado","caldeirão","couve"]],["Sushi",["peixe","hashi","arroz","cru"]],["Pizza",["fatia","forno","redonda","borda"]],["Coxinha",["frango","salgado","gota","festa"]],["Sorvete",["casquinha","gelado","verão","bola"]],["Pipoca",["cinema","milho","estouro","sal"]],["Churrasco",["brasa","domingo","espeto","carvão"]],["Brigadeiro",["granulado","aniversário","panela","enrolar"]],["Tapioca",["goma","café","branca","nordeste"]],["Lasanha",["camadas","massa","forno","molho"]]],
"Lugares": [["Praia",["areia","mar","canga","sol"]],["Aeroporto",["mala","portão","voo","atraso"]],["Hospital",["maca","médico","plantão","soro"]],["Escola",["recreio","lousa","prova","sinal"]],["Cemitério",["silêncio","flores","túmulo","noite"]],["Shopping",["vitrine","escada","praça","estacionamento"]],["Academia",["peso","suor","espelho","esteira"]],["Fazenda",["curral","trator","porteira","vaca"]],["Motel",["neon","suíte","hora","espelho"]],["Estádio",["torcida","gramado","grito","ingresso"]]],
"Animais": [["Girafa",["pescoço","manchas","savana","alta"]],["Pinguim",["gelo","terno","polo","nadar"]],["Capivara",["rio","roedor","calma","grama"]],["Morcego",["caverna","noite","sangue","asa"]],["Polvo",["tentáculo","tinta","ventosa","oito"]],["Papagaio",["repetir","verde","pirata","bico"]],["Tartaruga",["casco","devagar","ovo","longeva"]],["Tubarão",["barbatana","dente","Recife","mar"]],["Preguiça",["galho","devagar","sono","garra"]],["Cavalo",["sela","galope","crina","ferradura"]]],
"Objetos": [["Guarda-chuva",["molhado","cabo","temporal","esquecer"]],["Espelho",["reflexo","vaidade","sete","vidro"]],["Violão",["corda","luau","madeira","acorde"]],["Relógio",["ponteiro","pulso","atraso","hora"]],["Travesseiro",["sono","pena","fronha","cama"]],["Tesoura",["corte","papel","lâmina","costura"]],["Escada",["degrau","subir","azar","parede"]],["Mochila",["costas","escola","zíper","viagem"]],["Vela",["chama","cera","bolo","apagão"]],["Geladeira",["frio","ímã","cozinha","lâmpada"]]],
"Profissões": [["Bombeiro",["fogo","mangueira","sirene","gato"]],["Dentista",["broca","boca","medo","anestesia"]],["Astronauta",["foguete","lua","capacete","gravidade"]],["Garçom",["bandeja","gorjeta","conta","pedido"]],["Palhaço",["nariz","circo","riso","medo"]],["Detetive",["lupa","pista","mistério","chapéu"]],["Piloto",["cabine","quepe","avião","céu"]],["Padeiro",["madrugada","farinha","forno","pão"]],["Juiz",["martelo","apito","toga","cartão"]],["Mágico",["cartola","coelho","truque","varinha"]]],
"Festas e eventos": [["Carnaval",["fantasia","bloco","glitter","fevereiro"]],["Casamento",["buquê","altar","véu","bolo"]],["Natal",["peru","árvore","presente","dezembro"]],["Festa junina",["quadrilha","fogueira","milho","bandeirinha"]],["Velório",["caixão","café","choro","preto"]],["Formatura",["diploma","beca","valsa","foto"]],["Réveillon",["branco","fogos","onda","champanhe"]],["Eleição",["urna","santinho","domingo","voto"]],["Copa do Mundo",["taça","seleção","álbum","corneta"]],["Halloween",["abóbora","bruxa","doce","outubro"]]],
"No bairro": [["Farmácia",["remédio","balança","receita","plantão"]],["Padaria",["pão","fila","balcão","manhã"]],["Lotérica",["sorte","fila","boleto","números"]],["Barbearia",["navalha","cadeira","fofoca","toalha"]],["Feira",["pastel","barraca","xepa","fruta"]],["Boteco",["mesa","cerveja","torresmo","sinuca"]],["Banca",["jornal","figurinha","esquina","revista"]],["Ponto de ônibus",["espera","linha","chuva","sinal"]],["Petshop",["banho","ração","tosa","latido"]],["Lavanderia",["sabão","moeda","roupa","girar"]]],
"Personagens": [["Vampiro",["alho","caixão","sangue","capa"]],["Sereia",["cauda","canto","mar","concha"]],["Saci",["gorro","redemoinho","pulo","cachimbo"]],["Robô",["metal","bateria","comando","lata"]],["Pirata",["tapa-olho","tesouro","gancho","navio"]],["Fantasma",["lençol","susto","corrente","casarão"]],["Papai Noel",["saco","barba","chaminé","rena"]],["Zumbi",["cérebro","lento","mordida","cova"]],["Lobisomem",["lua","pelo","uivo","sexta"]],["Cinderela",["sapato","abóbora","meia-noite","baile"]]],
};

// Termômetro: [frio, quente, [[exemplo, posição 0-100], ...]]
const ESCALAS = [
["Barato","Caro",[["Bala de hortelã",3],["Rodízio de pizza",28],["Celular novo",62],["Carro zero",82],["Ilha particular",98]]],
["Comida ruim","Comida boa",[["Jiló cru",6],["Miojo sem tempero",24],["Pão com manteiga",58],["Pastel de feira",80],["Churrasco de domingo",95]]],
["Coisa de criança","Coisa de idoso",[["Chupeta",2],["Videogame",28],["Boleto",55],["Bingo",84],["Chá das cinco com remédio",95]]],
["Fácil de esconder","Difícil de esconder",[["Moeda",4],["Celular",25],["Violão",60],["Geladeira",82],["Elefante",98]]],
["Silencioso","Barulhento",[["Planta",2],["Gato andando",15],["Conversa de elevador",42],["Liquidificador",74],["Trio elétrico",97]]],
["Inútil","Essencial",[["Pente de careca",3],["Abridor de ovo",22],["Micro-ondas",60],["Papel higiênico",87],["Oxigênio",99]]],
["Mico leve","Mico histórico",[["Errar um nome",12],["Zíper aberto",35],["Cair na escada",58],["Chamar a professora de mãe",70],["Áudio no grupo errado",93]]],
["Pouca paquera","Muita paquera",[["Fila do banco",5],["Reunião de condomínio",14],["Academia",55],["Festa junina",74],["Carnaval em Salvador",97]]],
["Superestimado","Subestimado",[["Ano-novo na praia",10],["Trufa branca",22],["Brunch",38],["Pão na chapa",80],["Cochilo depois do almoço",95]]],
["Seguro","Perigoso",[["Fazer crochê",4],["Andar de bicicleta",34],["Mexer no chuveiro ligado",72],["Discutir política no Natal",82],["Nadar com tubarão",96]]],
["Pequeno","Gigante",[["Grão de areia",1],["Gato",25],["Fusca",48],["Ônibus",70],["Cristo Redentor",92]]],
["Dá para fazer dormindo","Exige concentração total",[["Respirar",1],["Lavar louça",22],["Dirigir",55],["Fazer baliza com plateia",80],["Desarmar bomba",99]]],
["Vilão","Herói",[["Pernilongo",3],["Despertador",20],["Juiz de futebol",38],["Entregador na chuva",86],["Vó",98]]],
["Programa a sós","Programa em multidão",[["Ler no banheiro",3],["Terapia",15],["Jantar",40],["Boliche",60],["Show no estádio",98]]],
["Fora de moda","Na moda",[["Polaina",8],["Pochete",45],["Orkut",10],["Café especial",76],["Corrida de rua",90]]],
["Molhado","Seco",[["Oceano",1],["Sopa",14],["Bolo de cenoura",55],["Biscoito de polvilho",85],["Deserto",99]]],
["Coisa normal","Coisa esquisita",[["Escovar os dentes",3],["Falar com planta",40],["Pizza com ketchup",52],["Colecionar unha",96],["Conversar com o espelho",62]]],
["Dura pouco","Dura para sempre",[["Bolha de sabão",2],["Dieta de segunda",9],["Namoro de verão",26],["Tatuagem",88],["Dívida",94]]],
["Difícil de limpar","Fácil de limpar",[["Glitter",2],["Air fryer",24],["Tapete",32],["Prato fundo",70],["Janela pequena",80]]],
["Frio","Quente",[["Polo Sul",1],["Cerveja no isopor",15],["Banho morno",55],["Café coado",78],["Sol",100]]],
["Triste","Feliz",[["Sorvete no chão",8],["Domingo à noite",22],["Terça-feira",45],["Sexta às seis da tarde",85],["Gol no último minuto",98]]],
["Cheiro ruim","Cheiro bom",[["Tênis depois do jogo",4],["Rio poluído",3],["Gasolina",48],["Livro novo",75],["Pão saindo do forno",97]]],
["Trabalho dos sonhos","Trabalho dos pesadelos",[["Provador de chocolate",3],["Testador de colchão",8],["Professor",42],["Telemarketing",80],["Limpador de fossa",96]]],
["Rápido","Demorado",[["Piscar",1],["Miojo",15],["Lavar roupa",42],["Fila do SUS",82],["Obra na rua",97]]],
];

// Dupla Secreta: palavras curtas e com mais de um sentido
const PALAVRAS = "Banco Manga Pilha Cabo Rede Folha Coroa Planta Pena Bateria Prato Cola Estrela Dama Peça Ponto Linha Letra Nota Canal Navio Ponte Chave Cadeira Copa Barra Vela Rosto Galo Laranja Banda Porto Sereno Mina Corrente Leve Santo Corda Gema Touro Peixe Rei Rainha Torre Cavalo Bispo Lua Sol Marte Terra Fogo Gelo Vento Areia Pedra Ouro Prata Bronze Ferro Vidro Papel Tesoura Circo Palco Tela Livro Mapa Rota Trem Metrô Avião Foguete Robô Vírus Rato Gato Leão Tigre Cobra Dragão Urso Baleia Polvo Aranha Abelha Mel Queijo Pizza Café Leite Vinho Limão Coco Pão Bolo Sopa Faca Garfo Panela Fogão Sofá Cama Porta Janela Escada Telhado Jardim Praia Ilha Rio Mar Onda Praça Igreja Escola Hospital Hotel Castelo Prisão Museu Bola Rede Apito Taça Campo Juiz Médico Ladrão Espião Pirata Bruxa Fada Noiva Bebê Gigante Fantasma Sangue Osso Dente Olho Mão Pé Nariz Barba Bota Chapéu Luva Anel Relógio Espelho Carta Selo Dado Xadrez Baralho Violão Piano Tambor Samba Disco Rádio Lente Foto".split(" ").filter((p,i,a)=>a.indexOf(p)===i);

// Telefone Rabiscado
const FRASES = [
"Vaca na escada rolante","Papai Noel na praia","Dentista com medo","Polvo tocando bateria","Avó de patins","Girafa no fusca",
"Vampiro comendo alho","Pinguim de sunga","Astronauta na feira","Gato mandando no escritório","Dinossauro de fio dental","Casamento de robôs",
"Peixe com guarda-chuva","Noiva atrasada de bicicleta","Fantasma com frio","Zumbi na academia","Tubarão vegetariano","Sereia no ônibus",
"Bebê gigante","Pirata lavando louça","Capivara no spa","Churrasco no espaço","Múmia sem papel","Elefante no elevador","Pombo milionário",
"Lobisomem no barbeiro","Coxinha musculosa","Caracol de corrida","Cachorro passeando com o dono","ET pedindo pizza","Bruxa presa no trânsito",
"Boneco de neve na sauna","Abacaxi de óculos","Galinha atravessando a rua","Unicórnio na oficina","Rei no banheiro","Mosquito apaixonado",
"Super-herói com preguiça","Cobra pulando corda","Pão fugindo da torradeira","Cavalo no dentista","Ladrão de meia","Banana de pijama","Sapo cantor de ópera",
];

// Golpe no Condomínio
const PAPEIS = [
{n:"Síndico", c:"#1F5BE0", d:"Cobra taxa (+3) e barra a vaquinha"},
{n:"Zelador", c:"#221C1A", d:"Paga 3 e despeja alguém"},
{n:"Fofoqueira", c:"#D6246E", d:"Arranca 2 de alguém e se protege disso"},
{n:"Porteiro", c:"#0B8A50", d:"Troca cartas e barra a fofoqueira"},
{n:"Advogada", c:"#B45309", d:"Barra o despejo"},
];

// Verdade ou Vala: [afirmação, é verdade?]
const VFS = [
["O polvo tem três corações.",true],["A Muralha da China é vista a olho nu da Lua.",false],["O Brasil faz fronteira com o Chile.",false],["Tomate é, para a botânica, uma fruta.",true],
["Vênus é mais quente que Mercúrio.",true],["O coração humano fica todo do lado esquerdo do peito.",false],["A Torre Eiffel cresce alguns centímetros no verão.",true],["Morcegos são cegos.",false],
["O Brasil já foi sede de duas Copas do Mundo masculinas.",true],["A capital da Austrália é Sydney.",false],["O mel pode durar anos sem estragar.",true],["O avestruz enfia a cabeça na areia quando tem medo.",false],
["O abacaxi nasce em árvore.",false],["Banana é, para a botânica, uma baga.",true],["O Sol é uma estrela.",true],["Napoleão era baixíssimo para a época dele.",false],
["Um dia em Vênus dura mais que um ano em Vênus.",true],["O raio nunca cai duas vezes no mesmo lugar.",false],["A Antártida é um deserto.",true],["Usamos só 10% do cérebro.",false],
["O flamingo é rosa por causa do que come.",true],["O Equador é o único país cortado pela linha do Equador.",false],["O Pão de Açúcar fica no Rio de Janeiro.",true],["Camelo guarda água na corcova.",false],
["Golfinho é mamífero.",true],["Aranha é inseto.",false],["O Amapá tem capital cortada pela linha do Equador.",true],["O ser humano adulto tem mais ossos que o bebê.",false],
["O som viaja mais rápido na água que no ar.",true],["Brasília sempre foi a capital do Brasil.",false],["O cavalo-marinho macho é quem engravida.",true],["O Everest fica na América do Sul.",false],
["A baleia-azul é o maior animal do mundo.",true],["Diamante é feito de vidro.",false],["A Rússia tem mais de um fuso horário.",true],["Pinguim vive no Polo Norte.",false],
["O xadrez tem 64 casas no tabuleiro.",true],["Santos Dumont nasceu na França.",false],["A luz do Sol leva uns 8 minutos para chegar aqui.",true],["O violão comum tem cinco cordas.",false],
];

if (typeof module !== "undefined") module.exports = {BALELAS,BOAS,TIRADAS,TEMAS,ESCALAS,PALAVRAS,FRASES,PAPEIS,VFS};
