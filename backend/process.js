let lastPID = 0

// Process is a constructor that returns an object that represent a process.
// Notice that the lastPID is a counter that increments each time a new
// process is build
class Process {
    timeAtCPU       = 0
    waitingTime     = 0
    finishedAt      = null
    missedDeadline  = false
    vruntime        = 0

    constructor(startsAt, finishAfter, deadlineAfter, priority) {
        this.PID            = lastPID
        this.startsAt       = startsAt
        this.finishAfter    = finishAfter
        this.deadlineAfter  = deadlineAfter
        this.priority       = priority
        this.vruntime       = startsAt ?? 0

        lastPID++
    }

    static resetPID() { lastPID = 0 }

    get remainingTime() { return Math.max(0, this.finishAfter - this.timeAtCPU) }

    get turnaroundTime() {
        if(this.finishedAt === null)
            return null

        return this.finishedAt - this.startsAt
    }

    get absoluteDeadline() {
        if(this.deadlineAfter === null)
            return null

        return this.startsAt + this.deadlineAfter
    }

    isReadyToStart(currentTime) { return this.startsAt == currentTime }

    isFinished() { return this.timeAtCPU >= this.finishAfter }

    hasMissedDeadline(currentTime) {
        return this.deadlineAfter !== null && currentTime >= this.absoluteDeadline
    }

    executeTick() {
        this.timeAtCPU++
        this.updateVruntime()
    }

    updateVruntime(deltaTime = 1) {
        if(this.priority !== null && this.priority !== undefined) {
            const weight = Math.pow(1.25, this.priority - 1)
            this.vruntime += deltaTime * weight
        }
    }

    waitTick() { this.waitingTime++ }

    decrementPriority() {
        if(this.priority !== null && this.priority !== undefined)
            this.priority--
    }

    markFinished(currentTime, missedDeadline = false) {
        this.finishedAt = currentTime
        this.missedDeadline = missedDeadline
    }
}

export { Process }
