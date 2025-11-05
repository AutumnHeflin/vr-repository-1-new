console.log('Loading third-person-test.js...');

AFRAME.registerComponent('third-person-test', {
    schema: {
        avatarHeight: { type: 'number', default: 1.6 },
        avatarWidth: { type: 'number', default: 0.5 },
        avatarDepth: { type: 'number', default: 0.5 },
        followDistance: { type: 'number', default: 3.0 },
        followHeight: { type: 'number', default: 0.0 },
        followSpeed: { type: 'number', default: 0.1 }
    },

  init: function () {
    console.log('Third person test component initialized');
    
    // Create a container for better organization
    this.container = document.createElement('a-entity');
    this.el.appendChild(this.container);
    
    // Create blue rectangle avatar placeholder
    this.avatar = document.createElement('a-box');
    this.avatar.setAttribute('color', '#0066cc');
    this.avatar.setAttribute('scale', '0.5 1.6 0.3');
    this.avatar.setAttribute('position', '0 0.8 0');
    this.container.appendChild(this.avatar);        // Create a simple blue box as avatar
        const avatar = document.createElement('a-box');
        avatar.setAttribute('color', 'blue');
        avatar.setAttribute('height', this.data.avatarHeight);
        avatar.setAttribute('width', this.data.avatarWidth);
        avatar.setAttribute('depth', this.data.avatarDepth);
        avatar.setAttribute('position', `0 ${this.data.avatarHeight/2} 0`);
        
        // Add debug text above avatar
        const text = document.createElement('a-text');
        text.setAttribute('value', 'Avatar');
        text.setAttribute('position', `0 ${this.data.avatarHeight + 0.5} 0`);
        text.setAttribute('align', 'center');
        text.setAttribute('scale', '2 2 2');
        
        // Add avatar and text to container
        this.avatarContainer.appendChild(avatar);
        this.avatarContainer.appendChild(text);
        
        // Add to scene
        const scene = document.querySelector('a-scene');
        if (!scene) {
            console.error('Scene not found');
            return;
        }
        
        scene.appendChild(this.avatarContainer);
        console.log('Added avatar to scene');
        
        // Store references
        this.avatar = avatar;
        this.camera = document.querySelector('[camera]');
        
        // Initial position
        this.targetPosition = new THREE.Vector3();
        this.currentPosition = new THREE.Vector3();
        this.currentRotation = new THREE.Euler();
        
        // Register for animation loop
        this.tick = AFRAME.utils.throttleTick(this.tick, 16, this); // ~60fps
    },

    tick: function () {
        if (!this.camera || !this.avatar) return;
        
        // Get camera world position
        const cameraPos = new THREE.Vector3();
        this.camera.object3D.getWorldPosition(cameraPos);
        
        // Calculate target position behind and slightly above camera
        this.targetPosition.copy(cameraPos);
        this.targetPosition.z -= this.data.followDistance;
        this.targetPosition.y += this.data.followHeight;
        
        // Smoothly interpolate position
        this.currentPosition.lerp(this.targetPosition, this.data.followSpeed);
        this.avatarContainer.object3D.position.copy(this.currentPosition);
        
        // Get camera rotation
        const cameraRotation = this.camera.object3D.rotation;
        
        // Smoothly interpolate Y rotation only (keep avatar upright)
        this.currentRotation.y += (cameraRotation.y - this.currentRotation.y) * this.data.followSpeed;
        this.avatarContainer.object3D.rotation.y = this.currentRotation.y;
    },

    remove: function () {
        console.log('Removing third-person test component');
        if (this.avatarContainer && this.avatarContainer.parentNode) {
            this.avatarContainer.parentNode.removeChild(this.avatarContainer);
        }
    }
});

console.log('Third-person test component registered');