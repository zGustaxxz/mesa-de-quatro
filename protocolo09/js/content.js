// Todo o texto do jogo: história, documentos, ecos, dicas e finais.
export const GLYPHS = ['lua','chave','coroa','corvo','rosa','olho','espada','chama','sino','serpente','estrela','mão'];
export const NAMES = { A: 'Âmbar', B: 'Azul' };
export const NOTES = ['Dó','Ré','Mi','Fá','Sol','Lá','Si'];
export const MELODY = [5,0,6,2,5,4,3,2];              // Lá Dó Si Mi | Lá Sol Fá Mi
export const OBJ = { fita:'Fita de cabelo', relogio:'Relógio de bolso', esteto:'Estetoscópio', sineta:'Sineta de prata' };
export const SEATS = ['Cabeceira da lareira','Cabeceira da copa','Lado da janela','Lado da parede'];
export const SEAT_OK = ['relogio','sineta','esteto','fita'];

export const PROTOCOLS = [
  { n:1, who:'Capitão Honório Brandão', what:'a guerra',  g:6, note:'Já não acorda gritando. Também não reconhece os amigos que morreram.' },
  { n:2, who:'Irmã Benedita',           what:'a fé',      g:7, note:'Pediu para esquecer uma dúvida. Levei a certeza junto. Não era possível separar.' },
  { n:3, who:'Viúva Lacerda',           what:'o filho',   g:10, note:'Sorri o dia todo. Prepara dois pratos e não sabe por quê.' },
  { n:4, who:'Maestro Olavo Prado',     what:'a música',  g:8, note:'Disse que a melodia o perseguia. Hoje o silêncio o persegue.' },
  { n:5, who:'Baronesa de Itaúna',      what:'o próprio rosto', g:5, note:'Mandou cobrir os espelhos. Depois mandou descobri-los: não havia ninguém.' },
  { n:6, who:'Um homem sem nome',       what:'um crime',  g:9, note:'Saiu daqui inocente. A vítima, não.' },
];

