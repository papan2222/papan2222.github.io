let c=screenGame.getContext('2d'), {sin,cos,floor,round,random,hypot,PI}=Math
let W,H,unit,scene,seed=7
const rnd=()=> (seed=seed*16807%2147483647)/2147483647
function rect(x,y,w,h,col){c.fillStyle=col;c.fillRect(round(x),round(y),round(w),round(h))}
function oval(x,y,w,h,col){
 for(let j=-h;j<=h;j++){
 let i=round(w*Math.sqrt(1-j*j/(h+.4)**2))
 rect(x-i,y+j,i*2+1,1,col)}
}
const ink='#211f32',cream='#fff1cb'
function ball(x,y,w,h,col,shade){
 oval(x,y,w,h,ink);oval(x,y,w-1,h-1,shade);oval(x,y-1,w-1,h-2,col)
}
const sprig=bake(16,21,()=>{
 const colors={x:ink,g:'#389748',l:'#99dc39',y:'#eeff88'}
 ;[
 '...x..........xx',
 '...xx.......xygx',
 '...xlx....xyllgx',
 '...xylx..xyllgx',
 '...xylgxxllggx',
 '...xllgxlgxxx',
 '....xlgxgx',
 '.....xxlyxxxxx',
 '......xgxgyyllxx',
 '.....xyx.xggllgx',
 '.....xlx..xxgggx',
 '....xylx....xxxx',
 '....xlx',
 '...xylx',
 '...xygx',
 '..xylx',
 '..xlgx',
 '.xylx',
 '.xlgx',
 'xylx',
 'xxx'
 ].forEach((row,y)=>[...row].forEach((v,x)=>{if(colors[v])rect(x,y,1,1,colors[v])}))
})
function panda(step,t){
 let f=round(step*2)
 for(let i of [-1,1])ball(i*6,11+i*f,4,3,'#40384b',ink)
 c.save();c.translate(0,-round(Math.abs(step)*2))
 ball(0,5,11,8,cream,'#dcae92')
 for(let i of [-1,1])ball(i*10,5-i*f,3,5,'#393348',ink)
 for(let i of [-1,1])ball(i*9,-11,5,5,'#40384a',ink)
 ball(0,-5,13,10,cream,'#e7b994')
 oval(-2,-11,6,2,'#fffbe4')
 for(let i of [-1,1]){
 oval(i*6,-5,4,3,ink);oval(i*7,-4,3,3,ink)
 rect(i*6-2,-5,4,1,'#918296')
 if(t%4>.18)rect(i*6-1,-4,2,1,'#fff9d8')
 rect(i*10-1,-1,3,1,'#fa9280')}
 rect(-1,-3,3,1,ink);rect(0,-2,1,1,ink);rect(-1,-1,3,1,ink)
 c.drawImage(sprig,9,-10-f)
 ball(11,6-f,3,3,'#40384b',ink)
 c.restore()
}
function critter(k,t){
 const [a,b]=[['#ff755a','#b63350'],['#bd90fa','#724797'],['#ffbc47','#d26632'],['#b48666','#724959'],['#cea574','#86594c'],['#e84454','#811d45']][k]
 let wave=round(2*sin(t*9))
 for(let i of [-1,1]){
 if(k===1||k===5)for(let j=0;j<9;j++)rect(i*(6+j),-5-j*.5+wave,2,8-j%4,b)
 if(k>=2)ball(i*6,-5,3,4,a,b)
 oval(i*4,6+i*wave,3,2,ink)}
 ball(0,0,8,7,a,b)
 if(k===0){oval(-2,-5,3,1,'#ffc294');oval(2,-8,3,1,'#b4de55')}
 if(k===4)oval(0,0,6,4,cream)
 for(let i of [-1,1]){
 if(k===4)oval(i*4,0,2,2,b)
 rect(i*4-1,-1,2,3,ink);rect(i*4-1,-1,1,1,'white')
 if(k<3||k===5)rect(i*3-1,-2,3,1,ink)
 if(k===5)oval(i*4,-8,1,4,'#ffe36f')}
 oval(0,2,k===3?2:1,k===3?2:1,ink)
}
function bamboo(x,y,h,s,dark){
 c.save();c.translate(round(x),round(y));c.scale(s,s)
 let a=dark?'#103038':'#226048',b=dark?'#24504a':'#519355'
 for(let i=0;i<h;i+=28){
 rect(-4,-i-28,9,28,a);rect(-2,-i-27,3,25,b);rect(-5,-i-2,11,2,b)
 for(let j=0;j<6;j++){
 let dir=j%2?1:-1
 for(let m=0;m<16;m++)rect(dir*(3+m),-i-2-m*(j*.26)+m*m*.03,dir*2,1+3*sin(m*.2),j%3?a:b)}}
 c.restore()
}
function landscape(){
 seed=47
 for(let i=0;i<24;i++)rect(0,i*H/32,W,H/32+1,'hsl('+(351+i*2.2)+' 91% '+(67+i)+'%)')
 oval(W*.5,H*.48,round(H*.18),round(H*.18),'#fff4b9')
 for(let i=0;i<48;i++){
 let x=rnd()*W,y=rnd()*H*.54
 rect(x,y,18+rnd()*44,2,'#ffd599');rect(x+12,y-2,14,2,'#ffd599')}
 for(let j=0;j<4;j++){
 let color=['#db7471','#a15467','#563d5c','#244052'][j]
 for(let x=0;x<W;x+=2){
 let y=H*(.49+j*.068+.036*sin(x*.04+j)+.015*cos(x*.09)+.05*cos((x-W/2)*9/W))+rnd()*3
 rect(x,y,2,H,color)}
 if(j===1){
 let x=W*.75,y=H*.51
 rect(x-1,y-41,2,56,color)
 for(let i=0;i<3;i++){
 rect(x-7,y-25+i*11,15,34,color)
 for(let m=-16-i*2;m<=16+i*2;m++)rect(x+m,y-33+i*11+Math.min(7,Math.abs(m)*.65)-Math.max(0,Math.abs(m)-13)*.6,1,5,color)
 for(let m=-4;m<6;m+=4)rect(x+m,y-20+i*11,2,3,'#ffbd69')}}}
 for(let i=0;i<36;i++)bamboo(i%2?rnd()*W*.14:W-rnd()*W*.14,H*.74,H*(.3+rnd()),.6+rnd(),i>14)
 rect(0,H*.69,W,H,'#132f35')
 for(let i=0;i<W*2;i++){
 let x=rnd()*W,y=H*.695+rnd()*13
 oval(x,y,6,3,'#276149');rect(x,y-5,3,6,'#579544');rect(x,y-5,3,2,'#b3c64d')}
 for(let i=0;i<W;i++)rect(rnd()*W,H*.74+rnd()*H*.28,4,2,'#20443d')
}
function meadow(){
 seed=77;rect(0,0,384,384,'#568e54')
 for(let i=0;i<470;i++)oval(rnd()*384,rnd()*384,12,6,i%2?'#599256':'#508951')
 for(let i=0;i<1350;i++){
 let x=rnd()*384,y=rnd()*384
 rect(x,y,4,1,'#427b4c');rect(x+1,y-2,1,2,'#84ae58');rect(x+3,y-1,1,1,'#a0bd61')
 if(i%24===0){oval(x,y-2,2,1,i%48?'#fff3c2':'#ffc867');rect(x,y-2,1,1,'#f89b47')}}
 for(let i=0;i<10;i++){
 let x=20+rnd()*340,y=55+rnd()*310
 oval(x,y,18,6,'#366f49')
 bamboo(x,y,46,.8,false);bamboo(x+8,y,26,.7,false)
 oval(x-7,y,6,4,'#395851');oval(x-8,y-2,5,2,'#89a482')}
}
function bake(w,h,paint){
 let off=document.createElement('canvas');off.width=w;off.height=h
 let orig=c;c=off.getContext("2d")
 paint();c=orig
 return off
}
