// FB-1072 + FB-1159: B defaults everywhere; A remains a choice, independent of the former host gate.
const host=DEV_HOST,save={...Variant.v},out=[];Game.startPlayground(9);__run(.4);
try {for(const [dev,pick,want] of [[true,null,'B'],[true,'A','A'],[false,'B','B'],[false,null,'B'],[false,'A','A'],[true,null,'B']]){
 DEV_HOST=dev;if(pick)Variant.v.sheetShade=pick;else delete Variant.v.sheetShade;
 if(Variant.get('sheetShade')!==want)throw Error('incorrect shading default');
 for(const hero of ['clyde','vee']){Variant.rebuild(hero);Player.setHero(hero,true);__run(.1);Game.draw(0);const white=Player.fig.mHead.fragmentShader.includes('q / max(fwidth(q)');if(white!==(want==='B'))throw Error('material differs from effective option');}
 out.push({dev,pick,effective:Variant.get('sheetShade'),materialsBothHeroes:true});
}}finally{DEV_HOST=host;Variant.v=save;Variant.rebuild('vee');Variant.rebuild('clyde');}
return {cases:out,errs:__errs.slice(0,3)};
