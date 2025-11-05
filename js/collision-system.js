class CollisionSystem {
    constructor() {
        this.setupCollisionComponent();
    }

    setupCollisionComponent() {
        AFRAME.registerComponent('collision-system', {
            schema: {
                avatarWidth: { type: 'number', default: 0.4 },
                apertureWidth: { type: 'number', default: 1.0 }
            },

            init: function() {
                this.collisions = 0;
                this.isColliding = false;
                this.setupCollisionDetection();
            },

            setupCollisionDetection: function() {
                this.avatarBounds = new THREE.Box3();
                this.apertureBounds = new THREE.Box3();
                
                // Get avatar and aperture entities
                this.avatar = document.querySelector('#avatar-body');
                this.aperture = document.querySelector('#current-aperture');
            },

            tick: function() {
                if (!this.avatar || !this.aperture) return;

                // Update bounding boxes
                this.updateBoundingBoxes();

                // Silently check for collision and update count
                if (this.checkCollision()) {
                    if (!this.isColliding) {
                        this.collisions++;
                        this.isColliding = true;
                    }
                } else {
                    this.isColliding = false;
                }
            },

            updateBoundingBoxes: function() {
                // Update avatar bounds
                const avatarPos = new THREE.Vector3();
                this.avatar.object3D.getWorldPosition(avatarPos);
                this.avatarBounds.setFromCenterAndSize(
                    avatarPos,
                    new THREE.Vector3(this.data.avatarWidth, 2, 0.2)
                );

                // Update aperture bounds
                const aperturePos = new THREE.Vector3();
                this.aperture.object3D.getWorldPosition(aperturePos);
                this.apertureBounds.setFromCenterAndSize(
                    aperturePos,
                    new THREE.Vector3(this.data.apertureWidth, 3, 0.1)
                );
            },

            checkCollision: function() {
                return this.avatarBounds.intersectsBox(this.apertureBounds);
            },

            getCollisions: function() {
                return this.collisions;
            },

            reset: function() {
                this.collisions = 0;
                this.isColliding = false;
            }
        });
    }
}

export default CollisionSystem;