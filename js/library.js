let poems = [], activeFilter = "all", libraryScroll = 0;
const grid=document.getElementById("poem-grid"), detail=document.getElementById("poem-detail"), search=document.getElementById("search"), count=document.getElementById("result-count");
const colors={"Từ vựng":"lexical","Ngữ nghĩa":"semantic","Cú pháp":"syntax","Ngữ âm":"phonetic"};
const palette={"Từ vựng":"#805126","Ngữ nghĩa":"#a43f43","Cú pháp":"#38644d","Ngữ âm":"#355f89"};
const esc=v=>String(v??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;");
const norm=v=>String(v??"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/đ/g,"d");
const chip=(a)=>'<button type="button" class="filter '+colors[a.category]+'" data-note="'+a.id+'" style="font-size:12px;margin:3px;white-space:normal">'+esc(a.device)+'</button>';
function fallback(img){img.addEventListener("error",()=>{if(!img.dataset.fallback){img.dataset.fallback="1";img.src="images/hero.png"}else img.hidden=true})}
async function loadPoems(){try{const r=await fetch("data/poems.json?v=5", {cache:"no-store"});if(!r.ok)throw Error(r.status);poems=await r.json();renderPoems()}catch(e){grid.innerHTML='<div class="status">Chưa tải được ngữ liệu thơ. Vui lòng thử lại sau.</div>';console.error(e)}}
function renderPoems(){
 const key=norm(search.value.trim());
 const filtered=poems.filter(p=>(norm(p.title).includes(key)||p.annotations.some(a=>norm(a.device).includes(key)))&&(activeFilter==="all"||p.annotations.some(a=>a.category===activeFilter)));
 count.textContent='Hiển thị '+filtered.length+'/'+poems.length+' bài thơ';
 detail.hidden=true;detail.style.display="none";grid.hidden=false;grid.style.display="grid";grid.replaceChildren();
 if(!filtered.length){grid.innerHTML='<div class="status">Không tìm thấy bài thơ phù hợp.</div>';return}
 for(const p of filtered){const card=document.createElement("article");card.className="poem-card";card.style.cursor="pointer";
 card.innerHTML='<img src="'+esc(p.image)+'" alt="'+esc(p.title)+'" loading="lazy"><div class="poem-content"><small class="eyebrow">THƠ NÔM</small><h2>'+esc(p.title)+'</h2><p class="poem-text">'+esc(p.lines.slice(0,2).join("\n"))+'</p><p style="font-size:12px;color:#857766">Trang '+p.page+' · '+p.lineCount+' dòng thơ · '+p.annotations.length+' mục dẫn chứng</p><button class="filter lexical">Đọc và khám phá →</button></div>';
 fallback(card.querySelector("img"));card.addEventListener("click",()=>showPoem(p));grid.append(card)}
}
function lineHTML(line,notes){
 const hits=[];
 for(const a of notes){
  const parts=a.text.replace(/\(d\.[^)]+\)/g,"").split(/[\/;\n]|\s-\s/).map(t=>t.trim()).filter(Boolean);
  for(const part of parts){const start=line.toLocaleLowerCase("vi").indexOf(part.toLocaleLowerCase("vi"));if(start>=0)hits.push({start,end:start+part.length,a})}
 }
 const bounds=[...new Set([0,line.length,...hits.flatMap(h=>[h.start,h.end])])].sort((a,b)=>a-b);
 return bounds.slice(0,-1).map((start,i)=>{const end=bounds[i+1], group=hits.filter(h=>h.start<=start&&h.end>=end);const txt=esc(line.slice(start,end));if(!group.length)return txt;const ids=[...new Set(group.map(h=>h.a.id))];return '<button type="button" data-notes="'+ids.join(",")+'" style="font:inherit;border:0;background:transparent;padding:0;color:'+palette[group[0].a.category]+';text-decoration:underline;text-decoration-style:'+ (ids.length>1?'double':'solid')+';cursor:pointer">'+txt+'</button>'}).join("");
}
function deepHTML(a){
 const d=a.deepAnalysis;
 if(!d||!d.text)return '<p style="font-size:12px;color:#6b5d4b">Chú giải chuyên sâu đang được bổ sung.</p>';
 return '<details style="margin:14px 0;padding:12px 14px;background:#fffaf0;border:1px solid #d8c9ad;border-radius:8px;color:#30271e"><summary style="cursor:pointer;font-weight:700;color:#344f40">Xem phân tích chuyên sâu</summary><p style="margin:12px 0 8px;line-height:1.75">'+esc(d.text)+'</p><p style="font-size:12px;color:#655844;margin-bottom:0">'+(d.section?'Đối chiếu tiểu luận: mục '+esc(d.section)+'. ':'Chú giải bổ sung cho học liệu. ')+esc(d.source||'')+'</p></details>';
}
function showPoem(p){
 libraryScroll=window.scrollY;grid.hidden=true;grid.style.display="none";detail.hidden=false;detail.style.display="block";const annotations=p.annotations;
 detail.innerHTML='<button id="back" class="filter lexical">← Trở về thư viện</button><article class="poem-card" style="max-width:850px;margin:24px auto"><img style="aspect-ratio:16/9;max-height:360px;object-fit:cover" src="'+esc(p.image)+'" alt="'+esc(p.title)+'"><div class="poem-content" style="padding:clamp(16px,4vw,32px)"><div class="eyebrow">THƠ NÔM HỒ XUÂN HƯƠNG</div><h2 style="font-size:32px">'+esc(p.title)+'</h2><p style="color:#857766;font-size:13px">Trang '+p.page+' · '+p.lineCount+' dòng thơ</p><p style="font-size:13px">'+Object.entries(palette).map(([k,v])=>'<span style="color:'+v+';margin-right:12px">● '+k+'</span>').join("")+'</p><div class="poem-text" style="font-size:18px">'+p.lines.map((line,i)=>{const ns=annotations.filter(a=>a.lines.includes(i+1));return '<div style="margin-bottom:12px"><div style="white-space:normal"><small style="color:#857766;margin-right:8px">'+(i+1)+'</small>'+lineHTML(line,ns)+'</div><div style="line-height:1.3">'+ns.map(chip).join("")+'</div></div>'}).join("")+'</div><hr style="border:0;border-top:1px solid #d9cbb6;margin:24px 0"><h3>Chú giải tu từ</h3><div id="annotation-panel" class="annotation-card" aria-live="polite">Chọn từ ngữ hoặc tên hiện tượng trên từng dòng thơ để xem dẫn chứng và chú giải.</div><h3 style="margin-top:24px">Tất cả hiện tượng trong bài ('+annotations.length+')</h3><div>'+annotations.map(chip).join("")+'</div><p style="font-size:12px;color:#857766">Nguồn ngữ liệu: Lữ Huy Nguyên (2005), Hồ Xuân Hương: Thơ và đời. Phân loại theo Đinh Trọng Lạc (1994). Dữ liệu chú giải được cập nhật theo bảng khảo sát chính thức.</p></div></article>';
 fallback(detail.querySelector("img"));detail.querySelector("#back").addEventListener("click",()=>{renderPoems();window.scrollTo({top:libraryScroll,behavior:"instant"})});
 function open(ids){const panel=detail.querySelector("#annotation-panel");panel.innerHTML=annotations.filter(a=>ids.includes(a.id)).map(a=>'<section style="margin:12px 0;padding:12px;border-left:4px solid '+palette[a.category]+'"><strong>'+esc(a.device)+'</strong><p style="font-size:13px;color:'+palette[a.category]+'">'+esc(a.category)+' · '+esc(a.classification)+' · Dòng '+a.lines.join(", ")+'</p><blockquote style="white-space:pre-line;margin:8px 0;font-style:italic">'+esc(a.quote)+'</blockquote><p><b>Nhận diện:</b> '+esc(a.text).replace(/\n/g,"; ")+'</p>'+(a.analysis?'<p><b>Giá trị biểu đạt:</b> '+esc(a.analysis)+'</p>':'<p style="font-size:13px;color:#857766">Phần lí giải giá trị biểu đạt sẽ được bổ sung.</p>')+deepHTML(a)+'<p style="font-size:12px">Cơ sở phân loại: Đinh Trọng Lạc (1994), tr. '+esc(a.reference)+' · '+a.count+' lượt ghi nhận</p></section>').join("");panel.scrollIntoView({behavior:"instant",block:"nearest"})}
 detail.querySelectorAll("[data-note],[data-notes]").forEach(b=>b.addEventListener("click",()=>open((b.dataset.notes||b.dataset.note).split(",").map(Number))));
 detail.scrollIntoView({behavior:"instant",block:"start"});
}
search.addEventListener("input",renderPoems);
document.querySelectorAll("#filters .filter").forEach(b=>b.addEventListener("click",()=>{document.querySelectorAll("#filters .filter").forEach(x=>x.classList.remove("active"));b.classList.add("active");activeFilter=b.dataset.filter;renderPoems()}));
loadPoems();
