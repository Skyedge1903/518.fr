// Original SDF from the first desktop redesign.
export const metal = `
        precision highp float;
        uniform vec2 uResolution;
        uniform float uTime;
        uniform vec2 uPointer;
        #define MAX_STEPS 78
        #define MAX_DIST 7.0
        #define SURF_DIST 0.001
        float hash(float n){ return fract(sin(n)*43758.5453123); }
        float smin(float a,float b,float k){ float h=clamp(.5+.5*(b-a)/k,0.0,1.0); return mix(b,a,h)-k*h*(1.0-h); }
        float sdSphere(vec3 p,float r){ return length(p)-r; }
        vec3 orbit(float i,float t){
          float a=t*(.08+hash(i)*.12)+i*3.7;
          float r=.55+hash(i*2.1)*.35;
          return vec3(cos(a)*r,sin(a*.8)*r*.7,sin(a)*.3);
        }
        float sceneSDF(vec3 p){
          float d=10.0;
          for(int i=0;i<14;i++){
            float fi=float(i);
            vec3 c=orbit(fi,uTime);
            c.xy += uPointer*.13;
            float radius=mix(.10,.18,hash(fi*2.9));
            float wobble=sin(uTime+fi)*.015;
            d=smin(d,sdSphere(p-c,radius+wobble),.22);
          }
          return d;
        }
        vec3 normalAt(vec3 p){
          float e=.001;
          return normalize(vec3(sceneSDF(p+vec3(e,0.,0.))-sceneSDF(p-vec3(e,0.,0.)),sceneSDF(p+vec3(0.,e,0.))-sceneSDF(p-vec3(0.,e,0.)),sceneSDF(p+vec3(0.,0.,e))-sceneSDF(p-vec3(0.,0.,e))));
        }
        float march(vec3 ro,vec3 rd){
          float dO=0.;
          for(int i=0;i<MAX_STEPS;i++){
            vec3 p=ro+rd*dO; float dS=sceneSDF(p);
            if(dS<SURF_DIST) return dO;
            dO+=dS; if(dO>MAX_DIST) break;
          }
          return -1.;
        }
        void main(){
          vec2 uv=(gl_FragCoord.xy/uResolution-.5)*2.;
          uv.x*=uResolution.x/uResolution.y;
          vec3 ro=vec3(uv,-3.8);
          vec3 rd=normalize(vec3(uPointer.x*.045,-uPointer.y*.045,1.));
          float t=march(ro,rd);
          if(t<0.){ gl_FragColor=vec4(0.,0.,0.,0.); return; }
          vec3 p=ro+rd*t; vec3 n=normalAt(p);
          vec3 light=normalize(vec3(.4,1.,-.5)); vec3 view=normalize(-rd);
          float diffuse=max(dot(n,light),0.);
          float spec=pow(max(dot(reflect(-light,n),view),0.),36.);
          float fresnel=pow(1.-max(dot(n,view),0.),3.);
          float rim=pow(1.-max(dot(n,view),0.),1.8);
          vec3 violet=vec3(.385,.235,.91);
          vec3 lavender=vec3(.73,.62,1.);
          vec3 color=violet*(.18+diffuse*.85)+vec3(1.)*spec+lavender*fresnel*1.1;
          color+=lavender*rim*.22;
          float alpha=clamp(.72+fresnel*.28,0.,1.);
          gl_FragColor=vec4(color,alpha);
        }
      `;
