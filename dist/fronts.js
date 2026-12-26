// How the front of a building is put together. The walls themselves are flat sheets; windows,
// piers, balconies, shops and parapets are found by following the line of sight into them. So a
// window has depth, the sun throws the shadow of its edge across the glass, and the glass shows
// the sky or the building across the street, all without a single extra triangle.

// One row for each way to build a wall. In units of six metres: how wide a bay is and how much of
// it stands at each side of the opening; where the opening starts and ends, as shares of a storey
// (from nought to one it runs on from floor to floor); how deep it is set; how high the closed
// panel under the glass is; how wide a pane is, and its frame.
export const systems={
 curtain: [.31,.008,0,1,     .010,.17,.31,.013],
 fins:    [.36,.034,0,1,     .085,.16,.36,.014],
 slabs:   [1.30,.010,.13,1,  .070,0,  .32,.014],
 punched: [.52,.130,.27,.86, .080,0,  .26,.020],
 piers:   [.56,.095,0,1,     .095,.21,.18,.018],
 wide:    [.96,.120,.25,.86, .075,0,  .24,.020],
 ribbon:  [9.0,.030,.36,.92, .075,0,  .36,.018],
 balcony: [1.25,.035,.085,1, .240,0,  .31,.024],
 grid:    [.66,.062,.10,.93, .170,0,  .27,.018],
 sash:    [.47,.138,.24,.82, .055,0,  .10,.013],
 loft:    [.90,.095,.17,.90, .065,0,  .16,.010],
 shutters:[.64,.215,.24,.82, .055,0,  .11,.013]
}
const names=Object.keys(systems),rows=Object.values(systems),table=(a,b)=>`vec4[${rows.length}](${rows.map(r=>`vec4(${r.slice(a,b).map(v=>v.toFixed(3)).join()})`).join()})`
// Which of them a trade uses: shares of its buildings, in order.
const choose=(...pairs)=>pairs.slice(0,-1).map(([share,name])=>`luck<${share.toFixed(2)}?${names.indexOf(name)}:`).join('')+names.indexOf(pairs.at(-1)[1])

