/* V31A shared feather mesh generator, matching generate_assets.py. */
function improvedAvianFeathers(base){
 const result={...base},P=Math.PI,linear=x=>x<=.04045?x/12.92:Math.pow((x+.055)/1.055,2.4);
 for(let layer=0;layer<3;layer++){
  const position=[],uv=[],color=[],index=[],n=128,k=24;
  for(let i=0;i<=n;i++)for(let j=0;j<=k;j++){
   const t=i/n,b=j/k,v=b*2-1,a=Math.abs(v),env=Math.pow(Math.max(.00015,Math.sin(P*t)),[.58,.50,.66][layer])*(1-[.12,.22,.04][layer]*t);
   const side=[[.80,1.14],[.53,1.36],[.88,1.04]][layer][v>=0?1:0],notch=1-(layer===1?.075:.025)*Math.exp(-Math.pow((t-.81)/.085,2))*Math.pow(Math.max(0,-v),5),edge=1-.024*Math.pow(a,7)*(.5+.5*Math.sin(t*220+layer));
   const y=v*env*side*notch*edge+.10*Math.sin(P*t)*t,z=.15*(1-v*v)*Math.sin(P*t)-.20*t*t+.018*Math.sin(t*180-14*a)*Math.pow(a,1.6);
   position.push(t,y,z);uv.push(t,b);
   const shade=Math.max(.16,Math.min(.95,.77-.23*t-.16*a+.038*Math.sin(t*440-36*a)+.020*Math.sin(t*211-14*a)+.065*Math.sin(t*24+layer*1.7)+.027*Math.cos(t*64+layer)));
   color.push(...(layer===2?[.80,.70,.57]:[.68,.58,.47]).map(x=>linear(Math.min(.99,x*shade+.11))));
   if(i<n&&j<k){const h=i*(k+1)+j;index.push(h,h+k+1,h+1,h+1,h+k+1,h+k+2);}
  }result['feather_'+layer]={position,uv,color,index};
 }return result;
}
