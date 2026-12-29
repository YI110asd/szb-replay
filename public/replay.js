'use strict';
const $=id=>document.getElementById(id), board=$('board'), keys=['first','second'];
let game,frames,index=0,timer,labels,actor,playing=false,busy=false;
const api=id=>'https://api.sv-ai-arena.dev/api/games/'+id+'/spectate';
const name=c=>db[c.cardId]?.[0]||c.name;
const pic=c=>{
 const info=db[c.cardId],h=(c.isEvolved||c.isSuperEvolved)&&info?.[2]||info?.[1];
 return h?(images[h]||'https://shadowverse-wb.com/uploads/card_image/chs/card/'+h+'.png'):'';
};
function scale(){
 let full=document.fullscreenElement;
 board.style.transform='scale('+Math.min($('wrap').clientWidth/1673,full?innerHeight/940:100)+')';
}
new ResizeObserver(scale).observe($('wrap'));document.onfullscreenchange=()=>{$('full').textContent=document.fullscreenElement?'退出全屏':'全屏';scale()};
function el(cls,x,y,w,h,text='',tag='div'){
 const n=document.createElement(tag);n.className=cls;n.style.cssText='left:'+x+'px;top:'+y+'px;width:'+w+'px;height:'+h+'px;line-height:'+h+'px';
 n.textContent=text;board.append(n);return n;
}

