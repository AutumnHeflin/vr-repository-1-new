AFRAME.registerComponent('third-person-setup', {
    init: function () {
        this.camera = this.el;
        this.scene = document.querySelector('a-scene');
        
        // Create container for avatar
        this.avatarContainer = document.createElement('a-entity');
        this.avatarContainer.setAttribute('position', '0 0 0');
        this.scene.appendChild(this.avatarContainer);

        console.log('Third-person setup initialized');

        // Add a visible marker (red cylinder) as fallback
        const marker = document.createElement('a-cylinder');
        marker.setAttribute('color', '#FF0000');
        marker.setAttribute('height', '3');
        marker.setAttribute('radius', '0.4');
        marker.setAttribute('position', '0 1.5 -2');
        marker.setAttribute('material', 'shader: flat');
        this.avatarContainer.appendChild(marker);
        
        // Set up avatar
        this.avatar = document.createElement('a-entity');
        this.avatar.setAttribute('gltf-model', '#avatar');
        this.avatar.setAttribute('position', '0 0 0');
        this.avatar.setAttribute('scale', '0.5 0.5 0.5');  // Reduced scale
        this.avatar.setAttribute('rotation', '0 180 0'); // Face the camera
        
        // Add model loading event listeners
        this.avatar.addEventListener('model-loaded', () => {
            console.log('Avatar model loaded successfully');
            marker.setAttribute('visible', false);  // Hide marker when model loads
        });
        this.avatar.addEventListener('model-error', (e) => {
            console.error('Error loading avatar model:', e);
        });
        
        this.avatarContainer.appendChild(this.avatar);

        // Store original camera position for VR mode transitions
        this.originalPosition = this.camera.getAttribute('position');

        // Bind the VR mode change handler
        this.handleVRModeChange = this.handleVRModeChange.bind(this);
        window.addEventListener('enter-vr', this.handleVRModeChange);
        window.addEventListener('exit-vr', this.handleVRModeChange);
    },

    handleVRModeChange: function (event) {
        const isVRMode = event.type === 'enter-vr';
        if (isVRMode) {
            // In VR mode, maintain the same relative position
            const currentPos = this.camera.getAttribute('position');
            this.camera.setAttribute('position', {
                x: currentPos.x,
                y: currentPos.y,
                z: currentPos.z + 0.16 // Keep 10% back from avatar
            });
        } else {
            // Restore original position in non-VR mode
            this.camera.setAttribute('position', this.originalPosition);
        }
    },

    remove: function () {
        // Clean up
        if (this.avatarContainer && this.avatarContainer.parentNode) {
            this.avatarContainer.parentNode.removeChild(this.avatarContainer);
        }
        window.removeEventListener('enter-vr', this.handleVRModeChange);
        window.removeEventListener('exit-vr', this.handleVRModeChange);
    }
});