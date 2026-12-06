import { Process } from "../backend/process.js"
import { KernelStatus } from "../backend/kernel.js"
import { spaRouter } from "./spa.js"

const BASE_TICK_INTERVAL_MS = 1000
const EXTRA_IDLE_TICKS = 4

const ALGORITHM_CONFIG = {
    valor1: { key: "FIFO", label: "FIFO", preemptive: false, extraField: null },
    valor2: { key: "SJF", label: "Shortest Job First", preemptive: false, extraField: null },
    valor3: { key: "Round Robin", label: "Round Robin", preemptive: true, extraField: null },
    valor4: { key: "EDF", label: "Earliest Deadline First", preemptive: true, extraField: "deadline" },
    valor5: { key: "Priority", label: "Algoritmo de Prioridade", preemptive: true, extraField: "priority" },
    valor6: { key: "CFS", label: "Completely Fair Scheduler", preemptive: true, extraField: "priority" }
}

// DOM Elements
const processContainer = document.getElementById("process-container")
const numProcessLabel = document.getElementById("num-process")

const startButton = document.getElementById("start-btn")
const paramsButton = document.getElementById("params-btn")
const processButton = document.getElementById("process-btn")

const simulationControls = document.getElementById("simulation-controls")
const togglePlayButton = document.getElementById("toggle-play-btn")
const stepTickButton = document.getElementById("step-tick-btn")
const restartButton = document.getElementById("restart-btn")
const speedDropdown = document.getElementById("speed-dropdown")
const speedButton = document.getElementById("speed-btn")
const speedMenu = document.getElementById("speed-menu")
const speedOptions = speedMenu.querySelectorAll(".speed-option")

const inputNProcess = document.getElementById("n-process")
const selectEscalonador = document.getElementById("escalonador")
const preemptiveParamsGroup = document.getElementById("preemptive-params")
const inputQuantum = document.getElementById("quantum")
const inputOverload = document.getElementById("overload")

const simulationScreen = document.getElementById("simulation-screen")
const timeExecutionRow = document.getElementById("time")
const quantProcessBody = document.getElementById("quantProcess")

const paramsMessage = document.getElementById("message")
const processMessage = document.getElementById("process-msg")
const escalonadorInfo = document.getElementById("escalonador-info")
const paramsSummary = document.getElementById("params-summary")

// Metrics DOM Elements
const metricAvgTurnaround = document.getElementById("metric-avg-turnaround")
const metricThroughput = document.getElementById("metric-throughput")
const metricIdleCpu = document.getElementById("metric-idle-cpu")
const metricPreemptions = document.getElementById("metric-preemptions")
const metricDeadlinesCard = document.getElementById("metric-deadlines-card")
const metricDeadlines = document.getElementById("metric-deadlines")
const processMetricsHead = document.getElementById("process-metrics-head")
const processMetricsBody = document.getElementById("process-metrics-body")

// Simulation State
let simParams = {
    count: 0,
    config: ALGORITHM_CONFIG.valor1,
    quantum: 0,
    overload: 0
}
let processSpecs = []
let processes = []
let activeKernel = null
let simulationTimer = null
let isPaused = false
let isSimulationFinished = false
let currentSpeed = 1

// ================= Navigation & Lifecycle Hooks
startButton.addEventListener("click", () => spaRouter.navigateTo("params"))
paramsButton.addEventListener("click", handleParamsSubmit)
processButton.addEventListener("click", handleProcessesSubmit)
selectEscalonador.addEventListener("change", syncPreemptiveFields)

togglePlayButton.addEventListener("click", handleTogglePlay)
stepTickButton.addEventListener("click", handleStepTick)
restartButton.addEventListener("click", handleRestartSimulation)
speedButton.addEventListener("click", toggleSpeedMenu)

speedOptions.forEach(option => {
    option.addEventListener("click", () => {
        const selectedSpeed = Number(option.dataset.speed)
        if (!Number.isNaN(selectedSpeed) && selectedSpeed > 0) {
            setSimulationSpeed(selectedSpeed)
        }
        closeSpeedMenu()
    })
})

document.addEventListener("click", event => {
    if (!speedDropdown.contains(event.target)) {
        closeSpeedMenu()
    }
})

spaRouter.onScreenChange(({ from, to }) => {
    if (from === "simulation") {
        stopSimulationTimer()
        closeSpeedMenu()
        simulationControls.classList.add("hidden")
    }

    if (to === "params") {
        paramsMessage.textContent = ""
        syncPreemptiveFields()
    }

    if (to === "processes") {
        processMessage.textContent = ""
        renderProcessFields()
    }

    if (to === "simulation") {
        simulationControls.classList.remove("hidden")
        startSimulation()
    }
})

syncPreemptiveFields()

