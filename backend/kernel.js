import { availableAlgorithms } from "./algorithms/index.js"
import logs, { TickLogger } from './logs.js'
import { Process } from './process.js'

// Manages process queues, CPU dispatch, and process state transitions
class ProcessDispatcher {
    runningProcess      = null
    preemptedDuringTick = false

    // Ready list save processes that are able to be send to execution
    readyList = []

    // Scheduled list save process that are waiting to go to CPU
    scheduledList = []

    // Finished list save processes that completed execution before their deadline
    finishedList = []

    // Missed deadline list save processes that failed to finish before their deadline
    missedDeadlineList = []

    constructor(logger) { this.logger = logger }

    addToReadyList(process) { this.readyList.push(process) }

    addToFinishedList(process) { this.finishedList.push(process) }

    addToMissedDeadlineList(process) { this.missedDeadlineList.push(process) }

    schedule(process) { this.scheduledList.push(process) }

    resetPreemptionFlag() { this.preemptedDuringTick = false }

    // Check if have any process in scheduled list to be added in ready list
    checkScheduleList(currentTime) {
        this.logger.add(logs["#3"][0])

        for(let i = 0; i < this.scheduledList.length; i++) {
            const seeing = this.scheduledList[i]
            if(seeing.isReadyToStart(currentTime)) {
                this.logger.add(logs["#3"][1])
                this.logger.add(logs["#3"][2])

                const process = this.scheduledList.splice(i, 1)[0]
                process.vruntime = currentTime
                this.addToReadyList(process)
                i--

                this.logger.add(logs["#3"][3])
            }
        }
    }

    // Check if any running or ready process missed its deadline
    checkDeadlines(currentTime) {
        this.logger.add(logs["#9"][0])

        if(this.runningProcess && this.runningProcess.hasMissedDeadline(currentTime)) {
            this.logger.add(logs["#9"][1])
            this.runningProcess.markFinished(currentTime, true)
            this.addToMissedDeadlineList(this.runningProcess)
            this.runningProcess = null
        }

        for(let i = 0; i < this.readyList.length; i++) {
            const seeing = this.readyList[i]
            if(seeing.hasMissedDeadline(currentTime)) {
                this.logger.add(logs["#9"][2])

                const process = this.readyList.splice(i, 1)[0]
                process.markFinished(currentTime, true)
                this.addToMissedDeadlineList(process)
                i--
            }
        }
    }

    // Check if the running process has finished
    checkRunningProcess(currentTime) {
        if(!this.runningProcess) {
            this.logger.add(logs["#4"][1])

            return false
        }

        if(this.runningProcess.isFinished()) {
            this.logger.add(logs["#4"][0])

            this.runningProcess.markFinished(currentTime)
            this.addToFinishedList(this.runningProcess)
            this.runningProcess = null

            return true
        }

        this.logger.add(logs["#4"][2])
        return false
    }

    chooseProcess = (indice) => {
        if(indice < 0 || indice >= this.readyList.length)
            return

        const sendToRunningProcess = this.readyList.splice(indice, 1)[0]
        const currentRunningProcess = this.runningProcess

        if(currentRunningProcess) {
            this.addToReadyList(currentRunningProcess)
            this.preemptedDuringTick = true
        }

        this.runningProcess = sendToRunningProcess
    }

    tickWaitingProcesses() {
        for(const process of this.readyList) {
            process.waitTick()
        }
    }

    executeRunningProcess() {
        if(!this.runningProcess)
            return false

        this.logger.add(logs["#6"][1])
        this.runningProcess.executeTick()
        return true
    }

    reset() {
        this.runningProcess = null
        this.preemptedDuringTick = false
        this.readyList = []
        this.scheduledList = []
        this.finishedList = []
        this.missedDeadlineList = []
    }
}

// Represents the Status of the pseudo-kernel
class KernelStatus {
    currentTime         = 0

    quantum             = 0
    runningQuantum      = 0

    overload            = 0
    runningOverload     = 0

    pendingQuantumPreemption    = false

    // Fifo is the default algorithm in the simulator.
    availableAlgorithms     = availableAlgorithms
    algorithm               = this.availableAlgorithms["FIFO"]

    // Callbacks subscribed to receive simulator state at the end of each tick
    tickListeners = []

    logger              = new TickLogger()
    dispatcher          = new ProcessDispatcher(this.logger)

    get runningProcess() { return this.dispatcher.runningProcess }
    get readyList() { return this.dispatcher.readyList }
    get scheduledList() { return this.dispatcher.scheduledList }
    get finishedList() { return this.dispatcher.finishedList }
    get missedDeadlineList() { return this.dispatcher.missedDeadlineList }


    // ================= Methods that deal with frontend listeners
    onTick(callback) {
        if(typeof callback !== "function")
            return () => {}

        this.tickListeners.push(callback)

        return () => {
            this.removeTickListener(callback)
        }
    }

    removeTickListener(callback) {
        const indice = this.tickListeners.indexOf(callback)
        if(indice !== -1)
            this.tickListeners.splice(indice, 1)
    }

    notifyTickListeners(inOverload) {
        const tickSnapshot = {
            currentTime: this.currentTime,
            inOverload,
            preempted: this.dispatcher.preemptedDuringTick,
            executedProcess: inOverload ? null : this.dispatcher.runningProcess,
            runningProcess: this.dispatcher.runningProcess,
            readyList: [...this.dispatcher.readyList],
            scheduledList: [...this.dispatcher.scheduledList],
            finishedList: [...this.dispatcher.finishedList],
            missedDeadlineList: [...this.dispatcher.missedDeadlineList],
            quantum: this.quantum,
            runningQuantum: this.runningQuantum,
            overload: this.overload,
            runningOverload: this.runningOverload,
            logs: this.logger.getSnapshot()
        }

        for(const listener of this.tickListeners) {
            listener(tickSnapshot)
        }

        return tickSnapshot
    }


