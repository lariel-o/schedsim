import { avaiableAlgorithms } from "./algorithms/index.js"
import logs from './logs.js'

// Represents the Status of the pseudo-kernel
class Status {
    currentTime         = 0
    unitOfTime          = 0

    runningProcess      = null

    quantum             = 0
    runningQuantum      = 0

    overload            = 0
    runningOverload     = 0

    pendingQuantumPreemption    = false
    preemptedDuringTick         = false

    // Fifo is the default algorithm in the simulator.
    avaiableAlgorithms      = avaiableAlgorithms
    algorithm               = this.avaiableAlgorithms["FIFO"]

    // Ready list save processes that are able to be send to execution
    readyList = []

    // Scheduled list save process that are waiting to go to CPU
    scheduledList = []

    // Missed deadline list save processes that failed to finish before their deadline
    missedDeadlineList = []

    // Callbacks subscribed to receive simulator state at the end of each tick
    tickListeners = []

    currentLog          = []

    tickerPointer

    constructor(unitOfTime) {
        if(!unitOfTime)
            this.unitOfTime = 1000
        else
            this.unitOfTime = unitOfTime
    }


    // ================= Methods that deal with logs
    clearCurrentLog() { this.currentLog = [] }

    addToCurrentLog(logArr) {
        if (this.currentLog.length === 0) {
            this.currentLog.push([...logArr])
            return
        }

        const lastIndice = this.currentLog.length - 1
        const lastLog = this.currentLog[lastIndice]

        if (lastLog[0] === logArr[0]) {
            if (logArr.length > 1) {
                lastLog.push(logArr[1])
            }
            return
        }

        this.currentLog.push([...logArr])
    }

