function startGame() {
  window.location.href = "game.html";
}

if (location.pathname.includes("game.html")) {

  // ===== HUD =====
  const hud = document.createElement("div");
  hud.style.position = "fixed";
  hud.style.bottom = "20px";
  hud.style.right = "20px";
  hud.style.color = "white";
  hud.style.fontSize = "20px";
  hud.style.fontFamily = "Arial";
  document.body.appendChild(hud);

  // ===== SCENE =====
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(75, innerWidth / innerHeight, 0.1, 1000);
  const renderer = new THREE.WebGLRenderer();
  renderer.setSize(innerWidth, innerHeight);
  document.body.appendChild(renderer.domElement);

  scene.add(new THREE.AmbientLight(0xffffff));

  // ===== FLOOR =====
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(200, 200),
    new THREE.MeshBasicMaterial({ color: 0x222222 })
  );
  floor.rotation.x = -Math.PI / 2;
  scene.add(floor);

  // ===== PLAYER HOLDER =====
  const player = new THREE.Object3D();
  player.position.set(0, 0, 5);
  scene.add(player);

  camera.position.set(0, 1.6, 0);
  player.add(camera);

  let velocityY = 0;
  let onGround = true;

  // ===== GUN =====
  const gun = new THREE.Mesh(
    new THREE.BoxGeometry(0.3, 0.2, 1),
    new THREE.MeshBasicMaterial({ color: 0x555555 })
  );
  gun.position.set(0.3, -0.3, -1);
  camera.add(gun);

  // ===== ENEMY =====
  let enemyHealth = 3;
  const enemy = new THREE.Mesh(
    new THREE.BoxGeometry(1, 1, 1),
    new THREE.MeshBasicMaterial({ color: 0xff0000 })
  );
  enemy.position.set(0, 1, -15);
  scene.add(enemy);

  // ===== AMMO SYSTEM (FIXED) =====
  const maxAmmo = 10;
  let ammo = maxAmmo;
  let reloading = false;

  function updateHUD() {
    hud.innerHTML = reloading
      ? "RELOADING..."
      : `Ammo: ${ammo} / ${maxAmmo}`;
  }
  updateHUD();

  function reload() {
    if (reloading || ammo === maxAmmo) return;
    reloading = true;
    updateHUD();

    setTimeout(() => {
      ammo = maxAmmo;
      reloading = false;
      updateHUD();
    }, 1200);
  }

  // ===== CONTROLS =====
  let keys = {};
  addEventListener("keydown", e => {
    keys[e.key.toLowerCase()] = true;
    if (e.key.toLowerCase() === "r") reload();
  });
  addEventListener("keyup", e => keys[e.key.toLowerCase()] = false);

  // ===== MOUSE LOOK (FPS CORRECT) =====
  document.body.addEventListener("click", () => {
    document.body.requestPointerLock();
  });

  let yaw = 0;
  let pitch = 0;
  const maxPitch = Math.PI / 2 - 0.1;

  addEventListener("mousemove", e => {
    if (document.pointerLockElement === document.body) {
      yaw -= e.movementX * 0.002;
      pitch -= e.movementY * 0.002;
      pitch = Math.max(-maxPitch, Math.min(maxPitch, pitch));

      player.rotation.y = yaw;
      camera.rotation.x = pitch;
    }
  });

  // ===== SHOOTING (VISIBLE BULLETS) =====
  function shoot() {
    if (ammo <= 0 || reloading) return;
    ammo--;
    updateHUD();

    // Bullet tracer
    const bulletGeo = new THREE.SphereGeometry(0.05);
    const bulletMat = new THREE.MeshBasicMaterial({ color: 0xffff00 });
    const bullet = new THREE.Mesh(bulletGeo, bulletMat);
    bullet.position.copy(camera.position);
    scene.add(bullet);

    const direction = new THREE.Vector3();
    camera.getWorldDirection(direction);

    // Raycast hit
    const ray = new THREE.Raycaster(camera.position, direction);
    const hit = ray.intersectObject(enemy);

    if (hit.length > 0) {
      enemyHealth--;
      enemy.material.color.set(0xffff00);
      setTimeout(() => enemy.material.color.set(0xff0000), 100);

      if (enemyHealth <= 0) {
        enemyHealth = 3;
        enemy.position.set(
          (Math.random() - 0.5) * 20,
          1,
          -10 - Math.random() * 20
        );
      }
    }

    // Move bullet forward briefly
    let life = 0;
    function moveBullet() {
      life++;
      bullet.position.add(direction.clone().multiplyScalar(1));
      if (life < 10) requestAnimationFrame(moveBullet);
      else scene.remove(bullet);
    }
    moveBullet();
  }

  addEventListener("mousedown", shoot);
  document.getElementById("shoot")?.addEventListener("touchstart", shoot);

  // ===== JUMP =====
  function jump() {
    if (onGround) {
      velocityY = 0.25;
      onGround = false;
    }
  }
  addEventListener("keydown", e => e.code === "Space" && jump());
  document.getElementById("jump")?.addEventListener("touchstart", jump);

  // ===== LOOP =====
  function animate() {
    requestAnimationFrame(animate);

    if (keys["w"]) player.translateZ(-0.15);
    if (keys["s"]) player.translateZ(0.15);
    if (keys["a"]) player.translateX(-0.15);
    if (keys["d"]) player.translateX(0.15);

    velocityY -= 0.01;
    player.position.y += velocityY;
    if (player.position.y <= 0) {
      player.position.y = 0;
      velocityY = 0;
      onGround = true;
    }

    enemy.position.x += Math.sin(Date.now() * 0.002) * 0.03;
    renderer.render(scene, camera);
  }

  animate();
}
