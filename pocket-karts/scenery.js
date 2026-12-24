// World coordinates: XY is the existing simulation plane, Z is altitude.
// All scenery for one circuit shares a single immutable vertex batch.
(function () {
  'use strict';
  const tau = Math.PI * 2;
  const rgb = hex => [16,8,0].map(shift => ((parseInt(hex,16) >> shift) & 255) / 255);
  function landscape(state,profile) {
    const id = state.track, vertices = [];
    const sectors=[];
    let start=0, omit=false;
    function sector(x,y,radius,reach){
      const end=vertices.length/6;
      if(end>start)sectors.push({x,y,radius,reach,start,count:end-start});
      start=end;
    }
    let seed = 131 + id;
    const random = () => (seed = Math.imul(seed,1664525) + 1013904223 >>> 0) / 4294967296;
    function face(a,b,c,color,light=1) {
      if(omit)return;
      const [r,g,bv] = rgb(color).map(v=>v*light);
      for(const p of [a,b,c]) vertices.push(...p,r,g,bv);
    }
    function quad(a,b,c,d,color,light) {
      face(a,b,c,color,light); face(a,c,d,color,light);
    }
    function tower(x,y,z,r,top,h,color,n=12,stretch=1) {
      if(omit)return;
      if(profile.scale<1)n=Math.max(5,Math.round(n*profile.scale));
      const point=(i,radius,height)=>[x+radius*Math.cos(i*tau/n),y+radius*stretch*Math.sin(i*tau/n),height];
      for(let i=0;i<n;i++) {
        const a=point(i,r,z), b=point(i+1,r,z), c=point(i+1,top,z+h), d=point(i,top,z+h);
        const shade=.84+.21*Math.cos((i+.5)*tau/n+1);
        if(r)face(a,b,c,color,shade);
        if(top){face(a,c,d,color,shade);face(d,c,[x,y,z+h],color,1.13);}
      }
    }
    function box(x,y,z,w,d,h,color) {
      if(omit)return;
      const a=x-w/2,b=x+w/2,c=y-d/2,e=y+d/2,t=z+h;
      for(const [u,v,i,j,l] of [[a,c,b,c,1],[b,c,b,e,.83],[b,e,a,e,.65],[a,e,a,c,.74]])
        quad([u,v,z],[i,j,z],[i,j,t],[u,v,t],color,l);
      quad([a,c,t],[b,c,t],[b,e,t],[a,e,t],color,1.14);
    }
    function palm(x,y,h) {
      tower(x,y,0,3,1.6,h,'a95531',7);
      for(let i=0;i<9;i++) {
        const a=i*tau/9, tip=h*(.73+random()*.4);
        const leaf=(r,d,z)=>[x+r*Math.cos(a)-d*Math.sin(a),y+r*Math.sin(a)+d*Math.cos(a),z];
        const u=leaf(13,-5,h+4),v=leaf(13,5,h+4);
        face([x,y,h],u,v,'238557');face(u,v,leaf(27,0,tip),i%2?'6dc84a':'32ae69');
      }
    }
    function island(x,y,r,h) {
      tower(x,y,0,r,r*.84,h*.18,'ffdf94');
      tower(x,y,h*.18,r*.85,r*.55,h*.72,'497982',9);
      tower(x,y,h*.9,r*.58,r*.5,h*.1,'57ae55',9);
      box(x,y,0,16,1.5*r,h*.96,'90f6ff');
    }
    function crater(x,y,r,h) {
      tower(x,y,0,r,r*.64,h*.37,'50344a');
      tower(x,y,h*.37,r*.64,r*.27,h*.63,'783449');
      tower(x,y,h,r*.28,r*.24,5,'ffb328');
      for(let i=0;i<8;i++) {
        const a=i*tau/8, flow=(t,d,z)=>[x+r*t*Math.cos(a+d),y+r*t*Math.sin(a+d),z];
        quad(flow(.29,-.1,h),flow(.29,.1,h),flow(.66,.12,h*.37),flow(.66,.03,h*.37),'ff6924');
        quad(flow(.66,.03,h*.37),flow(.66,.12,h*.37),flow(1,.04,0),flow(1,0,0),'ff4527');
      }
    }
    function pine(x,y,h,snow) {
      tower(x,y,0,3,2,h*.65,'654438',6);
      for(let j=0;j<3;j++) {
        const r=h*(.34-j*.055),z=h*(.16+j*.21);
        tower(x,y,z,r,0,h*.51,j?'36875f':'205759',10);
        if(snow)tower(x,y,z+h*.09,r*.86,0,h*.44,'e4ffff',10);
      }
    }
    function turret(x,y,h) {
      tower(x,y,0,24,22,h,'e2bc96');
      tower(x,y,h-7,26,26,9,'f6cd98');
      tower(x,y,h+2,30,0,41,'6641af');
      box(x,y,h+45,2,2,22,'573752');
      face([x,y,h+56],[x,y,h+68],[x+20,y+6,h+63],'ff3155');
      for(let j=0;j<6;j++)box(x+22*Math.cos(j*tau/6),y+22*Math.sin(j*tau/6),h-26,5,5,12,'452f59');
    }
    function highrise(x,y,h) {
      const neon=random()<.5?'21f4fe':'ff5bc2';
      box(x,y,0,54,45,h,'282055');
      for(let z=12;z<h;z+=18)box(x,y,z,55,46,3,neon);
      box(x,y,h,40,32,9,'5940a4');box(x,y,h+9,2,2,26,neon);
    }
    function cabin(x,y,h) {
      box(x,y,0,42,32,h,'a04c32');
      for(const d of [-16,16])for(const u of [-11,11])box(x+u,y+d,h*.42,8,2,9,'ffdb69');
      for(const d of [-23,23])quad([x-26,y+d,h],[x+26,y+d,h],[x+26,y,h+19],[x-26,y,h+19],'e8faff',d<0?1:.8);
      for(const u of [-26,26])face([x+u,y-23,h],[x+u,y+23,h],[x+u,y,h+19],'844135');
    }
    function mill(x,y,h) {
      tower(x,y,0,26,16,h,'ffe1a6');tower(x,y,h,21,0,20,'ce5033');
      for(let i=0;i<4;i++) {
        const a=i*tau/4+.45;
        const blade=(r,d)=>[x+r*Math.cos(a)-d*Math.sin(a),y-24,h-7+r*Math.sin(a)+d*Math.cos(a)];
        quad(blade(1,-2),blade(39,-6),blade(39,6),blade(1,2),'fff8df');
      }
    }
    function mesa(x,y,r,h) {
      for(let j=0;j<5;j++)tower(x,y,h*j/5,r*(1-j*.1),r*(.87-j*.1),h*.2,['ae5030','de7034','ffad56','cb552c','ffcf74'][j],9);
    }
    function planet(x,y,z,r) {
      const color=random()<.5?'a072ec':'fa9561';
      for(let i=0;i<10;i++) {
        const a=i*Math.PI/10,b=(i+1)*Math.PI/10;
        tower(x,y,z-r*Math.cos(a),r*Math.sin(a),i===9?0:r*Math.sin(b),r*(Math.cos(a)-Math.cos(b)),color,16);
      }
      for(let i=0;i<36;i++) {
        const ring=(j,k)=>[x+r*k*Math.cos(j*tau/36),y+r*k*Math.sin(j*tau/36),z+r*k*.3*Math.cos(j*tau/36)];
        quad(ring(i,1.3),ring(i,1.75),ring(i+1,1.75),ring(i+1,1.3),'f9dc97');
      }
    }
    function stand(x,y,h) {
      box(x,y,0,84,40,h,'354468');box(x,y,h,88,44,6,'e62e48');
      for(const d of [-21,21]) {
        for(let j=0;j<4;j++)for(let k=-6;k<=6;k++)box(x+6*k,y+d,h-8-j*6,4,3,4,['ffefc4','fc5958','38bbec','ffd040'][Math.floor(random()*4)]);
      }
      for(const u of [-39,39])box(x+u,y,h,3,3,19,'ecfafc');
      box(x,y,h+19,95,56,3,'faf6dc');
    }
    function factory(x,y,h) {
      box(x,y,0,54,36,h*.57,'495573');
      for(const d of [-13,13]) {
        tower(x+d,y,0,10,8,h,'e65b23');
        for(const t of [.65,.87])tower(x+d,y,t*h,9,9,h*.08,'fff3bd');
      }
      box(x,y,h*.5,56,38,3,'ffc539');
    }
    function temple(x,y,h) {
      for(let j=0;j<5;j++)box(x,y,j*h/5,68-j*9,68-j*9,h/5,j%2?'966847':'dcac66');
      for(const u of [-11,11])for(const v of [-11,11])box(x+u,y+v,h,6,6,17,'edb762');
      box(x,y,h+17,38,38,7,'668839');
    }
    function cake(x,y,h) {
      for(let j=0;j<3;j++) {
        tower(x,y,j*h/3,28-j*6,28-j*6,h/3,j%2?'ffaf61':'d34d80');
        tower(x,y,(j+1)*h/3-5,30-j*6,30-j*6,6,'fff4cc');
      }
      tower(x,y,h,5,5,16,'57cfc4');tower(x,y,h+16,5,0,12,'ff8336');
    }
    const ground=['45935a','16b8c6','d98e53','b6dff5','492437','211942','739447','151638','f898ad','247557','535366','43895c'][id];
    // Subdivide the floor so vertex fog stays attached to the horizon when turning.
    const step=profile.scale<.8?240:160;
    for(let x=-2400;x<2400;x+=step)for(let y=-2400;y<2400;y+=step)
      quad([x,y,-1],[x+step,y,-1],[x+step,y+step,-1],[x,y+step,-1],ground);
    function ribbon(t,width,z) {
      return [t,Math.sin(t*.011)*65+width,z];
    }
    if([0,4,9].includes(id)) {
      for(let t=-1050;t<1050;t+=15) {
        for(const [width,z,tint] of [[32,.1,id===4?'ff5721':'f6da98'],[26,.3,id===4?'ffb21c':'21b6d2']])
          quad(ribbon(t,-width,z),ribbon(t,width,z),ribbon(t+15,width,z),ribbon(t+15,-width,z),tint);
      }
      if(id===0) {
        box(0,0,1,27,108,5,'ab5e31');
        for(const side of [-12,12])box(side,0,8,2,108,4,'ffce78');
      }
    }
    if(id===3) {
      for(const y of [-765,765]) {
        box(0,y,126,1210,2,2,'314264');
        for(let x=-600;x<=600;x+=200) {
          box(x,y,106,3,3,20,'354168');box(x,y,82,37,26,26,'e22c40');box(x,y,93,38,27,11,'263d6e');
        }
        for(const x of [-600,600])box(x,y,0,10,10,133,'345273');
      }
    }
    if(id===2) {
      for(const y of [-790,790]) {
        for(const x of [-100,100])mesa(x,y,84,152);
        box(0,y,142,285,84,37,'cb6432');box(0,y,179,302,91,11,'ffb857');
      }
    }
    if(id===7) {
      for(let i=0;i<420;i++) {
        const a=i*tau/420,x=1200*Math.cos(a),y=1200*Math.sin(a),z=random()*500;
        face([x,y,z],[x+5,y+4,z],[x,y,z+7],'ffffff');
      }
    }
    if(id===10) {
      for(const y of [-720,720]) {
        for(let x=-600;x<=600;x+=120)box(x,y,0,11,15,85,'394451');
        for(const z of [67,84])box(0,y,z,1200,16,12,'fcb734');
      }
    }
    if(id===11) {
      for(const y of [-675,675])for(let x=-300;x<=300;x+=100) {
        box(x,y,0,98,56,39,'e5eafa');box(x,y,30,99,57,8,'de203f');
        for(const j of [-30,0,30])box(x+j,y,0,25,57,24,'233249');
      }
    }
    for(let i=0;i<950;i++) {
      const x=random()*2000-1000,y=random()*1600-800,r=3+random()*19;
      const color=id===1?'7af8ef':id===4?'ff6326':ground;
      const extent=1+random()*4, light=.74+random()*.6;
      if(i<9.5*profile.density)face([x-r,y,0],[x+r,y,0],[x,y+extent,0],color,light);
    }
    // Floor and continuous features cannot be culled by a roadside anchor.
    sector(0,0,Infinity,Infinity);
    for(let i=0;i<36;i++) {
      const a=i*tau/36, x=1430*Math.cos(a),y=1240*Math.sin(a),h=70+random()*125;
      switch(id) {
        case 0: tower(x,y,0,185,28,h*.75,'508758');break;
        case 1: if(i%3) island(x,y,66+random()*62,h*.74);break;
        case 2: mesa(x,y,133,h*1.3);break;
        case 3: tower(x,y,0,215,0,h*1.65,'6081aa');tower(x,y,h*.91,102,0,h*.76,'f2fdff');break;
        case 5: highrise(x,y,h*1.7);highrise(x+70,y+68,h*.9);break;
        case 6: if(i%3===0){box(x,y,0,200,88,95,'bd9180');for(const u of [-90,0,90])turret(x+u,y,u?126:180);}break;
        case 7: if(i%4===0)planet(x,y,135,70+random()*57);break;
        case 8: cake(x,y,h);tower(x+65,y,0,82,0,h,'ad5e83');break;
        case 9: if(i%4===0)temple(x,y,h);else island(x,y,119,h);break;
        case 10: factory(x,y,h);box(x,y,0,166,84,42,'794653');break;
        case 11: if(i%3===0)highrise(x,y,h);else tower(x,y,0,188,0,h*.84,'35665c');break;
      }
      if(id===4) {
        if(i%6===0) crater(x,y,216,294);
        else tower(x,y,0,160,0,h,'51273b',8);
      }
      sector(x,y,230,1450);
    }
    for(let i=0;i<120;i++) {
      const p=state.points[i],next=state.points[(i+1)%120];
      const a=Math.atan2(next.y-p.y,next.x-p.x);
      for(const side of [-1,1]) {
        if(random()<.49)continue;
        const offset=side*(112+random()*72),x=p.x-offset*Math.sin(a),y=p.y+offset*Math.cos(a);
        if(Karts.nearest(x,y,state.points).distance<108)continue;
        const h=27+random()*39;
        // Preserve the random sequence across profiles, even for omitted props.
        omit=(i*37+(side+1)*19)%100>=profile.density;
        // Contact shadows and shoreline foam, baked into the static mesh.
        const radius=id===1?46:id===5||id===11?40:24;
        const shade=id===1?'acfff7':ground;
        for(let j=0;j<16;j++) {
          const edge=k=>[x+radius*Math.cos(k*tau/16),y+radius*.89*Math.sin(k*tau/16),.6];
          face([x,y,.6],edge(j),edge(j+1),shade,id===1?1:.64);
        }
        switch(id) {
          case 0: if(i%15===0)mill(x,y,56);else pine(x,y,h,false);break;
          case 2: mesa(x,y,16+random()*22,h*1.4);break;
          case 3: if(i%12===0)cabin(x,y,28);else pine(x,y,h,true);break;
          case 5: highrise(x,y,h*1.6);break;
          case 6: if(i%9===0)turret(x,y,h);else pine(x,y,h*.63,false);break;
          case 7:
            tower(x,y,0,19,17,7,'835adf');tower(x,y,7,5,5,h,'b4dfff');
            box(x,y,h,48,15,9,'6263cb');box(x,y,h+9,44,14,2,'56fff6');break;
          case 8: if(i%9===0)cake(x,y,h);else {
            tower(x,y,0,3,3,h,'fffbea');tower(x,y,h,15,16,11,'fe5199');tower(x,y,h+11,16,6,10,'fff4bd');
          }break;
          case 9: if(i%15===0)temple(x,y,h);else {palm(x,y,h);palm(x-19,y+11,h*.65);pine(x+19,y,h*.48,false);}break;
          case 10: factory(x,y,h);break;
          case 11: if(i%6===0)stand(x,y,h);else {
            box(x,y,0,2,2,h,'233148');box(x,y,h,18,12,6,'fff9bd');
          }break;
        }
        if(id===1) {
          if(i%12===0) {
            box(x,y,0,56,18,6,'915036');
            for(let j=-24;j<=24;j+=6)box(x+j,y,6,5.6,20,1,'e89547');
            for(const j of [-23,23])box(x+j,y,0,4,4,16,'723c34');
          } else {
            tower(x,y,0,41,30,5,'ffda89',14);palm(x,y,h);
            tower(x-11,y-8,5,10,6,6,'5eb632',8);
            if(h>42)palm(x+15,y+11,h*.68);
          }
        }
        if(id===4) {
          tower(x,y,0,37,31,2,'ff6b1c',9);
          for(let j=-1;j<=1;j++)tower(x+j*15,y+j*8,0,14,11,h*(.32+random()),'45354b',6);
        }
        if(!omit)sector(x,y,60,profile.reach);
      }
    }
    return {data:new Float32Array(vertices),sectors};
  }
  const vertex=`
    attribute vec3 position, paint;
    uniform vec4 camera, lens;
    uniform vec3 mist;
    uniform float light;
    varying vec3 color;
    void main(){
      vec2 d=position.xy-camera.xy;
      float depth=84.0+dot(d,camera.zw);
      float side=dot(d,vec2(-camera.w,camera.z));
      gl_Position=vec4(side*lens.x,lens.y*depth-lens.z+position.z*lens.w,1.002*depth-4.0,depth);
      color=mix(paint*light,mist,0.85*smoothstep(220.0,1450.0,depth));
    }`;
  const fragment=`precision mediump float; varying vec3 color;
    void main(){gl_FragColor=vec4(color,1.0);}`;
  let render,layer;
  function create(canvas) {
    layer=document.createElement('canvas');
    const gl=layer.getContext('webgl',{antialias:false,alpha:true});
    if(!gl)return null;
    layer.addEventListener('webglcontextlost',event=>event.preventDefault());
    layer.addEventListener('webglcontextrestored',()=>{
      layer.remove();render=undefined;
    });
    const program=gl.createProgram();
    for(const [type,src] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]) {
      const shader=gl.createShader(type);gl.shaderSource(shader,src);gl.compileShader(shader);
      gl.attachShader(program,shader);gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS)){
      gl.deleteProgram(program);return null;
    }
    gl.useProgram(program);gl.enable(gl.DEPTH_TEST);
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    for(const [name,offset] of [['position',0],['paint',12]]) {
      const slot=gl.getAttribLocation(program,name);
      gl.enableVertexAttribArray(slot);gl.vertexAttribPointer(slot,3,gl.FLOAT,false,24,offset);
    }
    const uniform=name=>gl.getUniformLocation(program,name);
    const camera=uniform('camera'),lens=uniform('lens'),mist=uniform('mist'),light=uniform('light');
    layer.style.cssText='position:fixed;inset:0;width:100%;height:100%;pointer-events:none';
    layer.id='landscape';
    layer.setAttribute('aria-hidden','true');canvas.before(layer);
    let track,sectors,theme,detail;
    return (s,night,w,h,horizon,base,focal,cos,sin,profile)=>{
      if(gl.isContextLost())return false;
      if(layer.width!==canvas.width||layer.height!==canvas.height){
        layer.width=canvas.width;layer.height=canvas.height;gl.viewport(0,0,layer.width,layer.height);
      }
      if(layer.style.width!==canvas.style.width)layer.style.width=canvas.style.width;
      if(layer.style.height!==canvas.style.height)layer.style.height=canvas.style.height;
      if(track!==s.track || detail!==profile){
        track=s.track;detail=profile;
        const batch=landscape(s,profile);
        sectors=batch.sectors;
        gl.bufferData(gl.ARRAY_BUFFER,batch.data,gl.STATIC_DRAW);
      }
      const key=track+':'+night;
      if(theme!==key){
        theme=key;
        const [air,haze]=night?['111639','755295']:[
          ['238ace','fff2ab'],['038edb','d6ffed'],['c45141','ffd387'],['3174ca','efffff'],
          ['922457','ff9744'],['110e42','ca398d'],['7656bc','ffcb94'],['080a23','43358d'],
          ['fa6d99','ffe8c5'],['048f99','faef97'],['6e3957','ffb258'],['1667ba','f1f9ff']
        ][track];
        layer.style.background=`radial-gradient(circle at 27% 13%,#fffddf 0 3%,#fff9b847 3.2%,transparent 12%),linear-gradient(#${air},#${haze} 32%)`;
        gl.uniform3fv(mist,rgb(haze));gl.uniform1f(light,night?.55:1);
      }
      gl.uniform4f(camera,s.x,s.y,cos,sin);
      gl.uniform4f(lens,2*focal/w,1-2*horizon/h,168*(base-horizon)/h,2*focal/h);
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      // Test bounding circles against both horizontal frustum planes. Submit
      // consecutive visible ranges in one call, without rebuilding the buffer.
      const slope=w/(2*focal), margin=Math.hypot(1,slope);
      let first=0,count=0;
      for(const part of sectors){
        const dx=part.x-s.x,dy=part.y-s.y;
        const depth=84+dx*cos+dy*sin, side=dy*cos-dx*sin;
        if(depth < -part.radius || depth>part.reach+part.radius || Math.abs(side)>slope*depth+margin*part.radius)continue;
        if(part.start!==first+count){
          if(count)gl.drawArrays(gl.TRIANGLES,first,count);
          first=part.start;count=0;
        }
        count+=part.count;
      }
      if(count)gl.drawArrays(gl.TRIANGLES,first,count);
      return true;
    };
  }
  window.KartScenery=(canvas,s,...args)=>{
    if(!window.KartPerformance.spatial()){
      if(layer && !layer.hidden)layer.hidden=true;
      return false;
    }
    if(layer && layer.hidden)layer.hidden=false;
    if(render===undefined)render=create(canvas);
    return render && render(s,...args);
  };
})();
