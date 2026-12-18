const Particles = (() => {
  let bodies = [],
    elapsed = 0;
  function reset() {
    bodies = [];
    for (let sign of [-1, 1])
      for (let i = 0; i < 512; i++) {
        const a = i * 2.39996,
          r = 74 * Math.sqrt(i / 512),
          speed = 0.23 * Math.sqrt(r / 74);
        bodies.push({
          x: sign * 84 + Math.cos(a) * r,
          y: sign * 33 + Math.sin(a) * r,
          vx: -sign * Math.sin(a) * speed,
          vy: sign * Math.cos(a) * speed,
          sign,
        });
      }
    elapsed = 0;
  }
  reset();

  function tick() {
    for (let i = 0; i < bodies.length; i++) {
      const a = bodies[i];
      for (let j = 0; j < i; j++) {
        const b = bodies[j],
          x = b.x - a.x,
          y = b.y - a.y,
          d2 = x * x + y * y + 81;
        const strength = (0.0140625 * a.sign * b.sign) / (d2 * Math.sqrt(d2));
        a.vx += x * strength;
        a.vy += y * strength;
        b.vx -= x * strength;
        b.vy -= y * strength;
      }
    }
    for (const p of bodies) {
      p.x += p.vx;
      p.y += p.vy;
    }
    if (++elapsed >= 760) reset();
  }
  return {
    tick,
    reset,
    get bodies() {
      return bodies;
    },
  };
})();
if (typeof module !== "undefined") module.exports = Particles;

// Two floating-point textures hold (x,y,vx,vy). No per-frame CPU readback.
function createJanusGPU() {
  const view = document.createElement("canvas");
  view.width = view.height = 900;
  const gl = view.getContext("webgl2", {depth:false, antialias:false});
  if (!gl?.getExtension("EXT_color_buffer_float")) return null;
  try {
    function program(vertex, fragment) {
      const result = gl.createProgram();
      for (const [type, source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]) {
        const shader = gl.createShader(type);
        gl.shaderSource(shader, "#version 300 es\nprecision highp float;\nuniform highp sampler2D field;\n"+source);
        gl.compileShader(shader);
        if (!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
        gl.attachShader(result,shader);
        gl.deleteShader(shader);
      }
      gl.linkProgram(result);
      if (!gl.getProgramParameter(result,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(result));
      return result;
    }
    const integrate = program(`
      void main(){
        gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0.,1.);
      }`,`
      out vec4 nextState;
      void main(){
        ivec2 ij=ivec2(gl_FragCoord.xy);
        vec4 p=texelFetch(field,ij,0);
        vec2 a=vec2(0.);
        for(int i=0;i<1024;i++){
          vec2 d=texelFetch(field,ivec2(i%32,i/32),0).xy-p.xy;
          float inv=inversesqrt(dot(d,d)+81.);
          float signPair=((ij.y<16)==(i<512))?1.:-1.;
          a+=d*(signPair*inv*inv*inv);
        }
        p.zw+=.0140625*a;
        nextState=vec4(p.xy+p.zw,p.zw);
      }`);
    const render = program(`
      out vec3 tint;
      out vec2 speed;
      void main(){
        int i=gl_VertexID;
        vec4 p=texelFetch(field,ivec2(i%32,i/32),0);
        gl_Position=vec4(p.xy/vec2(225.,-225.),0.,1.);
        gl_PointSize=26.;
        speed=p.zw;
        tint=i<512?vec3(.57,.33,1.):vec3(1.,.51,.79);
      }`,`
      in vec3 tint;
      in vec2 speed;
      out vec4 light;
      void main(){
        vec2 p=(gl_PointCoord-.5)*13.;
        vec2 v=13.*speed;
        vec2 q=p+v*clamp(-dot(p,v)/max(dot(v,v),.001),0.,1.);
        float r=dot(p,p);
        float b=.8*exp(-r*.7)+.42*exp(-dot(q,q)*2.)+.105*exp(-r*.085);
        light=vec4(tint*b,b);
      }`);
    const buffers = [0,1].map(()=>{
      const texture=gl.createTexture(), target=gl.createFramebuffer();
      gl.bindTexture(gl.TEXTURE_2D,texture);
      gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA32F,32,32);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
      gl.bindFramebuffer(gl.FRAMEBUFFER,target);
      gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,texture,0);
      if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE) throw Error("FBO");
      return {texture,target};
    });
    let time=0;
    function reset(){
      time=0;
      const data=Particles.bodies.flatMap(p=>[p.x,p.y,p.vx,p.vy]);
      gl.bindTexture(gl.TEXTURE_2D,buffers[0].texture);
      gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,32,32,gl.RGBA,gl.FLOAT,new Float32Array(data));
    }
    reset();
    return {view,reset,tick(){
      if(time>=760) reset();
      const src=buffers[time%2], dst=buffers[++time%2];
      gl.disable(gl.BLEND);
      gl.bindFramebuffer(gl.FRAMEBUFFER,dst.target);
      gl.bindTexture(gl.TEXTURE_2D,src.texture);
      gl.viewport(0,0,32,32);
      gl.useProgram(integrate);
      gl.drawArrays(gl.TRIANGLES,0,3);
      gl.bindFramebuffer(gl.FRAMEBUFFER,null);
      gl.bindTexture(gl.TEXTURE_2D,dst.texture);
      gl.viewport(0,0,900,900);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE,gl.ONE);
      gl.useProgram(render);
      gl.drawArrays(gl.POINTS,0,1024);
    }};
  } catch(error) {
    console.warn("Janus · calcul CPU",error);
    return null;
  }
}
