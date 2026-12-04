export function layoutGraph(graph){
 const nodes=graph?.nodes||[],byId=new Map(nodes.map(n=>[n.id,n])),depth=new Map(),queue=[];
 if(byId.has(graph?.start)){depth.set(graph.start,0);queue.push(graph.start)}
 for(let i=0;i<queue.length;i++){const id=queue[i];for(const c of byId.get(id).choices||[])if(byId.has(c.target)&&!depth.has(c.target)){depth.set(c.target,depth.get(id)+1);queue.push(c.target)}}
 const max=Math.max(0,...depth.values()),rows=[];
 for(const n of nodes){const d=depth.get(n.id)??max+1;(rows[d]??=[]).push(n)}
 const width=Math.max(640,...rows.filter(Boolean).map(row=>row.length*240+40));
 const positions={};rows.forEach((row,y)=>row.forEach((n,x)=>{positions[n.id]={x:width/2+(x-(row.length-1)/2)*240-100,y:30+y*145}}));
 return {positions,width,height:Math.max(200,rows.length*145+20)};
}
export function edgePath(a,b){const x=a.x+100,y=a.y+64,tx=b.x+100,ty=b.y;if(ty>y){const mid=(y+ty)/2;return 'M'+x+' '+y+' V'+mid+' H'+tx+' V'+ty}const side=Math.max(a.x,b.x)+220;return 'M'+x+' '+y+' V'+(y+20)+' H'+side+' V'+(ty-20)+' H'+tx+' V'+ty}
