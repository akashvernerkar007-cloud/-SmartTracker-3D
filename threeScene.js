/**
 * Three.js 3D Visualizer Scene Manager
 * Provides 3D Bar Graph, Floating Orbs, and Budget Globe view modes with raycasting.
 */

class ThreeSceneManager {
    constructor(containerId, tooltipId) {
        this.container = document.getElementById(containerId);
        this.tooltip = document.getElementById(tooltipId);
        
        this.scene = null;
        this.camera = null;
        this.renderer = null;
        this.controls = null;
        this.raycaster = new THREE.Raycaster();
        this.mouse = new THREE.Vector2();

        this.currentMode = 'barChart'; // barChart, floatingOrbs, budgetGlobe
        this.currentTheme = 'cyberpunk';
        this.autoRotate = false;
        
        this.interactiveObjects = [];
        this.particleSystem = null;
        this.categoryData = [];

        this.themeColors = {
            cyberpunk: { bg: 0x070a14, bar: 0x06b6d4, ambient: 0x1e293b, light: 0x38bdf8, accent: 0xf43f5e },
            emerald: { bg: 0x04140e, bar: 0x10b981, ambient: 0x064e3b, light: 0x34d399, accent: 0xf59e0b },
            sunset: { bg: 0x170b07, bar: 0xf97316, ambient: 0x7c2d12, light: 0xfb923c, accent: 0xec4899 },
            minimal: { bg: 0x0b0f19, bar: 0x64748b, ambient: 0x1e293b, light: 0x94a3b8, accent: 0x38bdf8 }
        };

        this.init();
    }

    init() {
        if (!this.container) return;

        // Scene setup
        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(this.themeColors.cyberpunk.bg);
        this.scene.fog = new THREE.FogExp2(this.themeColors.cyberpunk.bg, 0.015);

        // Camera setup
        const width = this.container.clientWidth || 800;
        const height = this.container.clientHeight || 500;
        this.camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
        this.camera.position.set(0, 18, 35);

        // Renderer setup
        this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
        this.renderer.setSize(width, height);
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        this.container.appendChild(this.renderer.domElement);

        // OrbitControls
        this.controls = new THREE.OrbitControls(this.camera, this.renderer.domElement);
        this.controls.enableDamping = true;
        this.controls.dampingFactor = 0.05;
        this.controls.maxPolarAngle = Math.PI / 2 + 0.1;
        this.controls.minDistance = 10;
        this.controls.maxDistance = 80;

        // Lights
        this.setupLights();

        // Ambient Background Particle Starfield
        this.createParticles();

        // Event Listeners
        window.addEventListener('resize', () => this.onWindowResize());
        this.renderer.domElement.addEventListener('mousemove', (e) => this.onMouseMove(e));

        // Animation Loop
        this.animate();
    }

    setupLights() {
        // Clear existing lights
        const lights = this.scene.children.filter(c => c.isLight);
        lights.forEach(l => this.scene.remove(l));

        const theme = this.themeColors[this.currentTheme] || this.themeColors.cyberpunk;

        const ambientLight = new THREE.AmbientLight(theme.ambient, 1.8);
        this.scene.add(ambientLight);

        const dirLight = new THREE.DirectionalLight(0xffffff, 1.5);
        dirLight.position.set(20, 40, 20);
        dirLight.castShadow = true;
        dirLight.shadow.mapSize.width = 1024;
        dirLight.shadow.mapSize.height = 1024;
        this.scene.add(dirLight);

        const pointLight = new THREE.PointLight(theme.light, 2, 50);
        pointLight.position.set(0, 15, 0);
        this.scene.add(pointLight);
    }

