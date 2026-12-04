import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

// Stage 3 (factory floor): the sewing machine the knit strip feeds through, then the
// finished T-shirt it becomes. Both glTF models are CC BY 4.0 (credited in the footer).

const DRACO_CDN = 'https://www.gstatic.com/draco/versioned/decoders/1.5.7/';
const MACHINE_URL = '/models/sewing-machine.glb';
const TEE_URL = '/models/tshirt.glb';

// Machine-local landmarks after normalising to 2.4 units wide (measured from the model)
export const MACHINE_WIDTH = 2.4;
const NEEDLE = new THREE.Vector3(-0.85, -0.315, 0.05); // presser foot / needle plate contact
const NEEDLE_TOP = -0.08; // needle bar exit under the head

const smooth = (a, b, x) => {
  const t = Math.min(Math.max((x - a) / (b - a), 0), 1);
  return t * t * (3 - 2 * t);
};

/** Centre a loaded scene on the origin and scale its largest side to `size`. */
function normalise(object, size) {
  const box = new THREE.Box3().setFromObject(object);
  const dim = box.getSize(new THREE.Vector3());
  const centre = box.getCenter(new THREE.Vector3());
  const k = size / Math.max(dim.x, dim.y, dim.z);
  object.scale.multiplyScalar(k);
  object.position.sub(centre.multiplyScalar(k));
  const pivot = new THREE.Group();
  pivot.add(object);
  return pivot;
}

function fadeable(object) {
  const mats = [];
  object.traverse((o) => {
    if (!o.isMesh) return;
    o.frustumCulled = false;
    const list = Array.isArray(o.material) ? o.material : [o.material];
    list.forEach((m) => {
      // dithered alpha: fades without the sorting errors of blended transparency
      m.transparent = false;
      m.alphaHash = true;
      m.envMapIntensity = 1;
      m.needsUpdate = true;
      mats.push(m);
    });
  });
  return (opacity) => mats.forEach((m) => (m.opacity = opacity));
}

