import { Process } from "../backend/process.js"
import { KernelStatus } from "../backend/kernel.js"
import roundRobin from "../backend/algorithms/roundRobin.js"

//DOM Elements
// Screens
const startScreen = document.getElementById("start-screen")
const paramsScreen = document.getElementById("params-screen")
const processScreen = document.getElementById("process-screen")
const simulationScreen = document.getElementById("box")

// Containers
const processContainer = document.getElementById("process-container")

// Buttons
const startButton = document.getElementById("start-btn")
const paramsButton = document.getElementById("params-btn")
const processButton = document.getElementById("process-btn")
const backButton = document.getElementById("voltar-btn")

// Inputs
const inputNProcess = document.getElementById("n-process")
const selectEscalonador = document.getElementById("escalonador")
const quantum = document.getElementById("quantum")
//const prioridade = document.getElementById("prioridade")

// Tabela
const timeExecution = document.getElementById("time")
const quantProcess = document.getElementById("quantProcess")

// Messages
const paramsMessage = document.getElementById("message")
const processMessage = document.getElementById("process-msg")

// Titles
const escalonadorInfo = document.getElementById("escalonador-info")

var activeScreen = 0
// event list
startButton.addEventListener("click", startQuiz)
backButton.addEventListener("click", backScreen)

function backScreen() {
    if (activeScreen === 1) {
        paramsScreen.classList.remove("active")
        startScreen.classList.add("active")
        activeScreen -= 1
    } else if (activeScreen === 2) {
        processScreen.classList.remove("active")
        paramsScreen.classList.add("active")
        activeScreen -= 1
    } else if (activeScreen === 3) {
        simulationScreen.classList.remove("active")
        processScreen.classList.add("active")
        activeScreen -= 1
    }
}

function startQuiz() {
    startScreen.classList.remove("active")
    paramsScreen.classList.add("active")

    activeScreen += 1
    paramsButton.addEventListener("click", testParams)
}

var nProcess;

function testParams () {
    nProcess = inputNProcess.value;
    document.getElementById("num-process").innerHTML = nProcess;

    if (((selectEscalonador.value === "valor1" || selectEscalonador.value === "valor2" ||
        selectEscalonador.value === "valor5" || selectEscalonador.value === "valor6") && nProcess > 0) || 
        ((selectEscalonador.value === "valor3" || selectEscalonador.value === "valor4") && quantum.value > 0 && nProcess > 0)) {
        showProcess()
    } else {
        paramsMessage.innerHTML = "Verique os dados novamente"
    }
}

var escalonador
function showProcess () {
    paramsScreen.classList.remove("active")
    processScreen.classList.add("active")
    activeScreen += 1

    nProcess = inputNProcess.value;
    document.getElementById("num-process").innerHTML = nProcess;
    escalonador = selectEscalonador.value

    let i = 1;
    if ( escalonador === "valor4") {
        while (i <= nProcess) {
            processContainer.innerHTML += "<div id=\"box-process"+ i +"\">"+
            "<h3>Chegada P"+ i +"</h3><input type=\"number\" placeholder=\"Apenas números naturais\" id=\"tc-"+ i +"\">"+
            "<h3>Execução P"+ i +"</h3><input type=\"number\" placeholder=\"Apenas números naturais\" id=\"te-"+ i +"\">" +
            "<h3>Deadline P"+ i +"</h3><input type=\"number\" placeholder=\"Apenas números naturais\" id=\"d-"+ i +"\"></div>"
            i = i + 1;
        } 
    } else if (escalonador === "valor1" || escalonador === "valor2" || escalonador === "valor3") {
       while (i <= nProcess) {
            processContainer.innerHTML += "<div id=\"box-process"+ i +"\">"+
            "<h3>Chegada P"+ i +"</h3><input type=\"number\" placeholder=\"Apenas números naturais\" id=\"tc-"+ i +"\">"+
            "<h3>Execução P"+ i +"</h3><input type=\"number\" placeholder=\"Apenas números naturais\" id=\"te-"+ i +"\"></div>"
            i = i + 1;
        } 
    } else if (escalonador === "valor5" || escalonador === "valor6") {
        while (i <= nProcess) {
            processContainer.innerHTML += "<div id=\"box-process"+ i +"\">"+
            "<h3>Chegada P"+ i +"</h3><input type=\"number\" placeholder=\"Apenas números naturais\" id=\"tc-"+ i +"\">"+
            "<h3>Execução P"+ i +"</h3><input type=\"number\" placeholder=\"Apenas números naturais\" id=\"te-"+ i +"\">" +
            "<h3>Prioridade P"+ i +"</h3><input type=\"number\" placeholder=\"Apenas números naturais\" id=\"p-"+ i +"\"></div>"
            i = i + 1;
        }
    }

    //Deve executar testProcesses(), porém não tive tempo de garantir o preenchimento dos dados
    processButton.addEventListener("click", testProcesses)
}

