// Integrate inverse radius u = Rs / r along the light ray in its orbital plane.
// A thin luminous disc and an artistic colour ramp stand in for radiative transfer.
export const horizon = `
precision highp float;
uniform vec2 uResolution, uPointer;
uniform float uTime;
uniform sampler2D uNoise;
float noise(vec2 p){return texture2D(uNoise,p/256.).r;}
vec3 disc(float u, float angle, float side){
 float r=1./max(.001,u);
 float falloff=smoothstep(1.7,3.3,r)*(1.-smoothstep(4.8,11.4,r));
 float spin=uTime*2.7*pow(3./max(r,1.),1.5);
 float phi=angle+spin+2.3*log(r);
 vec2 p=vec2(4.*cos(phi),r*9.+sin(phi)*.64+uTime*.56);
 float cloud=noise(p)*.44+noise(p*2.6)*.28+noise(p*6.)*.19+noise(p*12.)*.09;
 float light=falloff*(.38+pow(cloud,3.)*5.2)*pow(3.35/r,1.27)*(1.-side*.48);
 vec3 hue=mix(vec3(.24,.062,.95),vec3(.68,.35,1.),(1.-smoothstep(2.8,7.,r)));
 return hue*light+vec3(1.,.8,.65)*pow(light,2.)*.38;
}
void main(){
 vec2 uv=(gl_FragCoord.xy-.5*uResolution)/min(uResolution.x,uResolution.y*1.23);
 uv-=uPointer*.022;
 float a=.32+uPointer.x*.17+.03*sin(uTime*.31);
 vec2 p=mat2(cos(a),-sin(a),sin(a),cos(a))*uv*22.;
 float b=max(.001,length(p));
 vec2 d=p/b;
 float elevation=.21+.095*uPointer.y+.024*sin(uTime*.23);
 float sn=sin(elevation),cs=cos(elevation);
 float crossing=atan(sn,-cs*d.y);
 float az=atan(cos(crossing)*cs-d.y*sin(crossing)*sn,d.x*sin(crossing));
 float u=0.,v=1./b;
 vec3 light=vec3(0.);
 float trans=1.;
 const float h=.13;
 for(int i=0;i<52;i++){
   float prev=u;
   float mid=u+v*h*.5;
   u+=h*(v+h*.5*u*(1.5*u-1.));
   v+=h*mid*(1.5*mid-1.);
   float phi=float(i+1)*h;
   if(phi>=crossing){
     float hit=mix(u,prev,(phi-crossing)/h);
     if(hit>0.){
       light+=disc(hit,az,d.x)*trans;
       trans*=.64;
     }
     crossing+=3.14159265;
     az+=3.14159265;
   }
   if(u>1.||u<0.)break;
 }
 float edge=abs(b-2.598);
 float ring=.86*exp(-edge*24.)+.24*exp(-edge*4.);
 light+=vec3(.76,.49,1.)*ring*(1.-d.x*.35);
 light+=vec3(.28,.055,.86)*(.24*exp(-abs(p.y)*.9)*(1.-smoothstep(8.,11.,b))+.14*exp(-edge*.7))*smoothstep(2.55,3.4,b);
 vec2 star=uv*380.*(1.-6.75/(b*b));
 float seed=noise(floor(star)+.5);
 float sparkle=smoothstep(.979,1.,seed)*exp(-23.*dot(fract(star)-.5,fract(star)-.5));
 light+=vec3(.72,.58,1.)*sparkle*smoothstep(2.7,4.,b);
 vec3 col=1.-exp(-light*1.46);
 float alpha=max(1.-smoothstep(2.56,2.7,b),max(col.r,max(col.g,col.b)));
 gl_FragColor=vec4(col/max(.001,alpha),alpha);
}
`;