export function createModels({ renderer, scene, mobile = false }) {
  const root = new THREE.Group();
  root.visible = false;
  scene.add(root);

  // studio environment for crisp metal and enamel reflections (generated, no network)
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex; // the fabric ShaderMaterials ignore it

  // three-point studio lighting
  const key = new THREE.DirectionalLight(0xfff1e0, 2.4);
  key.position.set(-3, 4.5, 5);
  const rim = new THREE.DirectionalLight(0xcfe3ff, 3.2);
  rim.position.set(3.5, 2.5, -4.5);
  const fill = new THREE.HemisphereLight(0xffffff, 0x1a1c20, 0.45);
  root.add(key, rim, fill);

  // machine stage: three-quarter view, head end toward the camera
  const machineStage = new THREE.Group();
  machineStage.rotation.y = 0.6;
  root.add(machineStage);
  const teeStage = new THREE.Group();
  root.add(teeStage);

  // procedural needle: the model is one merged mesh, so the stitching motion is ours
  const needleLen = NEEDLE_TOP - NEEDLE.y + 0.06;
  const needle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0055, 0.0035, needleLen, 10),
    new THREE.MeshStandardMaterial({ color: 0xd9dde2, metalness: 1, roughness: 0.18, alphaHash: true })
  );
  needle.position.set(NEEDLE.x, NEEDLE.y + needleLen / 2, NEEDLE.z);
  machineStage.add(needle);

  const state = { machine: null, tee: null, fadeMachine: null, fadeTee: null, teeMat: null };

  const draco = new DRACOLoader().setDecoderPath(DRACO_CDN);
  const loader = new GLTFLoader().setDRACOLoader(draco);
  let started = false;
  const load = () => {
    if (started) return;
    started = true;
    loader.load(
      MACHINE_URL,
      (gltf) => {
        const m = normalise(gltf.scene, MACHINE_WIDTH);
        machineStage.add(m);
        state.machine = m;
        state.fadeMachine = fadeable(m);
      },
      undefined,
      (err) => console.warn('Sewing machine model failed to load.', err)
    );
    loader.load(
      TEE_URL,
      (gltf) => {
        const t = normalise(gltf.scene, 1.9);
        // Plain cotton body: the source texture carries a third-party print, so it is
        // replaced with an unbranded knit material dyed to the lab's current shade.
        const mat = new THREE.MeshPhysicalMaterial({
          color: 0xefeae0,
          roughness: 0.86,
          metalness: 0,
          sheen: 1,
          sheenRoughness: 0.55,
          sheenColor: new THREE.Color(0xffffff),
          side: THREE.DoubleSide,
          alphaHash: true,
        });
        t.traverse((o) => {
          if (o.isMesh) {
            o.material?.map?.dispose();
            o.material?.dispose();
            o.material = mat;
          }
        });
        teeStage.add(t);
        state.tee = t;
        state.teeMat = mat;
        state.fadeTee = (op) => (mat.opacity = op);
      },
      undefined,
      (err) => console.warn('T-shirt model failed to load.', err)
    );
  };

  // layout: left half on desktop, upper band on phones
  const base = mobile
    ? { pos: new THREE.Vector3(0, 1.05, 0), scale: 0.7 }
    : { pos: new THREE.Vector3(0.32, 0.0, 0), scale: 0.82 };
  root.position.copy(base.pos);
  root.scale.setScalar(base.scale);

  const tmp = new THREE.Vector3();
  const tmpC = new THREE.Color();
  const qStrip = new THREE.Quaternion();
  // sheet x → machine back (feed direction), sheet y → machine left, sheet normal → up
  const qLocal = new THREE.Quaternion().setFromRotationMatrix(
    new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, -1), new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0, 1, 0))
  );

  return {
    load,
    /** World pose for the fabric strip: lying on the needle plate, fed front → back. */
    stripPose(outPos, outQuat) {
      root.updateMatrixWorld();
      outPos.copy(NEEDLE).add(tmp.set(0, 0.004, 0));
      machineStage.localToWorld(outPos);
      machineStage.getWorldQuaternion(qStrip);
      outQuat.copy(qStrip).multiply(qLocal);
      return base.scale;
    },
    update(t, dt, { models, strip, reveal, pointer, dyeColor, reduced }) {
      const presence = models;
      root.visible = presence > 0.002 && (state.machine || state.tee);
      if (!root.visible) return;

      // machine: arrives with the strip, recedes and dims as the garment is revealed
      const mOut = smooth(0.0, 0.55, reveal);
      const mOp = presence * (1 - mOut);
      machineStage.visible = mOp > 0.002;
      machineStage.position.set(0, mOut * 0.35, -mOut * 0.8);
      const par = reduced ? 0 : 1;
      machineStage.rotation.y = 0.6 + pointer.x * 0.08 * par + Math.sin(t * 0.2) * 0.02;
      machineStage.rotation.x = -pointer.y * 0.03 * par;
      // a hint of motor vibration while stitching
      const stitching = strip > 0.6 && reveal < 0.4 && !reduced;
      machineStage.position.y += stitching ? Math.sin(t * 90) * 0.0012 : 0;
      state.fadeMachine?.(mOp);

      // needle: high-speed stitch stroke
      needle.material.opacity = mOp;
      const stroke = stitching ? Math.sin(t * 2 * Math.PI * 9) * 0.5 + 0.5 : 0.85;
      needle.position.y = NEEDLE.y - 0.012 + needleLen / 2 + stroke * 0.06;

      // finished T-shirt: rises into the machine's place, turning slowly
      const tIn = smooth(0.35, 1.0, reveal);
      const tOp = presence * tIn;
      teeStage.visible = tOp > 0.002 && !!state.tee;
      teeStage.position.set(-0.1, (1 - tIn) * -0.35 + Math.sin(t * 0.5) * 0.02, 0);
      teeStage.scale.setScalar(0.86 + 0.14 * tIn);
      teeStage.rotation.y = (reduced ? 0 : Math.sin(t * 0.22) * 0.5) + pointer.x * 0.3 * par - (1 - tIn) * 0.6;
      teeStage.rotation.x = 0.04 - pointer.y * 0.06 * par;
      state.fadeTee?.(tOp);
      // dyed to the lab shade, held a touch under white so ACES keeps the knit's form
      if (state.teeMat && dyeColor) state.teeMat.color.lerp(tmpC.copy(dyeColor).multiplyScalar(0.8), 1 - Math.exp(-3 * dt));
    },
    dispose() {
      draco.dispose();
      envTex.dispose();
      pmrem.dispose();
      root.traverse((o) => {
        if (o.isMesh) {
          o.geometry.dispose();
          (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => {
            Object.values(m).forEach((v) => v?.isTexture && v.dispose());
            m.dispose();
          });
        }
      });
      scene.remove(root);
    },
  };
}
