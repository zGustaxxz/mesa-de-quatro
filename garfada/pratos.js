// Pratos ilustrados: a borda do prato é a nota (1 a 10), o miolo é o tipo de comida ou a foto.
// A ordem de TIPOS é o índice gravado em mapa/*-lugares.json (ver gerar-mapa.py).
const TIPOS = [
  ['pizza','Pizzaria'],['burger','Hambúrguer'],['japones','Japonês'],['massa','Italiano'],['carne','Churrasco e carnes'],['mar','Frutos do mar'],
  ['doce','Doces e sorvetes'],['padaria','Padaria'],['cafe','Café'],['sanduiche','Lanches'],['verde','Saudável e vegetariano'],['asiatico','Asiático'],
  ['arabe','Árabe'],['mexicano','Mexicano'],['frango','Frango'],['suco','Sucos'],['bar','Bar'],['pf','Restaurante']];
const PF = 17;
const PRATOS = (() => {
  const c = (x, y, r, f, m='') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${m}/>`;
  const p = (d, f, m='') => `<path d="${d}" fill="${f}" ${m}/>`;
  const l = (d, s, w, m='') => `<path d="${d}" fill="none" stroke="${s}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${m}/>`;
  const e = (x, y, a, b, f, g=0) => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${f}" transform="rotate(${g} ${x} ${y})"/>`;
  const folha = (x, y, g, f='#2f9455') => `<g transform="translate(${x} ${y}) rotate(${g})">${p('M0-6Q6-2 0 7Q-6-2 0-6','' + f)}${l('M0-4V5','#1e6b3b',.8)}</g>`;
  const maki = (x, y, m) => c(x, y+1.5, 11, '#0003') + c(x, y, 11, '#22312b') + c(x, y, 9, '#fffaf0') + c(x, y, 4.5, m);
  return {
    pizza: c(50,51,28,'#b8642a')+c(50,50,28,'#e09a4a')+c(50,50,24,'#ffd161')+[[41,40],[58,38],[64,53],[50,53],[37,57],[53,66]].map(a=>c(a[0],a[1]+.7,4.8,'#8f2116')+c(...a,4.8,'#d23a26')).join('')+l('M50 22V78M26 36L74 64M26 64L74 36','#c9842f',.9)+folha(45,47,40)+folha(60,62,-30),
    burger: p('M25 58h50v5q0 8-9 8H34q-9 0-9-8z','#d98b3f')+p('M23 53h54v6q0 3-3 3H26q-3 0-3-3z','#6b3420')+p('M27 50h46l-9 9-7-6z','#ffc23a')+p('M22 49q5-4 9 0t9 0 10 0 9 0 9 0 10 0v3q-28 5-56 0z','#58ab4b')+p('M25 47Q26 27 50 27T75 47z','#eda651')+p('M30 42Q33 31 48 30 35 35 34 43z','#fbc983')+[[43,35],[52,33],[60,37],[50,40],[66,42]].map(a=>e(...a,1.6,1,'#fff1cf',-20)).join(''),
    japones: maki(39,40,'#ff8a5c')+maki(62,43,'#ff8a5c')+maki(47,62,'#7cbf5a')+p('M62 60q8-3 11 3-3 6-10 4-4-4-1-7','#ffb9b0')+c(70,55,3.500,'#8cc152'),
    massa: c(50,50,26,'#f2b93f')+[24,19.500,15,10].map((r,i)=>`<circle cx="${50+i}" cy="50" r="${r}" fill="none" stroke="${i%2?'#d9942a':'#ffdc7c'}" stroke-width="2.200" stroke-dasharray="${r*1.7} 3"/>`).join('')+p('M38 44q4-10 15-8 13 0 11 12 1 12-13 12-15 0-13-16','#c9301f')+c(46,46,5,'#7d3420')+c(57,51,5,'#7d3420')+c(48,56,4.500,'#7d3420')+folha(55,41,50),
    carne: p('M28 45Q30 27 50 29 74 30 73 48 73 57 62 60 57 70 45 71 28 70 28 45','#f3cfae')+p('M32 46Q33 32 50 33 69 34 69 48 68 54 59 56 54 66 45 67 32 65 32 46','#8d3b25')+p('M36 47Q38 37 50 37 60 38 57 46 48 48 45 58 36 58 36 47','#b4533a')+l('M40 40l18 18M48 35l16 16M35 48l16 16','#4d1c12',1.8)+l('M68 63q-6 5-6 12M66 67l5 1M63 71l5 2','#3f8a4a',1.8),
    mar: p('M22 50Q34 32 58 42L72 32Q69 50 73 66L58 57Q34 68 22 50','#5fa3b8')+p('M22 50Q34 62 58 53L72 66 58 57Q34 68 22 50','#3f7f96')+c(32,48,2.600,'#fff')+c(32,48,1.300,'#17323c')+l('M42 43q4 7 0 14M49 43q4 7 0 13M55 44q3 5 0 11','#d3edf3',1.4)+c(62,70,8,'#f6c927')+c(62,70,6.200,'#fff2a0')+l('M62 64v12M56 70h12M58 66l8 8M66 66l-8 8','#f6c927',1),
    doce: p('M60 26l12-5 3 5-13 9z','#d99a4c')+c(40,44,13,'#ff9fb2')+c(60,45,13,'#fff0c9')+c(50,59,14,'#7a4128')+p('M36 37q5-6 11-2-6 0-8 5z','#ffd0d9')+p('M42 53q5-7 13-4-7 1-10 7z','#a4654a')+c(50,36,5,'#c9182b')+l('M50 31q2-7 8-8','#5b8f3a',1.500)+[[38,48],[58,50],[63,41],[53,62]].map((a,i)=>e(...a,2,.8,['#fff','#e0483a','#58ab4b','#ffd161'][i],i*40)).join(''),
    padaria: `<g transform="rotate(-32 50 50)">${e(50,52,29,14.500,'#a65c22')}${e(50,50,29,14,'#d98d3e')}${e(48,46,23,7,'#f0b566')}${[33,44,55,66].map(x=>l(`M${x-3} 57Q${x-1} 48 ${x+4} 41`,'#fbe0ae',3.400)).join('')}</g>`,
    cafe: l('M70 42q12-4 11 7-2 9-13 5','#f0dcd6',5)+c(50,52,24,'#0002')+c(50,50,24,'#fff')+c(50,50,24,'none','stroke="#ecd7d1" stroke-width="1.500"')+c(50,50,20,'#6d3b20')+p('M50 63Q33 50 40 41q6-5 10 2 4-7 10-2 7 9-10 22','#f7e3c4')+p('M50 56Q42 49 45 46q3-2 5 1 2-3 5-1 3 3-5 10','#c98f58'),
    sanduiche: `<g>${p('M26 66L48 28 52 66z','#c98a45')}${p('M29 64L47 33 50 64z','#f6d9a4')}${p('M54 70L74 34 77 70z','#c98a45')}${p('M56 68L72 40 74 68z','#f6d9a4')}</g>`+l('M31 61q5-5 9 0t9 0','#58ab4b',3)+l('M35 54h12','#e2402f',3)+l('M39 47h8','#ffc23a',3)+l('M58 65q4-5 8 0t7 0','#58ab4b',3)+l('M62 58h10','#e2402f',3)+l('M66 51h6','#ffc23a',3),
    verde: [[38,40,20],[52,34,80],[64,44,130],[62,60,200],[46,64,260],[34,55,310]].map(([x,y,g],i)=>`<g transform="translate(${x} ${y}) rotate(${g})">${p('M-13 0Q-8-12 3-10 15-8 13 2 10 12-2 11-12 10-13 0',i%2?'#6fbf55':'#439a48')}${l('M-9 1Q2-2 10 1','#c9ea9f',1.200)}</g>`).join('')+c(47,47,7,'#e2402f')+c(45,45,2.500,'#ff8a76')+c(59,53,7,'#d8f0b5')+c(59,53,7,'none','stroke="#3d8d43" stroke-width="1.800"')+c(42,58,5,'#e2402f')+p('M54 40l7-2 1 6-7 2z','#fffaf0'),
    asiatico: c(50,51,27,'#8e1c14')+c(50,50,27,'#c92c20')+c(50,50,23,'#e8a13c')+l('M31 50q6-7 12 0t12 0 13 0M32 57q6-7 12 0t12 0 11 0M33 43q6-7 12 0t12 0 11 0','#ffe6a3',3)+e(42,41,7.500,6,'#fff')+c(42,41,3.500,'#ffab2e')+c(60,42,3,'#58ab4b')+c(64,47,2,'#58ab4b')+l('M52 64L82 24M58 66L86 29','#5e2f1b',2.600),
    arabe: c(39,41,13,'#f4dfb0')+c(39,41,8,'#e5c17a')+c(39,41,3.500,'#a8731f')+[[62,42,0],[45,65,20],[66,62,-15]].map(([x,y,g])=>`<g transform="translate(${x} ${y}) rotate(${g})">${p('M0-13L13 10H-13z','#b8702d')}${p('M0-10L10 8H-10z','#e3a456')}${p('M0-5L6 6H-6z','#8a3a22')}</g>`).join('')+folha(52,49,30),
    mexicano: [[42,42,-18],[56,60,-18]].map(([x,y,g])=>`<g transform="translate(${x} ${y}) rotate(${g})">${p('M-20 6Q-18-14 2-14 20-13 20 6z','#e0a03a')}${p('M-17-3q4-8 8-3t8-5 8 4 8 4l1 5h-34z','#58ab4b')}${c(-7,-4,3.500,'#e2402f')}${c(5,-6,3.500,'#e2402f')}${p('M-20 8Q-16-7 1-7 18-6 20 8z','#ffcb61')}</g>`).join('')+p('M66 32a8 8 0 0 1 9 11z','#9ed05c'),
    frango: `<g transform="rotate(38 50 50)">${p('M46 60h8v14q5 0 4 5t-8 1q-7 4-8-1t4-5z','#fff3dd')}${p('M50 20q19 3 18 23-2 17-14 21h-8Q34 60 32 43 31 23 50 20','#a9561f')}${p('M50 22q15 3 14 20-3 14-12 17-12-3-15-17 0-17 13-20','#d8812f')}${p('M41 41q0-12 9-14-4 6-4 15z','#f5b768')}</g>`,
    suco: c(50,51,26,'#d96a00')+c(50,50,26,'#ff9d1c')+c(50,50,23,'#fff0cf')+[...Array(8)].map((_,i)=>`<path d="M0-3L7-18Q0-23-7-18z" fill="#ffac33" transform="translate(50 50) rotate(${i*45})"/>`).join('')+c(50,50,2.500,'#fff0cf'),
    bar: l('M63 43q12-2 12 11t-12 10','#f4e3d9',4.500)+p('M33 36h31v33q0 5-5 5H38q-5 0-5-5z','#f5a81c')+p('M36 40h5v29h-3q-2 0-2-2z','#ffd161')+l('M48 46v21M56 46v21','#d98910',2)+c(37,35,6.500,'#fffdf7')+c(47,31,8,'#fffdf7')+c(58,34,7,'#fffdf7')+p('M32 36h33v5q-3 4-6 0-4 6-8 0-5 5-9 0-5 4-10-1z','#fffdf7'),
    pf: p('M50 50L50 23A27 27 0 0 0 24 57z','#fffaf0')+[[40,36],[45,43],[33,47],[42,52],[35,40]].map(a=>e(...a,2,.9,'#e8dcc8',40)).join('')+p('M50 50L24 57A27 27 0 0 0 48 77z','#5b2a1c')+[[36,60],[42,66],[43,57],[35,67],[45,72]].map(a=>e(...a,2.600,1.700,'#824330',30)).join('')+p('M52 50q12-9 23 0 3 16-13 23-14 3-13-10z','#a34d30')+l('M56 55l10 12M63 51l8 10','#6b2a18',1.700)+p('M52 24q18 1 23 20-14 6-23 1z','#5cae4a')+c(65,40,4.500,'#e2402f')+p('M44 40q8-8 16-1 7 9-3 14-12 4-15-5-1-4 2-8','#fff')+c(51,46,5,'#ffb52e')
  };
})();
function prato(tipo, nota, foto) {
  const v = nota ? Math.max(0, Math.min(10, nota)) : 0, C = 2 * Math.PI * 46;
  const alt = TIPOS[tipo]?.[1] || 'Restaurante';
  return `<div class="prato"><svg viewBox="0 0 100 100" role="img" aria-label="${alt}${nota ? ', nota ' + fmt(nota) : ''}">
    <circle cx="50" cy="51.500" r="49" fill="#0002"/><circle cx="50" cy="50" r="49" fill="#fff"/><circle cx="50" cy="50" r="46" fill="none" stroke="#f3dbd6" stroke-width="5"/>
    ${v ? `<circle cx="50" cy="50" r="46" fill="none" stroke="#d4261c" stroke-width="5" stroke-dasharray="${C * v / 10} ${C}" transform="rotate(-90 50 50)"/>` : ''}
    <circle cx="50" cy="50" r="37" fill="#fdf4f1"/><circle cx="50" cy="50" r="33.500" fill="#fff"/>${foto ? '' : PRATOS[(TIPOS[tipo] || TIPOS[PF])[0]]}</svg>${foto ? `<img src="/_blob/${encodeURIComponent(foto)}" alt="" loading="lazy">` : ''}</div>`;
}
const GARFO = '<svg viewBox="0 0 16 100" aria-hidden="true"><path d="M2 2v24q0 8 4 9l-1.500 58q0 5 3.500 5t3.500-5L10 35q4-1 4-9V2h-2v21h-2.500V2h-3v21H4V2z" fill="#fff"/></svg>';
const FACA = '<svg viewBox="0 0 13 100" aria-hidden="true"><path d="M3 2q9 8 9 34 0 14-4 17l1 40q0 5-3 5t-3-5z" fill="#fff"/></svg>';
const fmt = n => n == null ? '–' : (Math.round(n * 10) / 10).toLocaleString('pt-BR');
