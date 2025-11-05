class AvatarSystem {
    constructor() {
        this.setupAvatarComponent();
    }

    setupAvatarComponent() {
        AFRAME.registerComponent('avatar-system', {
            schema: {
                eyeHeight: { type: 'number', default: 1.6 },
                shoulderWidth: { type: 'number', default: 0.4 },
                isFirstPerson: { type: 'boolean', default: true }
            },

            init: function() {
                this.setupAvatar();
                this.setupControllers();
                this.lastRotation = 0;
            },

            setupAvatar: function() {
                // Create avatar body
                const body = document.createElement('a-entity');
                body.setAttribute('id', 'avatar-body');

                // Head (sphere for more natural look)
                const head = document.createElement('a-sphere');
                head.setAttribute('radius', '0.1');
                head.setAttribute('color', '#F5DEB3'); // Wheat color for skin tone
                head.setAttribute('position', `0 ${this.data.eyeHeight} 0`);

                // Neck
                const neck = document.createElement('a-cylinder');
                neck.setAttribute('radius', '0.03');
                neck.setAttribute('height', '0.1');
                neck.setAttribute('color', '#F5DEB3');
                neck.setAttribute('position', `0 ${this.data.eyeHeight - 0.1} 0`);

                // Torso (more human-like proportions)
                const torso = document.createElement('a-cylinder');
                torso.setAttribute('radius', '0.15');
                torso.setAttribute('height', '0.6');
                torso.setAttribute('color', '#2E8B57'); // Sea Green for clothing
                torso.setAttribute('position', `0 ${this.data.eyeHeight - 0.4} 0`);

                // Upper Arms
                const leftUpperArm = document.createElement('a-cylinder');
                leftUpperArm.setAttribute('radius', '0.04');
                leftUpperArm.setAttribute('height', '0.25');
                leftUpperArm.setAttribute('color', '#2E8B57');
                leftUpperArm.setAttribute('rotation', '0 0 -20');
                leftUpperArm.setAttribute('position', `-${this.data.shoulderWidth/2} ${this.data.eyeHeight - 0.3} 0`);

                const rightUpperArm = document.createElement('a-cylinder');
                rightUpperArm.setAttribute('radius', '0.04');
                rightUpperArm.setAttribute('height', '0.25');
                rightUpperArm.setAttribute('color', '#2E8B57');
                rightUpperArm.setAttribute('rotation', '0 0 20');
                rightUpperArm.setAttribute('position', `${this.data.shoulderWidth/2} ${this.data.eyeHeight - 0.3} 0`);

                // Forearms
                const leftForearm = document.createElement('a-cylinder');
                leftForearm.setAttribute('radius', '0.03');
                leftForearm.setAttribute('height', '0.25');
                leftForearm.setAttribute('color', '#F5DEB3');
                leftForearm.setAttribute('rotation', '0 0 -20');
                leftForearm.setAttribute('position', `-${this.data.shoulderWidth/2 + 0.1} ${this.data.eyeHeight - 0.5} 0`);

                const rightForearm = document.createElement('a-cylinder');
                rightForearm.setAttribute('radius', '0.03');
                rightForearm.setAttribute('height', '0.25');
                rightForearm.setAttribute('color', '#F5DEB3');
                rightForearm.setAttribute('rotation', '0 0 20');
                rightForearm.setAttribute('position', `${this.data.shoulderWidth/2 + 0.1} ${this.data.eyeHeight - 0.5} 0`);

                // Legs
                const leftLeg = document.createElement('a-cylinder');
                leftLeg.setAttribute('radius', '0.05');
                leftLeg.setAttribute('height', '0.8');
                leftLeg.setAttribute('color', '#1E1E1E'); // Dark color for pants
                leftLeg.setAttribute('position', `-0.1 ${this.data.eyeHeight - 0.9} 0`);

                const rightLeg = document.createElement('a-cylinder');
                rightLeg.setAttribute('radius', '0.05');
                rightLeg.setAttribute('height', '0.8');
                rightLeg.setAttribute('color', '#1E1E1E');
                rightLeg.setAttribute('position', `0.1 ${this.data.eyeHeight - 0.9} 0`);

                // Add all parts to body
                body.appendChild(head);
                body.appendChild(neck);
                body.appendChild(torso);
                body.appendChild(leftUpperArm);
                body.appendChild(rightUpperArm);
                body.appendChild(leftForearm);
                body.appendChild(rightForearm);
                body.appendChild(leftLeg);
                body.appendChild(rightLeg);

                this.el.appendChild(body);
                this.avatarBody = body;
            },

            setupControllers: function() {
                this.leftController = document.createElement('a-entity');
                this.rightController = document.createElement('a-entity');
                
                this.leftController.setAttribute('oculus-touch-controls', 'hand: left');
                this.rightController.setAttribute('oculus-touch-controls', 'hand: right');
                
                this.el.appendChild(this.leftController);
                this.el.appendChild(this.rightController);
                
                // Setup event listeners for controller movement
                this.leftController.addEventListener('triggerdown', this.onTriggerDown.bind(this));
                this.rightController.addEventListener('triggerdown', this.onTriggerDown.bind(this));
            },

            tick: function() {
                if (!this.leftController || !this.rightController) return;
                
                // Get controller positions and camera position
                const leftPos = this.leftController.object3D.position;
                const rightPos = this.rightController.object3D.position;
                const camera = document.querySelector('#camera');
                if (!camera) return;
                
                // Update head position to follow camera
                const head = this.avatarBody.querySelector('a-sphere');
                const headPos = camera.object3D.position;
                head.setAttribute('position', `0 ${headPos.y} 0`);
                head.object3D.rotation.copy(camera.object3D.rotation);
                
                // Calculate shoulder rotation based on controller positions
                const rotation = Math.atan2(rightPos.z - leftPos.z, rightPos.x - leftPos.x);
                const degrees = THREE.MathUtils.radToDeg(rotation);
                
                // Smoothly interpolate rotation to prevent jerky movements
                const currentRotation = this.avatarBody.getAttribute('rotation').y || 0;
                const smoothedRotation = currentRotation + (degrees - currentRotation) * 0.1;
                
                // Update avatar rotation
                this.avatarBody.setAttribute('rotation', `0 ${smoothedRotation} 0`);
                
                // Update arm positions based on controller positions
                const leftArm = this.avatarBody.querySelector('a-cylinder[position*="-"]');
                const rightArm = this.avatarBody.querySelector('a-cylinder[position*="+"]');
                
                if (leftArm && rightArm) {
                    // Calculate arm rotations based on controller positions
                    const leftArmRotation = this.calculateArmRotation(leftPos);
                    const rightArmRotation = this.calculateArmRotation(rightPos);
                    
                    leftArm.setAttribute('rotation', leftArmRotation);
                    rightArm.setAttribute('rotation', rightArmRotation);
                }
                
                // Store rotation for data collection
                this.lastRotation = Math.abs(smoothedRotation);
            },
            
            calculateArmRotation: function(controllerPos) {
                // Calculate arm rotation based on controller position
                const xAngle = THREE.MathUtils.radToDeg(Math.atan2(controllerPos.y, controllerPos.z));
                const yAngle = THREE.MathUtils.radToDeg(Math.atan2(controllerPos.x, controllerPos.z));
                return `${xAngle} ${yAngle} 0`;
            },

            getShoulderRotation: function() {
                return this.lastRotation;
            },

            scaleAvatar: function(scale) {
                // Calculate scale based on eye height
                const defaultEyeHeight = 1.6; // Average eye height in meters
                const heightScale = this.data.eyeHeight / defaultEyeHeight;
                
                // Apply scale while maintaining proportions
                this.avatarBody.object3D.scale.set(
                    scale * heightScale,
                    scale * heightScale,
                    scale * heightScale
                );
                
                // Update collision body if it exists
                const collider = document.querySelector('#player-body');
                if (collider) {
                    collider.setAttribute('radius', 0.25 * scale * heightScale);
                    collider.setAttribute('height', 1.6 * scale * heightScale);
                }
            },

            setVisibility: function(visible) {
                this.avatarBody.setAttribute('visible', visible);
            }
        });
    }
}

export default AvatarSystem;