function handStats(c){
 const info=db[c.cardId], follower=c.type==='follower';
 const rows=[];
 function stat(label,base,change,value){
  const current=Number.isFinite(value)?value:null;
  rows.push({label,base,change,current,css:change>0?'gain':change<0?'loss':''});
 }
 const cost=c.cost??info?.[5];
 stat('费用',info?.[5],info?cost-info[5]:null,cost);
 if(follower){
  const atk=c.atkMod??0,def=c.defMod??0;
  stat('攻击',info?.[3],atk,info?info[3]+atk:null);
  stat('生命',info?.[4],def,info?info[4]+def:null);
 }
 return rows;
}
function appendText(parent,cls,value){
 const node=document.createElement('span');
 node.className=cls;node.textContent=value;parent.append(node);return node;
}
function showStats(rows){
 const box=$('breakdown');box.replaceChildren();box.hidden=!rows;
 if(!rows)return;
 for(const text of ['属性','基础','变化','当前'])appendText(box,'column',text);
 for(const {label,base,change,current,css} of rows){
  appendText(box,'',label);
  appendText(box,'',base??'—');
  appendText(box,css,change==null?'—':change>0?'+'+change:change);
  appendText(box,'value '+css,current??'—');
 }
}
function showHand(n,rows,visibleWidth){
 const [cost,atk,def]=rows;
 n.title+=' · '+rows.map(r=>r.label+' '+(r.current??'未知')).join(' · ');
 n.setAttribute('aria-label',n.title);
 if(cost.change||cost.base==null)appendText(n,'fee '+cost.css,cost.current??'?');
 if(!atk)return;
 const strip=appendText(n,'stats','');
 const pair=appendText(strip,'pair','');
 pair.style.width=visibleWidth+'px';
 pair.style.fontSize=Math.min(27,visibleWidth/((String(atk.current).length+String(def.current).length)*.63+.6))+'px';
 appendText(pair,'power '+atk.css,atk.current??'?');
 appendText(pair,'slash','/');
 appendText(pair,'health '+def.css,def.current??'?');
}
function card(c,x,y,w,hand,visibleWidth=w){
 let n=el(hand?'hand':'unit',x,y,w,hand?w*1.296:199,'','button');
 const img=new Image(),src=pic(c);n.title=name(c);n.setAttribute('aria-label',name(c));
 const a=document.createElement('div');a.className=hand?'':'art';n.append(a);
 img.onerror=()=>{a.textContent=name(c);a.style.cssText+=';background:#312439;line-height:1.3;padding:24px 4px;font-size:20px'};
 a.append(img);if(src)img.src=src;else img.onerror();
 function badge(cls,v){let t=document.createElement('div');t.className=cls;t.textContent=v;n.append(t)}
 const rows=hand?handStats(c):null;if(hand)showHand(n,rows,visibleWidth);
 if(!hand){
 if(c.type==='follower'){badge('atk',c.attack);badge('def',c.defense)}
 else if(c.countdown!=null||c.stackCount!=null)badge('def',c.countdown??c.stackCount);
 if(c.isSuperEvolved||c.isEvolved)a.style.borderColor=c.isSuperEvolved?'#e69bff':'#ffde70';
 if(c.keywords?.includes('突進')&&!c.actedThisTurn)a.style.boxShadow='0 0 18px #25ffb6';
 }
 n.onclick=()=>{pause();showStats(rows);$('large').src=src;$('large').alt=name(c);$('caption').textContent=name(c)+' · '+(hand?'原始卡面':c.type==='follower'?c.attack+' / '+c.defense:'护符');$('detail').showModal()};
 return n
}
function describe(f){
 let s=f.description||'';
 for(const [jp,cn] of labels)s=s.replaceAll(jp,cn);
 return s.replace('試合開始・初手ドロー','开局 · 抽取起始手牌').replace(/がマリガンで (\d+) 枚交換/,'换掉 $1 张手牌').replace('がターン終了','结束回合').replace('リーダー','主战者').replace(/^(.+?)で(.+)を攻撃/,'$1 攻击 $2').replace(/^(.+?)をプレイ/,'打出 $1').replace('エクストラPP使用','使用额外能量点').replace('をアクト',' · 启动').replace('を超進化',' · 超进化').replace('を進化',' · 进化').replace('対象：敵','目标为敌方').replace('モード','模式').replace('1枚を自分の手札に加える','加入手牌');
}
function drawRecent(){
 const feed=el('recent',17,269,304,352);
 feed.setAttribute('role','group');
 feed.setAttribute('aria-label','最近四条行动');
 for(let i=Math.max(0,index-3);i<=index;i++){
  const row=document.createElement('button');
  const side=['先攻','后攻'][actor[i]]||'开局';
  const text=describe(frames[i]).replace(/^(先攻|後攻|后攻)(?=结束回合|换掉)/,'');
  row.className='recentRow';
  row.dataset.step=i;
  row.title=side+' · '+text;
  row.setAttribute('aria-label','第 '+i+' 步，'+row.title);
  if(i===index)row.setAttribute('aria-current','step');
  const meta=appendText(row,'recentMeta','');
  appendText(meta,'who',side);
  appendText(meta,'stepNo',i);
  appendText(row,'actionText',text);
  row.onclick=()=>{if(i===index)$('history').click();else go(i)};
  feed.append(row);
 }
}
function draw(animate=false){
 const f=frames[index],flip=$('view').selectedIndex===2,turn=f.first.turnCount>f.second.turnCount?0:1;
 board.replaceChildren();
 for(let side=0;side<2;side++){
 const top=side===0,k=keys[flip?side:1-side],p=f[k],hand=f[k+'Hand']||[],visible=!top||!$('view').selectedIndex;
 if(typeof drawCrests==='function')drawCrests(p,top,animate?frames[index-1]?.[k]:null);
 el('hp',top?951:979,top?38:736,62,73,p.life);
 el('orb',top?694:707,top?102:672,45,46,p.ep);
 el('orb',top?921:916,top?102:672,45,46,p.sep);
 el('name',top?1400:33,top?86:882,top?230:300,43,p.agentName).style.fontSize=top?'25px':'21px';
 const counter=el('',top?1399:42,top?43:839,top?235:160,34);
 counter.style.background='#151722';counter.style.fontSize='22px';
 counter.textContent='手 '+p.handCount+'   库 '+p.deckCount+(top?'   墓 '+p.graveyardCount:'');
 if(!top)el('',42,797,205,40,'墓场   × '+p.graveyardCount).style.background='#591325';
 const pp=el('pp',1412,top?234:541,213,74);
 pp.style.lineHeight='38px';let t=document.createElement('span');t.textContent='能量点  ';pp.append(t,p.pp+' / '+p.maxPp,document.createElement('br'));
 for(let i=0;i<Math.min(10,p.maxPp);i++){let dot=document.createElement('i');if(i<p.pp)dot.className='on';pp.append(dot)}
 if(p.canUseExtraPp)el('lead',1440,top?171:642,164,40,'能量点 +1').style.fontSize='22px';
 const count=visible?hand.length:p.handCount,step=Math.min(top?95:110,(top?400:448)/Math.max(1,count-1));
 for(let j=0;j<count;j++){
 const x=(top?130:1050)+step*j;
 if(visible)card(hand[j],x,top?3:761,top?132:137,true,j===count-1?(top?132:137):step);
 else el('',x,9,115,157,'✧').style.cssText+=';border:6px double #daa664;border-radius:10px;background:radial-gradient(#514586,#151026);font-size:60px;color:#ffdc96';
 }
 for(const [j,c] of p.board.entries()){
 const n=card(c,746.5+(j-(p.board.length-1)/2)*194,top?200:411,180,false);
 n.dataset.seat=keys.indexOf(k);n.dataset.slot=j;
 if(animate&&!frames[index-1]?.[k].board.some(old=>old.cardId===c.cardId&&old.index===c.index&&old.isEvolved===c.isEvolved))n.animate([{opacity:0,transform:'scale(1.4)'},{opacity:1,transform:'none'}],{duration:300/rate()});
 }
 }
 el('lead',29,209,228,46,index<2?'起始换牌':(turn?'后攻':'先攻')+' · 第 '+f[keys[turn]].turnCount+' 回合').style.fontSize='23px';
 const phase=el('lead',1422,399,189,56,index<2?'换牌阶段':f.phase==='finished'?'对战结束':turn===Number(flip)?'我方回合':'对方回合');
 phase.style.cssText+=';background:radial-gradient(#225964,#0a2736);border-radius:40px;font-size:30px';
 if(f.phase==='finished')el('result',339,415,995,105,game.winnerSeat===0||game.winnerSeat===1?f[keys[game.winnerSeat]].agentName+'   获胜     '+f.first.life+'  :  '+f.second.life:'对局结束');
 $('step').textContent='行动 '+index+' / '+(frames.length-1);$('bar').value=index;
 drawRecent();
 $('prev').disabled=!index;$('next').disabled=index===frames.length-1;
}
function rate(){return parseFloat($('speed').value)}
let version=0;
function pause(){version++;playing=false;busy=false;clearTimeout(timer);board.getAnimations({subtree:true}).forEach(a=>a.cancel());$('play').textContent='▶ 播放'}
function go(i){pause();index=Math.min(frames.length-1,Math.max(0,+i));draw()}
async function forward(){
 if(busy||index>=frames.length-1)return;
 const v=version,f=frames[index+1],s=actor[index+1],m=f.description?.match(/^(.+?)で(.+)を攻撃/);
 busy=true;
 if(m&&keys[s]){
 const find=(seat,str)=>{
 let arr=frames[index][keys[seat]].board,slot=arr.findIndex(c=>str.startsWith(c.name)&&(!/\(\d+\/\d+\)/.test(str)||str.includes('('+c.attack+'/'+c.defense+')')));
 return board.querySelector('.unit[data-seat="'+seat+'"][data-slot="'+slot+'"]')};
 const from=find(s,m[1]),to=m[2]==='リーダー'?board.querySelectorAll('.hp')[s^Number($('view').selectedIndex===2)]:find(1-s,m[2]);
 if(from&&to){
 from.style.zIndex=19;
 let dx=to.offsetLeft+to.offsetWidth/2-from.offsetLeft-90,dy=to.offsetTop+to.offsetHeight/2-from.offsetTop-100;
 let motion=from.animate([{transform:'none'},{transform:'translate('+dx*.86+'px,'+dy*.86+'px) scale(1.1)',offset:.55},{transform:'none'}],{duration:460/rate(),easing:'ease-in-out'});
 to.animate([{filter:'none'},{filter:'brightness(3)'},{filter:'none'}],{delay:175/rate(),duration:230/rate()});
 try{await motion.finished}catch{return}finally{from.style.zIndex=''}
 }
 }
 if(v!==version)return;index++;busy=false;draw(true);
 if(index===frames.length-1)pause();else if(playing)timer=setTimeout(forward,1500/rate())
}
function toggle(){if(playing||busy)return pause();if(index===frames.length-1)go(0);playing=true;$('play').textContent='Ⅱ 暂停';forward()}
function install(d,i=0){
 const fs=d.replayFrames;
 if(!Array.isArray(fs)||!fs.length||!fs.every(f=>keys.every(k=>Array.isArray(f?.[k]?.board)&&Array.isArray(f[k+'Hand']??[])&&[...f[k].board,...(f[k+'Hand']||[])].every(c=>typeof c?.name==='string'))&&typeof f.description==='string'))throw Error('需要包含 replayFrames 的完整观战 JSON');
 game=d;frames=fs;let map=new Map();
 for(let f of fs)for(let k of keys)for(let c of [...f[k].board,...(f[k+'Hand']||[])])if(c.name)map.set(c.name,name(c));
 labels=[...map].sort((a,b)=>b[0].length-a[0].length);actor=fs.map((f,j)=>d.logs?.[j-1]?.seat);
 $('bar').max=fs.length-1;$('load').close();go(i)
}
$('play').onclick=toggle;$('prev').onclick=()=>go(index-1);$('next').onclick=()=>{pause();forward()};$('bar').oninput=e=>go(e.target.value);
$('view').onchange=()=>go(index);$('start').onclick=()=>go(0);$('end').onclick=()=>go(frames.length-1);
$('full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.querySelector('main').requestFullscreen();
$('history').onclick=()=>{pause();$('list').replaceChildren();frames.forEach((f,j)=>{let b=document.createElement('button');b.textContent=j+'  ·  '+describe(f);b.title=f.description;if(j===index)b.className='current';b.onclick=()=>{$('log').close();go(j)};$('list').append(b)});$('log').showModal();$('list').children[index].scrollIntoView({block:'center'})};
document.onkeydown=e=>{if(document.querySelector('dialog[open]')||['SELECT','INPUT'].includes(e.target.tagName))return;
 if(e.key==='Escape'&&document.fullscreenElement)document.exitFullscreen();if(e.code==='Space'){e.preventDefault();toggle()}if(e.key==='ArrowLeft')go(index-1);if(e.key==='ArrowRight')go(index+1)};
function gameID(){return $('url').value.trim().match(/^(?:https:\/\/sv-ai-arena\.dev\/games\/)?([\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12})(?:[/?#].*)?$/i)?.[1]}
$('url').oninput=()=>{$('raw').href=api(gameID()||demo.gameId)};
$('open').onclick=()=>{pause();$('error').textContent='';$('url').oninput();$('load').showModal()};
$('demo').onclick=()=>install(demo,22);
$('fetch').onclick=async()=>{
 let id=gameID();if(!id){$('error').textContent='请输入有效的 SV AiRENA 链接或 UUID';return}
 $('fetch').disabled=true;$('error').textContent='正在读取回放…';
 try{let d=demo;if(id!==demo.gameId){
 let r=await fetch(location.protocol==='file:'?api(id):'/replay/'+id,{signal:AbortSignal.timeout(18000)});if(!r.ok)throw Error('HTTP '+r.status);d=await r.json()}
 if($('load').open&&gameID()===id)install(d,Number($('url').value.match(/[?&]seq=(\d+)/)?.[1]||0))
 }catch(err){$('error').textContent=(err.message.startsWith('HTTP')?err.message+' · ':'')+'对局不存在、尚未公开或上游暂时不可用。请检查链接后重试，或导入观战 JSON。'}finally{$('fetch').disabled=false}
};
$('import').onclick=()=>$('file').click();$('file').onchange=async e=>{try{install(JSON.parse(await e.target.files[0].text()))}catch{$('error').textContent='文件格式错误，请选择完整观战 JSON'}e.target.value=''};
install(demo,22);
$('quick').onsubmit=e=>{
 e.preventDefault();if($('fetch').disabled)return;
 $('url').value=$('link').value.trim();$('open').click();$('fetch').click();
};
