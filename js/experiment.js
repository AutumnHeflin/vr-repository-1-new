class VRExperiment {
    constructor() {
        // Mode settings
        this.isDesktopMode = false;
        this.DESKTOP_EYE_HEIGHT = 1.6; // 160cm in meters
        
        // Basic measurements
        this.eyeHeight = 0;
        this.virtualEyeHeight = 0;
        this.shoulderWidth = 0;
        
        // Condition states
        this.isFirstPerson = true;
        this.isEnhancedHeight = false;
        this.currentAperture = null;
        
        // Systems
        this.dataHandler = new DataHandler();
        this.avatarSystem = new AvatarSystem();
        this.apertureSystem = new ApertureSystem();
        this.perspectiveHandler = new PerspectiveHandler();
        this.collisionSystem = new CollisionSystem();
        
        // Aperture widths from 50% to 150% of vEH in 10% increments
        this.apertureWidths = Array.from({length: 11}, (_, i) => 0.5 + (i * 0.1));
        
        // Experimental conditions tracking
        this.conditions = [];
        this.currentConditionIndex = 0;
        this.currentTrials = [];
        this.currentTrialIndex = 0;
        
        this.init();
    }

    init() {
        window.addEventListener('load', () => {
            this.setupVR();
            this.setupEventListeners();
            // Show start menu immediately
            document.getElementById('startMenu').style.display = 'block';
        });
    }

    setupVR() {
        // Check if WebXR is available
        if ('xr' in navigator) {
            navigator.xr.isSessionSupported('immersive-vr')
                .then((supported) => {
                    const hmdButton = document.getElementById('hmdButton');
                    const modeInfo = document.getElementById('modeInfo');
                    
                    if (supported) {
                        hmdButton.disabled = false;
                        modeInfo.textContent = 'VR headset detected. Choose your mode.';
                    } else {
                        hmdButton.disabled = true;
                        hmdButton.style.opacity = '0.5';
                        modeInfo.textContent = 'No VR headset detected. Using desktop mode only.';
                    }
                });
        }
    }

    setupEventListeners() {
        document.getElementById('hmdButton').addEventListener('click', () => {
            this.isDesktopMode = false;
            document.getElementById('startMenu').style.display = 'none';
            this.startExperiment();
        });

        document.getElementById('desktopButton').addEventListener('click', () => {
            this.isDesktopMode = true;
            document.getElementById('startMenu').style.display = 'none';
            this.startExperiment();
        });

        // Listen for controller input
        window.addEventListener('controllersready', (event) => {
            if (!this.isDesktopMode) {
                this.setupControllers(event.detail.controllers);
            }
        });
    }

    async startExperiment() {
        // Start with calibration
        await this.setupCalibration();
        
        // Position the player rig at the starting position
        const rig = document.querySelector('#rig');
        rig.setAttribute('position', '0 0 -15');  // Start 15 meters back from aperture
        
        // Start aperture trials immediately
        this.startApertureTrials();
    }

    recordEyeHeight() {
        if (this.isDesktopMode) {
            // Use fixed eye height for desktop mode
            this.eyeHeight = this.DESKTOP_EYE_HEIGHT;
        } else {
            // Record actual eye height from VR headset
            const camera = document.querySelector('#camera');
            this.eyeHeight = camera.object3D.position.y;
        }
        this.virtualEyeHeight = this.isEnhancedHeight ? this.eyeHeight * 1.25 : this.eyeHeight;
    }

    recordShoulderWidth() {
        if (this.isDesktopMode) {
            // Use fixed shoulder width for desktop mode (average adult shoulder width)
            this.shoulderWidth = 0.4; // 40cm as placeholder
        } else {
            // This will be implemented when controllers are available for VR mode
            this.shoulderWidth = 0.4; // 40cm as placeholder
        }
    }

    startAttunementPeriod() {
        console.log('Starting 30-second attunement period');
        
        // After 30 seconds, start the main experiment
        setTimeout(() => {
            this.startApertureTrials();
        }, 30000); // 30 seconds
    }

    createMirrorRoom() {
        // Create a smaller room (1.5m x 1.5m)
        const room = document.createElement('a-entity');
        room.setAttribute('id', 'mirror-room');
        room.setAttribute('position', '0 0 0');
        
        // Floor
        const floor = document.createElement('a-plane');
        floor.setAttribute('position', '0 0 0');
        floor.setAttribute('rotation', '-90 0 0');
        floor.setAttribute('width', '1.5');
        floor.setAttribute('height', '1.5');
        floor.setAttribute('material', {
            color: '#4A4A4A',  // Dark grey
            shader: 'standard',
            roughness: 0.8,
            metalness: 0.2
        });
        room.appendChild(floor);

        // Walls
        const walls = [
            { pos: '0 1.2 -0.75', rot: '0 0 0', mirror: true },     // Front (mirror)
            { pos: '0 1.2 0.75', rot: '0 180 0', mirror: false },   // Back
            { pos: '-0.75 1.2 0', rot: '0 90 0', mirror: false },   // Left
            { pos: '0.75 1.2 0', rot: '0 -90 0', mirror: false }    // Right
        ];

        walls.forEach((wall) => {
            const wallEl = document.createElement('a-entity');
            wallEl.setAttribute('position', wall.pos);
            wallEl.setAttribute('rotation', wall.rot);
            
            // Create the visual wall
            const wallVisual = document.createElement('a-plane');
            wallVisual.setAttribute('width', '1.5');
            wallVisual.setAttribute('height', '2.4');  // Room height of 2.4m
            wallVisual.setAttribute('material', {
                color: '#808080',  // Medium grey
                shader: 'standard',
                roughness: 0.7,
                metalness: 0.1
            });
            wallEl.appendChild(wallVisual);
            
            // Add invisible collision barrier
            const wallBarrier = document.createElement('a-box');
            wallBarrier.setAttribute('width', '1.5');
            wallBarrier.setAttribute('height', '2.4');
            wallBarrier.setAttribute('depth', '0.1');
            wallBarrier.setAttribute('visible', 'false');
            wallBarrier.setAttribute('static-body', '');  // Make wall solid
            wallEl.appendChild(wallBarrier);
            
            if (wall.mirror) {
                // Create mirror frame
                const frame = document.createElement('a-entity');
                frame.setAttribute('geometry', {
                    primitive: 'plane',
                    width: 1.0,   // Mirror width
                    height: 1.8   // Mirror height
                });
                frame.setAttribute('material', {
                    color: '#4A4A4A'  // Dark gray frame
                });
                frame.setAttribute('position', '0 0 0.01');
                wallEl.appendChild(frame);

                // Create mirror surface
                const mirror = document.createElement('a-entity');
                mirror.setAttribute('geometry', {
                    primitive: 'plane',
                    width: 0.8,   // Slightly smaller than frame
                    height: 1.6   // Slightly smaller than frame
                });
                mirror.setAttribute('material', {
                    shader: 'standard',
                    color: '#FFFFFF',
                    metalness: 0.95,
                    roughness: 0.05,
                    envMap: '#envMap'
                });
                mirror.setAttribute('position', '0 0 0.02');
                wallEl.appendChild(mirror);
            }
            room.appendChild(wallEl);
        });

        // Add ceiling
        const ceiling = document.createElement('a-plane');
        ceiling.setAttribute('position', '0 2.4 0');
        ceiling.setAttribute('rotation', '90 0 0');
        ceiling.setAttribute('width', '1.5');
        ceiling.setAttribute('height', '1.5');
        ceiling.setAttribute('material', {
            color: '#4A4A4A',  // Dark grey
            shader: 'standard',
            roughness: 0.8
        });
        room.appendChild(ceiling);

        // Lighting
        const ambientLight = document.createElement('a-light');
        ambientLight.setAttribute('type', 'ambient');
        ambientLight.setAttribute('color', '#FFFFFF');
        ambientLight.setAttribute('intensity', '0.5');
        room.appendChild(ambientLight);

        // Add point lights near the mirror for better visibility
        const lights = [
            { pos: '0 2 -0.8' },  // Above mirror
            { pos: '-0.8 1.2 -0.8' }, // Left of mirror
            { pos: '0.8 1.2 -0.8' }   // Right of mirror
        ];

        lights.forEach((light) => {
            const pointLight = document.createElement('a-light');
            pointLight.setAttribute('type', 'point');
            pointLight.setAttribute('color', '#FFFFFF');
            pointLight.setAttribute('intensity', '0.3');
            pointLight.setAttribute('position', light.pos);
            room.appendChild(pointLight);
        });

        document.querySelector('a-scene').appendChild(room);
    }

    setupCalibration() {
        return new Promise((resolve) => {
            const calibrationUI = document.createElement('div');
            calibrationUI.innerHTML = `
                <div class="calibration-ui">
                    <h2>Calibration</h2>
                    <p>Let's ensure we have accurate measurements:</p>
                    <ol>
                        <li>Stand straight with your feet flat on the ground</li>
                        <li>Look straight ahead</li>
                        <li>Hold controllers at shoulder level</li>
                    </ol>
                    <button id="calibrateButton">Start Calibration</button>
                </div>
            `;
            document.body.appendChild(calibrationUI);

            document.getElementById('calibrateButton').addEventListener('click', () => {
                // Record measurements
                this.recordEyeHeight();
                this.recordShoulderWidth();
                
                // Verify measurements
                console.log('Eye Height:', this.eyeHeight, 'm');
                console.log('Shoulder Width:', this.shoulderWidth, 'm');
                
                calibrationUI.remove();
                resolve();
            });
        });
    }

    setupExperimentalConditions() {
        // Create all combinations of conditions
        const conditions = [];
        const eyeHeights = [false, true]; // natural, enhanced
        const perspectives = [true, false]; // 1st person, 3rd person

        eyeHeights.forEach(isEnhanced => {
            perspectives.forEach(isFirstPerson => {
                conditions.push({
                    isEnhancedHeight: isEnhanced,
                    isFirstPerson: isFirstPerson,
                    trials: [...this.apertureWidths] // Copy of aperture widths for each condition
                });
            });
        });

        // Randomize condition order
        this.conditions = this.shuffleArray(conditions);
        this.currentConditionIndex = 0;
        
        return this.conditions;
    }

    startCondition() {
        const condition = this.conditions[this.currentConditionIndex];
        
        // Set eye height
        this.isEnhancedHeight = condition.isEnhancedHeight;
        this.virtualEyeHeight = this.isEnhancedHeight ? 
            this.eyeHeight * 1.25 : this.eyeHeight;
        
        // Update avatar and camera height
        this.avatarSystem.updateHeight(this.virtualEyeHeight);
        
        // Set perspective
        this.isFirstPerson = condition.isFirstPerson;
        this.perspectiveHandler.switchPerspective(this.isFirstPerson);
        
        // Randomize trial order for this condition
        this.currentTrials = this.shuffleArray([...condition.trials]);
        this.currentTrialIndex = 0;
        
        // Start first trial
        this.startTrial();
    }

    startTrial() {
        if (this.currentTrialIndex >= this.currentTrials.length) {
            // Move to next condition or end experiment
            this.currentConditionIndex++;
            if (this.currentConditionIndex >= this.conditions.length) {
                this.endExperiment();
            } else {
                this.startCondition();
            }
            return;
        }

        // Create aperture with current width
        const widthPercentage = this.currentTrials[this.currentTrialIndex];
        this.apertureSystem.createAperture(widthPercentage, this.virtualEyeHeight);
        
        // Reset collision counter and shoulder rotation tracking
        this.collisionSystem.reset();
        
        // Start approach animation after 5-second pause
        setTimeout(() => {
            this.startApproach();
        }, 5000);
    }

    endTrial() {
        // Record data for this trial
        this.dataHandler.recordTrial({
            conditionIndex: this.currentConditionIndex,
            trialIndex: this.currentTrialIndex,
            isEnhancedEH: this.isEnhancedHeight,
            isFirstPerson: this.isFirstPerson,
            virtualEyeHeight: this.virtualEyeHeight,
            apertureWidth: this.currentTrials[this.currentTrialIndex],
            shoulderRotation: this.avatarSystem.getShoulderRotation(),
            collisions: this.collisionSystem.getCollisions()
        });

        // Move to next trial
        this.currentTrialIndex++;
        this.startTrial();
    }

    startApertureTrials() {
        // Set up and start the first condition
        this.setupExperimentalConditions();
        this.startCondition();
    }

    presentNextAperture() {
        if (this.currentTrialIndex >= this.apertureWidths.length) {
            this.endExperiment();
            return;
        }

        // Add 5-second pause between trials
        setTimeout(() => {
            const width = this.apertureWidths[this.currentTrialIndex] * this.virtualEyeHeight;
            this.createAperture(width);
            this.startApproach();
            this.currentTrialIndex++;
        }, 5000);
    }

    startApproach() {
        const startPosition = { x: 0, y: 0, z: -15 }; // 15 meters back
        const speed = 1.34112; // 3 mph in meters per second
        const aperture = document.querySelector('#current-aperture');
        const disappearanceTime = 2; // seconds before passage
        const disappearanceDistance = speed * disappearanceTime; // distance from avatar when aperture should disappear
        
        let startTime = null;
        const animate = (timestamp) => {
            if (!startTime) startTime = timestamp;
            const progress = (timestamp - startTime) / 1000; // time in seconds
            
            // Calculate new position
            const distance = speed * progress;
            const newZ = startPosition.z + distance;
            
            // Make aperture disappear 2 seconds before passage
            if (newZ >= -disappearanceDistance && aperture.getAttribute('visible') !== false) {
                aperture.setAttribute('visible', false);
            }
            
            // Update aperture position (even when invisible for collision detection)
            aperture.setAttribute('position', `${startPosition.x} ${startPosition.y} ${newZ}`);
            
            // Continue animation if not reached avatar
            if (newZ < 0) {
                requestAnimationFrame(animate);
            } else {
                this.checkCollision();
                this.presentNextAperture(); // Move to next trial
            }
        };
        
        requestAnimationFrame(animate);
    }

    createAperture(width) {
        // Remove previous aperture if it exists
        if (this.currentAperture) {
            this.currentAperture.parentNode.removeChild(this.currentAperture);
        }

        // Create new aperture
        const aperture = document.createElement('a-entity');
        aperture.setAttribute('id', 'current-aperture');
        // Aperture implementation will go here
    }

    // Utility function to shuffle array
    shuffleArray(array) {
        for (let i = array.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [array[i], array[j]] = [array[j], array[i]];
        }
        return array;
    }

    recordData(trialData) {
        this.data.push({
            trialNumber: this.currentTrialIndex,
            apertureWidth: this.currentApertureWidth,
            shoulderRotation: this.shoulderRotation,
            collisions: this.collisions,
            perspective: this.isFirstPerson ? '1st' : '3rd',
            eyeHeightCondition: this.isEnhancedHeight ? 'enhanced' : 'natural'
        });
    }

    endExperiment() {
        console.log('Experiment completed');
        console.log('Data:', this.data);
        // Here you would typically send the data to your server
    }
}

// Initialize the experiment when the document is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.experiment = new VRExperiment();
});