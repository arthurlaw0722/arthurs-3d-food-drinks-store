console.log("app.js is running");

import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const container = document.getElementById('scene-container');

const productName = document.getElementById('productName');
const productDescription = document.getElementById('productDescription');

const scene = new THREE.Scene();
scene.background = null;

const camera = new THREE.PerspectiveCamera(
  50,
  container.clientWidth / container.clientHeight,
  0.1,
  1000
);

camera.position.set(0, 1.4, 5);

const renderer = new THREE.WebGLRenderer({
  antialias: true,
  alpha: true
});

renderer.setSize(container.clientWidth, container.clientHeight);
renderer.setPixelRatio(window.devicePixelRatio);

// Reduce over-brightness
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.75;

container.appendChild(renderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.target.set(0, 0, 0);

// Softer light
const ambientLight = new THREE.AmbientLight(0xffffff, 0.65);
scene.add(ambientLight);

const directionalLight = new THREE.DirectionalLight(0xffffff, 0.85);
directionalLight.position.set(4, 6, 4);
scene.add(directionalLight);

// Extra soft fill light to reduce dark shadow
const fillLight = new THREE.DirectionalLight(0xffffff, 0.55);
fillLight.position.set(-4, 3, -4);
scene.add(fillLight);

// Hemisphere light 
const hemiLight = new THREE.HemisphereLight(0xffffff, 0x8d6e63, 0.45);
scene.add(hemiLight);

// Warm store light, stronger and closer
const warmLight = new THREE.PointLight(0xffa85c, 0, 8);
warmLight.position.set(0, 2.2, 2.5);
scene.add(warmLight);

// Ground shadow-like plane
const floor = new THREE.Mesh(
  new THREE.CircleGeometry(1.8, 64),
  new THREE.MeshBasicMaterial({
    color: 0xd8c6b3,
    transparent: true,
    opacity: 0.25
  })
);
floor.rotation.x = -Math.PI / 2;
floor.position.y = -1.15;
scene.add(floor);

const loader = new GLTFLoader();

let products = [];
let currentModel = null;
let currentProduct = null;

let rotating = false;
let wireframeMode = false;
let currentLightMode = 'normal';

let specialAnimationActive = false;
let complexAnimationActive = false;
let animationStartTime = 0;
const specialAnimationDuration = 7;

const clock = new THREE.Clock();

async function loadProducts() {
  try {
    const response = await fetch('data/products.json');
    products = await response.json();

    loadProduct(products[0]);
  } catch (error) {
    console.error('Could not load products.json:', error);
  }
}

function loadProduct(product) {
  if (!product) return;

  currentProduct = product;
  productName.textContent = product.name;
  productDescription.textContent = product.description;

  rotating = false;
  specialAnimationActive = false;
  complexAnimationActive = false;

  if (currentModel) {
    scene.remove(currentModel);
    currentModel = null;
  }

  loader.load(
    product.model,
    (gltf) => {
      const rawModel = gltf.scene;

      // Create a wrapper group.
      // This fixes models with bad origin / high position.
      const modelGroup = new THREE.Group();
      modelGroup.add(rawModel);

      normalizeModel(rawModel, modelGroup);

      // Improve Sprite visibility only
      improveSpriteMaterial(rawModel, product.id);

      modelGroup.userData.baseScale = modelGroup.scale.clone();

      currentModel = modelGroup;
      scene.add(currentModel);

      if (wireframeMode) {
        setWireframe(currentModel, true);
      }

      resetCamera();
    },
    undefined,
    (error) => {
      console.error('Model loading error:', error);
      productDescription.textContent =
        'Model could not be loaded. Please check the model file name and path.';
    }
  );
}

function normalizeModel(rawModel, modelGroup) {
  // Get bounding box before scaling
  const box = new THREE.Box3().setFromObject(rawModel);
  const center = box.getCenter(new THREE.Vector3());
  const size = box.getSize(new THREE.Vector3());

  // Move raw model center to origin
  rawModel.position.x -= center.x;
  rawModel.position.y -= center.y;
  rawModel.position.z -= center.z;

  // Scale model to fit viewer
  const maxDimension = Math.max(size.x, size.y, size.z);
  let scale = 2.2 / maxDimension;

  // Specific adjustment for tall can model
  if (currentProduct && currentProduct.id === 'sprite') {
    scale = 1.65 / maxDimension;
  }

  modelGroup.scale.set(scale, scale, scale);

  // Put model slightly above floor
  modelGroup.position.set(0, 0, 0);
}

function improveSpriteMaterial(model, productId) {
  if (productId !== 'sprite') return;

  model.traverse((child) => {
    if (child.isMesh && child.material) {
      const materials = Array.isArray(child.material)
        ? child.material
        : [child.material];

      materials.forEach((material) => {
        material.metalness = 0.0;
        material.roughness = 0.45;

        // Only brighten darker materials
        // Not brighten the can top
        if (material.color) {
          const brightness =
            (material.color.r + material.color.g + material.color.b) / 3;

          if (brightness < 0.65) {
            material.color.multiplyScalar(0.5);
            material.emissive = new THREE.Color(0x080808);
            material.emissiveIntensity = 0.03;
          } else {
            material.emissive = new THREE.Color(0x000000);
            material.emissiveIntensity = 0.0;
          }
        }

        material.needsUpdate = true;
      });
    }
  });
}

function setWireframe(object, enabled) {
  object.traverse((child) => {
    if (child.isMesh && child.material) {
      if (Array.isArray(child.material)) {
        child.material.forEach((material) => {
          material.wireframe = enabled;
        });
      } else {
        child.material.wireframe = enabled;
      }
    }
  });
}

function resetCamera() {
  // Stop model animation and return model to normal position
  rotating = false;
  specialAnimationActive = false;
  complexAnimationActive = false;

  // Reset wireframe mode
  wireframeMode = false;

  if (currentModel) {
    currentModel.position.set(0, 0, 0);
    currentModel.rotation.set(0, 0, 0);

  if (currentModel.userData.baseScale) {
    currentModel.scale.copy(currentModel.userData.baseScale);
   }
    // Turn off wireframe on the current model
    setWireframe(currentModel, false);
  }

  // Reset lighting mode
  setLightingMode('normal');

  // Reset camera and orbit target
  camera.position.set(0, 1.4, 5);
  controls.target.set(0, 0, 0);
  controls.update();
}

function setCameraView(view) {
  if (view === 'front') {
    camera.position.set(0, 1.2, 5);
  }

  if (view === 'top') {
    camera.position.set(0, 5, 0.1);
  }

  if (view === 'close') {
    camera.position.set(0, 1, 2.6);
  }

  controls.target.set(0, 0, 0);
  controls.update();
}

function setLightingMode(mode) {
  currentLightMode = mode;

  if (mode === 'normal') {
    scene.background = new THREE.Color(0xf3eadf);

    ambientLight.intensity = 0.5;
    directionalLight.intensity = 0.85;
    fillLight.intensity = 0.55;
    hemiLight.intensity = 0.45;
    warmLight.intensity = 0;

    renderer.toneMappingExposure = 0.7;
  }

  if (mode === 'dim') {
    scene.background = new THREE.Color(0xe8ded2);

    ambientLight.intensity = 0.15;
    directionalLight.intensity = 0.18;
    fillLight.intensity = 0.12;
    hemiLight.intensity = 0.12;
    warmLight.intensity = 0;

    renderer.toneMappingExposure = 0.55;
  }

  if (mode === 'warm') {
    scene.background = new THREE.Color(0xffead2);

    ambientLight.intensity = 0.38;
    directionalLight.intensity = 0.45;
    fillLight.intensity = 0.25;
    hemiLight.intensity = 0.28;
    warmLight.intensity = 2.8;

    renderer.toneMappingExposure = 0.68;
  }
}

function playSpecialAnimation() {
  if (!currentModel || !currentProduct) return;

  specialAnimationActive = true;
  complexAnimationActive = false;
  animationStartTime = performance.now();

  currentModel.position.set(0, 0, 0);
  currentModel.rotation.set(0, 0, 0);

  if (currentModel.userData.baseScale) {
    currentModel.scale.copy(currentModel.userData.baseScale);
  }
}

function playComplexAnimation() {
  if (!currentModel || !currentProduct) return;

  complexAnimationActive = true;
  specialAnimationActive = false;
  animationStartTime = performance.now();

  currentModel.position.set(0, 0, 0);
  currentModel.rotation.set(0, 0, 0);

  if (currentModel.userData.baseScale) {
    currentModel.scale.copy(currentModel.userData.baseScale);
  }
}

function updateSpecialAnimation() {
  if (!specialAnimationActive || !currentModel || !currentProduct) return;

  const elapsed = (performance.now() - animationStartTime) / 1000;

  if (currentProduct.animation === 'shake') {
    currentModel.rotation.z = Math.sin(elapsed * 28) * 0.08;
    currentModel.rotation.y += 0.015;
  }

  if (currentProduct.animation === 'bounce') {
    currentModel.position.y = Math.abs(Math.sin(elapsed * 5)) * 0.22;
  }

  if (currentProduct.animation === 'lift') {
    currentModel.position.y = Math.sin(elapsed * 3) * 0.18;
    currentModel.rotation.y += 0.015;
  }

  if (currentProduct.animation === 'butterReveal') {
    currentModel.position.y = Math.sin(elapsed * 4) * 0.15;
    currentModel.rotation.x = Math.sin(elapsed * 3) * 0.12;
    currentModel.rotation.y += 0.01;
  }

  if (elapsed > specialAnimationDuration) {
    specialAnimationActive = false;
    currentModel.position.set(0, 0, 0);
    currentModel.rotation.set(0, 0, 0);
  }
}

function updateComplexAnimation() {
  if (!complexAnimationActive || !currentModel || !currentProduct) return;

  const elapsed = (performance.now() - animationStartTime) / 1000;
  const duration = specialAnimationDuration;

  const progress = Math.min(elapsed / duration, 1);

  // Smooth start and smooth end
  const ease = 0.5 - 0.5 * Math.cos(progress * Math.PI);

  // Reset base scale safely
  const baseScale = currentModel.userData.baseScale;

  if (currentProduct.id === 'sushi') {
    // Complex sushi animation:
    // The sushi slides in from the left. 
    currentModel.position.x = -2.2 + ease * 2.2;
    currentModel.position.y = Math.sin(progress * Math.PI) * 0.25;
    currentModel.rotation.y = ease * Math.PI * 2;
    currentModel.rotation.z = Math.sin(elapsed * 5) * 0.06;
  }

  if (currentProduct.id === 'sprite') {
    // Complex Sprite animation:
    // The can drops in, shakes like a fizzy drink, then stabilises.
    currentModel.position.y = 1.5 * (1 - ease);
    currentModel.position.x = Math.sin(elapsed * 18) * 0.12 * (1 - progress);
    currentModel.rotation.z = Math.sin(elapsed * 30) * 0.18 * (1 - progress);
    currentModel.rotation.y = ease * Math.PI * 2;
  }

  if (currentProduct.id === 'eggTart') {
    // Complex egg tart animation:
    // The egg tart zooms forward and presents itself 
    if (baseScale) {
      const zoomScale = 1 + Math.sin(progress * Math.PI) * 0.45;
      currentModel.scale.set(
        baseScale.x * zoomScale,
        baseScale.y * zoomScale,
        baseScale.z * zoomScale
      );
    }

    currentModel.position.z = Math.sin(progress * Math.PI) * 0.55;
    currentModel.rotation.y = ease * Math.PI * 2;
    currentModel.rotation.x = Math.sin(progress * Math.PI) * 0.12;
  }
 
   if (currentProduct.id === 'pineappleBun') {
    // Complex pineapple bun animation:
    // The bun rises up, tilts forward to reveal the butter, turns slightly, then returns to default.
   const riseAndDrop = Math.sin(progress * Math.PI);

    currentModel.position.y = riseAndDrop * 0.8;
    currentModel.rotation.x = riseAndDrop * 0.28;
    currentModel.rotation.y = riseAndDrop * Math.PI * 0.45;

   if (baseScale) {
     const revealScale = 1 + riseAndDrop * 0.18;
     currentModel.scale.set(
       baseScale.x * revealScale,
       baseScale.y * revealScale,
       baseScale.z * revealScale
     );
   }
 }

  if (elapsed > duration) {
    complexAnimationActive = false;

    currentModel.position.set(0, 0, 0);
    currentModel.rotation.set(0, 0, 0);

    if (currentModel.userData.baseScale) {
      currentModel.scale.copy(currentModel.userData.baseScale);
    }
  }
}

// Product buttons
document.getElementById('sushiBtn').addEventListener('click', () => {
  loadProduct(products.find((product) => product.id === 'sushi'));
});

document.getElementById('spriteBtn').addEventListener('click', () => {
  loadProduct(products.find((product) => product.id === 'sprite'));
});

document.getElementById('eggTartBtn').addEventListener('click', () => {
  loadProduct(products.find((product) => product.id === 'eggTart'));
});

document.getElementById('bunBtn').addEventListener('click', () => {
  loadProduct(products.find((product) => product.id === 'pineappleBun'));
});

// Control buttons
document.getElementById('rotateBtn').addEventListener('click', () => {
  rotating = true;
});

document.getElementById('stopRotateBtn').addEventListener('click', () => {
  rotating = false;
});

document.getElementById('wireframeBtn').addEventListener('click', () => {
  wireframeMode = !wireframeMode;

  if (currentModel) {
    setWireframe(currentModel, wireframeMode);
  }
});

document.getElementById('resetBtn').addEventListener('click', () => {
  resetCamera();
});

// Lighting Button
document.getElementById('normalLightBtn').addEventListener('click', () => {
  setLightingMode('normal');
});

document.getElementById('dimLightBtn').addEventListener('click', () => {
  setLightingMode('dim');
});

document.getElementById('warmLightBtn').addEventListener('click', () => {
  setLightingMode('warm');
});

// Camera buttons
document.getElementById('frontViewBtn').addEventListener('click', () => {
  setCameraView('front');
});

document.getElementById('topViewBtn').addEventListener('click', () => {
  setCameraView('top');
});

document.getElementById('closeViewBtn').addEventListener('click', () => {
  setCameraView('close');
});

document.getElementById('specialBtn').addEventListener('click', () => {
  playSpecialAnimation();
});

document.getElementById('complexBtn').addEventListener('click', () => {
  playComplexAnimation();
});

function animate() {
  requestAnimationFrame(animate);

  const delta = clock.getDelta();

  if (
    rotating &&
    currentModel &&
    !specialAnimationActive &&
    !complexAnimationActive
  ) {
    currentModel.rotation.y += delta * 0.8;
  }

  updateSpecialAnimation();
  updateComplexAnimation();

  controls.update();
  renderer.render(scene, camera);
}

window.addEventListener('resize', () => {
  camera.aspect = container.clientWidth / container.clientHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(container.clientWidth, container.clientHeight);
});

loadProducts();
animate();