    printPrettyLog() {
        let blockString = ""

        for(let i of this.currentLog) {
            for(let j in i) {
                if(j == 0)
                    blockString += `[${i[0]}]\n`

                else {
                    blockString += `    > ${i[j]}\n`
                }
            }
        }

        console.log("\n========= ============")
        console.log(blockString)
        this.clearCurrentLog()
    }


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
            executedProcess: inOverload ? null : this.runningProcess,
            runningProcess: this.runningProcess,
            readyList: [...this.readyList],
            scheduledList: [...this.scheduledList],
            missedDeadlineList: [...this.missedDeadlineList],
            quantum: this.quantum,
            runningQuantum: this.runningQuantum,
            overload: this.overload,
            runningOverload: this.runningOverload,
            logs: this.currentLog.map(entry => [...entry])
        }

        for(const listener of this.tickListeners) {
            listener(tickSnapshot)
        }
    }


    // ================= Methods that deal with process
    // Add a process to the end of the ready list
    addProcessToReadyList(process){ this.readyList.push(process) }

    // Add a process to the missed deadline list
    addProcessToMissedDeadlineList(process){ this.missedDeadlineList.push(process) }

    changeAlgorithm(algorithmName) {
        if(!avaiableAlgorithms[algorithmName]) {
            this.addToCurrentLog(logs["#2"][0])

            return
        }

        this.algorithm = avaiableAlgorithms[algorithmName]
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
        this.preemptedDuringTick = false
    }

    // Remove the process at the given indice from ready list
    removeProcessFromReadyList(indice) { this.readyList.splice(indice, 1) }

    // Schedule a process to be added in ready list
    scheduleProcess(process) { this.scheduledList.push(process) }

    // Check if have any process in scheduled list to be added in ready list. If have, do it
    checkScheduleList() {
        this.addToCurrentLog(logs["#3"][0])

        for(let i = 0; i < this.scheduledList.length; i++) {
            const seeing = this.scheduledList[i]
            if(seeing.isReadyToStart(this.currentTime)) {
                this.addToCurrentLog(logs["#3"][1])
                this.addToCurrentLog(logs["#3"][2])

                const process = this.scheduledList.splice(i, 1)[0]
                this.addProcessToReadyList(process)
                i--

                this.addToCurrentLog(logs["#3"][3])
            }
        }
    }

    // Check if any running or ready process missed its deadline
    checkDeadlines() {
        this.addToCurrentLog(logs["#9"][0])

        if(this.runningProcess && this.runningProcess.hasMissedDeadline(this.currentTime)) {
            this.addToCurrentLog(logs["#9"][1])
            this.runningProcess.markFinished(this.currentTime, true)
            this.addProcessToMissedDeadlineList(this.runningProcess)
            this.runningProcess = null
        }

        for(let i = 0; i < this.readyList.length; i++) {
            const seeing = this.readyList[i]
            if(seeing.hasMissedDeadline(this.currentTime)) {
                this.addToCurrentLog(logs["#9"][2])

                const process = this.readyList.splice(i, 1)[0]
                process.markFinished(this.currentTime, true)
                this.addProcessToMissedDeadlineList(process)
                i--
            }
        }
    }

    // Check if a runningProcess have timedout
    checkRunningProcess() {
        if(!this.runningProcess) {
            this.addToCurrentLog(logs["#4"][1])

            return false
        } 

        if(this.runningProcess.isFinished()) {
            this.addToCurrentLog(logs["#4"][0])

            this.runningProcess.markFinished(this.currentTime)
            this.runningProcess = null

            return true
        }

        this.addToCurrentLog(logs["#4"][2])
        return false
    }

    chooseProcess = (indice) => {
        if(indice < 0 || indice >= this.readyList.length)
            return

        const sendToRunningProcess = this.readyList.splice(indice, 1)[0]
        const currentRunningProcess = this.runningProcess

        if(currentRunningProcess) {
            this.addProcessToReadyList(currentRunningProcess)
            this.preemptedDuringTick = true
        }

        this.runningProcess = sendToRunningProcess
    }
    // ================= Methods that deal with simulator execution

    // Notify listeners, increment currentTime and reset tick logs
    finishTick(inOverload = false) {
        for(const process of this.readyList) {
            process.waitTick()
        }

        this.addToCurrentLog(logs["#6"][0])

        this.notifyTickListeners(inOverload)

        this.currentTime++

        this.clearCurrentLog()
        console.log([...this.readyList], [...this.scheduledList], [...this.missedDeadlineList], this.currentTime, this.runningProcess)
    }

    // Start the simulator
    startSimulator(factor = 1) {
        // Stop the last Ticker if it exists
        clearInterval(this.tickerPointer)

        // Start the new ticker
        this.tickerPointer = setInterval(()=>{
            console.log([...this.readyList], [...this.scheduledList], [...this.missedDeadlineList], this.currentTime, this.runningProcess)

            // ========================== Overload section
            if(this.runningOverload > 0) {
                this.addToCurrentLog(logs["#8"][1])
                this.runningOverload--

                // Keep checking scheduled processes and deadlines even during overload
                this.checkScheduleList()
                this.checkDeadlines()

                this.finishTick(true)
                return
            }

            // ========================== Start section
            // Check if a running process have timedout
            const processFinished = this.checkRunningProcess()

            // Check if have any scheduled process to be added in ready list
            this.checkScheduleList()

            // Check if any process missed its deadline
            this.checkDeadlines()

            const quantumReached = this.quantum > 0 && this.runningQuantum === this.quantum

            if(quantumReached) {
                this.runningQuantum = 0
                this.pendingQuantumPreemption = true
            }

            // Check if context switch overload should start due to quantum expiration or early finish
            if(this.quantum > 0 && this.overload > 0) {
                if(quantumReached && !processFinished && this.runningProcess) {
                    this.addToCurrentLog(logs["#8"][0])
                    this.runningOverload = this.overload - 1

                    this.finishTick(true)
                    return
                }

                if(processFinished && !quantumReached) {
                    this.addToCurrentLog(logs["#8"][2])
                    this.runningOverload = this.overload - 1

                    this.finishTick(true)
                    return
                }
            }

            // ========================== Algorithm section
            // Always invoke the scheduling algorithm on active ticks
            const isQuantumPreemption = this.pendingQuantumPreemption
            this.pendingQuantumPreemption = false
            this.preemptedDuringTick = false

            if(isQuantumPreemption) {
                this.addToCurrentLog(logs["#7"][0])
            }

            this.addToCurrentLog(logs["#5"][0])
            this.algorithm({
                readyList: this.readyList,
                runningProcess: this.runningProcess,
                chooseProcess: this.chooseProcess,
                quantum: this.quantum,
                runningQuantum: this.runningQuantum,
                quantumReached: isQuantumPreemption,
                currentTime: this.currentTime
            })
            this.addToCurrentLog(logs["#5"][1])

            // Trigger overload if the algorithm preempted an active process outside a quantum expiration
            if(this.overload > 0 && this.preemptedDuringTick && !isQuantumPreemption) {
                this.addToCurrentLog(logs["#8"][3])
                this.runningOverload = this.overload - 1

                this.finishTick(true)
                return
            }

            // ========================== Final section
            // If exists a process running now, increments timeAtCPU by 1
            if(this.runningProcess) {
                this.addToCurrentLog(logs["#6"][1])
                this.runningProcess.executeTick()

                if(this.quantum > 0) {
                    this.addToCurrentLog(logs["#7"][1])
                    this.runningQuantum++
                }
            }

            this.finishTick(false)
        }, this.unitOfTime / factor)
    }

    // Stop the simulator
    stopSimulator() {
        clearInterval(this.tickerPointer)
    }

    // Speed up the simulator ticker interval
    speedUpSimulator(factor) {
        this.startSimulator(factor)
    }

    // Reset simulator speed by a factor of 1
    resetSimulatorSpeed() {
        this.startSimulator()
    }
}

const pseudoKernelStatus = new Status()

export { pseudoKernelStatus }
