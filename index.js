import { characters, this_chid, saveSettingsDebounced } from '../../../../script.js';
import { extension_settings } from '../../../extensions.js';
import { openWorldInfoEditor, world_names } from '../../../world-info.js';
import { executeSlashCommandsOnChatInput } from '../../../slash-commands.js';
const KEY='sea_salt_shortcuts';
const builtins={world:['角色世界书','fa-globe'],continue:['继续生成','fa-play'],regenerate:['重新生成','fa-rotate-right'],global:['世界书','fa-book-atlas'],persona:['人设管理','fa-user'],preset:['预设设置','fa-sliders']};
const icons=['fa-globe','fa-wand-magic-sparkles','fa-play','fa-rotate-right','fa-book','fa-bolt','fa-terminal','fa-star','fa-gear','fa-user','fa-sliders','fa-puzzle-piece'];
let cfg,root,dialog,picking=false;
const make=(tag,cls='',txt='')=>{const e=document.createElement(tag);e.className=cls;e.textContent=txt;return e};
const save=()=>saveSettingsDebounced();
const notice=(s)=>globalThis.toastr?.info(s)??console.info(s);
function btn(label,icon,fn){const b=make('button','ssc-btn');b.type='button';b.title=label;b.setAttribute('aria-label',label);if(icon)b.append(make('i','fa-solid '+icon));else b.textContent=label;b.onclick=fn;return b}
function click(sel){let e=document.querySelector(sel);if(!e)throw Error('未找到对应控件');if(e.disabled||e.getAttribute('aria-disabled')==='true')throw Error('当前控件不可用');e.click()}
function drawer(sel){const e=document.querySelector(sel);if(!e)throw Error('未找到对应界面');if(!e.classList.contains('openIcon'))e.click()}
async function run(a){try{if(a.kind==='builtin'){switch(a.id){case 'world':{const book=characters[this_chid]?.data?.extensions?.world;if(book&&world_names.includes(book))openWorldInfoEditor(book);else{drawer('#WIDrawerIcon');notice('当前角色没有可直接打开的主世界书')}break}case 'continue':click('#option_continue');break;case 'regenerate':click('#option_regenerate');break;case 'global':drawer('#WIDrawerIcon');break;case 'persona':drawer('#persona-management-button .drawer-icon');break;case 'preset':drawer('#leftNavDrawerIcon');break}}else if(a.kind==='selector')click(a.value);else if(a.kind==='command')await executeSlashCommandsOnChatInput(a.value); }catch(e){notice('快捷操作失败：'+e.message)}}
function label(a){return a.kind==='builtin'?builtins[a.id]?.[0]||a.id:a.name}
function icon(a){return a.kind==='builtin'?builtins[a.id]?.[1]:a.icon}
function viewport(){const v=window.visualViewport;return {top:v?.offsetTop||0,left:v?.offsetLeft||0,width:v?.width||innerWidth,height:v?.height||innerHeight}}
function place(){
 if(!root)return;
 const v=viewport(),h=root.offsetHeight,w=root.offsetWidth,pad=6;
 const y=Number.isFinite(Number(cfg.y))?Number(cfg.y):66;
 const center=v.top+v.height*y/100;
 const top=Math.max(v.top+pad,Math.min(center-h/2,v.top+v.height-h-pad));
 const left=cfg.side==='left'?v.left+pad:Math.max(v.left+pad,v.left+v.width-w-pad);
 root.style.setProperty('top',Math.round(top)+'px','important');
 root.style.setProperty('left',Math.round(left)+'px','important');
}
function render(){
 root.replaceChildren();root.dataset.side=cfg.side;root.dataset.open=String(cfg.open);
 const grip=btn('拖动或展开快捷栏',cfg.side==='right'?(cfg.open?'fa-chevron-right':'fa-chevron-left'):(cfg.open?'fa-chevron-left':'fa-chevron-right'),()=>{cfg.open=!cfg.open;save();render()});
 grip.classList.add('ssc-grip');
 if(cfg.open){const stack=make('div','ssc-stack');for(const a of cfg.actions){const b=btn(label(a),icon(a),()=>run(a));if(cfg.labels)b.append(make('small','',label(a)));stack.append(b)}stack.append(btn('管理快捷栏','fa-gear',settings));root.append(stack)}
 root.append(grip);
 let drag=null,suppress=false;
 grip.addEventListener('pointerdown',e=>{drag={y:e.clientY,start:Number(cfg.y)||66,moved:false};suppress=false;grip.setPointerCapture(e.pointerId)});
 grip.addEventListener('pointermove',e=>{if(!drag)return;if(Math.abs(e.clientY-drag.y)>5)drag.moved=true;if(drag.moved){cfg.y=Math.max(5,Math.min(95,drag.start+(e.clientY-drag.y)/viewport().height*100));place()}});
 grip.addEventListener('pointerup',()=>{if(drag?.moved){suppress=true;save()}drag=null});
 grip.addEventListener('pointercancel',()=>{drag=null;save()});
 grip.addEventListener('click',e=>{if(suppress){e.stopImmediatePropagation();e.preventDefault();suppress=false}},{capture:true});
 place();requestAnimationFrame(place);
}
function close(){const d=dialog;dialog=null;d?.close();d?.remove()}
function settings(){close();dialog=make('dialog','ssc-dialog');document.body.append(dialog);const head=make('div','ssc-head');head.append(make('strong','','海盐快捷栏'),btn('关闭','fa-xmark',close));dialog.append(head);const opts=make('div','ssc-row');for(const side of ['left','right'])opts.append(btn((side==='left'?'左侧':'右侧')+(cfg.side===side?' ✓':''),null,()=>{cfg.side=side;save();render();settings()}));opts.append(btn(cfg.labels?'隐藏文字':'显示文字',null,()=>{cfg.labels=!cfg.labels;save();render();settings()}));dialog.append(opts);for(let i=0;i<cfg.actions.length;i++){const a=cfg.actions[i],r=make('div','ssc-row');r.append(make('span','ssc-name',label(a)),btn('上移','fa-arrow-up',()=>move(i,-1)),btn('下移','fa-arrow-down',()=>move(i,1)),btn('移除','fa-xmark',()=>{cfg.actions.splice(i,1);save();render();settings()}));dialog.append(r)}dialog.append(make('h4','','添加内置功能'));const grid=make('div','ssc-row');for(const [id,[name,ic]] of Object.entries(builtins))if(!cfg.actions.some(a=>a.kind==='builtin'&&a.id===id))grid.append(btn(name,null,()=>{cfg.actions.push({kind:'builtin',id});save();render();settings()}));dialog.append(grid);dialog.append(make('h4','','自定义快捷功能'));const row=make('div','ssc-row');row.append(btn('从界面拾取',null,startPick),btn('斜杠指令',null,()=>editCustom('command','')),btn('CSS 控件',null,()=>editCustom('selector','')));dialog.append(row);const d=dialog;d.addEventListener('close',()=>{d.remove();if(dialog===d)dialog=null},{once:true});d.showModal()}
function move(i,d){const j=i+d;if(j<0||j>=cfg.actions.length)return;[cfg.actions[i],cfg.actions[j]]=[cfg.actions[j],cfg.actions[i]];save();render();settings()}
function editCustom(kind,value){close();const d=make('dialog','ssc-dialog');dialog=d;document.body.append(d);d.append(make('strong','','添加快捷功能'));const name=make('input','text_pole');name.placeholder='显示名称';const target=make('textarea','text_pole');target.placeholder=kind==='command'?'例如 /continue':'控件 CSS 选择器';target.value=value;const select=make('select','text_pole');for(const ic of icons){const o=make('option','',ic.replace('fa-',''));o.value=ic;select.append(o)}select.value=kind==='command'?'fa-terminal':'fa-wand-magic-sparkles';d.append(name,target,select);const r=make('div','ssc-row');r.append(btn('取消',null,settings),btn('保存',null,()=>{if(!name.value.trim()||!target.value.trim())return notice('请填写名称和目标');if(kind==='selector'){try{document.querySelector(target.value)}catch(e){return notice('选择器格式错误')}}cfg.actions.push({kind,name:name.value.trim(),value:target.value.trim(),icon:select.value});save();render();settings()}));d.append(r);d.addEventListener('close',()=>{d.remove();if(dialog===d)dialog=null},{once:true});d.showModal()}
function selectorFor(e){if(e.id)return '#'+CSS.escape(e.id);for(const attr of ['data-testid','name','data-i18n','title','aria-label']){const v=e.getAttribute(attr);if(v){const q=e.tagName.toLowerCase()+'['+attr+'="'+CSS.escape(v)+'"]';if(document.querySelectorAll(q).length===1)return q}}let parts=[];while(e&&e!==document.body){if(e.id){parts.unshift('#'+CSS.escape(e.id));return parts.join(' > ')}const tag=e.tagName.toLowerCase();const siblings=[...e.parentElement.children].filter(x=>x.tagName===e.tagName);parts.unshift(tag+(siblings.length>1?':nth-of-type('+(siblings.indexOf(e)+1)+')':''));e=e.parentElement}return 'body > '+parts.join(' > ')}
function startPick(){close();if(picking)return;picking=true;const banner=make('div','ssc-pick-banner','先打开目标界面，再按“开始拾取”');const start=btn('开始拾取',null,()=>{banner.firstChild.textContent='点击目标控件（不会执行）';start.remove();document.addEventListener('click',capture,true)});const cancel=btn('取消',null,finish);banner.append(start,cancel);document.body.append(banner);function finish(){picking=false;banner.remove();document.removeEventListener('click',capture,true);document.removeEventListener('keydown',escape,true)}function escape(e){if(e.key==='Escape')finish()}function capture(e){if(banner.contains(e.target))return;const t=e.target.closest('button,input,select,a,label,[role="button"],[role="switch"],.menu_button,[id]');if(!t||root.contains(t))return;e.preventDefault();e.stopImmediatePropagation();const target=t.tagName==='LABEL'&&t.control?t.control:t;const q=selectorFor(target);finish();editCustom('selector',q)}document.addEventListener('keydown',escape,true)}
jQuery(()=>{if(document.getElementById('ssc-root'))return;cfg=extension_settings[KEY]??={side:'right',y:66,open:false,labels:false,actions:['world','continue','regenerate'].map(id=>({kind:'builtin',id}))};if(!Array.isArray(cfg.actions))cfg.actions=[];root=make('aside','ssc-root');root.id='ssc-root';document.body.append(root);render();window.addEventListener('resize',place);window.visualViewport?.addEventListener('resize',place);window.visualViewport?.addEventListener('scroll',place);if(window.ResizeObserver)new ResizeObserver(place).observe(root)});