export const fronts=`
const vec4 FA[${rows.length}]=${table(0,4)};
const vec4 FB[${rows.length}]=${table(4,8)};
uniform float finery;
float range0=0.,lit0=1.,own=0.;
float stroke(float d,float w,float p){return clamp((w-abs(d))/p+.5,0.,1.);}
struct Cut{vec3 at,n;float back,sun;};
// Into an opening (low corner, high corner) until the line of sight meets its back or one of its
// sides, and from there toward the sun: does the light come in past the edge? All in the plane of
// the wall, with depth as the third number; \`d\` looks in, \`s\` looks out.
Cut follow(vec2 p,vec4 o,float deep,vec3 d,vec3 s,float soft){
  vec3 t=vec3(((d.x>0.?o.z:o.x)-p.x)/d.x,((d.y>0.?o.w:o.y)-p.y)/d.y,deep/d.z);float m=min(t.x,min(t.y,t.z));Cut c;
  c.at=vec3(p,0.)+d*m;c.back=step(t.z,m);c.n=c.back>.5?vec3(0.,0.,1.):m==t.x?vec3(-sign(d.x),0.,0.):vec3(0.,-sign(d.y),0.);
  vec2 e=c.at.xy+s.xy*c.at.z/max(s.z,.02),r=min(e-o.xy,o.zw-e);c.sun=step(.01,s.z)*clamp(min(r.x,r.y)/soft+.5,0.,1.);return c;}
// The shadow of a ledge that stands out by \`out0\`, at a distance \`under\` below it.
float ledge(float under,float out0,vec3 s,float soft){float l=out0*s.y/max(s.z,.08);return under<0.?1.:smoothstep(l-soft,l+soft,under);}
// What a pane shows of the world outside: the sky, or whatever stands in the way of it. The
// picture from above says how high the city is along the reflected ray, and where its shade ends.
// Close by the ray is followed step by step. From far off, one look at how built up it is over
// there comes to the same.
vec3 mirror(vec3 p,vec3 r){
  vec2 w=r.xz/(abs(r.y)+.2);float cloud=smoothstep(.44,.78,n2(w*1.3+3.)*.62+n2(w*3.7)*.38);vec3 sky=mix(heaven(vec3(r.x,abs(r.y)+.05,r.z)),hazeTint*.95,cloud*.42*airness);
  float t=2.4,rise=r.y,toSun=clamp(-dot(normalize(r.xz),sunL.xz)*1.7,0.,1.);
  if(finery>.6&&range0<170.)for(int i=0;i<5;i++){
    vec3 q=p+r*t;vec2 m=overhead(q);if(min(m.x,m.y)<0.||max(m.x,m.y)>1.)break;vec4 c=texture2D(shade,m);
    if(q.y<c.a){
      float who=h1(floor(q.xz/7.)+3.),lit=toSun*smoothstep(-.8,.8,q.y-c.r);
      vec3 tone=mix(vec3(.37,.345,.3),vec3(.085,.115,.14),step(.52,who))*(.65+.6*fract(who*7.3));tone*=mix(1.,.5,step(.45,fract(q.y/.62))*(1.-smoothstep(60.,160.,range0)));return tone*(lit*2.1+.42);}
    t=t*1.9+.7;
  }else if(finery>.6){vec3 q=p+r*13.;vec4 c=texture2D(shade,clamp(overhead(q),.001,.999));sky=mix(sky,vec3(.2,.2,.19)*(toSun*1.5+.42),.85*smoothstep(5.,-5.,q.y-max(c.a,c.g*1.4)));}
  else rise-=.16*smoothstep(30.,0.,p.y);
  return mix(sky,vec3(.1,.105,.1)*(1.+lit0),smoothstep(.02,-.1,rise));}
`
export const front=`
float s=vLook.x,part=floor(vLook.y*.1+.01)-1.,style=mod(vLook.y,10.),tall=vSize.y-.6,luck=fract(s*17.3);range0=range;
float near=1.-smoothstep(70.,150.,range*(1.6-.6*finery));vec3 base=vec3(.5),out0=normalize(vOut),facing=vec3(0.,0.,1.);
day=daylight(vLand+vec3(vOut.x,0.,vOut.z)*.8);lit0=day.x;       // a step off the wall, clear of the shadow its own roof throws
#ifdef BROKEN
float brim=crest(vLocal),into=vHarm.y<0.?vLocal.y-brim:brim-vLocal.y;into=min(into,slope0(vLocal));if(into<0.)discard;
#endif
// The palette of each trade, and one of its colours for every building.
float pick=fract(s*7.31),other=fract(s*3.17);
base=style<.5?(pick<.3?vec3(.062,.066,.072):pick<.5?vec3(.1,.075,.05):pick<.78?vec3(.34,.36,.375):vec3(.5,.5,.49))
 :style<1.5?(pick<.26?vec3(.45,.41,.33):pick<.46?vec3(.33,.325,.31):pick<.64?vec3(.42,.335,.225):pick<.82?vec3(.5,.465,.4):pick<.92?vec3(.17,.172,.178):vec3(.31,.185,.13))
 :style<2.5?(pick<.36?vec3(.56,.555,.54):pick<.6?vec3(.47,.445,.4):pick<.8?vec3(.385,.395,.4):pick<.92?vec3(.33,.37,.4):vec3(.46,.35,.2))
 :style<3.5?(pick<.36?vec3(.245,.1,.062):pick<.56?vec3(.165,.095,.066):pick<.78?vec3(.36,.265,.15):pick<.92?vec3(.49,.45,.37):vec3(.115,.078,.062))
 :style<4.5?(pick<.4?vec3(.32,.355,.37):pick<.7?vec3(.22,.29,.26):vec3(.3,.18,.115)):vec3(.33,.325,.31);
base*=.86+.28*fract(s*13.7);
// The line of sight and the sun as the wall sees them: along it, up, and through it. Walls are
// measured along their own outline, which a long building stretches a little.
vec3 along=vec3(-out0.z,0.,out0.x),v=normalize(vEye),nu=vOut*vSize;float wide0=length(vec2(nu.z*vSize.x,nu.x*vSize.z))/max(1e-4,length(nu.xz))/(.5*(vSize.x+vSize.z));wide0=clamp(wide0,.3,3.);
vec3 look0=vec3(dot(v,along)/wide0,v.y,max(.035,-dot(v,out0))),sun0=vec3(dot(vSun,along)/wide0,vSun.y,dot(vSun,out0));look0.x=abs(look0.x)<1e-3?1e-3:look0.x;look0.y=abs(look0.y)<1e-3?1e-3:look0.y;
vec2 turn2=vec2(dot(vSun.xz,sunL.xz),vSun.x*sunL.z-vSun.z*sunL.x);turn2/=max(1e-4,length(turn2));
if(part>-.5){
  vec2 q=vLocal.xz;
  if(part<1.){
    // Flat roofs lie behind a parapet: gravel, felt, planting or panels.
    float sort=fract(s*29.3),lip=.11,drop0=0.;vec2 mid=vLook.zw,half0=abs(vFace.zw)-lip;bool ring=vFace.z<0.;vec2 rel=q-mid;vec3 d=vec3(v.x,v.z,max(.05,-v.y));float edge=ring?half0.x-length(rel):min(half0.x-abs(rel.x),half0.y-abs(rel.y)),px=fwidth(q.x)+fwidth(q.y)+1e-4,low=step(.5,min(half0.x,half0.y)),in0=mix(1.,clamp(edge/px+.5,0.,1.),low);
    if(in0*low>0.&&range<240.){
      float deep=.15;vec2 g=rel+d.xy/d.z*deep,late=abs(g)-half0;bool side0=ring?length(g)>half0.x:max(late.x,late.y)>0.;
      if(side0){
        // The inside of the parapet, which looks back across the roof.
        vec2 in1=ring?-normalize(g):late.x/max(abs(d.x),1e-3)>late.y/max(abs(d.y),1e-3)?vec2(-sign(g.x),0.):vec2(0.,-sign(g.y));base*=.85;drop0=1.;day.y*=.7;rough=.85;day.x*=step(0.,dot(in1,vSun.xz));
        lean=normalMatrix*vec3(turn2.x*in1.x-turn2.y*in1.y,0.,turn2.y*in1.x+turn2.x*in1.y)-normalize(vNormal);}
      else{q=mid+g;vec2 e=g+vSun.xz/vSun.y*deep;float r=ring?half0.x-length(e):min(half0.x-abs(e.x),half0.y-abs(e.y));day.x*=mix(1.,clamp(r/max(px,.03)+.5,0.,1.),in0);float w=ring?half0.x-length(g):min(half0.x-abs(g.x),half0.y-abs(g.y));day.y*=mix(1.,.55+.45*smoothstep(0.,.35,w),in0);}
    }
    if(drop0<.5){
      float n=n2(q*.9+s*60.)*.5+n2(q*3.7)*.3+n2(q*13.)*.2;vec3 r=sort<.34?vec3(.27,.262,.245):sort<.6?vec3(.105,.108,.112):sort<.84?vec3(.37,.37,.355):vec3(.2,.165,.135);r*=.62+.7*n;
      vec2 sheet=q/vec2(1.7,.55),sp=fwidth(sheet);r*=1.-.25*max(seam(fract(sheet.x),.03,sp.x),seam(fract(sheet.y),.05,sp.y))*step(.34,sort);r*=1.-.45*smoothstep(.6,.78,n2(q*.55+s*21.))*step(.3,sort);          // old puddles
      if(fract(s*41.7)>.74&&style>.5&&style<3.5){float bed0=smoothstep(.42,.5,n2(q*.42+s*9.));r=mix(r,green*mix(.6,1.5,n),bed0);}
      if(fract(s*53.1)>.8){vec2 g=q/vec2(1.05,.52),gp=fwidth(g);float row=step(.3,fract(q.y/1.56)),pan=row*step(max(abs(q.x)/vSize.x,abs(q.y)/vSize.z),.38);r=mix(r,vec3(.014,.024,.05)*(1.+1.6*max(seam(fract(g.x),.06,gp.x),seam(fract(g.y),.08,gp.y))),pan);rough=mix(.9,.18,pan);}
      base=mix(base*1.04,r,in0);rough=max(rough,.86*(1.-step(rough,.5)));}
  }else if(part<3.){float n=n2(q*.9+s*60.)*.55+n2(q*3.7)*.3+n2(q*13.)*.15;base=green*mix(.6,1.5,n);base*=1.+.16*step(.5,fract(q.y*.7));rough=.95;}
  else if(part<4.){float n=n2(q*.9+s*60.);vec2 g=vec2(atan(q.x,q.y)*7.,length(q)*1.3),px=fwidth(g);base=vec3(.6,.61,.6)*(.88+.14*n)*(1.-.24*max(seam(fract(g.x),.04,px.x),seam(fract(g.y),.05,px.y)));rough=.42;}
  else if(part<5.){
    // Tiles, laid in courses: each one a little higher at its foot than the next.
    float n=n2(q*.9+s*60.)*.55+n2(q*3.7)*.3+n2(q*13.)*.15,roof0=fract(s*3.77);vec3 r=roof0<.34?vec3(.27,.105,.055):roof0<.56?vec3(.2,.085,.055):roof0<.8?vec3(.09,.095,.108):vec3(.185,.125,.085);vec2 g=vec2(vFace.x*2.6,vLocal.y*4.6),px=fwidth(g);g.x+=.5*mod(floor(g.y),2.);
    base=r*(.62+.55*n+.3*h1(floor(g))*(1.-smoothstep(.3,.9,px.y)))*(1.-.5*seam(fract(g.y),.24,px.y)-.22*seam(fract(g.x),.12,px.x));base=mix(base,vec3(.075,.08,.05),.4*smoothstep(.55,.8,n2(q*1.6+s*31.)));rough=.85;}
  else if(part<6.){vec2 g=vLocal.xz/vec2(.7,.7),px=fwidth(g);float bar=max(seam(fract(g.x),.08,px.x),seam(fract(g.y),.08,px.y));base=mix(vec3(.02,.035,.045),vec3(.5),bar);rough=mix(.06,.5,bar);metal=.6*(1.-bar);}
  else{base=vec3(.035,.037,.04)*(.7+.6*n2(q*.9+s*60.));rough=.95;}
}else{
  // How far along this wall and how far up it a point is; the wall knows where it starts and ends,
  // so it takes a whole number of bays and floors and has piers at its corners.
  float y0=max(0.,vFace.z),y1=vFace.w,u=vLook.z<0.?vFace.x:vFace.x-vLook.z,y=vFace.y,len=abs(vLook.w);vec2 px=fwidth(vFace.xy)+1e-5;
  float grain=n2(vFace.xy*vec2(2.3,2.9)+s*40.)*.6+n2(vFace.xy*9.)*.4;
  if(style>3.5&&style<4.5){
    // Sheet metal: ribs, laps, a row of high lights and a few great doors.
    float rib=.5+.5*sin(vFace.x*21.),lap=seam(fract(y/1.5),.02,px.y/1.5),flat0=1.-smoothstep(.1,.3,px.x*2.);base*=mix(1.,.78+.34*rib,flat0)*(1.-.35*lap)*(.8+.3*grain);
    float rust=smoothstep(.62,.8,n2(vFace.xy*vec2(1.3,.35)+s*17.))*.5;base=mix(base,vec3(.19,.09,.045),rust);rough=.5;metal=.35*(1.-rust);facing.x=cos(vFace.x*21.)*.25*flat0;
    float strip=step(tall*.78-.75,y)*step(y,tall*.78-.35);base=mix(base,vec3(.03,.045,.055),strip*.9);rough=mix(rough,.12,strip);glow+=mirror(vLand,reflect(normalize(vLand-eyeLand),vec3(turn2.x*out0.x-turn2.y*out0.z,0.,turn2.y*out0.x+turn2.x*out0.z)))*.16*strip;
    float bay=3.,at0=fract(vFace.x/bay)-.5,door=step(.6,h1(vec2(floor(vFace.x/bay),s*77.)))*step(abs(at0),.31)*step(y,1.55);vec3 leaf=other<.4?vec3(.2):other<.7?vec3(.3,.24,.09):vec3(.09,.16,.2);base=mix(base,leaf*(.8+.2*step(.5,fract(y*5.)))*(.8+.3*grain),door);day.x*=mix(1.,ledge(1.55-y,.1,sun0,.02),door);
    base*=1.-.6*step(.6,h1(vec2(floor(vFace.x/bay),s*77.)))*(line(abs(at0)*bay-.95,.03)*step(y,1.6)+line(y-1.57,.03)*step(abs(at0),.33));
  }else if(style>4.5){
    // Bare concrete: the marks of its shuttering, stains, and hoops on anything round.
    vec2 g=vFace.xy/vec2(1.9,.95),gp=fwidth(g);base*=(.72+.42*grain)*(1.-.35*max(seam(fract(g.x),.012,gp.x),seam(fract(g.y),.03,gp.y)))*(1.+.1*(h1(floor(g))-.5));base*=1.-.3*smoothstep(.45,.8,n2(vec2(vFace.x*2.4,y*.12)+s*7.));rough=.88;
  }else{
    bool ring=vLook.z<0.,gable=vLook.w<0.,foot=y0<.1&&!gable;int k=style<.5?(${choose([.42,'curtain'],[.76,'fins'],[1,'slabs'])}):style<1.5?(${choose([.3,'punched'],[.6,'piers'],[.82,'wide'],[1,'grid'])}):style<2.5?(${choose([.3,'ribbon'],[.78,'balcony'],[1,'grid'])}):(${choose([.46,'sash'],[.76,'shutters'],[1,'loft'])});
    if(tall<3.2&&k==${names.indexOf('piers')})k=${names.indexOf('shutters')};vec4 A=FA[k],F=FB[k];float shops=foot&&tall>2.2?1.:0.,base0=foot?(shops>.5?.92:.1):0.,head=gable?0.:min(.17,(y1-y0)*.12),room0=y1-y0-base0-head,m=ring?0.:gable?0.:style<.5?.03:.1;
    float floors=max(1.,floor(room0/(style>2.5?.56:.62)+.35)),H=room0/floors,L=len-2.*m,n=max(1.,floor(L/A.x+.5)),B=L/n;
    if(gable){B=L;n=1.;floors=1.;H=y1-y0;A=vec4(B,B*.5-.11,.2,min(.8,.2+.26/H));F=vec4(.05,0.,.11,.013);}
    bool solid=room0<.3||len<.42||gable&&H<.5,through=A.z<.001&&A.w>.999;
    float x=u-m,i=floor(x/B),fx=x-i*B,Y=y-y0-base0,j=floor(Y/H),fy=Y-j*H,soft=max(.014,(px.x+px.y)*.6);
    // Stone, render or brick of the wall itself.
    vec3 wall=base,trim=base;float wallSun=1.;rough=.78;
    if(style<.5){wall*=.8+.3*grain;rough=.42;trim=wall;}
    else if(style<2.5){vec2 g=vec2(x/B*2.,(Y/H)*2.),gp=fwidth(g);wall*=(1.-.26*max(seam(fract(g.x),.03,gp.x),seam(fract(g.y),.045,gp.y)))*(.8+.34*grain)*(.94+.12*h1(floor(g)+s*9.)*(1.-smoothstep(.4,1.,gp.y)));trim=base*1.12;}
    else{vec2 g=vec2(u/.12,y/.045);g.x+=.5*mod(floor(g.y),2.);vec2 gp=fwidth(g);float fine=1.-smoothstep(.4,1.1,gp.y);if(pick<.78||pick>.92)wall*=mix(.86,(1.-.42*max(seam(fract(g.x),.12,gp.x),seam(fract(g.y),.22,gp.y)))*(.72+.5*h1(floor(g))),fine);wall*=.8+.34*grain;trim=other<.5?vec3(.42,.39,.33):base*1.2;}
    // Cornice, string courses and a plinth, each with the shade it throws.
    if(!gable&&style>.5&&!solid){
      float up0=y1-head-y;wall=mix(wall,trim*(.85+.2*grain),step(up0,0.));wallSun*=ledge(up0,style>2.5?.07:.05,sun0,soft);wall*=1.-.25*line(up0+head*.55,.012);
      if(shops>.5){float b=y0+base0-y;wall=mix(wall,trim*(.8+.2*grain),step(b,.07)*step(0.,b));wallSun*=ledge(b-.07,.05,sun0,soft);}
      else if(foot)wall=mix(wall,wall*.55,step(y,.1));
    }
    vec3 tint=style<.5?(other<.36?vec3(.012,.024,.034):other<.6?vec3(.012,.031,.03):other<.8?vec3(.03,.022,.014):vec3(.018,.02,.023)):vec3(.014,.018,.022);
    vec3 frame=style<.5?(other<.5?vec3(.05,.053,.058):vec3(.3,.31,.32)):fract(s*23.1)<.45?vec3(.55,.55,.53):fract(s*23.1)<.75?vec3(.05,.05,.052):vec3(.09,.07,.05);
    // Coated glass colours what it reflects.
    vec3 coat=style<.5?(other<.36?vec3(.62,.84,1.05):other<.6?vec3(.6,.98,.88):other<.8?vec3(1.05,.8,.56):vec3(.9,.93,.97)):vec3(.95,.98,1.);float shiny=style<.5?.17+.13*fract(s*31.):.09,size0=max(px.x/min(B,.6),px.y/H),detail=1.-smoothstep(.3,.85,size0),share=solid?0.:clamp((B-2.*A.y)/B,0.,1.)*(A.w-A.z);
    vec3 ray=normalize(vLand-eyeLand),n0=vec3(turn2.x*out0.x-turn2.y*out0.z,0.,turn2.y*out0.x+turn2.x*out0.z),side1=vec3(-n0.z,0.,n0.x);
    bool shop=shops>.5&&Y<0.&&y>-.02&&!solid;vec2 at2=vec2(fx,fy);vec4 o=vec4(A.y,A.z*H,B-A.y,A.w*H);float deep=F.x,bays=0.;
    if(shop){
      // Along the pavement: shop windows between piers, or the glass hall of a tower.
      bays=max(1.,floor(L/(style<.5?1.1:1.5)+.5));float W=L/bays;i=floor(x/W);at2=vec2(x-i*W,y);o=style<.5?vec4(.05,.03,W-.05,.8):vec4(.09,.05,W-.09,.6);deep=style<.5?.2:.12;j=-1.;B=W;share=.6;through=false;
    }else if(through)o.yw=vec2(-j*H,(floors-j)*H);
    // The way into a house.
    bool door=foot&&shops<.5&&j<.5&&i==floor(n*.5)&&(out0.z>.6||out0.x>.8)&&tall<3.6;if(door){j=0.;at2.y=Y;o=vec4(B*.5-.1,-.1,B*.5+.1,.36);deep=.07;through=false;}
    vec2 e=min(at2-o.xy,o.zw-at2);float hole=clamp(e.x/px.x+.5,0.,1.)*clamp(e.y/px.y+.5,0.,1.)*step(0.,x)*step(x,L)*step(shop?-1.:foot?-.1:0.,Y)*step(Y,floors*H);if(solid)hole=0.;
    // Sills, and the dirt that runs from them.
    if(!shop&&!door&&!through&&!solid&&style>.5&&x>0.&&x<L){float under=o.y-at2.y,on=smoothstep(o.x-.05,o.x-.04,at2.x)*smoothstep(o.x-.05,o.x-.04,B-at2.x);wall=mix(wall,trim*.95,on*step(0.,under)*step(under,.028)*detail);wallSun*=mix(1.,ledge(under-.028,.03,sun0,soft),on*detail*step(.028,under));wall*=1.-.2*on*exp(-max(0.,under)*9.)*n2(vec2(at2.x*31.+i*7.,y*2.))*step(.03,under);
      if(k==${names.indexOf('sash')}||k==${names.indexOf('shutters')}){float over0=at2.y-o.w;wall=mix(wall,trim*.92,on*step(0.,over0)*step(over0,.05)*detail);}
      if(k==${names.indexOf('shutters')}){float w=o.x-at2.x,w2=at2.x-o.z,leaf=max(step(0.,w)*step(w,.1),step(0.,w2)*step(w2,.1))*step(o.y,at2.y)*step(at2.y,o.w);vec3 paint=pick<.3?vec3(.045,.1,.07):pick<.6?vec3(.05,.08,.13):pick<.8?vec3(.16,.06,.045):vec3(.2,.2,.19);wall=mix(wall,paint*(.75+.4*step(.4,fract(at2.y/.024)))*(.8+.3*grain),leaf*detail);}}
    vec3 c0=wall,g0=vec3(0.),f0=vec3(0.,0.,1.);float r0=rough,sunny=wallSun,open1=1.,metal0=style<.5?.25:0.;
    if(hole>0.&&detail>0.){
      Cut c=follow(at2,o,deep,look0,sun0,soft);vec2 q=c.at.xy;float Y2=shop?q.y:Y+q.y-at2.y,j2=shop?-1.:floor(Y2/H),gy=shop?q.y:Y2-j2*H;f0=c.n;sunny=c.sun;open1=.8;
      if(c.back<.5){c0=(style<.5?frame:wall)*(c.n.y<-.5?.62:.92);r0=.75;open1=mix(1.,.5,min(1.,c.at.z*4.));}
      else if(door){vec3 paint=pick<.25?vec3(.17,.035,.03):pick<.5?vec3(.03,.075,.12):pick<.75?vec3(.035,.09,.06):vec3(.2,.12,.055);vec2 p=vec2(q.x-o.x,q.y-o.y);c0=paint*(.8+.25*step(.02,min(abs(p.x-.1),abs(p.y-.2))));r0=.4;if(p.y>.38){c0=tint;g0+=vec3(1.,.75,.45)*.12*power;r0=.08;}open1=.7;}
      else{
        // The back of the opening: a closed panel at the foot, then panes in their frames.
        float w=o.z-o.x,panes=max(1.,floor(w/(shop?.42:F.z)+.5)),pw=w/panes,pf=(q.x-o.x)/pw,lo=shop?o.y+.05:A.z*H+F.y,hi=shop?o.w:A.w*H,fw=F.w;vec2 id=vec2(i*panes+floor(pf),j2),qx=px/vec2(pw,1.);
        bool wood=k==${names.indexOf('balcony')}&&!shop&&h1(vec2(i*3.+floor(pf*.5),j2)+s*7.)>.62;
        float bar=max(seam(fract(pf),2.*fw/pw,qx.x),max(stroke(gy-lo-fw*.5,fw*.5,px.y),stroke(hi-gy-fw*.5,fw*.5,px.y)));{float rows0=k==${names.indexOf('loft')}?4.:k==${names.indexOf('sash')}?2.:1.,rise0=(gy-lo)/(hi-lo)*rows0;if(rows0>1.)bar=max(bar,seam(fract(rise0),fw*1.2*rows0/(hi-lo),px.y*rows0/(hi-lo))*step(.3,rise0)*step(rise0,rows0-.3));}
        float panel=(1.-clamp((gy-lo)/px.y+.5,0.,1.))*(1.-step(gy,-.01)),who=h1(id+floor(s*991.));
        if(shop){float sill=1.-clamp((gy-lo)/px.y+.5,0.,1.);panel=sill;}
        // Behind the glass: a room, found by following the line of sight on into it.
        float drop=pow(h1(id+7.),style<.5?7.:2.8)*.95,blind=shop?0.:clamp(((gy-lo)/(hi-lo)-1.+drop)/(px.y/(hi-lo))+.5,0.,1.)*step(.06,drop);vec3 cloth=mix(vec3(.42,.4,.36),vec3(.3,.32,.33),h1(id+2.))*(.86+.14*step(.5,fract(gy/.02))*(1.-smoothstep(.004,.012,px.y)))*(style<.5?.38:.8);
        if(style>1.5&&!shop){float hem=min(fract(pf),1.-fract(pf))*pw,draw0=.05*h1(id+11.)*2.;blind=max(blind,(1.-smoothstep(draw0-.01,draw0+.01,hem))*step(.35,h1(id+13.)));}
        float RW=shop?B:B<.75?B*2.:B>3.?1.5:B,dep=shop?1.3:.9+.8*h1(id+6.),lamp=0.;vec3 room=vec3(0.),hue=mix(vec3(1.,.7,.4),vec3(.8,.92,1.),step(style<.5?.3:.65,h1(vec2(floor(id.x*.25),id.y)+9.)));
        if(near>0.&&bar+panel+blind<1.9){
          vec2 r=vec2(mod(i*B+q.x,RW),gy);vec3 t0=vec3(((look0.x>0.?RW:0.)-r.x)/look0.x,((look0.y>0.?(shop?.78:H):0.)-r.y)/look0.y,dep/look0.z);float t=min(t0.x,min(t0.y,t0.z));vec3 a=vec3(r,0.)+look0*t;vec2 rid=vec2(floor((i*B+q.x)/RW),j2);float rh=h1(rid+floor(s*313.));lamp=step(shop?.1:.66-.3*dusk,rh);
          vec3 tone=mix(vec3(.45,.42,.37),vec3(.33,.38,.42),h1(rid+3.));tone=t==t0.z?tone*(.7+.4*step(.4,h1(vec2(floor(a.x*5.),rid.y+rh*9.)))*step(a.y,.4)):t==t0.y?(look0.y>0.?vec3(.55):vec3(.16,.12,.085)):tone*.8;
          if(shop&&t!=t0.y){
            // Shelves of goods, clothes on stands, or the dim back of a café.
            float x1=t==t0.z?a.x:a.z+3.,rack=fract(a.y/.09);vec2 g=vec2(floor(x1*(rh<.45?24.:9.)),floor(a.y/.09));vec3 ware=.5+.5*cos(6.283*(h1(vec2(floor(x1*4.),g.y)+rh*9.)+vec3(0.,.33,.67)));ware=mix(vec3(dot(ware,vec3(.33))),ware,.35)*(.35+.5*h1(g));
            if(rh<.45)tone=a.y<.5?mix(vec3(.17,.14,.11),ware,step(rack,.3+.55*h1(g+3.))*step(.1,rack)):tone;
            else if(rh<.75)tone=mix(tone,ware*.8,step(abs(fract(x1*4.5)-.5),.2+.16*h1(g.xx))*step(.05,a.y)*step(a.y,.3+.05*h1(g.xx+2.)));
            else tone*=vec3(.55,.4,.28)*(.6+.5*step(.62,fract(x1*3.)));}
          float shine=lamp*(.55+.9*exp(-6.*pow(length(vec2(a.x-RW*.5,a.z-dep*.5)),2.))*step(0.,look0.y)*step(t0.y,min(t0.x,t0.z)));room=tone*(hue*shine*power*(shop?.95:.8)+pow(hazeTint,vec3(2.2))*.6*(.3+.7*airness)*exp(-a.z*1.7)*day.y);
        }
        room=mix(hue*mix(step(.8-.34*dusk,h1(id*1.3+floor(s*517.))),.2+.25*dusk,smoothstep(.12,.5,size0))*(.09+.42*dusk)*power,room,near);
        // Each pane hangs a little differently, so a front never shows one unbroken picture.
        vec3 nl=normalize(n0+side1*((h1(id+3.)-.5)*.05+(fract(pf)-.5)*.012)+vec3(0.,(h1(id+5.)-.5)*.045+(fract((gy-lo)/(hi-lo))-.5)*.01,0.));float grazing=pow(1.-max(0.,dot(-ray,nl)),5.),glint=shiny+(1.-shiny)*grazing;vec3 seen=mirror(vLand,reflect(ray,nl))*mix(coat,vec3(1.),grazing)*glint;
        c0=mix(tint,cloth,blind);g0=mix(room,cloth*.02,blind)*(1.-glint)+seen;r0=.07;metal0=0.;own=1.-bar;
        if(wood){float slat=seam(fract(q.x/.055),.12,px.x/.055);c0=mix(wall*.9,vec3(.2,.12,.07)*(1.-.3*slat),step(.5,fract(s*37.)));g0=vec3(0.);r0=.7;bar*=.3;}
        // Under the glass: dark glass on a tower, bronze or stone between the piers.
        vec3 under=style<.5?mix(tint*1.6,frame,.25):fract(s*11.9)<.6?vec3(.075,.068,.06)*(1.+.35*step(.5,fract(q.x/.07))*(1.-smoothstep(.02,.05,px.x))):wall*.72;c0=mix(c0,under,panel);g0=mix(g0,style<.5?seen*.8:vec3(0.),panel);r0=mix(r0,style<.5?.12:.5,panel);
        c0=mix(c0,frame,bar*(1.-.6*panel));g0*=1.-bar;r0=mix(r0,.45,bar);
        open1=mix(1.,k==${names.indexOf('balcony')}&&!shop?.5:.78,step(.04,deep));
        if(shop){float leaf=step(.5,h1(vec2(i,s*61.)))*step(abs(q.x-o.x-pw*.5),pw*.5)*step(gy,.42);c0=mix(c0,frame*.7,leaf*max(seam(fract(pf),.22,qx.x),step(gy,.09)));}
      }
      // The rail of a balcony stands in the plane of the wall, with whatever grows behind it.
      if(k==${names.indexOf('balcony')}&&!shop&&!gable){float up1=at2.y-o.y,tallRail=.17,rail=step(up1,tallRail);if(rail>0.){bool glassy=fract(s*43.)<.5;float bars=glassy?.32:max(seam(fract(at2.x/.032),.34,px.x/.032),step(tallRail-.016,up1));bars=mix(bars,.36,smoothstep(.008,.03,px.x));vec3 paint=glassy?vec3(.09,.12,.125):fract(s*47.)<.5?vec3(.06):vec3(.45);
          c0=mix(c0,paint,bars);g0=mix(g0,glassy?mirror(vLand,reflect(ray,n0))*(.1+.9*pow(1.-max(0.,dot(-ray,n0)),5.)):vec3(0.),glassy?.6:bars);sunny=mix(sunny,1.,bars);f0=normalize(mix(f0,vec3(0.,0.,1.),bars));}
        float leafy=step(.72,h1(vec2(i,j)+s*3.))*step(up1,.12+.1*n2(vec2(at2.x*14.,j*3.)))*smoothstep(.4,.55,n2(vec2(at2.x*4.+i*5.,j)));c0=mix(c0,green*(.5+1.2*n2(at2*40.)),leafy);g0*=1.-leafy;}
    }
    if(shop&&style>.5){
      // A fascia with the name of the shop, and on some of them an awning.
      float luck1=h1(vec2(i,s*91.));vec3 trade=.5+.5*cos(6.283*(luck1*1.7+vec3(0.,.33,.67)));trade=mix(vec3(dot(trade,vec3(.33))),trade,.42)*.24;float board=step(.62,y)*step(y,.76)*step(.05,at2.x)*step(at2.x,B-.05);wall=mix(wall,mix(trade,vec3(.05),step(.6,luck1)),board);c0=mix(c0,wall,step(.62,y));
      float letters=board*step(.655,y)*step(y,.725)*step(abs(at2.x-B*.5),B*.28)*step(.35,h1(vec2(floor(at2.x/.05),i*3.)))*step(.2,fract(at2.x/.05));wall=mix(wall,vec3(.6,.57,.5),letters*detail);g0+=vec3(1.,.8,.55)*letters*.25*power*(1.-hole)*step(.5,luck1);
      float awning=step(.55,h1(vec2(i,s*71.)))*step(.45,y)*step(y,.62)*step(.05,at2.x)*step(at2.x,B-.05);if(awning>.5){vec3 cloth=mix(trade*1.9,vec3(.52,.5,.46),step(.5,fract(at2.x/.16)));c0=cloth*(.75+.5*(y-.45)/.17);wall=c0;hole=0.;f0=vec3(0.,.55,.83);facing=f0;g0=vec3(0.);sunny=1.;wallSun=1.;}
      else sunny*=mix(1.,ledge(.62-y,.03,sun0,soft),hole);
      sunny*=step(.55,h1(vec2(i,s*71.)))>.5&&y<.45?ledge(.45-y,.17,sun0,.03):1.;
    }
    if(shop)share=style<.5?.75:.5;
    base=mix(wall,c0,hole*detail);glow+=g0*(shop?max(hole,step(.62,y)):hole)*detail;rough=mix(rough,r0,hole*detail);metal=mix(style<.5?.25:0.,metal0,hole*detail);facing=mix(facing,f0,hole*detail);day.x*=mix(wallSun,sunny,hole*detail);day.y*=mix(1.,open1,hole*detail);
    if(detail<1.&&share>0.){
      // Too far off to tell the windows apart: what they come to on the average.
      // Windows gather into groups, two by two, as they shrink, so there is always something to see and
      // nothing that flickers.
      float lv=max(0.,log2(size0/.32)),l0=floor(lv);vec2 cell=vec2(floor(x/max(.3,min(B,.62))),j);float some=mix(h1(floor(cell/exp2(l0))+s*19.),h1(floor(cell/exp2(l0+1.))+s*19.),lv-l0),calm=1.-.45*smoothstep(1.,4.,lv);some=.5+(some-.5)*calm;
      vec2 lost=clamp(1.-abs(sun0.xy)/max(sun0.z,.05)*deep/vec2(max(.05,o.z-o.x),through?99.:max(.05,o.w-o.y)),0.,1.);float grazing=pow(1.-max(0.,dot(-ray,n0)),5.),glint=shiny+(1.-shiny)*grazing,far=1.-detail;
      // Lamps behind the glass: window by window as long as they can be told apart; then no more than
      // a shimmer round their average, with a storey here and there that works late.
      float alight=.2+.14*dusk,lone=step(1.-alight,h1(cell*1.7+s*83.)),late=h1(vec2(j,s*37.)),blur0=smoothstep(.1,1.1,lv);
      float lights0=mix(lone,alight*(.04+3.*some*some*some*some+1.2*step(.93,late)*(1.-smoothstep(1.5,3.,lv))),blur0)*(.05+.44*dusk)*mix(.55,1.25,h1(vec2(s*61.,3.)));
      vec3 avg=mix(wall,mix(tint*1.3,style<.5?frame*.5:vec3(.33,.32,.3),style<.5?.12:.28*smoothstep(.55,.95,some)),share);base=mix(base,avg,far);
      glow+=(mirror(vLand,reflect(ray,normalize(n0+side1*(some-.5)*.05+vec3(0.,.05*(some-.5),0.))))*mix(coat,vec3(1.),grazing)*glint*(.5+some)+mix(vec3(1.,.75,.5),vec3(.8,.9,1.),step(.62,fract(s*29.)))*lights0*power)*share*far;day.x*=mix(1.,mix(1.,lost.x*lost.y,share),far);rough=mix(rough,mix(.78,.2,share),far);metal*=1.-far;own=max(own,share*far);
    }
    // Now and then a floor of machines behind louvres.
    if(tall>12.&&!shop&&!solid&&mod(j+floor(s*9.),11.+floor(s*7.))<.5&&j>0.){float slat=.5+.5*step(.45,fract(y/.045));slat=mix(slat,.75,smoothstep(.01,.03,px.y));base=mix(vec3(.1,.105,.11),frame,.45)*slat;own=0.;glow=vec3(0.);rough=.6;metal=.2;facing=vec3(0.,0.,1.);}
  }
  // Rain streaks, soot under every edge and dirt where the wall meets the street.
  float glassed=smoothstep(.3,.1,rough);base*=mix(.82+.26*n2(vec2(vFace.x*1.9+s*40.,y*.13)),1.,glassed);base*=mix(.62,1.,smoothstep(-.3,1.3,y));
}
{vec3 up2=normalMatrix*vec3(0.,1.,0.),n1=normalize(vNormal),t1=cross(n1,up2);if(part<-.5)lean+=t1*facing.x+up2*facing.y+n1*(facing.z-1.);}
`