// ================= Playback Controls
function toggleSpeedMenu() {
    const isOpen = speedMenu.classList.toggle("open")
    speedButton.setAttribute("aria-expanded", String(isOpen))
}

function closeSpeedMenu() {
    speedMenu.classList.remove("open")
    speedButton.setAttribute("aria-expanded", "false")
}

function setSimulationSpeed(speed) {
    currentSpeed = speed
    speedButton.textContent = `Velocidade: ${speed}x`

    speedOptions.forEach(option => {
        option.classList.toggle("active", Number(option.dataset.speed) === speed)
    })

    if (activeKernel && !isPaused && !isSimulationFinished) {
        startSimulationTimer()
    }
}

function syncPlaybackButtons() {
    togglePlayButton.disabled = isSimulationFinished
    stepTickButton.disabled = isSimulationFinished
    togglePlayButton.textContent = isPaused ? "Continuar" : "Pausar"
}

function handleTogglePlay() {
    if (!activeKernel || isSimulationFinished)
        return

    isPaused = !isPaused

    if (isPaused) {
        stopSimulationTimer()
    } else {
        startSimulationTimer()
    }

    syncPlaybackButtons()
}

function handleStepTick() {
    if (!activeKernel || isSimulationFinished)
        return

    if (!isPaused) {
        isPaused = true
        stopSimulationTimer()
        syncPlaybackButtons()
    }

    activeKernel.tick()
}

function handleRestartSimulation() {
    closeSpeedMenu()
    startSimulation()
}

// ================= Parameter Validation
function syncPreemptiveFields() {
    const config = ALGORITHM_CONFIG[selectEscalonador.value]
    paramsMessage.textContent = ""

    if (!config || !config.preemptive) {
        preemptiveParamsGroup.classList.add("hidden")
        inputQuantum.disabled = true
        inputOverload.disabled = true
        inputQuantum.value = ""
        inputOverload.value = "0"
        return
    }

    preemptiveParamsGroup.classList.remove("hidden")
    inputQuantum.disabled = false
    inputOverload.disabled = false
    inputQuantum.min = "1"
    inputQuantum.placeholder = "Ex: 2"
}

function handleParamsSubmit() {
    const count = Number(inputNProcess.value)
    const config = ALGORITHM_CONFIG[selectEscalonador.value]

    const isCountValid = Number.isInteger(count) && count > 0
    if (!config || !isCountValid) {
        paramsMessage.textContent = "Verifique os dados novamente"
        return
    }

    let quantum = 0
    let overload = 0

    if (config.preemptive) {
        const quantumRaw = inputQuantum.value.trim()
        const overloadRaw = inputOverload.value.trim()

        quantum = Number(quantumRaw)
        overload = overloadRaw === "" ? 0 : Number(overloadRaw)

        const isQuantumValid = quantumRaw !== "" && Number.isInteger(quantum) && quantum > 0
        const isOverloadValid = Number.isInteger(overload) && overload >= 0

        if (!isQuantumValid || !isOverloadValid) {
            paramsMessage.textContent = "Verifique os dados novamente"
            return
        }
    }

    simParams = {
        count,
        config,
        quantum,
        overload
    }

    spaRouter.navigateTo("processes")
}

// ================= Dynamic Process Form
function renderProcessFields() {
    numProcessLabel.textContent = simParams.count
    processContainer.innerHTML = ""

    for (let i = 0; i < simParams.count; i++) {
        let extraInputHTML = ""

        if (simParams.config.extraField === "deadline") {
            extraInputHTML = `
                <h3>Deadline P${i}</h3>
                <input type="number" placeholder="Apenas números naturais" id="d-${i}">
            `
        } else if (simParams.config.extraField === "priority") {
            extraInputHTML = `
                <h3>Prioridade P${i}</h3>
                <input type="number" placeholder="Apenas números naturais" id="p-${i}">
            `
        }

        processContainer.innerHTML += `
            <div id="box-process${i}">
                <h3>Chegada P${i}</h3>
                <input type="number" placeholder="Apenas números naturais" id="tc-${i}">
                <h3>Execução P${i}</h3>
                <input type="number" placeholder="Apenas números naturais" id="te-${i}">
                ${extraInputHTML}
            </div>
        `
    }
}