export const DOCS = {
  cartaA: { t:'A primeira carta', by:'ines', ink:null, x:`A quem ainda se lembra,

Você não me conhece, mas carrega algo meu.

Venha à casa da serra. Traga a lanterna âmbar: ela só enxerga o que foi amado.

Quando ele chegou, o relógio do vestíbulo marcava *nove horas* em ponto. Guardo essa hora como quem guarda uma brasa na mão.

Não venha só. A outra carta também foi enviada.

— I.` },
  cartaB: { t:'A segunda carta', by:'ines', ink:null, x:`A quem não conseguiu esquecer,

Você não me conhece, mas carrega algo meu.

Venha à casa da serra. Traga a lanterna azul: ela só enxerga o que foi perdido.

Ele foi embora *nove minutos* depois da hora cheia. Contei cada um. O relógio nunca mais quis andar.

Abram o Nono Quarto antes que eu esqueça o motivo.

— I.` },
  visitas: { t:'Livro de visitas', by:'quiteria', ink:null, x:`A última página está escrita com tinta fresca.

21h09. Chegaram dois visitantes. Um traz luz âmbar, o outro, azul.

Vão parar diante do espelho e vão achar estranho. Vão culpar o espelho.

Vão ler esta página e olhar para trás.

Não há nada atrás de vocês. *Ainda.*` },
  caderno: { t:'Caderno de Quitéria', by:'quiteria', ink:'A', x:`Para não errar a mesa de quarta-feira:

O doutor nunca mais se sentou à cabeceira. Diz que é lugar de quem faz falta. Eu pergunto quem, e ele não sabe responder.

Eu fico na *cabeceira da copa*, que é de onde se serve.

Cada um deixa na mesa o que carrega: o doutor, o estetoscópio. Eu, a sineta. A menina tira a fita do cabelo quando está feliz.

Naquela noite ela tirou.` },
  bilhete: { t:'Bilhete de Augusto', by:'augusto', ink:'B', x:`Quitéria,

Teremos o relojoeiro à mesa. Que ele se sente *de costas para a lareira*: quero a luz do fogo no rosto de todos, menos no dele.

Eu me sento *do lado da janela*, de costas para o jardim. Minha filha à minha frente, para que olhe para as rosas e não para ele.

Dr. Augusto de Avelar` },
  sentenca: { t:'Pedido de internação', by:'augusto', ink:null, x:`Ao Hospício de Alienados da Capital:

Solicito a internação de minha filha, Inês de Avelar, 22 anos, por *melancolia obstinada*.

Causa: um relojoeiro.

Caso o rapaz desista por vontade própria, este pedido perde o efeito.

Dr. Augusto de Avelar
12 de junho de 1909` },
  protocolos: { t:'Livro dos Protocolos', by:'augusto', ink:'B', x:'' },
  placa: { t:'Placa da estante', by:'house', ink:null, x:'' },
  setimo: { t:'Protocolo 07', by:'augusto', ink:'A', x:`Paciente: *Augusto de Avelar.*
O que foi retirado: uma esposa. Cecília.

Observação, na mesma letra, mais tremida:

"Encontrei esta ficha na minha própria gaveta. Não conheço nenhuma Cecília. Há um vestido vinho no armário e um lugar vazio na mesa. A casa inteira se cala quando eu pergunto.

Devo ter sofrido muito. Que alívio."` },
  diario: { t:'Diário de Inês', by:'ines', ink:null, x:`3 de julho

O novo jardineiro chegou hoje. Tem as mãos dele. Tem a voz dele.

Me chamou de senhorita e perguntou se eu gostava de rosas brancas.

Eu disse que sim. Ele sorriu como se fosse a primeira vez.

*Era.*` },
  licao: { t:'Lição de Tomás', by:'tomas', ink:null, x:`Para Inês, que diz que não sabe ler música:

Sete fios, sete notas. O fio *mais baixo* canta Dó. Subindo: Ré, Mi, Fá, Sol, Lá. O mais alto canta Si.

Agora olhe os pássaros, da esquerda para a direita.

Pronto. Você sabe.

*Metade dos pássaros só aparece para quem ama. A outra, para quem sente falta. Toque com alguém.*` },
  oitavo: { t:'Protocolo 08', by:'augusto', ink:null, x:`Paciente: *Tomás Rezende*, relojoeiro.
O que foi retirado: uma mulher. A pedido do próprio.

"Perguntei se tinha certeza. Ele disse: se eu esquecer, o senhor rasga aquele papel? Eu disse que sim.

Ele perguntou se podia continuar perto. Eu precisava de um jardineiro."

*Assinatura do paciente: firme.*` },
  jardineiro: { t:'Caderneta do jardineiro', by:'tomas', ink:null, x:`Podar as brancas no inverno.

Tem uma melodia que não me larga. Não sei onde ouvi. Assobio quando a moça da casa passa, e ela sempre chora. *Vou parar de assobiar.*

Deixei uma rosa na porta dela, para pedir desculpas.

Deixo outra amanhã.` },
  juramento: { t:'Inscrição da balança', by:'house', ink:null, x:`QUATRO PEDRAS PARA QUEM AMOU,
QUATRO PARA QUEM PERDEU.

O peso de cada pedra só se mostra a quem não a carrega.

QUE CADA PRATO PESE *NOVE*.
O QUE SOBRAR É O QUE DESTRUIU ESTA CASA.` },
  nono: { t:'Protocolo 09', by:'augusto', ink:null, x:`Paciente: *Inês de Avelar.*
O que será retirado: tudo.

"Ela mesma pediu. Não quer mais vê-lo sorrir como um estranho.

Durante o procedimento, escondeu algo de mim. Duas lembranças. Uma quente, uma fria. Não consegui encontrá-las.

Ela não acorda. Os relógios pararam às nove e nove.

*Se alguém achar essas lembranças, peço que as leve até ela. Diga-lhe que o pai*"

O resto está em branco.` },
  espelhoA: { t:'O espelho âmbar', by:'ines', ink:null, x:`Agora há um reflexo.

Não é um rosto. É uma tarde de janeiro: uma oficina, um cheiro de óleo e madeira, alguém rindo porque o cuco cantou na hora errada.

Você não *recebeu* a carta, visitante.

Você é o que ela guardou dentro do envelope. *A Promessa.* A última vez que ela foi feliz.` },
  espelhoB: { t:'O espelho azul', by:'ines', ink:null, x:`Agora há um reflexo.

Não é um rosto. É um portão às nove e nove da noite: um homem que se vira, olha para uma moça na janela e não sabe quem ela é.

Você não *recebeu* a carta, visitante.

Você é o que ela guardou dentro do envelope. *A Despedida.* O que ela não teve coragem de apagar.` },
};

