AFRAME.registerComponent('aperture-system', {
    schema: {
        eyeHeight: { type: 'number', default: 1.6 },
        shoulderWidth: { type: 'number', default: 0.9144 },
        position: { type: 'vec3', default: {x: 0, y: 0, z: -8} },  // Start further back
        widthPercentage: { type: 'number', default: 100 },
        moveSpeed: { type: 'number', default: 2 },  // Increased speed for better visibility
        debug: { type: 'boolean', default: true }
    },

    init: function() {
        this.isVR = false;
        this.isMoving = false;
        this.apertureRatios = [0.8, 0.9, 1.0, 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.7];  // 10 different ratios
        this.currentTrialIndex = 0;
        this.shuffleApertureRatios();
        this.setupAperture();
        this.bindMethods();
        this.setupEventListeners();
        if (this.data.debug) {
            console.log('Aperture system initialized with ratios:', this.apertureRatios);
        }
    },

    shuffleApertureRatios: function() {
        for (let i = this.apertureRatios.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [this.apertureRatios[i], this.apertureRatios[j]] = [this.apertureRatios[j], this.apertureRatios[i]];
        }
        if (this.data.debug) {
            console.log('Shuffled aperture ratios:', this.apertureRatios);
        }
    },

    bindMethods: function() {
        this.onEnterVR = this.onEnterVR.bind(this);
        this.onExitVR = this.onExitVR.bind(this);
        this.processJudgment = this.processJudgment.bind(this);
        this.tick = AFRAME.utils.throttleTick(this.tick, 16, this);
    },

    setupEventListeners: function() {
        this.el.sceneEl.addEventListener('enter-vr', this.onEnterVR);
        this.el.sceneEl.addEventListener('exit-vr', this.onExitVR);
    },

    onEnterVR: function() {
        this.isVR = true;
        this.measureShoulderWidth();
    },

    onExitVR: function() {
        this.isVR = false;
        this.data.shoulderWidth = 0.9144;
        this.updateApertureWidth();
    },

    measureShoulderWidth: function() {
        if (this.isVR) {
            const leftHand = document.querySelector('#leftHand');
            const rightHand = document.querySelector('#rightHand');
            
            if (leftHand && rightHand) {
                const leftPos = leftHand.object3D.position;
                const rightPos = rightHand.object3D.position;
                this.data.shoulderWidth = Math.abs(rightPos.x - leftPos.x);
                this.updateApertureWidth();
            }
        }
    },

    setupAperture: function() {
        const aperture = document.createElement('a-entity');
        aperture.setAttribute('id', 'current-aperture');

        // Left wall
        const leftWall = document.createElement('a-box');
        leftWall.setAttribute('color', '#808080');
        leftWall.setAttribute('height', '3');
        leftWall.setAttribute('width', '10');
        leftWall.setAttribute('depth', '0.2');
        leftWall.setAttribute('static-body', '');

        // Right wall
        const rightWall = document.createElement('a-box');
        rightWall.setAttribute('color', '#808080');
        rightWall.setAttribute('height', '3');
        rightWall.setAttribute('width', '10');
        rightWall.setAttribute('depth', '0.2');
        rightWall.setAttribute('static-body', '');

        // Top wall
        const topWall = document.createElement('a-box');
        topWall.setAttribute('color', '#808080');
        topWall.setAttribute('height', '1');
        topWall.setAttribute('depth', '0.2');
        topWall.setAttribute('static-body', '');

        // Left post
        const leftPost = document.createElement('a-box');
        leftPost.setAttribute('color', '#606060');
        leftPost.setAttribute('height', '3');
        leftPost.setAttribute('width', '0.2');
        leftPost.setAttribute('depth', '0.3');
        leftPost.setAttribute('static-body', '');

        // Right post
        const rightPost = document.createElement('a-box');
        rightPost.setAttribute('color', '#606060');
        rightPost.setAttribute('height', '3');
        rightPost.setAttribute('width', '0.2');
        rightPost.setAttribute('depth', '0.3');
        rightPost.setAttribute('static-body', '');

        // Top beam
        const topBeam = document.createElement('a-box');
        topBeam.setAttribute('color', '#606060');
        topBeam.setAttribute('height', '0.2');
        topBeam.setAttribute('depth', '0.3');
        topBeam.setAttribute('static-body', '');

        aperture.appendChild(leftWall);
        aperture.appendChild(rightWall);
        aperture.appendChild(topWall);
        aperture.appendChild(leftPost);
        aperture.appendChild(rightPost);
        aperture.appendChild(topBeam);

        this.aperture = aperture;
        this.leftWall = leftWall;
        this.rightWall = rightWall;
        this.topWall = topWall;
        this.leftPost = leftPost;
        this.rightPost = rightPost;
        this.topBeam = topBeam;

        this.updateApertureWidth();
        this.el.appendChild(aperture);
        
        if (this.data.debug) {
            console.log('Aperture created:', {
                position: this.data.position,
                width: this.data.shoulderWidth,
                isVisible: aperture.getAttribute('visible')
            });
        }
    },

    updateApertureWidth: function() {
        const width = (this.data.widthPercentage / 100) * this.data.shoulderWidth;
        
        // Position posts
        this.leftPost.setAttribute('position', {
            x: -width/2 - 0.1,
            y: 1.5,
            z: 0
        });
        
        this.rightPost.setAttribute('position', {
            x: width/2 + 0.1,
            y: 1.5,
            z: 0
        });

        // Position walls
        this.leftWall.setAttribute('position', {
            x: -width/2 - 5.1,
            y: 1.5,
            z: 0
        });

        this.rightWall.setAttribute('position', {
            x: width/2 + 5.1,
            y: 1.5,
            z: 0
        });
        
        this.topBeam.setAttribute('width', width + 0.4);
        this.topBeam.setAttribute('position', {
            x: 0,
            y: 3,
            z: 0
        });

        this.topWall.setAttribute('width', width + 20.4);
        this.topWall.setAttribute('position', {
            x: 0,
            y: 3.5,
            z: 0
        });

        // Set aperture position
        this.aperture.setAttribute('position', this.data.position);

        if (this.data.debug) {
            console.log('Aperture width updated:', width);
        }
    },

    tick: function(time, timeDelta) {
        if (this.isMoving) {
            const currentPos = this.aperture.getAttribute('position');
            const moveAmount = (this.data.moveSpeed * timeDelta) / 1000;
            
            // Move the entire structure forward
            currentPos.z += moveAmount;
            this.data.position = currentPos;  // Update the data position
            this.aperture.setAttribute('position', currentPos);
            
            // When the aperture passes the player
            if (currentPos.z > 2) {
                this.isMoving = false;
                // Reset to starting position
                this.data.position = {x: 0, y: 0, z: -8};
                currentPos.z = -8;
                this.aperture.setAttribute('position', currentPos);
                
                // Set width based on current trial
                this.data.widthPercentage = this.apertureRatios[this.currentTrialIndex] * 100;
                this.updateApertureWidth();
                
                // Move to next trial
                this.currentTrialIndex++;
                if (this.currentTrialIndex >= this.apertureRatios.length) {
                    // Show thank you screen instead of starting new trials
                    document.querySelector('#thank-you-screen').setAttribute('visible', true);
                    document.querySelector('#judgment-ui').setAttribute('visible', false);
                    // Hide the aperture
                    this.aperture.setAttribute('visible', false);
                    if (this.data.debug) {
                        console.log('All trials completed. Showing thank you screen.');
                    }
                } else {
                    document.querySelector('#judgment-ui').setAttribute('visible', true);
                    if (this.data.debug) {
                        console.log('Trial completed. New trial with ratio:', this.apertureRatios[this.currentTrialIndex], 
                                  'width percentage:', this.data.widthPercentage);
                    }
                }
            } else if (this.data.debug) {
                console.log('Moving aperture:', {
                    position: currentPos,
                    speed: this.data.moveSpeed,
                    delta: moveAmount
                });
            }
        }
    },

    processJudgment: function(isPassable) {
        if (!this.isMoving) {
            const currentWidth = (this.data.widthPercentage / 100) * this.data.shoulderWidth;
            document.querySelector('#judgment-ui').setAttribute('visible', false);

            if (this.data.debug) {
                console.log('Processing judgment:', {
                    shoulderWidth: this.data.shoulderWidth,
                    apertureWidth: currentWidth,
                    widthPercentage: this.data.widthPercentage,
                    judgedPassable: isPassable,
                    currentPosition: this.aperture.getAttribute('position')
                });
            }

            this.isMoving = true;
            // Force position update to ensure movement starts
            const currentPos = this.aperture.getAttribute('position');
            this.aperture.setAttribute('position', currentPos);
        }
    },

    remove: function() {
        if (this.el.sceneEl) {
            this.el.sceneEl.removeEventListener('enter-vr', this.onEnterVR);
            this.el.sceneEl.removeEventListener('exit-vr', this.onExitVR);
        }
    }
});