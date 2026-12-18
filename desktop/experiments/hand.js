// The STL is a single palm with four fused digits and two thumb components.
// Assign the thumb by connected component at export time, then bend on the GPU.
const renderer = new THREE.WebGLRenderer({
  canvas: document.querySelector("canvas"),
  alpha: true,
  antialias: true,
});
renderer.setPixelRatio(Math.min(1.6, devicePixelRatio));
renderer.setSize(450, 450);
const scene = new THREE.Scene();
const camera = new THREE.OrthographicCamera(-120, 120, 120, -120, 1, 900);
camera.position.z = 400;
scene.add(new THREE.HemisphereLight(0xffedff, 0x7555eb, 0.85));
for (const [color, x, y, z, intensity] of [
  [0xf4deff, -3, 5, 4, 1.7],
  [0x765aff, 3, 1, 1, 1.5],
  [0xb779ff, 2, 4, -3, 2],
]) {
  const lamp = new THREE.DirectionalLight(color, intensity);
  lamp.position.set(x, y, z);
  scene.add(lamp);
}
const phase = { value: 0 };
const material = new THREE.MeshStandardMaterial({
  color: 0x9966ff,
  metalness: 0.37,
  roughness: 0.36,
  side: THREE.DoubleSide,
});
material.onBeforeCompile = (shader) => {
  shader.uniforms.phase = phase;
  shader.vertexShader =
    `
 attribute float thumb;
 uniform float phase;
 void bend(inout vec3 p,inout vec3 n,vec2 pivot,float angle,float weight){
   float a=angle*weight;
   mat2 rot=mat2(cos(a),sin(a),-sin(a),cos(a));
   p.yz=pivot+rot*(p.yz-pivot);
   n.yz=rot*n.yz;
 }
 ` +
    shader.vertexShader
      .replace(
        "#include <beginnormal_vertex>",
        `
 vec3 objectNormal=normal;
 vec3 posed=position;
 // Segment axes follow the lengths and resting curvature of the printed model.
 if(thumb>.5){
   float a=.222*(1.-cos(phase-.54));
   mat2 rot=mat2(cos(a),sin(a),-sin(a),cos(a));
   posed.xz=vec2(88.,25.)+rot*(posed.xz-vec2(88.,25.));
   objectNormal.xz=rot*objectNormal.xz;
   bend(posed,objectNormal,vec2(-73.,57.),a*.56,smoothstep(-79.,-67.,position.y));
 }else{
   float axis=position.x+.14*position.y;
   float digit=step(7.,axis)+step(36.,axis)+step(64.,axis);
   float curl=.5-.5*cos(phase-.28*digit);
   vec3 base=digit<.5?vec3(-38.,20.,.76):digit<1.5?vec3(-33.,14.,.94):digit<2.5?vec3(-30.,10.,1.):vec3(-28.,10.,.97);
   float middle=base.x+43.*base.z,tip=middle+29.*base.z;
   bend(posed,objectNormal,vec2(tip,base.y+23.),.34*curl,smoothstep(tip-4.,tip+4.,position.y));
   bend(posed,objectNormal,vec2(middle,base.y+8.),.68*curl,smoothstep(middle-5.,middle+5.,position.y));
   bend(posed,objectNormal,base.xy,.66*curl,smoothstep(base.x-7.,base.x+7.,position.y));
 }
 `,
      )
      .replace("#include <begin_vertex>", "vec3 transformed=posed;");
};
async function start() {
  const [stl, labels] = await Promise.all(
    ["hand.stl", "thumb.bin"].map((url) =>
      fetch(url).then((r) => r.arrayBuffer()),
    ),
  );
  const geometry = new THREE.STLLoader().parse(stl);
  geometry.setAttribute(
    "thumb",
    new THREE.BufferAttribute(new Uint8Array(labels), 1),
  );
  const hand = new THREE.Mesh(geometry, material);
  hand.position.set(-56, 32, -32);
  const wrist = new THREE.Group();
  wrist.add(hand);
  scene.add(wrist);
  let target = 0;
  document.onpointermove = (e) => (target = e.clientX / 450 - 0.5);
  document.onpointerleave = () => (target = 0);
  renderer.setAnimationLoop((ms) => {
    phase.value = ms * 0.00128;
    wrist.rotation.y +=
      (-0.45 + 0.32 * Math.sin(ms * 0.00059) + target - wrist.rotation.y) *
      0.065;
    wrist.rotation.z = -0.1;
    renderer.render(scene, camera);
  });
}
start();
