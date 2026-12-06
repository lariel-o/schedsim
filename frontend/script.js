import { Process } from "../backend/process.js"
import { KernelStatus } from "../backend/kernel.js"
import { spaRouter } from "./spa.js"

const ALGORITHM_CONFIG = {
    valor1: { key: "FIFO", label: "FIFO", preemptive: false, requiresQuantum: false, extraField: null },
    valor2: { key: "SJF", label: "Shortest Job First", preemptive: false, requiresQuantum: false, extraField: null },
    valor3: { key: "Round Robin", label: "Round Robin", preemptive: true, requiresQuantum: true, extraField: null },
    valor4: { key: "EDF", label: "Earliest Deadline First", preemptive: true, requiresQuantum: false, extraField: "deadline" },
    valor5: { key: "Priority", label: "Algoritmo de Prioridade", preemptive: true, requiresQuantum: false, extraField: "priority" },
    valor6: { key: "CFS", label: "Completely Fair Scheduler", preemptive: true, requiresQuantum: false, extraField: "priority" }
}

// DOM Elements
const processContainer = document.getElementById("process-container")
const numProcessLabel = document.getElementById("num-process")

const startButton = document.getElementById("start-btn")
const paramsButton = document.getElementById("params-btn")
const processButton = document.getElementById("process-btn")

const inputNProcess = document.getElementById("n-process")
const selectEscalonador = document.getElementById("escalonador")
const preemptiveParamsGroup = document.getElementById("preemptive-params")
const inputQuantum = document.getElementById("quantum")
const inputOverload = document.getElementById("overload")

const timeExecutionRow = document.getElementById("time")
const quantProcessBody = document.getElementById("quantProcess")

const paramsMessage = document.getElementById("message")
const processMessage = document.getElementById("process-msg")
const escalonadorInfo = document.getElementById("escalonador-info")

// Simulation State
let simParams = {
    count: 0,
    config: ALGORITHM_CONFIG.valor1,
    quantum: 0,
    overload: 0
}
let processes = []
let simulationTimer = null

// ================= Navigation & Lifecycle Hooks
startButton.addEventListener("click", () => spaRouter.navigateTo("params"))
paramsButton.addEventListener("click", handleParamsSubmit)
processButton.addEventListener("click", handleProcessesSubmit)
selectEscalonador.addEventListener("change", syncPreemptiveFields)

spaRouter.onScreenChange(({ from, to }) => {
    if (from === "simulation") {
        stopSimulation()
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
        startSimulation()
    }
})

syncPreemptiveFields()

// ================= Parameter Validation
function syncPreemptiveFields() {
    const config = ALGORITHM_CONFIG[selectEscalonador.value]
    paramsMessage.textContent = ""

    if (!config || !config.preemptive) {
        preemptiveParamsGroup.classList.add("hidden")
        inputQuantum.value = ""
        inputOverload.value = "0"
        return
    }

    preemptiveParamsGroup.classList.remove("hidden")

    if (config.requiresQuantum) {
        inputQuantum.min = "1"
        inputQuantum.placeholder = "Obrigatório (ex: 2)"
    } else {
        inputQuantum.min = "0"
        inputQuantum.placeholder = "Opcional (0 = sem quantum)"
    }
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

        quantum = quantumRaw === "" ? 0 : Number(quantumRaw)
        overload = overloadRaw === "" ? 0 : Number(overloadRaw)

        const isQuantumValid = config.requiresQuantum
            ? (quantumRaw !== "" && Number.isInteger(quantum) && quantum > 0)
            : (Number.isInteger(quantum) && quantum >= 0)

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

    for (let i = 1; i <= simParams.count; i++) {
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
    Process.resetPID()
    const parsedProcesses = []

    for (let i = 1; i <= simParams.count; i++) {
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

        parsedProcesses.push(new Process(startsAt, finishAfter, deadline, priority))
    }

    processes = parsedProcesses
    spaRouter.navigateTo("simulation")
}

// ================= Simulation Execution
function stopSimulation() {
    if (simulationTimer !== null) {
        clearInterval(simulationTimer)
        simulationTimer = null
    }
}

function startSimulation() {
    stopSimulation()

    escalonadorInfo.textContent = `Escalonador: ${simParams.config.label}`
    quantProcessBody.innerHTML = ""
    timeExecutionRow.innerHTML = `<th scope="row"></th>`

    for (let i = 1; i <= simParams.count; i++) {
        quantProcessBody.innerHTML += `<tr id="proc${i}"><th scope="col">P${i}</th></tr>`
    }

    const kernel = new KernelStatus()
    kernel.setOverload(simParams.overload)
    kernel.setQuantum(simParams.quantum)
    kernel.changeAlgorithm(simParams.config.key)

    for (const process of processes) {
        kernel.scheduleProcess(process)
    }

    let lastExecutedPID = null

    kernel.onTick(({ currentTime, executedProcess, inOverload, readyList, scheduledList }) => {
        if (!inOverload && !executedProcess && readyList.length === 0 && scheduledList.length === 0) {
            stopSimulation()
            return
        }

        timeExecutionRow.innerHTML += `<th scope="row">${currentTime + 1}</th>`

        for (let i = 0; i < simParams.count; i++) {
            const row = document.getElementById(`proc${i + 1}`)

            if (inOverload) {
                const cellClass = lastExecutedPID === i ? "overload" : "empty"
                row.innerHTML += `<td class="${cellClass}"></td>`
                continue
            }

            if (executedProcess && executedProcess.PID === i) {
                row.innerHTML += `<td class="exec"></td>`
                lastExecutedPID = i
            } else {
                row.innerHTML += `<td class="empty"></td>`
            }
        }

        if (!inOverload && !executedProcess) {
            lastExecutedPID = null
        }
    })

    simulationTimer = setInterval(() => {
        kernel.tick()
    }, 500)
}
