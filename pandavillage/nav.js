// Three.js coordinate system: x/z horizontal; actor radius is included in clearance.
export const LIMIT={x:11,z:9};
export const OBSTACLES=[
 {type:'ellipse',x:5.2,z:-2.9,rx:3.9,rz:3.15},
 {type:'rect',x:-5.7,z:-4.7,hx:3.0,hz:2.7},
 {type:'ellipse',x:-8.7,z:4.6,rx:2.4,rz:2.7},
 {type:'ellipse',x:9.0,z:6.0,rx:1.6,rz:1.6},
 {type:'ellipse',x:0.1,z:-7.8,rx:1.45,rz:1.4},
 {type:'ellipse',x:8.3,z:-7.0,rx:1.4,rz:1.4},
 {type:'rect',x:-2.8,z:5.9,hx:1.65,hz:.9},
 ...[[-11,-7.8],[-11,-2.2],[11,-6.7],[11.7,8.4],[-11.5,8.8],[5.1,9.5],[-5.7,9.4]].map(([x,z])=>({type:'ellipse',x,z,rx:1.1,rz:1.1}))
];
export const PLACES=[
 {x:0,z:2.5,name:'村の広場'},
 {x:-5.7,z:-1.1,name:'パン太郎の家の前'},
 {x:4.9,z:1.5,name:'池のほとり'},
 {x:-5.7,z:3.8,name:'竹林の入口'},
 {x:6.9,z:6.0,name:'草原'},
 {x:0,z:-5.5,name:'北の散歩道'},
 {x:-.1,z:6.8,name:'休憩所'},
 {x:9.6,z:1.5,name:'東の散歩道'},
 {x:2.2,z:5.0,name:'昼寝の草原'}
];
export function clear(x,z){if(Math.abs(x)>LIMIT.x||Math.abs(z)>LIMIT.z)return false;return OBSTACLES.every(o=>o.type==='rect'?Math.abs(x-o.x)>o.hx||Math.abs(z-o.z)>o.hz:((x-o.x)/o.rx)**2+((z-o.z)/o.rz)**2>1)}
export function segmentClear(a,b){const n=Math.max(1,Math.ceil(Math.hypot(a.x-b.x,a.z-b.z)/.16));for(let i=0;i<=n;i++)if(!clear(a.x+(b.x-a.x)*i/n,a.z+(b.z-a.z)*i/n))return false;return true}
const STEP=.5, W=45,H=37;const pos=(i,j)=>({x:-11+i*STEP,z:-9+j*STEP});const nodes=[];for(let j=0;j<H;j++)for(let i=0;i<W;i++){const p=pos(i,j);nodes.push(clear(p.x,p.z)?p:null)}
function closest(p){let best=-1,dist=Infinity;for(let i=0;i<nodes.length;i++){const q=nodes[i];if(q){const d=(q.x-p.x)**2+(q.z-p.z)**2;if(d<dist&&segmentClear(p,q)){dist=d;best=i}}}return best}
export function plan(start,end){if(!clear(start.x,start.z)||!clear(end.x,end.z))return [];if(segmentClear(start,end))return [{x:end.x,z:end.z}];const s=closest(start),target=closest(end);if(s<0||target<0)return [];const open=[s],closed=new Set(),cost=new Map([[s,0]]),prev=new Map();const h=i=>Math.hypot(nodes[i].x-end.x,nodes[i].z-end.z);while(open.length){open.sort((a,b)=>(cost.get(b)+h(b))-(cost.get(a)+h(a)));const n=open.pop();if(n===target){const path=[end];let k=n;while(k!==s){path.push(nodes[k]);k=prev.get(k)}path.push(nodes[s],start);path.reverse();const smooth=[];let at=0;while(at<path.length-1){let next=path.length-1;while(next>at+1&&!segmentClear(path[at],path[next]))next--;smooth.push({x:path[next].x,z:path[next].z});at=next}return smooth}closed.add(n);const i=n%W,j=Math.floor(n/W);for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]]){const x=i+dx,z=j+dz;if(x<0||x>=W||z<0||z>=H)continue;const k=z*W+x;if(!nodes[k]||closed.has(k)||!segmentClear(nodes[n],nodes[k]))continue;const c=cost.get(n)+Math.hypot(dx,dz)*STEP;if(c<(cost.get(k)??Infinity)){cost.set(k,c);prev.set(k,n);if(!open.includes(k))open.push(k)}}}return []}