export const PETALS = [
  'Ela ri antes de terminar a piada. Eu nunca ouvi o final de nenhuma.',
  'Consertei o mesmo relógio três vezes. Ela o quebrava para eu voltar.',
  'Prometi uma caixa de música. Ela pediu que fosse desafinada, para reconhecer.',
  'Dona Quitéria nos viu e fingiu contar talheres.',
  'O doutor me ofereceu dinheiro. Depois me ofereceu medo.',
  'Assinei. A mão não tremeu. Tremeu tudo, menos a mão.',
  'Pedi para ficar perto. É a única coisa de que me orgulho.',
  'Há uma moça na janela. Todo dia. Alguém devia levar uma flor.',
  'Não sei o nome dela. Mas quando assobio, é para ela.',
];

// ecos: cenas curtas; w = quem fala
export const ECHOES = {
  intro: [
    ['q','Vieram. Os dois. Ela disse que viriam.'],
    ['q','Sou Quitéria. Servi esta casa. Ainda sirvo.'],
    ['q','Se travarem, toquem a sineta. Eu respondo o que puder.'],
  ],
  levers: [['h','O mostrador se abriu. Os ponteiros esperam uma hora que vocês já leram.']],
  clock: [
    ['i','Nove e nove. Aqui o tempo ficou com medo e parou.'],
    ['q','A sala de jantar está aberta. Ponham a mesa como naquela noite. A casa quer lembrar.'],
  ],
  dinner: [
    ['a','Então o senhor conserta relógios. E o que mais conserta?'],
    ['t','O que me deixarem tocar, doutor.'],
    ['i','Pai, ele me fez uma caixa de música.'],
    ['a','Eu sei. Quitéria, retire o prato do rapaz.'],
    ['q','Ele ainda não terminou, doutor.'],
    ['a','Terminou.'],
  ],
  choice1: [['h','Sobre a lareira há um papel. A casa quer saber o que fazer com ele.']],
  books: [['a','Oito pessoas sofriam e eu as curei. Por que ninguém me agradece?']],
  floorB: [['q','Cuidado. Este chão só existe para quem alguém está olhando.']],
  floorA: [['q','Agora o contrário. Quem foi guiado, guia.']],
  piano0: [['q','Era aqui que ele ensinava música a ela. Mal.']],
  piano: [
    ['i','Você tocou errado de propósito.'],
    ['t','Toquei. Assim você me corrige e demora mais.'],
    ['i','E se um dia você esquecer a música?'],
    ['t','Aí você assobia. Eu venho.'],
  ],
  shadow: [
    ['a','Assine aqui. Amanhã o senhor não saberá o nome dela.'],
    ['t','E ela fica livre? Sem hospício?'],
    ['a','Tem a minha palavra.'],
    ['t','Então posso pedir uma coisa? Me deixe cuidar do jardim.'],
  ],
  choice2: [['i','Quem está aí? Me digam só uma coisa. Ele me deixou?']],
  bridge: [['h','O abismo engole o que não é visto. Um ilumina. O outro atravessa.']],
  shade: [['h','Alguma coisa seguiu vocês. Ela não tem rosto. Só um de vocês vai conseguir vê-la.']],
  scale: [['h','A sombra se desfez. No centro da câmara, uma balança espera.']],
  scaleDone: [
    ['h','Sobraram duas pedras. O silêncio e a mentira.'],
    ['a','Eu só queria que ela parasse de chorar.'],
  ],
  ritual: [['q','Nove velas para o Nono Quarto. Um lê, o outro toca. Não parem.']],
  choice3: [
    ['a','Curei todo mundo. Curei a mim mesmo. Por que há um lugar vazio na minha mesa?'],
    ['a','Vocês vieram me julgar. Então julguem.'],
  ],
  door9: [
    ['q','Voltaram ao começo. É assim que se sai desta casa.'],
    ['q','A porta no alto da escada agora tem duas mãos gravadas. São as de vocês.'],
  ],
  truth: [
    ['i','Vocês demoraram. Ou eu é que dormi muito?'],
    ['i','Olhem os espelhos. Um de cada vez. Não tenham pressa.'],
  ],
  final: [
    ['i','Agora vocês sabem o que são. São meus.'],
    ['i','Eu posso acordar com vocês. Com um só. Ou com nenhum.'],
    ['i','Não consigo escolher sozinha. Escolham juntos.'],
  ],
};
export const WHO = { q:'Quitéria', i:'Inês', t:'Tomás', a:'Dr. Augusto', h:'A casa' };