function handleProcessesSubmit() {
    const specs = []

    for (let i = 0; i < simParams.count; i++) {
        const tcRaw = document.getElementById(`tc-${i}`).value.trim()
        const teRaw = document.getElementById(`te-${i}`).value.trim()

        const startsAt = Number(tcRaw)
        const finishAfter = Number(teRaw)

        if (tcRaw === "" || teRaw === "" || Number.isNaN(startsAt) || Number.isNaN(finishAfter) || startsAt < 0 || finishAfter <= 0) {
            processMessage.textContent = "Preencha todos os dados do processo"
            return
        }

        let deadline = null
        let priority = null

        if (simParams.config.extraField === "deadline") {
            const dRaw = document.getElementById(`d-${i}`).value.trim()
            deadline = Number(dRaw)

            if (dRaw === "" || Number.isNaN(deadline) || deadline <= 0) {
                processMessage.textContent = "Preencha todos os dados do processo"
                return
            }
        }

        if (simParams.config.extraField === "priority") {
            const pRaw = document.getElementById(`p-${i}`).value.trim()
            priority = Number(pRaw)

            if (pRaw === "" || Number.isNaN(priority) || priority < 0) {
                processMessage.textContent = "Preencha todos os dados do processo"
                return
            }
        }

        specs.push({ startsAt, finishAfter, deadline, priority })
    }

    processSpecs = specs
    spaRouter.navigateTo("simulation")
}

function createProcessesFromSpecs() {
    Process.resetPID()
    return processSpecs.map(
        ({ startsAt, finishAfter, deadline, priority }) =>
            new Process(startsAt, finishAfter, deadline, priority)
    )
}

// ================= Metrics Rendering
function getContextualColumnLabel() {
    if (simParams.config.key === "CFS")
        return "vruntime"

    if (simParams.config.extraField === "deadline")
        return "Deadline"

    if (simParams.config.extraField === "priority")
        return "Prioridade"

    return null
}

function renderProcessMetricsHeader() {
    const contextLabel = getContextualColumnLabel()
    const extraHeader = contextLabel ? `<th scope="col">${contextLabel}</th>` : ""

    processMetricsHead.innerHTML = `
        <th scope="col">Processo</th>
        <th scope="col">Status</th>
        <th scope="col">Chegada</th>
        <th scope="col">Execução</th>
        <th scope="col">Espera</th>
        <th scope="col">Turnaround</th>
        ${extraHeader}
    `
}

function getProcessStatusBadge(process, runningProcess, readyList) {
    if (process.missedDeadline) {
        return `<span class="status-badge status-missed">Deadline Perdido</span>`
    }

    if (process.finishedAt !== null) {
        return `<span class="status-badge status-finished">Concluído</span>`
    }

    if (runningProcess && runningProcess.PID === process.PID) {
        return `<span class="status-badge status-running">Executando</span>`
    }

    if (readyList.some(ready => ready.PID === process.PID)) {
        return `<span class="status-badge status-ready">Pronto</span>`
    }

    return `<span class="status-badge status-scheduled">Agendado</span>`
}

function renderProcessMetrics(runningProcess = null, readyList = []) {
    const contextLabel = getContextualColumnLabel()
    processMetricsBody.innerHTML = ""

    for (const process of processes) {
        const turnaround = process.turnaroundTime
        const waitValue = turnaround !== null
            ? turnaround - process.timeAtCPU
            : process.waitingTime

        let extraCell = ""
        if (contextLabel === "vruntime") {
            extraCell = `<td>${process.vruntime.toFixed(2)}</td>`
        } else if (contextLabel === "Deadline") {
            extraCell = `<td>${process.deadlineAfter} (t=${process.absoluteDeadline})</td>`
        } else if (contextLabel === "Prioridade") {
            extraCell = `<td>${process.priority}</td>`
        }

        processMetricsBody.innerHTML += `
            <tr>
                <th scope="row">P${process.PID}</th>
                <td>${getProcessStatusBadge(process, runningProcess, readyList)}</td>
                <td>${process.startsAt}</td>
                <td>${process.timeAtCPU} / ${process.finishAfter}</td>
                <td>${waitValue}</td>
                <td>${turnaround !== null ? turnaround : "—"}</td>
                ${extraCell}
            </tr>
        `
    }
}

function renderGlobalMetrics({ activeTicks, idleTicks, preemptionCount, finishedList, missedDeadlineList }) {
    const terminatedProcesses = [...finishedList, ...missedDeadlineList]
    const totalTurnaround = terminatedProcesses.reduce((sum, process) => sum + process.turnaroundTime, 0)

    metricAvgTurnaround.textContent = terminatedProcesses.length > 0
        ? `${(totalTurnaround / terminatedProcesses.length).toFixed(2)} ticks`
        : "—"

    const throughput = activeTicks > 0 ? finishedList.length / activeTicks : 0
    metricThroughput.textContent = `${throughput.toFixed(2)} proc/tick`

    const idlePercent = activeTicks > 0 ? (idleTicks / activeTicks) * 100 : 0
    metricIdleCpu.textContent = `${idlePercent.toFixed(1)}%`

    metricPreemptions.textContent = String(preemptionCount)

    if (simParams.config.extraField === "deadline") {
        metricDeadlinesCard.classList.remove("hidden")
        metricDeadlines.textContent = `${finishedList.length} / ${missedDeadlineList.length}`
    } else {
        metricDeadlinesCard.classList.add("hidden")
    }
}