let processes
function testProcesses () {
    var i = 1;
    processes = []

    if (selectEscalonador.value === "valor1" || selectEscalonador.value === "valor2" || selectEscalonador.value === "valor3") {
        var isDataCorrect = true
        while (i <= nProcess) {
            if (!(document.getElementById("tc-"+i).value >= 0 && document.getElementById("te-"+i).value > 0)) {
                processMessage.innerHTML = "Preencha todos os dados do processo"
                i = nProcess + 1
                isDataCorrect = false
            } else {
                processes.push(new Process(document.getElementById("tc-"+i).value, document.getElementById("te-"+i).value, 
                null, null))
            }
            i += 1
        } 
        if (isDataCorrect) {
            startSimulation()
        } else {
            i = nProcess + 1
            testProcesses()
        }
    } else if (selectEscalonador.value === "valor4") {
        var isDataCorrect = true
        while (i <= nProcess) {
            if (!(document.getElementById("tc-"+i).value >= 0 && document.getElementById("te-"+i).value > 0 && 
                document.getElementById("d-"+i).value > 0)) {
                processMessage.innerHTML = "Preencha todos os dados do processo"
                i = nProcess + 1
                isDataCorrect = false
            } else {
                processes.push(new Process(document.getElementById("tc-"+i).value, document.getElementById("te-"+i).value, 
                document.getElementById("d-"+i).value, null))
            }
            i += 1
        } 
        if (isDataCorrect) {
            startSimulation()
        } else {
            i = nProcess + 1
            testProcesses()
        }
    } else if (selectEscalonador.value === "valor5" || selectEscalonador.value === "valor6") {
        var isDataCorrect = true
        while (i <= nProcess) {
            if (!(document.getElementById("tc-"+i).value >= 0 && document.getElementById("te-"+i).value > 0 && 
                document.getElementById("p-"+i).value >= 0)) {
                processMessage.innerHTML = "Preencha todos os dados do processo"
                i = nProcess + 1
                isDataCorrect = false
            } else {
                processes.push(new Process(document.getElementById("tc-"+i).value, document.getElementById("te-"+i).value, 
                null, document.getElementById("p-"+i).value))
            }
            i += 1
        } 
        if (isDataCorrect) {
            startSimulation()
        } else {
            i = nProcess + 1
            testProcesses()
        }
    }
}

function startSimulation() {
    processScreen.classList.remove("active")
    simulationScreen.classList.add("active")
    activeScreen += 1

    /* executedProcess - processo que foi executado 
        inOverload - mostra se houve sobrecarga
    */
    for(let i = 1; i <= nProcess; i++) {
        quantProcess.innerHTML += `<tr id="proc${i}"><th scope="col">P${i}</th></tr>`
    }
    timeExecution.innerHTML += "<th scope=\"row\"></th>"
    
    const kernel = new KernelStatus()
    kernel.setOverload(2)
    kernel.setQuantum(Number(quantum.value))

    for (let p of processes) {
        kernel.scheduleProcess(p)
    }

    // Define the correct algorithm to be used by the kernel
    const algorithmNameMap = new Map();
    algorithmNameMap.set("valor2", "SJF")
    algorithmNameMap.set("valor3", "Round Robin")
    algorithmNameMap.set("valor4", "EDF")
    algorithmNameMap.set("valor5", "Priority")
    algorithmNameMap.set("valor6", "CFS")

    kernel.changeAlgorithm(algorithmNameMap.get(escalonador))
    console.log(kernel.algorithm)

    let stop = false
    let lastProcess = 0
    kernel.onTick(({ currentTime, executedProcess, inOverload, readyList, scheduledList }) => {
        if (!executedProcess && readyList.length === 0 && scheduledList.length === 0) {
            stop = true
            return
        } 

        console.log(currentTime, executedProcess, inOverload)

        for (let i = 0; i < nProcess; i++) {
            // Just pass if don't have anything to do
            if(!inOverload && !executedProcess) {
                continue
            }

            // Verify if the CPU is in overload and if it's trying to draw in the correct place
            if (inOverload) {
                if(lastProcess === i) {
                    document.getElementById(`proc${i+1}`).innerHTML += `<td class="overload"></td>`
                } else {
                    document.getElementById(`proc${i+1}`).innerHTML += `<td class="empty"></td>`
                }

                continue
            }

            // Verify if the process with PID i was executed
            if (!inOverload && executedProcess.PID === i) {
                document.getElementById(`proc${i+1}`).innerHTML += `<td class="exec"></td>`
                lastProcess = executedProcess.PID
            }

            // Verify if the process is 
            if (executedProcess.PID !== i) {
                document.getElementById(`proc${i+1}`).innerHTML += `<td class="empty"></td>`
                lastProcess = executedProcess.PID
            }
        }

        timeExecution.innerHTML += `<th scope="row">${(currentTime + 1)}</th>`
    })

    const time = setInterval(() => {
        if (stop) {
            clearInterval(time)
            return
        }

        kernel.tick()
    }, 500)

}
