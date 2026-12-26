// Textos e tabelas do jogo.
export const STEPS = ['luz', 'pront', 'gavetas', 'valv', 'capela', 'cald', 'vigilia', 'final', 'fim'];
export const ROLE = { A: 'Lanterna', B: 'Câmera' };
export const COR = { A: 0xffd9a0, B: 0x9fe8b0 };
export const NOMES = ['Amélia', 'Benedito', 'Conceição', 'Dirceu', 'Eurídice', 'Firmino', 'Generosa', 'Hilário', 'Iracema', 'Jurandir', 'Lindalva', 'Nestor', 'Odete'];
export const ALAS = ['LAVANDERIA', 'COZINHA', 'ENFERMARIA', 'NECROTÉRIO', 'CAPELA', 'CALDEIRA'];
export const POSES = ['de braços abertos', 'com as mãos no rosto', 'com um braço erguido', 'de joelhos'];
export const POSE_N = ['Abrir os braços', 'Cobrir o rosto', 'Erguer um braço', 'Ajoelhar'];
export const GOALS = {
  luz: ['Religar a energia', 'O quadro de luz fica na recepção. Só três chaves ligam o corredor.'],
  pront: ['Achar os três prontuários', 'Um assiste às câmeras na segurança. O outro entra na enfermaria.'],
  gavetas: ['Abrir as três gavetas certas', 'No necrotério, na ordem em que eles dormiram.'],
  valv: ['Girar as duas válvulas', 'Uma em cada ponta do corredor. Ela só anda quando ninguém olha.'],
  capela: ['Reconhecer o seu parceiro', 'Atrás do vidro há três. Só um é ele.'],
  cald: ['Atravessar a caldeira', 'Ele é cego e escuta tudo. Andem devagar até o alçapão.'],
  vigilia: ['Ficar acordados', 'No centro da Ala 13, de costas um para o outro, até a décima terceira badalada.'],
  final: ['Sair', 'Decidam juntos. Os dois precisam agir ao mesmo tempo.'],
  fim: ['', ''],
};
export const HINTS = {
  luz: ['A lanterna lê as etiquetas do quadro. A câmera erguida lê o que está escrito na parede em frente.', 'Quem está com a câmera dita três nomes. Quem está com a lanterna baixa as chaves nessa ordem.', 'A ordem importa. Errou uma, tudo desarma e começa de novo.'],
  pront: ['Sente na cadeira da segurança. As câmeras mostram quem está deitado em leitos que parecem vazios.', 'Quem vê os deitados dita o número do leito. Quem está lá dentro pega a ficha no pé da cama.', 'Se ouvir ela cantar perto, apague a lanterna e não se mexa. O alto-falante atrai ela para longe.'],
  gavetas: ['As fichas têm três nomes. A lanterna lê os nomes nas gavetas. A câmera lê a hora em que cada um dormiu.', 'Achem as gavetas dos três nomes e abram da hora mais cedo para a mais tarde.', 'Gaveta errada fecha as outras. Confiram o número antes de puxar.'],
  valv: ['Enquanto um gira, o outro não tira os olhos dela.', 'Se ela chegar perto, olhem os dois ao mesmo tempo. Ela não aguenta dois olhares e volta para o começo.', 'Quando a luz falhar, ninguém está olhando. Virem para ela antes disso.'],
  capela: ['Um faz uma pose no genuflexório. O outro aponta quem está fazendo a mesma pose.', 'Perguntem um ao outro. O rádio também mente: a mensagem dela sempre marca 03:33.', 'Não tenham pressa. Só aponte quando ouvir a resposta da voz de verdade.'],
  cald: ['Devagar não faz barulho. Andar chama. Correr é o fim.', 'A batida num cano sai do outro lado da sala e leva ele para lá. Cada um só enxerga metade dos cacos no chão: avisem.', 'O alçapão range. Atraiam ele para longe antes, e puxem os dois juntos.'],
  vigilia: ['Fiquem no círculo do chão, cada um olhando para um lado.', 'Quem é visto para. Varram a sala com o olhar, sem pressa e sem parar.', 'Digam em voz alta de que lado vem o mais próximo.'],
  final: ['Duas camas, uma cadeira, uma porta. Cada par de escolhas é um final.', 'Os dois na cama: acordar. Um na cadeira e outro na porta: alguém fica olhando. Os dois na porta: correr.', 'Com as seis fitas, o microfone chama os treze pelo nome.'],
};
export const DOCS = {
  aviso: { t: 'Aviso à equipe', x: 'Quem ficar de plantão à noite não deve apagar as luzes do corredor.\n\nSe a energia cair, religue no quadro da recepção *na ordem escrita na parede em frente*.\n\nNão corra. Não chame ninguém pelo nome.' },
  ronda: { t: 'Caderno de ronda', x: 'Odete nunca saiu do plantão.\n\nEla cantarola. Se a música estiver longe, ande. Se estiver perto, *apague a luz e não se mexa*. Ela passa.\n\nNa enfermaria ninguém enxerga Odete. *Só as câmeras enxergam.*' },
  tabela: { t: 'Livro do necrotério', x: 'Três gavetas, e só três. Primeiro quem dormiu mais cedo.\n\nO nome está na etiqueta, desbotado. A hora foi escrita com *tinta que só a câmera vê*.\n\nNão abra as outras. Elas não estão vazias.' },
  corredor: { t: 'Bilhete preso na parede', x: 'ela só anda no escuro ou nas costas da gente\n\num de nós olha, o outro gira\n\n*se os dois olharem juntos ela vai embora*\n\nnão pisquem quando a luz falhar' },
  missal: { t: 'Página arrancada', x: 'Ela aprendeu a voz da minha irmã. Depois aprendeu a minha.\n\nPelo vidro, peça um gesto. *Pergunte a ele qual é.* Ela sempre erra o gesto.\n\nE não confie no rádio. O relógio dela parou às *03:33*.' },
  caldeira: { t: 'Quadro de manutenção', x: 'O leito nove desceu e não subiu mais. Costuraram os olhos dele, então ele aprendeu a ouvir.\n\nDevagar ele não escuta. *Bata no cano* e ele corre para o cano.\n\nO alçapão precisa de duas pessoas.' },
};
export const FITAS = [
  { t: 'Fita 1. Doutor Valença', x: 'Fita um. Doze de março de mil novecentos e setenta e quatro. Treze pacientes, todos insones. Vou mantê-los dormindo por trinta e três noites. Ninguém acorda antes do fim. A enfermeira Odete fica com a vigília.' },
  { t: 'Fita 2. Odete, noite nove', x: 'Eles começaram a falar dormindo. Os treze juntos, a mesma frase. Eu anotei: ela está no fim do corredor. Doutor, esse corredor não tem fim.' },
  { t: 'Fita 3. Doutor Valença, noite dezessete', x: 'Os treze sonham com a mesma mulher. A cada noite ela está uma porta mais perto. Só para quando alguém olha para ela. Curioso. Amanhã vou acordar um deles no meio do sonho.' },
  { t: 'Fita 4. Odete', x: 'O doutor acordou o leito cinco. Ele abriu os olhos, e não era ele. Agora fala pelo rádio com a voz de quem a gente ama. Não acreditem no rádio. O relógio dela está sempre parado. Três e trinta e três.' },
  { t: 'Fita 5. Odete, noite trinta', x: 'Eu não durmo há onze dias. Se eu fecho os olhos, ela anda. Hoje apaguei a luz e fiquei parada. Ela passou por mim. Cheirou o meu cabelo. Se você não se mexe, ela não tem certeza.' },
  { t: 'Fita 6. Sem identificação', x: 'Somos treze. Ninguém lembra do nosso nome, só do número do leito. Se alguém disser os nomes, os treze, em voz alta, a gente acorda.' },
];
export const FINAIS = [
  { t: 'Despertar', x: ['Vocês deitam. O lençol ainda está quente.', 'Alguém fecha os olhos de vocês com a mão.', 'Quando abrem, é manhã, e há uma ambulância na porta.', 'O enfermeiro conta os leitos ocupados. Onze.', 'Ontem eram treze.'] },
  { t: 'Vigília', x: ['Um de vocês senta na cadeira de Odete e olha para o fim do corredor.', 'O outro corre, e a porta abre.', 'Lá fora é dia. Lá dentro, ninguém pode piscar.', 'Todo mês chega um cartão no hospital, sem remetente.', '“Aguenta mais um pouco.”'] },
  { t: 'Carona', x: ['Vocês correm e não olham para trás. A porta cede.', 'O carro pega de primeira. A estrada está vazia.', 'Só na cidade um de vocês ajeita o retrovisor.', 'No banco de trás, alguém cantarola.'] },
  { t: 'Treze nomes', x: ['Amélia. Benedito. Conceição. Dirceu.', 'Eurídice. Firmino. Generosa. Hilário.', 'Iracema. Jurandir. Lindalva. Nestor.', 'E Odete, que ninguém nunca contou como paciente.', 'Treze pessoas respiram fundo, e a luz do corredor fica acesa.'] },
];
export const QUICK = { // frases da etapa, para quem não está em chamada
  luz: r => r === 'B' ? ALAS : ['O que está escrito aí?', 'E a próxima?', 'Desarmou'], pront: r => r === 'B' ? ['Para! Apaga a luz', 'Pode ir', 'Ela está longe', ...Array.from({ length: 12 }, (_, i) => 'Leito ' + (i + 1))] : ['Qual leito?', 'Ela está perto?', 'Chama ela para longe', 'Peguei'],
  gavetas: () => ['Qual a hora?', 'Qual o nome?', ...Array.from({ length: 9 }, (_, i) => 'Gaveta ' + (i + 1))], valv: () => ['Olha para ela', 'Estou olhando, gira', 'Vira! Os dois', 'Terminei aqui'], capela: () => ['Qual é a sua pose?', ...POSES.map(p => 'Estou ' + p)], cald: () => ['Devagar', 'Tem caco aí', 'Vou bater no cano', 'Para', 'Estou no alçapão', 'Puxa agora'],
  vigilia: () => ['Costas com costas', 'Cuida desse lado', 'Atrás de você', 'Está perto'], final: () => ['Cama', 'Eu fico olhando', 'Vamos correr', 'O microfone', 'No três'], fim: () => [],
};
