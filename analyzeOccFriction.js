const crypto = require('crypto');

class MonadOccAnalyzer {
    constructor() {
        this.simulatedSlots = {};
        this.totalTransactionsRun = 0;
        this.rollbackCount = 0;
    }

    /**
     * Simulates concurrent thread processing under Monad's OCC strategy.
     * @param {Array} transactionBatch Set of actions containing read/write dependencies.
     */
    processConcurrentBatch(transactionBatch) {
        console.log(`--- Ingesting Batch of ${transactionBatch.length} Optimistic Transactions ---`);
        this.totalTransactionsRun += transactionBatch.length;

        const dynamicWriteBuffer = {};

        transactionBatch.forEach((tx) => {
            console.log(`[Thread Execution] Processing ${tx.id}...`);
            let collisionDetected = false;

            // Step 1: Validate Read Sets against uncommitted memory modifications
            tx.readSlots.forEach((slot) => {
                if (dynamicWriteBuffer[slot]) {
                    collisionDetected = true;
                }
            });

            if (collisionDetected) {
                // Dependency overlap found. Triggering immediate background re-execution scheduling
                this.rollbackCount++;
                console.warn(` [OCC Collision] State conflict on ${tx.id}! Scheduled for rollback & re-execution.`);
                
                // Retry phase simulates inheriting the updated state parameters directly
                tx.writeSlots.forEach((slot) => {
                    dynamicWriteBuffer[slot] = tx.writePayload;
                });
            } else {
                // Clean execution path. Staging changes in the commit log buffer safely
                tx.writeSlots.forEach((slot) => {
                    dynamicWriteBuffer[slot] = tx.writePayload;
                });
                console.log(` [OCC Success] Transaction ${tx.id} passed concurrency validation checks.`);
            }
        });

        // Apply buffered write updates to canonical storage slots
        Object.assign(this.simulatedSlots, dynamicWriteBuffer);
        this.printMetrics();
    }

    printMetrics() {
        const structuralFrictionPct = ((this.rollbackCount / this.totalTransactionsRun) * 100).toFixed(2);
        console.log(`\n--- Concurrency Metrics ---`);
        console.log(`Total Operations: ${this.totalTransactionsRun} | Rollbacks: ${this.rollbackCount}`);
        console.log(`Storage Layout Friction Rating: ${structuralFrictionPct}%\n`);
    }
}

const analyzer = new MonadOccAnalyzer();

// Scenario 1: Non-conflicting transactions (Different storage targets)
const cleanBatch = [
    { id: "TX_ALPHA", readSlots: ["slot_01"], writeSlots: ["slot_01"], writePayload: "data_a" },
    { id: "TX_BETA", readSlots: ["slot_02"], writeSlots: ["slot_02"], writePayload: "data_b" }
];
analyzer.processConcurrentBatch(cleanBatch);

// Scenario 2: High conflict transaction profile (Targeting the same state bottleneck)
const conflictingBatch = [
    { id: "TX_GAMMA", readSlots: ["slot_100"], writeSlots: ["slot_100"], writePayload: "data_c" },
    { id: "TX_DELTA", readSlots: ["slot_100"], writeSlots: ["slot_100"], writePayload: "data_d" }
];
analyzer.processConcurrentBatch(conflictingBatch);

module.exports = MonadOccAnalyzer;