// ================= Simulation Execution
function stopSimulationTimer() {
    if (simulationTimer !== null) {
        clearInterval(simulationTimer)
        simulationTimer = null
    }
}

function startSimulationTimer() {
    stopSimulationTimer()
    if (!activeKernel || isPaused || isSimulationFinished)
        return

    const intervalMs = BASE_TICK_INTERVAL_MS / currentSpeed
    simulationTimer = setInterval(() => {
        activeKernel.tick()
    }, intervalMs)
}

function startSimulation() {
    stopSimulationTimer()

    isPaused = false
    isSimulationFinished = false
    syncPlaybackButtons()

    processes = createProcessesFromSpecs()

    escalonadorInfo.textContent = `Escalonador: ${simParams.config.label}`
    paramsSummary.textContent = simParams.config.preemptive
        ? `Quantum: ${simParams.quantum} | Sobrecarga: ${simParams.overload}`
        : "Política não preemptiva"

    quantProcessBody.innerHTML = ""
    timeExecutionRow.innerHTML = `<th scope="col"></th>`
    simulationScreen.scrollLeft = 0

    for (let i = 0; i < simParams.count; i++) {
        quantProcessBody.innerHTML += `<tr id="proc${i}"><th scope="row">P${i}</th></tr>`
    }

    renderProcessMetricsHeader()
    renderProcessMetrics()
    renderGlobalMetrics({
        activeTicks: 0,
        idleTicks: 0,
        preemptionCount: 0,
        finishedList: [],
        missedDeadlineList: []
    })

    const kernel = new KernelStatus()
    kernel.setOverload(simParams.overload)
    kernel.setQuantum(simParams.quantum)
    kernel.changeAlgorithm(simParams.config.key)

    for (const process of processes) {
        kernel.scheduleProcess(process)
    }

    activeKernel = kernel

    let lastExecutedPID = null
    let consecutiveIdleTicks = 0
    let pendingIdleTicks = 0
    let activeTicks = 0
    let idleTicks = 0
    let preemptionCount = 0

    kernel.onTick(({
        currentTime,
        executedProcess,
        runningProcess,
        inOverload,
        preempted,
        readyList,
        scheduledList,
        finishedList,
        missedDeadlineList
    }) => {
        const startVertex = currentTime === 0
            ? `<span class="tick-vertex tick-start">0</span>`
            : ""

        timeExecutionRow.innerHTML += `
            <th scope="col" class="tick-header">
                ${startVertex}
                <span class="tick-vertex tick-end">${currentTime + 1}</span>
            </th>
        `

        for (let i = 0; i < simParams.count; i++) {
            const row = document.getElementById(`proc${i}`)
            const missedOnThisTick = missedDeadlineList.some(
                process => process.PID === i && process.finishedAt === currentTime
            )
            const isOverloadCell = inOverload && lastExecutedPID === i

            let cellClass = "empty"

            if (isOverloadCell && missedOnThisTick) {
                cellClass = "overload-deadline"
            } else if (isOverloadCell) {
                cellClass = "overload"
            } else if (missedOnThisTick) {
                cellClass = "deadline"
            } else if (!inOverload && executedProcess && executedProcess.PID === i) {
                cellClass = "exec"
            }

            row.innerHTML += `<td class="${cellClass}"></td>`
        }

        simulationScreen.scrollLeft = simulationScreen.scrollWidth

        if (!inOverload) {
            lastExecutedPID = executedProcess ? executedProcess.PID : null
        }

        const isIdle = !inOverload && !executedProcess && readyList.length === 0 && scheduledList.length === 0

        if (isIdle) {
            consecutiveIdleTicks++
            pendingIdleTicks++
        } else {
            if (pendingIdleTicks > 0) {
                activeTicks += pendingIdleTicks
                idleTicks += pendingIdleTicks
                pendingIdleTicks = 0
            }

            activeTicks++
            if (!inOverload && !executedProcess) {
                idleTicks++
            }
            if (preempted) {
                preemptionCount++
            }
            consecutiveIdleTicks = 0
        }

        renderProcessMetrics(runningProcess, readyList)
        renderGlobalMetrics({
            activeTicks,
            idleTicks,
            preemptionCount,
            finishedList,
            missedDeadlineList
        })

        if (isIdle && consecutiveIdleTicks >= EXTRA_IDLE_TICKS) {
            isSimulationFinished = true
            stopSimulationTimer()
            syncPlaybackButtons()
        }
    })

    startSimulationTimer()
}
