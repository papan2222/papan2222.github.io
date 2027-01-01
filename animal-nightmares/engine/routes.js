export function enter(nodes,id,flags=[]){
  const seen=new Set()
  while(true){
    const n=nodes[id]
    if(!n || seen.has(id)) throw Error('Invalid route')
    seen.add(id)
    if(n.kind!=='gate') return {id,flags:[...new Set([...flags,...n.grant||[]])]}
    id=n.routes.find(({when:w})=>
      (!w.all||w.all.every(f=>flags.includes(f))) &&
      (!w.any||w.any.some(f=>flags.includes(f))))?.target ?? n.default
  }
}
export function advance(nodes,path,choice){
  const last=path.at(-1), n=nodes[last.id]
  const next=enter(nodes,n.next??n.choices[choice].target,last.flags)
  return [...path.slice(0,-1),{...last,choice},next]
}
