class DataHandler {
    constructor() {
        this.spreadsheetId = '1-giCE4_UVuuawYsTDStX-I2O9pFZzN05KCGH5bXEMa0';
        this.data = {
            participant: {
                id: null,
                gender: null,
                vrExperience: null, // little/none, some, very familiar
                eyeHeight: null,
                shoulderWidth: null
            },
            trials: []
        };
    }

    async initializeParticipant(participantData) {
        this.data.participant = {
            ...this.data.participant,
            ...participantData
        };
    }

    recordTrial(trialData) {
        const trial = {
            trialNumber: this.data.trials.length + 1,
            timestamp: new Date().toISOString(),
            condition: {
                eyeHeight: trialData.isEnhancedEH ? 'enhanced' : 'natural',
                perspective: trialData.isFirstPerson ? '1st' : '3rd',
                virtualEyeHeight: trialData.virtualEyeHeight,
            },
            aperture: {
                width: trialData.apertureWidth,
                widthAsPercentOfEH: (trialData.apertureWidth / trialData.virtualEyeHeight) * 100
            },
            performance: {
                shoulderRotation: trialData.shoulderRotation,
                collisions: trialData.collisions,
                passageTime: trialData.passageTime
            }
        };

        this.data.trials.push(trial);
        this.sendToGoogleSheets(trial);
    }

    async sendToGoogleSheets(trial) {
        // Format data for Google Sheets
        const rowData = [
            this.data.participant.id,
            this.data.participant.gender,
            this.data.participant.vrExperience,
            this.data.participant.eyeHeight,
            this.data.participant.shoulderWidth,
            trial.trialNumber,
            trial.timestamp,
            trial.condition.eyeHeight,
            trial.condition.perspective,
            trial.condition.virtualEyeHeight,
            trial.aperture.width,
            trial.aperture.widthAsPercentOfEH,
            trial.performance.shoulderRotation,
            trial.performance.collisions,
            trial.performance.passageTime
        ];

        try {
            const response = await fetch('/api/appendData', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    spreadsheetId: this.spreadsheetId,
                    values: [rowData]
                })
            });

            if (!response.ok) {
                throw new Error('Failed to send data to Google Sheets');
            }
        } catch (error) {
            console.error('Error sending data to Google Sheets:', error);
            // Store failed submissions for retry
            localStorage.setItem('failedTrials', JSON.stringify(trial));
        }
    }

    getExperimentData() {
        return this.data;
    }
}

// Export the DataHandler class
export default DataHandler;