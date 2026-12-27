/* Shared surface shading: every standard material gets baked bounce light, packed normal+roughness maps, wind, rain wetness and room reflections. */
THREE.ColorManagement.enabled = true; THREE.ColorManagement.legacyMode = false;
const GRID = { x0: -26, y0: 0, z0: -13, s: .4, nx: 110, ny: 21, nz: 70 };   // light grid over the house and cowshed
const blank3 = () => { const t = new THREE.Data3DTexture(new Uint8Array([188, 188, 188, 255]), 1, 1, 1); t.needsUpdate = true; return t; };
const nsT = (() => { const d = new Uint8Array(65536); let s = 1234567; for (let i = 0; i < 65536; i++) { s = (s * 16807) % 2147483647; d[i] = s / 2147483647 * 255; } const t = new THREE.DataTexture(d, 256, 256, THREE.RedFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; return t; })();
const GI = {
  nsT: { value: nsT }, uLod: { value: 1 }, rkT: { value: null }, rkN: { value: null }, wlT: { value: null },
  gtT: { value: null }, dtT: { value: null }, uSw: { value: new THREE.Vector2(.03, .035) }, gA: { value: blank3() }, gD: { value: blank3() }, gS0: { value: blank3() }, gS1: { value: blank3() }, gMix: { value: 1 }, gMin: { value: new THREE.Vector3(GRID.x0, GRID.y0, GRID.z0) }, gSize: { value: new THREE.Vector3(GRID.nx, GRID.ny, GRID.nz).multiplyScalar(GRID.s) },
  gSky: { value: new THREE.Color() }, gSun: { value: new THREE.Color() }, gDir: { value: new THREE.Vector3(0, 1, 0) }, uT: { value: 0 }, uPC: { value: 1 }, uPCsize: { value: .0011 }, uBounce: { value: 1 }, uFill: { value: 1 }, uWet: { value: 0 }, uWind: { value: 1 }, uTor: { value: new THREE.Vector4(0, 0, 0, 0) }, uTod: { value: new THREE.Vector3(0, 0, -1) },
  soilT: { value: null }, soilN: { value: null }, medT: { value: null }, medN: { value: null }
};
const GLSL = {
  pars: `precision highp sampler3D;
#ifndef HAZE
uniform sampler3D gA,gD,gS0,gS1;
#endif
uniform sampler2D nsT;uniform float gMix,uT,uWet,uPC,uPCsize,uBounce,uFill;uniform vec3 gMin,gSize,gSky,gSun,gDir;varying vec3 vWP;uniform vec4 uTor;uniform vec3 uTod;
#ifdef GROUND
uniform sampler2D soilT,soilN,medT,medN,gtT,dtT,rkT,wlT;float gGrass,gSand,gShore,gRock=0.;
#endif
#ifdef ROCKY
uniform sampler2D rkT,rkN,soilT;varying vec3 vRk;vec3 rkW;float rkWet;
#endif
#ifdef IMPO
uniform sampler2D impN;varying vec2 vIy;
#endif
#ifdef LODF
varying vec2 vFd;
#endif
float ign9(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
float gOpen=1.;
vec3 giDiffuse(vec3 n,vec3 gn){
#ifdef HAZE
 /* open country: nothing baked to look up */ gOpen=.6;return 3.14159265*(gSky*vec3(.62,.58,.545)*uFill*max(1.+.84*n.y,.12)+gSun*vec3(.075,.05,.03)*max(gDir.y,.1)*uBounce);
#else
 vec3 q=(vWP+gn*.3-gMin)/gSize;vec3 e=min(q,1.-q)*gSize;float k=smoothstep(0.,1.2,min(e.x,min(e.y+.8,e.z)));q=clamp(q,vec3(.002),vec3(.998));
 vec4 a=texture(gA,q);vec3 d=texture(gD,q).xyz*2.-1.;vec3 s=mix(texture(gS0,q).rgb,texture(gS1,q).rgb,gMix);a.rgb*=a.rgb*1.2;s*=s*.8;
 vec3 A=mix(vec3(.62,.58,.545),a.rgb,k),D=mix(vec3(0.,.42,0.),d,k),B=mix(vec3(.075,.05,.03)*max(gDir.y,.1),s,k);
 gOpen=dot(A,vec3(.33));return 3.14159265*(gSky*A*uFill*max(1.+2.*dot(D,n),.12)+gSun*B*uBounce);
#endif
}
/* rings where drops hit standing water */
vec2 rings(vec2 p){vec2 o=vec2(0.);for(int k=0;k<3;k++){float fk=float(k);vec2 g=p*(3.1+fk*.7)+fk*7.3,c=floor(g),f=fract(g)-.5;vec3 h=fract(sin(vec3(dot(c,vec2(127.1,311.7)),dot(c,vec2(269.5,183.3)),dot(c,vec2(419.2,371.9))))*43758.5);float t=fract(uT*(1.1+h.z*.5)+h.x);vec2 d=f-(h.yz-.5)*.45;float r=length(d),w=r-t*.34;o+=d/max(r,.01)*sin(w*62.)*smoothstep(.07,0.,abs(w))*(1.-t)*.34;}return o;}
float wn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return textureLod(nsT,(i+f+.5)*.00390625,0.).r;}
`,
  ground: `
#if defined(DELTA)
 {vec2 w=vWP.xz,gu=(w+vec2(420.625,60.625))/vec2(361.25,201.25);float gd=length(vViewPosition),nr=exp(-gd*.03);vec2 wo=vec2(wn(w*1.1)-.5,wn(w*1.1+9.)-.5)*1.9+vec2(wn(w*4.)-.5,wn(w*4.+3.)-.5)*.6;vec4 k=texture2D(dtT,gu+wo/vec2(361.25,201.25)*step(gd,160.));
 float n1=wn(w*.05),n2=wn(w*.21+4.),n3=wn(w*.85),n4=wn(w*3.1);
 vec3 so=mix(texture2D(soilT,w*.31).rgb,texture2D(soilT,w.yx*.083+.3).rgb,.42),me=mix(texture2D(medT,w*.21).rgb,texture2D(medT,w.yx*.057+.7).rgb,.45);
 vec3 gr=mix(vec3(.04,.085,.014),vec3(.09,.14,.028),n1*.5+n2*.5)*(.7+.6*n3);vec3 t=mix(gr,me*1.05,.3+.45*nr);t=mix(t,so*vec3(.95,.8,.7),smoothstep(.55,.75,n2*.5+n3*.5)*.55);
 vec3 sd=vec3(.4,.29,.18)*(.72+.95*dot(so,vec3(1.1)))*(.9+.2*n1);gSand=smoothstep(.3,.62,k.r+(n3-.5)*.3);t=mix(t,sd,gSand);
 float mu=smoothstep(.35,.7,k.g+(n3-.5)*.3);t=mix(t,mix(vec3(.075,.062,.048),so*.5,n4*.5)*(.7+.5*n3),mu);
 float pa=smoothstep(.3,.62,k.b+(n4-.5)*.25);t=mix(t,mix(so,vec3(dot(so,vec3(.4))),.38)*vec3(.98,.8,.68)*(.7+.5*n3),pa);
 gShore=smoothstep(.12,-.26,vWP.y+(n2-.5)*.08);t*=1.-.5*gShore;gGrass=(1.-gSand)*(1.-mu)*(1.-pa);diffuseColor.rgb=t*(.86+.28*n1);}
#elif defined(GHAT)
 {if(vWP.x>1.32&&vWP.x<4.12&&vWP.z>-157.4&&vWP.z<-60.&&vWP.y>-3.)discard;
 vec2 w=vWP.xz,gu=(w+vec2(110.625,860.625))/vec2(221.25,801.25);float gd=length(vViewPosition),nr=exp(-gd*.028),ins=step(abs(gu.x-.5),.497)*step(abs(gu.y-.5),.4992);
 vec2 wo=vec2(wn(w*1.3)-.5,wn(w*1.3+9.)-.5)*1.5/vec2(221.25,801.25);vec4 k=texture2D(gtT,gu+wo*step(gd,140.));
 float n1=wn(w*.045),n2=wn(w*.19+4.),n3=wn(w*.8),n4=wn(w*2.9);k=mix(vec4(0.,smoothstep(.36,.6,n1*.5+n2*.25+wn(w*.013+2.)*.45),0.,0.),k,ins);
 vec3 gn=normalize(cross(dFdx(vWP),dFdy(vWP)));float up=abs(gn.y);
 vec3 so=mix(texture2D(soilT,w*.31).rgb,texture2D(soilT,w.yx*.083+.3).rgb,.42),me=mix(texture2D(medT,w*.21).rgb,texture2D(medT,w.yx*.057+.7).rgb,.45);
 vec3 gr=mix(vec3(.055,.125,.014),vec3(.115,.18,.03),n1*.6+n2*.4)*(.72+.56*n3*mix(.5,1.,nr));gr=mix(gr,vec3(.2,.17,.06),smoothstep(.62,.86,n2*.6+n1*.4)*.55);
 vec3 t=mix(gr,me*vec3(1.15,1.2,.9),.25+.5*nr);
 /* little steps trodden by cattle */ float tr=smoothstep(.55,.95,sin(vWP.y*8.5+n2*7.+n3*1.5))*smoothstep(.97,.88,up)*exp(-gd*.012);t=mix(t,so*vec3(.75,.68,.55),tr*.5);
 float ck=smoothstep(.68,.5,up+(n3-.5)*.22+(n4-.5)*.1)*(1.-k.g*.6);if(ck>.01){vec2 rv=abs(gn.x)>abs(gn.z)?vWP.zy:vWP.xy;vec3 rt=mix(texture2D(rkT,rv*.23).rgb,texture2D(rkT,rv.yx*.061+.4).rgb,.45);float ly=vWP.y*1.25+n2*2.2+n3*.5,sb=fract(ly),bd=smoothstep(0.,.13,sb)*smoothstep(1.,.8,sb);float lm9=dot(rt,vec3(.33));vec3 rk=mix(vec3(.1,.088,.076),vec3(.27,.215,.165),smoothstep(.08,.42,lm9))*(.55+1.1*lm9*1.6)*mix(.42,1.,bd)*(.8+.35*sin(floor(ly)*4.7));rk=mix(rk,vec3(.075,.1,.03)*(.6+n4),smoothstep(.45,.75,n2*.6+n4*.4)*.6);t=mix(t,rk,ck*.92);gRock=ck;}
 float fo=smoothstep(.3,.62,k.g+(n3-.5)*.35);t=mix(t,mix(vec3(.028,.05,.012),mix(vec3(.05,.036,.02),so*.55,.5),nr)*(.6+.8*n3),fo);
 /* bare red bank left as the lake goes down */ if(vWP.z<-240.){float b=smoothstep(8.5,9.7,vWP.y)*smoothstep(11.6+n2*1.4,10.3,vWP.y)*ins*(1.-k.b);t=mix(t,so*vec3(1.15,.8,.62),b*.9);}
 /* broken rock laid on the dam */ if(k.b>.02){vec2 q=(w+vec2(n4,n3)*.14)*2.3,c0=floor(q);float m1=9.,m2=9.;vec2 id=c0;for(int i=-1;i<2;i++)for(int j=-1;j<2;j++){vec2 c=c0+vec2(i,j);vec2 o=fract(sin(vec2(dot(c,vec2(127.1,311.7)),dot(c,vec2(269.5,183.3))))*43758.5);float e=length(c+.15+.7*o-q);if(e<m1){m2=m1;m1=e;id=c;}else m2=min(m2,e);}float h9=fract(sin(dot(id,vec2(12.98,78.23)))*43758.5);vec3 rk=mix(vec3(.035,.033,.031),vec3(.105,.095,.085),h9)*(.75+.5*n4)*mix(.18,1.,smoothstep(.02,.24,m2-m1));rk=mix(rk,vec3(.052,.048,.043),1.-exp(-gd*.018));float gs=smoothstep(.55,.72,n2*.5+n3*.3+n1*.35);t=mix(t,mix(rk,gr,gs*.75),smoothstep(.3,.6,k.b));}
 /* sand and stones by the river */ t=mix(t,mix(vec3(.2,.155,.1),vec3(.1,.085,.07),n4)*(.65+.6*n3),smoothstep(.35,.65,k.a+(n3-.5)*.3)*.9);
 float pa=smoothstep(.3,.62,k.r+(n4-.5)*.22+(n3-.5)*.2);t=mix(t,mix(so,vec3(dot(so,vec3(.4))),.3)*vec3(1.05,.8,.66)*(.6+.55*n3)*(.75+.5*n1),pa);
 gGrass=(1.-pa)*(1.-ck)*(1.-fo*.7)*step(k.b,.4);gSand=0.;/* the ground is dark and shining where water has just been */ {float hw=(texture2D(wlT,gu).r*4.-1.)*ins+3.*(1.-ins);gShore=smoothstep(.42,.04,hw+(n3-.5)*.22+(n4-.5)*.08);t*=mix(vec3(1.),vec3(.42,.43,.42),gShore);t=mix(t,t*vec3(.7,.95,.6),smoothstep(-.05,-.5,hw)*.6);}diffuseColor.rgb=t*(.86+.28*n1);}
#else
 {vec3 c=diffuseColor.rgb;
 #if defined(HOLES)&&defined(USE_MAP)
  /* nobody draws a path with a ruler: look the paint up a little to one side */
  {vec2 q=vWP.xz;vec2 o=vec2(wn(q*.55)-.5,wn(q*.55+37.)-.5)*1.5+vec2(wn(q*2.3+5.)-.5,wn(q*2.3+71.)-.5)*.75+vec2(wn(q*8.)-.5,wn(q*8.+19.)-.5)*.3;c=texture2D(map,vUv+o*vec2(1.,-1.)/160.).rgb*diffuse;}
 #endif
 gGrass=smoothstep(-.035,.08,c.g-c.r);
 #ifdef HOLES
  if(vWP.z>109.||vWP.z<-60.||vWP.x<-60.6||length((vWP.xz-vec2(24.,74.))/vec2(12.,9.5)+(wn(vWP.xz*.35)-.5)*.0)<1.||(abs(vWP.x-4.5)<.4&&vWP.z<-14.8&&vWP.z>-57.))discard;
 #endif
vec2 w=vWP.xz;float b=wn(w*.23);
 vec3 so=mix(texture2D(soilT,w*.31).rgb,texture2D(soilT,w.yx*.083+.3).rgb,.42),me=mix(texture2D(medT,w*.21).rgb,texture2D(medT,w.yx*.057+.7).rgb,.45);
 float ga=smoothstep(-13.5,-17.,w.y)*smoothstep(27.,23.,abs(w.x)),edge=smoothstep(.34,.66,gGrass+(wn(w*.9)-.5)*.5+(wn(w*3.7)-.5)*.5+(wn(w*13.)-.5)*.34);edge=mix(edge,min(edge,smoothstep(.55,.8,wn(w*.8+3.)*.7+wn(w*4.)*.3)*.75),ga);gGrass=edge;vec3 t=mix(so*mix(vec3(1.),c/vec3(.22,.105,.05),.45),me*1.05,edge);{float lt=wn(w*.55+7.)*.5+wn(w*2.6)*.3+wn(w*17.)*.2,pa=smoothstep(1.9,.9,abs(w.x+(wn(w*vec2(1.,.4))-.5)*.9));t=mix(t,t*mix(vec3(.66,.6,.56),vec3(.98,.9,.76),smoothstep(.35,.7,lt)),ga*(1.-pa*.8)*(1.-edge*.6));}float sd=smoothstep(90.,103.,vWP.z+(wn(w*.4)-.5)*14.);gSand=sd;t=mix(t,(vec3(.36,.262,.165)*(.72+.95*dot(so,vec3(1.1)))),sd);gGrass*=1.-sd;gShore=sd*smoothstep(.06,-.2,vWP.y+(wn(w*1.3+uT*.05)-.5)*.05);t*=1.-.5*gShore;diffuseColor.rgb=t*(.82+.36*b);}
#endif
`
};
GLSL.rock = `
 {vec3 gn=inverseTransformDirection(normalize(vNormal),viewMatrix);
 #ifdef DOUBLE_SIDED
  gn*=gl_FrontFacing?1.:-1.;
 #endif
  vec3 w=pow(abs(gn),vec3(5.));w/=w.x+w.y+w.z;rkW=w;vec3 p=vWP;float gd=length(vViewPosition);
  vec3 a=texture2D(rkT,p.zy*.62).rgb*w.x+texture2D(rkT,p.xz*.62).rgb*w.y+texture2D(rkT,p.xy*.62).rgb*w.z,b=(w.y>.5?texture2D(rkT,p.zx*.13+.37):texture2D(rkT,(w.x>w.z?p.yz:p.yx)*.13+.37)).rgb;
  float la=dot(a,vec3(.34)),lb=dot(b,vec3(.34));vec2 s=w.y>.5?p.xz:w.x>w.z?p.zy:p.xy;float n1=wn(s*.7),n2=wn(s*2.3+7.),n3=wn(s*7.),n4=wn(s*19.);
  vec3 c=diffuseColor.rgb;
  c*=mix(.38,1.5,smoothstep(.06,.46,la))*mix(.7,1.25,smoothstep(.1,.42,lb))*(.82+.36*n1);
  /* beds laid one on another, and cracks across them */ float ly=(p.y+p.x*.22+p.z*.1)*3.1+n1*1.6+n2*.35,f=fract(ly),fw=min(1.,fwidth(ly)*1.5);float bed=mix(smoothstep(0.,.1,f)*smoothstep(1.,.86,f),.86,fw);c*=mix(1.,mix(.5,1.,bed)*(.86+.28*fract(sin(floor(ly)*12.98)*437.5)),(1.-w.y)*ROCKY_BED);
  float ck=abs(wn(s*1.35+n2*.5)-.5),k2=abs(wn(s.yx*3.4+3.)-.5);float cr=min(smoothstep(.0,.035+gd*.002,ck),mix(1.,smoothstep(0.,.05,k2),.6*step(gd,22.)));c*=mix(.38,1.,mix(cr,1.,smoothstep(20.,60.,gd)));
  float up=gn.y;
 #if ROCKY==3
  float wl=35.42,mo=0.;rkWet=0.;
 #else
  float wl=vRk.x,mo=vRk.z;
  /* earth creeps up the foot of it */ float di=smoothstep(.15,.0,p.y-vRk.y+(n2-.5)*.16+(n3-.5)*.06)*step(-50.,vRk.y);c=mix(c,texture2D(soilT,p.xz*.4+p.y*.3).rgb*(mo<0.?vec3(1.25,1.1,.85):vec3(.55,.52,.45)),di*.7);
  /* moss on what faces the sky, lichen in rings on the rest */ float ms=smoothstep(.42,.92,up+(n2-.5)*.75+(n3-.5)*.4)*smoothstep(.12,.5,n1*.7+.3*n3+mo*.55-.2)*clamp(mo,0.,1.);c=mix(c,mix(vec3(.022,.045,.006),vec3(.105,.15,.022),n3*.55+n4*.45),ms*.94);
  float li=smoothstep(.7,.8,n2*.6+n3*.4)*smoothstep(.16,.4,la+(n4-.5)*.1)*(1.-ms);c=mix(c,mix(vec3(.36,.37,.3),vec3(.33,.25,.09),step(.6,n1)),li*.5*step(0.,mo));
  if(mo<0.){/* the sea: a pale line of barnacles over a black, weedy foot */ float h=p.y-wl;c=mix(c,vec3(.36,.34,.3)*(.6+.8*n4),smoothstep(.12,.3,h+(n2-.5)*.3)*smoothstep(.75,.4,h+(n2-.5)*.3)*smoothstep(.3,.5,la+(n4-.5)*.12)*.55);}
 #endif
  float hw=p.y-wl;rkWet=smoothstep(.5,.04,hw+(n2-.5)*.4+(n3-.5)*.12);c*=mix(1.,.4,rkWet);c=mix(c,vec3(.02,.028,.01)*(.6+n3),smoothstep(.02,-.25,hw)*.7);
 #if ROCKY==3
  /* the fall keeps its own strip of the cliff wet */ {float d=min(abs(p.x-18.4)/5.2,abs(p.x-25.)/2.2);float q=smoothstep(1.35,.55,d+(n2-.5)*.5);rkWet=max(rkWet,q);c*=mix(1.,.62,q);float e=smoothstep(.45,.85,up+(n2-.5)*.6);c=mix(c,mix(vec3(.022,.045,.006),vec3(.1,.15,.02),n3),e*(1.-q*.7)*.85);}
 #endif
  diffuseColor.rgb=c;}
`;
/* photographed skies (Poly Haven HDRIs, CC0): elevation 0..90 degrees, square-root packed, sun turned to where this scene's sun is */
const px1 = (r, g, b) => { const t = new THREE.DataTexture(new Uint8Array([r, g, b, 255]), 1, 1); t.needsUpdate = true; return t; };
const SKY = { skA: { value: px1(60, 70, 80) }, skB: { value: px1(60, 70, 80) }, skM: { value: 1 }, skW: { value: new THREE.Vector2(1, 1) }, skG: { value: 0 }, skHor: { value: new THREE.Color() }, skGrey: { value: new THREE.Color() } };
const SKYGLSL = `uniform sampler2D skA,skB;uniform float skM,skG;uniform vec2 skW;uniform vec3 skHor,skGrey;
vec3 skyOne(sampler2D t,vec3 v){vec2 u=vec2(fract(atan(v.z,v.x)/6.2831853),clamp(asin(clamp(v.y,0.,1.))/1.5707963,.004,.996));vec3 c=textureLod(t,u,0.).rgb;return c*c*7.;}
vec3 skyPhoto(vec3 v,vec3 other){vec3 c=mix(mix(other,skyOne(skA,v),skW.x),mix(other,skyOne(skB,v),skW.y),skM);c=mix(c,skHor,smoothstep(.14,0.,v.y)*.42);return mix(c,skGrey*(.75+.5*v.y),skG);}
`;
const SKT = {}; async function loadSkies() { await Promise.all(['dawn', 'noon', 'dusk'].map(async n => { const i = new Image(); i.src = 'sky/' + n + '.webp'; await i.decode(); const t = new THREE.Texture(i); t.wrapS = THREE.RepeatWrapping; t.generateMipmaps = false; t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; SKT[n] = t; })); SKY.skA.value = SKY.skB.value = SKT.dawn; }
/* contact-hardening shadows: search for the blocker, then blur by its distance */
const PCSS = `
float gIgn(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
float softShadow(sampler2D m,vec2 size,vec3 c){if(uPC<.5){vec2 t=1./size,q=c.xy*size,b=floor(q)+.5,f=q-b+.5;b*=t;/* nine looks, weighted: as smooth as thirty-six */
 vec3 wx=vec3(1.-f.x,1.,f.x),wy=vec3(1.-f.y,1.,f.y);float s=0.;for(int j=0;j<3;j++){float y=b.y+(float(j)-1.)*t.y;s+=wy[j]*(wx.x*texture2DCompare(m,vec2(b.x-t.x,y),c.z)+texture2DCompare(m,vec2(b.x,y),c.z)+wx.z*texture2DCompare(m,vec2(b.x+t.x,y),c.z));}return s*.25;}
 float r=gIgn(gl_FragCoord.xy)*6.2832,n=0.,z=0.;float R=uPCsize*3.;for(int i=0;i<12;i++){float a=float(i)*2.39996+r,q=sqrt((float(i)+.5)/12.)*R;float d=unpackRGBAToDepth(texture2D(m,c.xy+vec2(cos(a),sin(a))*q));if(d<c.z){z+=d;n+=1.;}}
 if(n<.5)return 1.;z/=n;float w=clamp((c.z-z)*125./52.*uPCsize*14.,1.2/size.x,R*1.4),s=0.;for(int i=0;i<20;i++){float a=float(i)*2.39996+r,q=sqrt((float(i)+.5)/20.)*w;s+=texture2DCompare(m,c.xy+vec2(cos(a),sin(a))*q,c.z);}return s/20.;}
`;
const chunk = THREE.ShaderChunk;
const shadowChunk = (() => { let s = chunk.shadowmap_pars_fragment; const a = s.indexOf('float getShadow('), b = s.indexOf('if ( frustumTest ) {', a) + 20, e = s.indexOf('return shadow;', a); return s.slice(0, a) + PCSS + s.slice(a, b) + ' shadow = softShadow( shadowMap, shadowMapSize, shadowCoord.xyz ); }\n' + s.slice(e); })();
function patch(sh) {
  Object.assign(sh.uniforms, GI);
  sh.vertexShader = `varying vec3 vWP;uniform float uT,uWind,uLod;uniform vec2 uSw;
#ifdef LODF
attribute vec4 lf;varying vec2 vFd;
#endif
#ifdef ROCKY
attribute vec3 rk;varying vec3 vRk;
#endif
#ifdef IMPO
uniform vec4 impS;varying vec2 vIy;
#endif
` + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
#ifdef ROCKY
 vRk=rk;
#endif
#ifdef IMPO
 /* a far tree is one picture, chosen by the side you stand on and how high above it you are */ {mat3 I3=mat3(instanceMatrix);vec3 v=cameraPosition-instanceMatrix[3].xyz;float hd=length(v.xz),hi=step(.4,atan(v.y,hd));vec3 r=vec3(v.z,0.,-v.x)/max(hd,.001),n=normalize(v),u=cross(n,r);vec3 l=v*I3;float a=floor(atan(l.x,l.z)/6.2831853*8.+.5);a=mod(a+8.,8.);float sx=length(I3[0]),sy=length(I3[1]);vec3 o=r*position.x*impS.x*2.*sx+u*position.y*impS.x*2.*mix(sy,sx,hi*.5)+vec3(0.,impS.y*sy,0.);transformed=inverse(I3)*o;vUv=vec2((a+uv.x)/8.,(impS.z+hi+uv.y)/impS.w);vIy=normalize(vec2(I3[0].x,I3[0].z));}
#endif
#ifdef SWAY
 {float t=clamp((-671.-transformed.z)/116.,0.,1.),e=sin(3.14159*t);transformed.x+=uSw.x*e*sin(uT*1.9+t*2.);transformed.y+=uSw.y*e*sin(uT*3.1-t*9.);}
#endif
#ifdef LEAFY
 {vec4 wq=vec4(transformed,1.);
 #ifdef USE_INSTANCING
  wq=instanceMatrix*wq;
 #endif
  float g=(.55+.45*sin(uT*.37+wq.x*.05+wq.z*.04))*uWind,ph=wq.x*.7+wq.z*.5;
 #if LEAFY==1
  transformed+=vec3(sin(uT*1.7+ph),sin(uT*2.3+ph*1.3+uv.x*4.)*.7,cos(uT*1.5+ph))*.035*g;
 #elif LEAFY==2
  float k=uv.x*uv.x;transformed.y+=(sin(uT*1.3+ph)*.16+sin(uT*4.1+uv.x*9.+ph)*.03)*k*g;transformed.x+=sin(uT*.9+ph)*.1*k*g;transformed.z+=cos(uT*1.1+ph)*.12*k*g;
 #else
  float k=uv.y*uv.y;transformed.x+=(sin(uT*1.6+ph*1.4)*.09+sin(uT*5.+ph*3.)*.015)*k*g;transformed.z+=cos(uT*1.2+ph)*.06*k*g;
 #endif
 }
#endif`).replace('#include <project_vertex>', `#include <project_vertex>
 {vec4 wq=vec4(transformed,1.);
 #ifdef USE_INSTANCING
  wq=instanceMatrix*wq;
 #endif
  vWP=(modelMatrix*wq).xyz;}
#if defined(LODF)&&defined(USE_INSTANCING)
 /* near and far shapes melt into each other, stone by stone and tree by tree */ {vFd=vec2(1.);if(lf.z>0.){vec4 L=lf*mix(vec4(uLod),vec4(1.),step(200.,lf));float d=distance((modelMatrix*instanceMatrix[3]).xyz,cameraPosition);if(lf.y>0.)vFd.x=smoothstep(L.x,L.y,d);vFd.y=1.-smoothstep(L.z,L.w,d);if(vFd.x<=0.||vFd.y<=0.)gl_Position=vec4(3.,3.,3.,1.);}}
#endif
`);
  sh.fragmentShader = GLSL.pars + sh.fragmentShader
    .replace('#include <map_fragment>', `#ifdef LODF
 {float q=ign9(gl_FragCoord.xy);if(q>=vFd.y&&vFd.y<1.||q<1.-vFd.x)discard;}
#endif
#ifdef ROCKY
` + GLSL.rock + `
#endif
#ifdef ROCKY
#else
` + '#ifdef MIPB\n#undef texture2D\n#define texture2D(a,b) texture(a,b,-1.6)\n#endif\n#include <map_fragment>\n#ifdef IMPO\n diffuseColor.rgb/=max(diffuseColor.a,.2);diffuseColor.a*=1.25;\n#endif\n#ifdef MIPB\n#undef texture2D\n#define texture2D texture\n#endif\n#ifdef LUMP\n {float ld=length(vViewPosition),q=wn(vWP.xz*1.7+vWP.y*1.3)*.5+wn(vWP.zx*4.3-vWP.y*3.7)*.5,e=abs(dot(normalize(vNormal),normalize(vViewPosition)));if(e<.5*q+.06)discard;diffuseColor.rgb*=mix(.42+1.05*q,.95,smoothstep(120.,420.,ld));}\n#endif\n#ifdef GROUND\n' + GLSL.ground + '#endif\n#endif\n')
    .replace('#include <shadowmap_pars_fragment>', shadowChunk)
    .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
#ifdef PACKED
 roughnessFactor*=texture2D(normalMap,vUv).b;
#endif
#ifdef ROCKY
 roughnessFactor=mix(.93,.2,rkWet);
#endif`)
    .replace('#include <normal_fragment_maps>', `
#ifdef IMPO
 {vec4 q0=texture2D(impN,vUv);vec3 q=q0.xyz/max(q0.a,.2)*2.-1.;normal=normalize((viewMatrix*vec4(q.x*vIy.x-q.z*vIy.y,q.y,q.x*vIy.y+q.z*vIy.x,0.)).xyz);}
#endif
 vec3 gGeo=inverseTransformDirection(normal,viewMatrix);
#ifdef ROCKY
 {vec2 a=texture2D(rkN,vWP.zy*.62).rg*2.-1.,b=texture2D(rkN,vWP.xz*.62).rg*2.-1.,c=texture2D(rkN,vWP.xy*.62).rg*2.-1.;vec3 q=vec3(0.,a.y,a.x)*rkW.x+vec3(b.x,0.,b.y)*rkW.y+vec3(c.x,c.y,0.)*rkW.z;normal=normalize((viewMatrix*vec4(gGeo+q*mix(1.15,.45,rkWet),0.)).xyz);}
#endif
#ifdef PACKED
 {vec3 mn;mn.xy=(texture2D(normalMap,vUv).rg*2.-1.)*normalScale;mn.z=sqrt(max(.05,1.-dot(mn.xy,mn.xy)));normal=perturbNormal2Arb(-vViewPosition,normal,mn,faceDirection);}
#elif defined(TANGENTSPACE_NORMALMAP)
 {vec3 mn;mn.xy=(texture2D(normalMap,vUv*2.).rg*2.-1.)*normalScale;mn.z=1.;normal=perturbNormal2Arb(-vViewPosition,normal,mn,faceDirection);}
#endif
#ifdef GROUND
 {vec2 w=vWP.xz;vec2 a=(texture2D(soilN,w*.31).rg*2.-1.)*(1.-gGrass)*1.2+(texture2D(medN,w*.21).rg*2.-1.)*gGrass;vec3 gg=gGeo*sign(gGeo.y+.0001);normal=normalize((viewMatrix*vec4(gg+vec3(a.x,0.,-a.y)*.9,0.)).xyz);roughnessFactor=mix(.96,.26,gShore);
#ifdef GHAT
 if(gRock>.01){vec2 rv=abs(gg.x)>abs(gg.z)?vWP.zy:vWP.xy;vec2 q=texture2D(rkT,rv*.23+.004).rg-texture2D(rkT,rv*.23).rg;normal=normalize(normal+(viewMatrix*vec4(vec3(q.x,q.y,q.x)*5.*gRock,0.)).xyz);}
#endif
}
#endif
#if defined(LEAFY)||defined(IMPO)
 normal=normalize(mix(normal,(viewMatrix*vec4(0.,1.,0.,0.)).xyz,.55));
#endif
 vec3 gIrr=giDiffuse(inverseTransformDirection(normal,viewMatrix),gGeo);
 if(uWet>.01){
 #ifdef WATERY
  float o=uWet,
 #else
  float o=smoothstep(.36,.5,gOpen)*uWet,
 #endif
  up=smoothstep(.55,.95,gGeo.y);float pd=0.;
 #ifdef GROUND
  pd=smoothstep(.53,.69,wn(vWP.xz*.42)*.75+wn(vWP.xz*1.7)*.25)*(1.-gGrass*.8);
 #endif
 #ifdef WATERY
  pd=1.;
 #endif
  diffuseColor.rgb*=(1.-.42*o*(.5+.5*up))*(1.-.62*pd*o);roughnessFactor=mix(roughnessFactor,mix(.42,.04,pd),o*(.35+.65*up));
  if(pd>.01){float r=wn(vWP.xz*14.+uT*3.)-.5;vec2 rp=rings(vWP.xz)*smoothstep(16.,3.,length(vViewPosition));normal=normalize(mix(normal,(viewMatrix*vec4(r*.05+rp.x,1.,r*.04+rp.y,0.)).xyz,pd*o));}}
`)
    .replace('#include <lights_fragment_begin>', chunk.lights_fragment_begin.replace('RE_Direct( directLight, geometry, material, reflectedLight );', 'if ( directLight.visible ) { RE_Direct( directLight, geometry, material, reflectedLight ); }').replace('vec3 irradiance = getAmbientLightIrradiance( ambientLightColor );', 'vec3 irradiance = gIrr;'))
    .replace('#include <lights_fragment_maps>', `
#if defined(USE_ENVMAP)&&defined(RE_IndirectSpecular)
 {vec3 rv=reflect(-geometry.viewDir,geometry.normal);rv=normalize(mix(rv,geometry.normal,material.roughness*material.roughness));rv=inverseTransformDirection(rv,viewMatrix);float oc=.06+.94*smoothstep(.0,.42,gOpen);
 #ifdef ROOM
  if(vWP.x>-6.&&vWP.x<6.&&vWP.z>-5.5&&vWP.z<10.&&vWP.y<4.6){vec3 b0=vec3(-6.,.3,-5.5),b1=vec3(6.,4.6,10.),t=max((b0-vWP)/rv,(b1-vWP)/rv);rv=vWP+rv*min(t.x,min(t.y,t.z))-vec3(0.,1.9,2.6);oc=1.;}else oc=.28+smoothstep(0.,.2,gOpen)*.6;
 #endif
  radiance+=textureCubeUV(envMap,normalize(rv),material.roughness).rgb*envMapIntensity*oc;}
#endif`)
    .replace('#include <fog_fragment>', `#ifdef HAZE
 {float fd=length(vViewPosition),hz=1.-exp(-fd*(.00072+uWet*.006)*mix(1.25,.7,smoothstep(0.,90.,vWP.y)));hz=max(hz,smoothstep(1300.,3100.,fd));float fs=max(dot(normalize(vWP-cameraPosition),gDir),0.);gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor*mix(vec3(.74,.9,1.08),vec3(1.-.2*uWet)+gSun*.12*fs*fs*fs,max(uWet,smoothstep(300.,2300.,fd))),hz);}
#else
#include <fog_fragment>
#endif`)
    .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
 /* the hand torch: a hot centre, a dark ring, a wide spill */
 if(uTor.w>0.){vec3 lv=(viewMatrix*vec4(uTor.xyz,1.)).xyz-geometry.position;float td=length(lv);lv/=td;float tc=dot(-lv,normalize((viewMatrix*vec4(uTod,0.)).xyz)),ta=acos(clamp(tc,-1.,1.));float sp=1.5*smoothstep(.115,.03,ta)+.55*smoothstep(.3,.2,ta)*(1.-.3*smoothstep(.035,.0,abs(ta-.15)))+.1*smoothstep(.62,.3,ta);float tn=max(dot(geometry.normal,lv),0.);
 #ifdef LEAFY
 tn=.35+.65*tn;
 #endif
 reflectedLight.directDiffuse+=BRDF_Lambert(material.diffuseColor)*vec3(1.,.86,.62)*uTor.w*sp*tn/(.6+.055*td*td);}
#if (defined(LEAFY)||defined(IMPO))&&NUM_DIR_LIGHTS>0
 {float bk=pow(max(dot(geometry.viewDir,-directionalLights[0].direction),0.),3.)*.9+.16;reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(1.1,1.25,.45)*directionalLights[0].color*bk*.32;}
#endif`);
}
THREE.MeshStandardMaterial.prototype.onBeforeCompile = patch; THREE.MeshStandardMaterial.prototype.customProgramCacheKey = () => 'urmani';
/* baked grids: gi/sky (rgb), gi/dir (xyz), gi/sun0..3 (rgb), slices laid out side by side */
const GD = {}, GIS = {}; async function loadGI(tick) {
  const one = async (dir, { nx, ny, nz }, n, to) => { const i = new Image(); i.src = dir + '/' + n + '.webp'; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(i, 0, 0); const d = g.getImageData(0, 0, c.width, c.height).data, o = new Uint8Array(nx * ny * nz * 4), per = i.width / nx; for (let y = 0; y < ny; y++) for (let z = 0; z < nz; z++) { const s = ((((y / per) | 0) * nz + z) * i.width + (y % per) * nx) * 4; o.set(d.subarray(s, s + nx * 4), (z * ny + y) * nx * 4); } const t = new THREE.Data3DTexture(o, nx, ny, nz); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; to[n] = t; };
  GIS.home = { g: { ...GRID }, d: {} }; GIS.mane = { g: { x0: -46, y0: 0, z0: 53.2, s: .4, nx: 60, ny: 21, nz: 54 }, d: {} };
  await Promise.all(['sky', 'dir', 'sun0', 'sun1', 'sun2', 'sun3'].flatMap(n => [one('gi', GIS.home.g, n, GIS.home.d), one('gi2', GIS.mane.g, n, GIS.mane.d)])); giUse('home', 0); tick(1);
}
/* each house has its own light grid; the nearer one is in use */
function giUse(k, t) { if (GIS.k === k || !GIS[k]) return; GIS.k = k; const { g, d } = GIS[k]; Object.assign(GRID, g); Object.assign(GD, d); GI.gMin.value.set(g.x0, g.y0, g.z0); GI.gSize.value.set(g.nx * g.s, g.ny * g.s, g.nz * g.s); GI.gA.value = d.sky; GI.gD.value = d.dir; GI.gS0.value = GI.gS1.value = d['sun' + t]; }
/* how much sky reaches a point: used for the eye getting used to the dark */
function openness(x, y, z) { const { nx, ny, nz, s } = GRID, i = Math.round((x - GRID.x0) / s - .5), j = Math.round((y - GRID.y0) / s - .5), k = Math.round((z - GRID.z0) / s - .5); if (!GD.sky || i < 0 || j < 0 || k < 0 || i >= nx || j >= ny || k >= nz) return .6; const d = GD.sky.image.data, o = ((k * ny + j) * nx + i) * 4; return ((d[o] + d[o + 1] + d[o + 2]) / 765) ** 2 * 1.2; }