export const CHOICES = {
  choice1: { q:'O pedido de internação de Inês', a:['Queimar o papel','Ninguém mais vai usar isto contra ela.'], b:['Guardar como prova','Alguém precisa saber o que ele fez.'] },
  choice2: { q:'“Ele me deixou?”', a:['Contar a verdade','Ele esqueceu você para que ficasse livre.'], b:['Poupar Inês','Ele teve que partir. Pensava em você.'] },
  choice3: { q:'O julgamento de Augusto', a:['Perdoar','Ele também foi paciente da própria cura.'], b:['Condenar','Esquecer a culpa não apaga o crime.'] },
};
export const FINALS = [
  { id:0, g:4,  t:'Entregar tudo', s:'A promessa e a despedida voltam com ela.' },
  { id:1, g:7,  t:'Só a Promessa', s:'Âmbar parte. Azul fica na casa.' },
  { id:2, g:3,  t:'Só a Despedida', s:'Azul parte. Âmbar fica na casa.' },
  { id:3, g:0,  t:'Deixá-la dormir', s:'Os dois se apagam. Ela descansa.' },
  { id:4, g:1,  t:'A Nona Rosa', s:'Levar as pétalas ao jardineiro primeiro.' },
];
export const ENDINGS = [
  { t:'O Despertar', x:['Inês abre os olhos e a primeira coisa que faz é chorar.','A segunda é rir, porque o cuco cantou na hora errada.','Ela desce a escada devagar. Dói cada degrau. Ela conta todos.','No portão há um homem velho com uma rosa branca. Ele não sabe quem ela é.','“Bom dia”, ela diz. “Você quer aprender uma música?”'] },
  { t:'A Promessa', x:['Inês acorda leve, como quem dormiu uma tarde.','Lembra de uma oficina, de uma risada, de uma promessa.','Espera o relojoeiro todas as noites, às nove.','Às nove e nove, sem saber por quê, sente frio.','Na casa, uma lanterna azul continua acesa. Alguém precisa lembrar o resto.'] },
  { t:'A Despedida', x:['Inês acorda e sabe exatamente o que perdeu.','Não sabe o que tinha.','Faz as malas, fecha a casa e nunca mais se deixa enganar por ninguém.','É livre, forte e respeitada. Não gosta de música.','Na casa, uma lanterna âmbar continua acesa, esperando que alguém pergunte.'] },
  { t:'O Esquecimento', x:['As duas luzes baixam juntas, como quem fecha os olhos.','O relógio volta a andar. Ninguém está lá para ouvir.','Inês dorme. Não sonha. Não dói.','No jardim, um homem deixa uma rosa na porta e vai embora assobiando.','A melodia dura mais do que a casa.'] },
  { t:'A Nona Rosa', x:['Vocês não vão até ela. Vão até o jardim.','O velho está podando as brancas. Nove pétalas pousam na mão dele.','Ele para de assobiar no meio da melodia. Olha para a janela.','“Inês”, diz Tomás, como quem acerta um relógio.','Lá em cima, ela acorda com a música. Desafinada, para reconhecer.','São nove e dez.'] },
];
export const EPI = {
  choice1: ['O papel virou cinza. Nunca existiu uma Inês louca, só uma Inês triste.','O papel foi encontrado anos depois. Outras famílias procuraram os seus. Oito nomes foram devolvidos.'],
  choice2: ['Ela soube a verdade antes de acordar. Por isso não teve medo.','Ela ouviu uma mentira gentil. Um dia vai descobrir, e vai entender por quê.'],
  choice3: ['Quitéria pôs um prato na cabeceira. Augusto sentou-se ao lado e perguntou: “Como ela era?”','Augusto ficou sozinho à mesa posta, tentando lembrar do que era culpado.'],
};