    // ================= Methods that deal with process
    addProcessToReadyList(process) { this.dispatcher.addToReadyList(process) }

    scheduleProcess(process) { this.dispatcher.schedule(process) }

    changeAlgorithm(algorithmName) {
        if(!this.availableAlgorithms[algorithmName]) {
            this.logger.add(logs["#2"][0])

            return
        }

        this.algorithm = this.availableAlgorithms[algorithmName]
    }

    // Set quantum value before starting simulation
    setQuantum(quantum) {
        this.quantum = quantum
        this.runningQuantum = 0
        this.pendingQuantumPreemption = false
    }

    // Set context switch overload duration in ticks before starting simulation
    setOverload(overload) {
        this.overload = overload
        this.runningOverload = 0
        this.dispatcher.resetPreemptionFlag()
    }


    // ================= Methods that deal with simulator execution

    // Start context switch overload state for the current tick
    startOverload(logEntry) {
        this.logger.add(logEntry)
        this.runningOverload = this.overload - 1
        return true
    }

    // Update waiting metrics, notify listeners, increment currentTime and reset tick logs
    finishTick(inOverload = false) {
        this.dispatcher.tickWaitingProcesses()

        this.logger.add(logs["#6"][0])

        const snapshot = this.notifyTickListeners(inOverload)

        this.currentTime++

        this.logger.clear()

        return snapshot
    }

    // Execute a single simulator tick
// Execute a single simulator tick
    tick() {
        let inOverload = false
        const isCFS = this.algorithm === this.availableAlgorithms["CFS"]
        this.dispatcher.resetPreemptionFlag()

        // ========================== Overload section
        if(this.runningOverload > 0) {
            this.logger.add(logs["#8"][1])
            this.runningOverload--
            inOverload = true

            // Keep checking scheduled processes and deadlines even during overload
            this.dispatcher.checkScheduleList(this.currentTime)
            this.dispatcher.checkDeadlines(this.currentTime)
        } else {
            // ========================== Start section
            const hadRunningProcess = this.dispatcher.runningProcess !== null

            // Check if a running process has finished at the exact boundary of currentTime
            const processFinished = this.dispatcher.checkRunningProcess(this.currentTime)

            // Check if any scheduled process is ready to join readyList
            this.dispatcher.checkScheduleList(this.currentTime)

            // Check if any unfinished process has reached or passed its deadline
            this.dispatcher.checkDeadlines(this.currentTime)

            const deadlineEvictedRunning = hadRunningProcess && !this.dispatcher.runningProcess && !processFinished

            if(processFinished || deadlineEvictedRunning) {
                this.runningQuantum = 0
            }

            const quantumReached = !isCFS && !processFinished && !deadlineEvictedRunning && this.quantum > 0 && this.runningQuantum === this.quantum

            if(quantumReached) {
                this.runningQuantum = 0
                this.pendingQuantumPreemption = true
            }

            // Check if context switch overload should start due to quantum expiration or deadline eviction
            if(!isCFS && this.quantum > 0 && this.overload > 0) {
                if(quantumReached && hadRunningProcess) {
                    inOverload = this.startOverload(logs["#8"][0])
                } else if(deadlineEvictedRunning) {
                    inOverload = this.startOverload(logs["#8"][2])
                }
            }

            // ========================== Algorithm section
            if(!inOverload) {
                // Always invoke the scheduling algorithm on active ticks
                const isQuantumPreemption = this.pendingQuantumPreemption
                this.pendingQuantumPreemption = false
                this.dispatcher.resetPreemptionFlag()

                if(isQuantumPreemption) {
                    this.logger.add(logs["#7"][0])
                }

                this.logger.add(logs["#5"][0])
                this.algorithm({
                    readyList: this.dispatcher.readyList,
                    runningProcess: this.dispatcher.runningProcess,
                    chooseProcess: this.dispatcher.chooseProcess,
                    quantum: this.quantum,
                    runningQuantum: this.runningQuantum,
                    quantumReached: isQuantumPreemption,
                    currentTime: this.currentTime
                })
                this.logger.add(logs["#5"][1])

                if(this.dispatcher.preemptedDuringTick) {
                    this.runningQuantum = 0
                }

                // Trigger overload if the algorithm preempted an active process or replaced a deadline-evicted one
                const replacedEvictedProcess = deadlineEvictedRunning && this.dispatcher.runningProcess !== null
                if(this.overload > 0 && !isQuantumPreemption && (this.dispatcher.preemptedDuringTick || replacedEvictedProcess)) {
                    inOverload = this.startOverload(logs["#8"][3])
                }
            }

            // ========================== Final section
            // If exists a process running now, increments timeAtCPU by 1
            if(!inOverload && this.dispatcher.executeRunningProcess()) {
                if(!isCFS && this.quantum > 0) {
                    this.logger.add(logs["#7"][1])
                    this.runningQuantum++
                }
            }
        }

        return this.finishTick(inOverload)
    }

    // Reset simulator state and queues back to tick zero
    resetSimulator() {
        this.currentTime = 0

        this.runningQuantum = 0
        this.runningOverload = 0

        this.pendingQuantumPreemption = false

        this.dispatcher.reset()
        this.logger.clear()
        Process.resetPID()
    }
}

export { KernelStatus }

