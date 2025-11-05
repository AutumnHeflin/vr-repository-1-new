    switchPerspective(isFirstPerson) {
        this.isFirstPerson = isFirstPerson;
        const camera = document.querySelector('#camera');
        const rig = document.querySelector('#rig');
        
        if (isFirstPerson) {
            // Reset to first person view
            camera.setAttribute('position', `0 ${this.virtualEyeHeight} 0`);
            rig.setAttribute('rotation', '0 0 0');
        } else {
            // Set to third person view
            // Position is relative to virtual eye height (vEH):
            // 10% of vEH behind, right, and above
            const offset = this.virtualEyeHeight * 0.1;
            camera.setAttribute('position', `${offset} ${this.virtualEyeHeight + offset} ${-offset}`);
            
            // Point camera at avatar
            rig.setAttribute('rotation', '-30 45 0');
        }
    }