    createParticles() {
        if (this.particleSystem) this.scene.remove(this.particleSystem);

        const particleCount = 200;
        const geometry = new THREE.BufferGeometry();
        const positions = new Float32Array(particleCount * 3);

        for (let i = 0; i < particleCount * 3; i += 3) {
            positions[i] = (Math.random() - 0.5) * 80;
            positions[i + 1] = Math.random() * 40;
            positions[i + 2] = (Math.random() - 0.5) * 80;
        }

        geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));

        const material = new THREE.PointsMaterial({
            color: 0x38bdf8,
            size: 0.6,
            transparent: true,
            opacity: 0.5,
            blending: THREE.AdditiveBlending
        });

        this.particleSystem = new THREE.Points(geometry, material);
        this.scene.add(this.particleSystem);
    }

    updateData(categoryData, totalBudget = 2500) {
        this.categoryData = categoryData;
        this.totalBudget = totalBudget;
        this.renderSceneMode();
    }

    renderSceneMode() {
        // Clear interactive objects
        this.interactiveObjects.forEach(obj => this.scene.remove(obj));
        this.interactiveObjects = [];

        // Remove ground plane if exists
        const oldGrid = this.scene.getObjectByName('gridFloor');
        if (oldGrid) this.scene.remove(oldGrid);

        if (this.currentMode === 'barChart') {
            this.buildBarChartScene();
        } else if (this.currentMode === 'floatingOrbs') {
            this.buildFloatingOrbsScene();
        } else if (this.currentMode === 'budgetGlobe') {
            this.buildBudgetGlobeScene();
        }
    }

    buildBarChartScene() {
        // Create glowing floor grid
        const gridHelper = new THREE.GridHelper(50, 20, 0x06b6d4, 0x1e293b);
        gridHelper.position.y = 0;
        gridHelper.name = 'gridFloor';
        this.scene.add(gridHelper);

        const categories = this.categoryData;
        if (!categories || !categories.length) return;

        const maxAmount = Math.max(...categories.map(c => c.amount), 100);
        const barWidth = 2.4;
        const spacing = 4.2;
        const startX = -((categories.length - 1) * spacing) / 2;

        const categoryColors = {
            Food: 0xf43f5e,       // Rose
            Utilities: 0x06b6d4,  // Cyan
            Entertainment: 0xa855f7,// Purple
            Travel: 0xf59e0b,     // Amber
            Shopping: 0xec4899,   // Pink
            Health: 0x10b981,     // Emerald
            Other: 0x64748b       // Slate
        };

        categories.forEach((cat, idx) => {
            const height = Math.max((cat.amount / maxAmount) * 16, 1.2);
            const colorHex = categoryColors[cat.name] || 0x38bdf8;

            // Bar Geometry & Material
            const geometry = new THREE.BoxGeometry(barWidth, height, barWidth);
            const material = new THREE.MeshStandardMaterial({
                color: colorHex,
                roughness: 0.2,
                metalness: 0.6,
                emissive: colorHex,
                emissiveIntensity: 0.15
            });

            const mesh = new THREE.Mesh(geometry, material);
            mesh.position.set(startX + idx * spacing, height / 2, 0);
            mesh.castShadow = true;
            mesh.receiveShadow = true;
            mesh.userData = { category: cat.name, amount: cat.amount, count: cat.count, percentage: cat.percentage };

            this.scene.add(mesh);
            this.interactiveObjects.push(mesh);

            // Glowing Ring around base
            const ringGeo = new THREE.RingGeometry(barWidth * 0.7, barWidth * 0.95, 32);
            const ringMat = new THREE.MeshBasicMaterial({ color: colorHex, side: THREE.DoubleSide, transparent: true, opacity: 0.6 });
            const ringMesh = new THREE.Mesh(ringGeo, ringMat);
            ringMesh.rotation.x = Math.PI / 2;
            ringMesh.position.set(mesh.position.x, 0.05, 0);
            this.scene.add(ringMesh);
            this.interactiveObjects.push(ringMesh);
        });
    }

    buildFloatingOrbsScene() {
        const categories = this.categoryData;
        if (!categories || !categories.length) return;

        const totalSpent = categories.reduce((sum, c) => sum + c.amount, 0) || 1;
        const categoryColors = [0xf43f5e, 0x06b6d4, 0xa855f7, 0xf59e0b, 0xec4899, 0x10b981, 0x38bdf8];

        categories.forEach((cat, idx) => {
            const ratio = cat.amount / totalSpent;
            const radius = Math.max(ratio * 8, 1.5);
            const colorHex = categoryColors[idx % categoryColors.length];

            const geometry = new THREE.SphereGeometry(radius, 32, 32);
            const material = new THREE.MeshPhysicalMaterial({
                color: colorHex,
                roughness: 0.1,
                metalness: 0.2,
                transmission: 0.6,
                thickness: 1.2,
                emissive: colorHex,
                emissiveIntensity: 0.25
            });

            const sphere = new THREE.Mesh(geometry, material);
            
            // Orbital Layout Position
            const angle = (idx / categories.length) * Math.PI * 2;
            const orbitRadius = 14;
            sphere.position.set(Math.cos(angle) * orbitRadius, 8 + Math.sin(idx) * 3, Math.sin(angle) * orbitRadius);
            sphere.userData = { category: cat.name, amount: cat.amount, count: cat.count, percentage: cat.percentage, orbitAngle: angle, orbitRadius: orbitRadius, initialY: sphere.position.y };

            this.scene.add(sphere);
            this.interactiveObjects.push(sphere);
        });
    }

    buildBudgetGlobeScene() {
        const categories = this.categoryData;
        const totalSpent = categories.reduce((sum, c) => sum + c.amount, 0);
        const budget = this.totalBudget || 2500;
        const percentage = Math.min((totalSpent / budget) * 100, 100);

        // Determine glow color based on percentage
        let glowColor = 0x10b981; // Emerald (safe)
        if (percentage > 70 && percentage <= 90) glowColor = 0xf59e0b; // Amber (warning)
        if (percentage > 90) glowColor = 0xf43f5e; // Rose (over budget)

        // Outer Wireframe Sphere
        const outerGeo = new THREE.IcosahedronGeometry(10, 3);
        const outerMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, wireframe: true, transparent: true, opacity: 0.35 });
        const outerGlobe = new THREE.Mesh(outerGeo, outerMat);
        outerGlobe.position.set(0, 10, 0);
        outerGlobe.userData = { category: 'Total Monthly Budget', amount: totalSpent, count: categories.length, percentage: percentage.toFixed(1) };

        this.scene.add(outerGlobe);
        this.interactiveObjects.push(outerGlobe);

        // Inner Budget Energy Sphere (Scales with budget spent)
        const innerRadius = Math.max((percentage / 100) * 9.5, 1.0);
        const innerGeo = new THREE.SphereGeometry(innerRadius, 32, 32);
        const innerMat = new THREE.MeshStandardMaterial({
            color: glowColor,
            emissive: glowColor,
            emissiveIntensity: 0.6,
            roughness: 0.2,
            metalness: 0.8
        });

        const innerGlobe = new THREE.Mesh(innerGeo, innerMat);
        innerGlobe.position.set(0, 10, 0);
        innerGlobe.userData = { category: 'Budget Consumed', amount: totalSpent, count: categories.length, percentage: percentage.toFixed(1) };

        this.scene.add(innerGlobe);
        this.interactiveObjects.push(innerGlobe);
    }

    setMode(mode) {
        this.currentMode = mode;
        this.renderSceneMode();
    }

    setTheme(themeKey) {
        if (!this.themeColors[themeKey]) return;
        this.currentTheme = themeKey;
        const theme = this.themeColors[themeKey];
        this.scene.background = new THREE.Color(theme.bg);
        this.scene.fog = new THREE.FogExp2(theme.bg, 0.015);
        this.setupLights();
        this.renderSceneMode();
    }

    resetCamera() {
        this.camera.position.set(0, 18, 35);
        this.controls.target.set(0, 5, 0);
        this.controls.update();
    }

    onMouseMove(event) {
        const rect = this.renderer.domElement.getBoundingClientRect();
        this.mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
        this.mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

        // Raycasting for hover tooltip
        this.raycaster.setFromCamera(this.mouse, this.camera);
        const intersects = this.raycaster.intersectObjects(this.interactiveObjects);

        if (intersects.length > 0) {
            const hit = intersects[0].object;
            const data = hit.userData;

            if (data && data.category && this.tooltip) {
                const currency = StorageManager.getSettings().currency || 'USD';
                document.getElementById('tooltipTitle').textContent = data.category;
                document.getElementById('tooltipAmount').textContent = StorageManager.formatCurrency(data.amount, currency);
                document.getElementById('tooltipDetail').textContent = `${data.count || 0} Transactions (${data.percentage || 0}%)`;

                this.tooltip.style.left = `${event.clientX - rect.left}px`;
                this.tooltip.style.top = `${event.clientY - rect.top - 10}px`;
                this.tooltip.classList.remove('hidden');
                document.body.style.cursor = 'pointer';
                return;
            }
        }

        if (this.tooltip) this.tooltip.classList.add('hidden');
        document.body.style.cursor = 'default';
    }

    onWindowResize() {
        if (!this.container || !this.renderer || !this.camera) return;
        const width = this.container.clientWidth;
        const height = this.container.clientHeight;
        this.camera.aspect = width / height;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(width, height);
    }

    animate() {
        requestAnimationFrame(() => this.animate());

        this.controls.update();

        // Auto rotate if enabled
        if (this.autoRotate) {
            this.scene.rotation.y += 0.005;
        }

        // Animate Floating Orbs if active mode
        if (this.currentMode === 'floatingOrbs') {
            const time = Date.now() * 0.001;
            this.interactiveObjects.forEach((obj, idx) => {
                if (obj.userData.orbitAngle !== undefined) {
                    obj.position.y = obj.userData.initialY + Math.sin(time * 2 + idx) * 0.8;
                }
            });
        }

        // Rotate particles slowly
        if (this.particleSystem) {
            this.particleSystem.rotation.y += 0.0005;
        }

        this.renderer.render(this.scene, this.camera);
    }
}