export const STEPS = ['ante','levers','clock','dinner','choice1','books','floorB','floorA','piano','shadow','choice2','bridge','shade','scale','ritual','choice3','door9','truth','final','end'];
export const GOALS = {
  ante:   ['Duas antecâmaras','Abra a fechadura de três símbolos. O que falta está do outro lado da parede.'],
  levers: ['O vestíbulo','Encontrem um jeito de abrir o grande relógio.'],
  clock:  ['O relógio parado','Acertem a hora em que a casa parou.'],
  dinner: ['A mesa de quarta-feira','Cada objeto no lugar de quem o carregava.'],
  choice1:['O papel da lareira','Decidam juntos.'],
  books:  ['A Biblioteca Proibida','Três livros, na ordem em que as memórias foram arrancadas.'],
  floorB: ['O chão que esquece','Âmbar guia da galeria. Azul atravessa.'],
  floorA: ['O chão que esquece','Azul guia do púlpito. Âmbar atravessa.'],
  piano:  ['Piano a quatro mãos','Toquem a melodia dos pássaros.'],
  shadow: ['A escultura de Tomás','Girem a peça até a sombra fazer sentido.'],
  choice2:['A pergunta de Inês','Decidam juntos.'],
  bridge: ['O abismo','Um segura a luz na lente. O outro atravessa.'],
  shade:  ['A coisa sem rosto','Lanternas erguidas, as duas no mesmo ponto.'],
  scale:  ['A Balança dos Juramentos','Cada prato deve pesar nove.'],
  ritual: ['Nove velas','Um lê a runa. O outro toca.'],
  choice3:['O julgamento','Decidam juntos.'],
  door9:  ['O Nono Quarto','Subam a escada do vestíbulo. Abram a porta ao mesmo tempo.'],
  truth:  ['O Nono Quarto','Olhem os espelhos.'],
  final:  ['A última escolha','Segurem juntos o mesmo pedestal.'],
  end:    ['Fim',''],
};
export const HINTS = {
  ante:   ['Ergam as lanternas perto das paredes. Cada luz mostra uma tinta diferente.','Os símbolos da sua parede não abrem a sua porta. Abrem a do outro.','Diga ao outro, da esquerda para a direita, os três símbolos que você vê na parede. Ele gira os discos até ficarem iguais.'],
  levers: ['Há uma alavanca em cada lado do vestíbulo.','Uma alavanca sozinha volta ao lugar.','Fiquem um em cada alavanca e segurem o botão de usar ao mesmo tempo, por dois segundos.'],
  clock:  ['Releiam as cartas com que vocês chegaram.','Uma carta diz a hora. A outra diz os minutos. Cada manivela obedece a uma só luz.','Azul gira as horas até 9. Âmbar gira os minutos até 9. Nove e nove.'],
  dinner: ['Quatro objetos, quatro lugares. A fita e o relógio de bolso só aparecem para a luz certa.','O caderno está em tinta âmbar e o bilhete em tinta azul. Juntem o que cada um diz.','Relógio na cabeceira da lareira. Sineta na cabeceira da copa. Estetoscópio do lado da janela. Fita do lado da parede.'],
  choice1:['Não há resposta certa. Conversem.','A casa só aceita se os dois escolherem o mesmo.','Leiam o papel sobre a lareira e votem.'],
  books:  ['A placa diz o que foi esquecido. O livro na mesa diz quem esqueceu.','Azul lê os selos no Livro dos Protocolos. Âmbar vê os selos nas lombadas.','A ordem é a dos números dos protocolos, do menor para o maior. Âmbar puxa os livros.'],
  floorB: ['Do alto se vê melhor.','Âmbar sobe a escada da galeria e ergue a lanterna: o caminho aparece no chão.','Âmbar descreve cada passo: em frente, esquerda ou direita. Também dá para marcar o ladrilho.'],
  floorA: ['O caminho mudou.','Azul sobe no púlpito e ergue a lanterna.','Azul guia cada passo de Âmbar. O caminho anterior não vale mais.'],
  piano:  ['Os pássaros do quadro estão pousados em fios.','Cada fio é uma nota. O mais baixo é Dó. Vocês enxergam pássaros diferentes.','Alternem, da esquerda para a direita. A melodia é Lá, Dó, Si, Mi, Lá, Sol, Fá, Mi.'],
  shadow: ['Olhem a parede, não a peça.','Âmbar inclina, Azul gira. Façam um de cada vez, bem devagar.','A sombra certa é uma chave. Quando ela começar a se formar, ajustem aos poucos.'],
  choice2:['Vocês sabem o que aconteceu com Tomás. Ela não.','Leiam o Protocolo 08, na sala de música.','Votem os dois na mesma resposta.'],
  bridge: ['A lente ao lado do abismo aceita uma lanterna.','Segure o botão de usar na lente e olhe para a ponte: o trecho que você olha fica firme por alguns segundos.','Quem atravessou usa a lente do outro lado para trazer o parceiro.'],
  shade:  ['Os arcos têm símbolos. Usem os nomes.','Quem vê a sombra diz em qual arco ela está. Os dois apontam a lanterna para lá.','Fiquem no centro, com as lanternas erguidas, e mirem juntos por dois segundos. São três vezes.'],
  scale:  ['Você não vê o peso das suas pedras. O outro vê.','São três pedras em cada prato.','Âmbar: Paciência, Ternura e Coragem. Azul: Perdão, Renúncia e Esperança.'],
  ritual: ['A runa aparece atrás de quem precisa tocá-la.','Só o outro consegue ver qual é. Falem o nome dela.','Cada um fica no seu círculo. Um diz “lua”, o outro toca a lua. Alternem até nove velas.'],
  choice3:['Lembrem do Protocolo 07.','Ele apagou a esposa da própria memória.','Votem os dois na mesma sentença.'],
  door9:  ['A porta esteve ali desde o começo.','Subam a escada do vestíbulo.','Os dois seguram o botão de usar na porta ao mesmo tempo.'],
  truth:  ['Por que o espelho do vestíbulo não mostrava vocês?','Cada um tem um espelho.','Âmbar usa o espelho da esquerda. Azul, o da direita.'],
  final:  ['Leiam o que cada pedestal oferece.','Quem encontrou as nove pétalas tem uma escolha a mais.','Fiquem os dois no mesmo pedestal e segurem o botão de usar.'],
  end:    ['Fim.','Fim.','Fim.'],
};
export const STONES = {
  A: [['Ternura',3],['Silêncio',8],['Paciência',2],['Coragem',4]],
  B: [['Mentira',7],['Perdão',1],['Esperança',5],['Renúncia',3]],
};
export const roman = n => ['','I','II','III','IV','V','VI','VII','VIII','IX'][n];
